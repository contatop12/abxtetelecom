/**
 * Importa os posts do WordPress antigo (staging abxtelecom.sitespdoze.com.br) para content/posts/*.json
 * e baixa as imagens (destaque + inline) para src/assets/img/blog/.
 *
 * Uso único na migração:  npm run import:wp
 * HTML baixado fica em .cache/wp (apague a pasta para baixar de novo).
 *
 * O que é limpo no conteúdo:
 *  - atributos de estilo/classe do Elementor, spans vazios, <span id="more-…">, &nbsp; repetidos
 *  - pixels de rastreamento e scripts
 *  - links absolutos para abxtelecom.com.br / www.abxtelecom.com.br / staging → caminhos relativos
 *    (/blog/<slug>/ antigo vira /<slug>/, que é o endereço atual dos posts)
 *  - <img> → <x-img> (o build gera AVIF/WebP responsivos)
 */
import * as cheerio from 'cheerio';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ORIGIN = 'https://abxtelecom.sitespdoze.com.br';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CACHE = join(ROOT, '.cache', 'wp');
const OUT = join(ROOT, 'content', 'posts');
const IMG = join(ROOT, 'src', 'assets', 'img', 'blog');
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; site-migration)' };

const PAGES = new Set(['blog']);
const INTERNAL_HOSTS = /^https?:\/\/(www\.)?(abxtelecom\.com\.br|abxtelecom\.sitespdoze\.com\.br)/i;

const exists = (p: string) => access(p).then(() => true, () => false);

async function fetchText(url: string): Promise<string> {
  const file = join(CACHE, url.replace(ORIGIN, '').replace(/[^a-z0-9]+/gi, '_') + '.html');
  if (await exists(file)) return readFile(file, 'utf8');
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const txt = await res.text();
  await writeFile(file, txt);
  return txt;
}

function slugify(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const usedNames = new Map<string, string>();
/** Baixa a imagem (tenta o original sem o sufixo -1024x576) e devolve o caminho relativo a src/assets/img. */
async function downloadImage(src: string): Promise<string | null> {
  let url = src.trim();
  if (url.startsWith('/')) url = ORIGIN + url;
  url = url.replace(INTERNAL_HOSTS, ORIGIN);
  const ext = extname(new URL(url).pathname).toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) return null; // pixels de rastreamento etc.
  if (usedNames.has(url)) return usedNames.get(url) || null;
  const original = url.replace(/-\d+x\d+(\.\w+)$/, '$1');
  let base = slugify(new URL(original).pathname.split('/').pop()!.replace(/\.\w+$/, ''))
    .replace(/^abx-\d{1,2}-\d{1,2}-/, '')
    .replace(/^abx-/, '')
    .replace(/-\d$/, '');
  if (!base) base = 'imagem';
  const e = ext === '.jpeg' ? '.jpg' : ext;
  let name = `${base}${e}`;
  let n = 2;
  const taken = new Set(usedNames.values());
  while (taken.has(`blog/${name}`)) name = `${base}-${n++}${e}`;
  // Reserva o nome antes do download (os posts são importados em paralelo)
  usedNames.set(url, `blog/${name}`);
  const file = join(IMG, name);
  if (!(await exists(file))) {
    let res = await fetch(original, { headers: UA });
    if (!res.ok) res = await fetch(url, { headers: UA });
    if (!res.ok) {
      console.warn(`  ! imagem indisponível: ${url}`);
      usedNames.set(url, '');
      return null;
    }
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
  }
  return usedNames.get(url) || null;
}

function rewriteHref(href: string): string {
  if (!INTERNAL_HOSTS.test(href)) return href;
  let path = href.replace(INTERNAL_HOSTS, '') || '/';
  path = path.replace(/^\/blog\/(?=[a-z0-9-]+\/?(#.*)?$)/, '/');
  if (!/[#?]/.test(path) && !path.endsWith('/') && !/\.\w+$/.test(path)) path += '/';
  return path;
}

type Post = {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  date: string;
  modified: string;
  category: string;
  categorySlug: string;
  tags: string[];
  image: string | null;
  imageAlt: string;
  html: string;
  words: number;
};

async function importPost(url: string): Promise<Post> {
  const $ = cheerio.load(await fetchText(url));
  const slug = url.replace(ORIGIN, '').replace(/^\/|\/$/g, '');
  const graph = JSON.parse($('script.yoast-schema-graph').text())['@graph'] as Record<string, any>[];
  const art = graph.find((n) => n['@type'] === 'Article') ?? {};
  const title = ($('.elementor-widget-theme-post-title .elementor-heading-title').first().text() || art.headline || '').trim();
  const seoTitle = $('title').text().replace(/\s*[-|–]\s*ABX Telecom\s*$/i, '').trim();
  const description = ($('meta[name="description"]').attr('content') ?? '').trim();
  const date = $('meta[property="article:published_time"]').attr('content') ?? art.datePublished;
  const modified = $('meta[property="article:modified_time"]').attr('content') ?? art.dateModified ?? date;
  const category = (art.articleSection ?? ['Blog'])[0] as string;
  const tags = (art.keywords ?? []) as string[];
  const og = $('meta[property="og:image"]').attr('content');
  const image = og ? await downloadImage(og) : null;

  const c = $('.elementor-widget-theme-post-content .elementor-widget-container').first();
  c.find('script, style, noscript, iframe[src*="sibpages"], span[id^="more-"]').remove();
  // Imagens: baixa e troca por <x-img>
  for (const el of c.find('img').toArray()) {
    const img = $(el);
    const src = img.attr('data-src') ?? img.attr('src') ?? '';
    const local = src && !src.startsWith('data:') ? await downloadImage(src) : null;
    if (!local) {
      img.remove();
      continue;
    }
    const alt = (img.attr('alt') ?? '').trim() || title;
    img.replaceWith(`<x-img src="${local}" alt="${alt.replace(/"/g, '&quot;')}" sizes="(min-width: 860px) 760px, 100vw"></x-img>`);
  }
  // Links
  c.find('a').each((_, el) => {
    const a = $(el);
    const href = (a.attr('href') ?? '').trim();
    const attrs = Object.keys(el.attribs);
    attrs.forEach((k) => a.removeAttr(k));
    if (!href) return;
    const nh = rewriteHref(href);
    a.attr('href', nh);
    if (/^https?:/.test(nh)) a.attr('rel', 'noopener');
  });
  // Atributos do editor
  c.find('*').each((_, el) => {
    const e = $(el);
    if (el.tagName === 'a' || el.tagName.startsWith('x-')) return;
    for (const k of Object.keys(el.attribs)) {
      if (['colspan', 'rowspan', 'start'].includes(k)) continue;
      e.removeAttr(k);
    }
  });
  // <strong> dentro de títulos, spans sem função, parágrafos vazios
  c.find('h2 strong, h3 strong, h4 strong, h2 b, h3 b, h4 b, span').each((_, el) => {
    $(el).replaceWith($(el).html() ?? '');
  });
  c.find('h1').each((_, el) => {
    el.tagName = 'h2';
  });
  c.find('p, li, h2, h3, h4').each((_, el) => {
    const e = $(el);
    if (!e.text().replace(/ /g, ' ').trim() && !e.find('x-img, img').length) e.remove();
  });
  let html = (c.html() ?? '')
    .replace(/&nbsp;/g, ' ')
    .replace(/ /g, ' ')
    .replace(/ {2,}/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .replace(/<\/x-img>/g, '</x-img>')
    .trim();
  // Imagem sozinha num parágrafo vira <figure>
  html = html.replace(/<p>\s*(<a [^>]+>)?\s*(<x-img [^>]+><\/x-img>)\s*(<\/a>)?\s*<\/p>/g, '<figure>$1$2$3</figure>');

  const words = c.text().split(/\s+/).filter(Boolean).length;
  return {
    slug,
    title,
    seoTitle: seoTitle || title,
    description,
    date,
    modified,
    category,
    categorySlug: slugify(category),
    tags,
    image,
    imageAlt: title,
    html,
    words,
  };
}

async function main() {
  await mkdir(CACHE, { recursive: true });
  await mkdir(OUT, { recursive: true });
  await mkdir(IMG, { recursive: true });
  const xml = await (await fetch(`${ORIGIN}/post-sitemap.xml`, { headers: UA })).text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1])
    .filter((u) => !PAGES.has(u.replace(ORIGIN, '').replace(/^\/|\/$/g, '')));
  console.log(`${urls.length} posts`);
  let done = 0;
  const queue = [...urls];
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (queue.length) {
        const url = queue.shift()!;
        try {
          const post = await importPost(url);
          await writeFile(join(OUT, `${post.slug}.json`), JSON.stringify(post, null, 2) + '\n');
          done++;
          if (done % 20 === 0) console.log(`  ${done}/${urls.length}`);
        } catch (e) {
          console.error(`✗ ${url}: ${(e as Error).message}`);
        }
      }
    }),
  );
  console.log(`✓ ${done} posts em content/posts`);
}

main();
