/**
 * Importa os posts do WordPress (site oficial abxtelecom.com.br) para content/posts/*.json
 * e baixa as imagens (destaque + inline) para src/assets/img/blog/.
 *
 * Uso:  npm run import:wp              → importa só os posts que ainda não existem em content/posts
 *       npm run import:wp -- --force   → reimporta todos (sobrescreve os JSON, inclusive editados à mão)
 *       WP_ORIGIN=https://outro.host npm run import:wp   → outra origem (ex.: o staging antigo)
 * HTML baixado fica em .cache/wp (apague a pasta para baixar de novo).
 * .cache/wp/images.json guarda URL → arquivo das imagens, para não duplicar nem trocar imagens entre execuções.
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
import { existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ORIGIN = (process.env.WP_ORIGIN ?? 'https://abxtelecom.com.br').replace(/\/$/, '');
const FORCE = process.argv.includes('--force');
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CACHE = join(ROOT, '.cache', 'wp');
const OUT = join(ROOT, 'content', 'posts');
const IMG = join(ROOT, 'src', 'assets', 'img', 'blog');
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; site-migration)' };

const PAGES = new Set(['blog']);

/** Posts que no WordPress estão em "Uncategorized"/"Blog": categoria escolhida pelo assunto. */
const CATEGORY_OVERRIDE: Record<string, [name: string, slug: string]> = {
  'escolher-fornecedor-ti-telecom': ['Gestão de TI', 'gestao-de-ti'],
  'importancia-nac-fortinet-seguranca-rede': ['Cibersegurança', 'ciberseguranca'],
  'seguranca-cibernetica-ztna-nac-edr': ['Cibersegurança', 'ciberseguranca'],
  'monitoramento-em-tempo-real-seguranca-corporativa': ['Videomonitoramento', 'videomonitoramento'],
};
const INTERNAL_HOSTS = /^https?:\/\/(www\.)?(abxtelecom\.com\.br|abxtelecom\.sitespdoze\.com\.br)/i;

const exists = (p: string) => access(p).then(() => true, () => false);

async function fetchText(url: string): Promise<string> {
  // O host entra no nome: o cache do staging e o do site oficial não se misturam
  const u = new URL(url);
  const file = join(CACHE, (u.host + u.pathname).replace(/[^a-z0-9]+/gi, '_') + '.html');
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

/** URL da imagem → 'blog/<arquivo>' ('' = indisponível). Persistido em .cache/wp/images.json. */
const usedNames = new Map<string, string>();
const MANIFEST = join(CACHE, 'images.json');
async function loadManifest() {
  if (!(await exists(MANIFEST))) return;
  for (const [url, name] of Object.entries(JSON.parse(await readFile(MANIFEST, 'utf8')) as Record<string, string>)) {
    // Só reaproveita se o arquivo ainda existe (ou se já estava marcado como indisponível)
    if (!name || existsSync(join(IMG, '..', name))) usedNames.set(url, name);
  }
}
const saveManifest = () => writeFile(MANIFEST, JSON.stringify(Object.fromEntries(usedNames), null, 2) + '\n');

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
  // Um arquivo já em disco pertence a outra imagem (de outra execução): nunca reaproveitar pelo nome,
  // senão o post novo herda a foto de outro artigo. Checagem síncrona para a reserva abaixo ser atômica.
  while (taken.has(`blog/${name}`) || existsSync(join(IMG, name))) name = `${base}-${n++}${e}`;
  // Reserva o nome antes do download (os posts são importados em paralelo)
  usedNames.set(url, `blog/${name}`);
  const file = join(IMG, name);
  let res = await fetch(original, { headers: UA });
  if (!res.ok) res = await fetch(url, { headers: UA });
  if (!res.ok) {
    console.warn(`  ! imagem indisponível: ${url}`);
    usedNames.set(url, '');
    return null;
  }
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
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
  const seoTitle = $('title').text().replace(/\s*[-|–]\s*ABX (Telecom|Soluções)\s*$/i, '').trim();
  const description = ($('meta[name="description"]').attr('content') ?? '').trim();
  const date = $('meta[property="article:published_time"]').attr('content') ?? art.datePublished;
  const modified = $('meta[property="article:modified_time"]').attr('content') ?? art.dateModified ?? date;
  const category = (art.articleSection ?? ['Blog'])[0] as string;
  const tags = (art.keywords ?? []) as string[];
  const og = $('meta[property="og:image"]').attr('content');

  const c = $('.elementor-widget-theme-post-content .elementor-widget-container').first();
  c.find('script, style, noscript, iframe[src*="sibpages"], span[id^="more-"]').remove();
  // Player de áudio do WordPress ("Ouça este artigo" + <audio>): o mp3 mora no WordPress; sai junto com o título
  c.find('audio').remove();
  c.find('h2, h3, h4, h5, h6').each((_, el) => {
    if (/^\s*ouça (este|o) artigo\s*:?\s*$/i.test($(el).text())) $(el).remove();
  });
  // Card de post incorporado (oEmbed): o iframe fica escondido no WP; sem atributos viraria uma caixa vazia.
  // O <blockquote> ao lado, com o link para o post, continua.
  c.find('iframe.wp-embedded-content').remove();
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
  // Destaque só depois de saber que o post tem corpo (post vazio é ignorado e não deve deixar imagem órfã)
  const image = og && words ? await downloadImage(og) : null;
  const [catName, catSlug] = CATEGORY_OVERRIDE[slug] ?? [category, slugify(category)];
  return {
    slug,
    title,
    seoTitle: seoTitle || title,
    description,
    date,
    modified,
    category: catName,
    categorySlug: catSlug,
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
  await loadManifest();
  const xml = await (await fetch(`${ORIGIN}/post-sitemap.xml`, { headers: UA })).text();
  const slugOf = (u: string) => u.replace(ORIGIN, '').replace(/^\/|\/$/g, '');
  const all = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => !PAGES.has(slugOf(u)));
  const urls = FORCE ? all : all.filter((u) => !existsSync(join(OUT, `${slugOf(u)}.json`)));
  console.log(`${all.length} posts no sitemap de ${ORIGIN} · ${urls.length} para importar${FORCE ? ' (--force)' : ''}`);
  let done = 0;
  const failed: string[] = [];
  const skipped: string[] = [];
  const queue = [...urls];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (queue.length) {
        const url = queue.shift()!;
        try {
          const post = await importPost(url);
          if (!post.words) {
            // Post sem corpo no próprio WordPress (só título e imagem): não vale publicar
            skipped.push(post.slug);
            continue;
          }
          await writeFile(join(OUT, `${post.slug}.json`), JSON.stringify(post, null, 2) + '\n');
          done++;
          if (done % 20 === 0) console.log(`  ${done}/${urls.length}`);
        } catch (e) {
          failed.push(url);
          console.error(`✗ ${url}: ${(e as Error).message}`);
        }
      }
    }),
  );
  await saveManifest();
  console.log(`✓ ${done} posts em content/posts${failed.length ? ` · ${failed.length} falharam` : ''}`);
  if (skipped.length) console.log(`  ignorados por não ter conteúdo no WordPress:\n    ${skipped.join('\n    ')}`);
  if (failed.length) process.exitCode = 1;
}

main();
