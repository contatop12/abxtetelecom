/**
 * Build do site estático → dist/
 *   páginas (src/pages), soluções (content/solucoes.ts), posts (content/posts), listas do blog,
 *   CSS (lightningcss), JS (esbuild), fontes, imagens (sharp), OG, sitemap, robots, llms.txt, feed.
 */
import { readFile, writeFile, mkdir, rm, readdir, copyFile, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { transform, browserslistToTargets } from 'lightningcss';
import * as esbuild from 'esbuild';
import { paths } from './lib/paths.ts';
import { site, waLink, cases, partners, generalFaq, years } from './lib/site.ts';
import { solutions } from '../content/solucoes.ts';
import { loadPosts, categoryInfo, postUrl, categoryUrl, type Post } from './lib/posts.ts';
import { renderPage, parsePage, type Assets } from './lib/render.ts';
import { solutionPage, solutionMeta, postPage, postMeta, archivePage, archiveSchema, PER_PAGE } from './lib/templates.ts';
import { makeOgImage, makeAppIcons, getImage, makeWhiteLogo } from './lib/images.ts';
import { abs, esc, type PageMeta } from './lib/seo.ts';
import type { Ctx } from './lib/components.ts';

const t0 = Date.now();
const hash = (s: string | Buffer) => createHash('sha1').update(s).digest('hex').slice(0, 10);
const write = async (rel: string, content: string | Buffer) => {
  const file = join(paths.dist, rel);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
};
/** Corta no limite de caracteres sem quebrar palavra (meta description). */
const clip = (t: string, max: number) => (t.length <= max ? t : t.slice(0, t.lastIndexOf(' ', max - 1)).replace(/[,;:.]$/, '') + '…');
const outFor = (path: string) => (path === '/' ? 'index.html' : path === '/404/' ? '404.html' : `${path.replace(/^\//, '')}index.html`);

/** Data do último commit que mexeu no arquivo (lastmod do sitemap); cai para hoje fora do git. */
function gitDate(file: string): string {
  try {
    const d = execSync(`git log -1 --format=%cI -- "${file}"`, { cwd: paths.root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    if (d) return d;
  } catch {}
  return new Date().toISOString();
}

async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  const q = [...items];
  await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()!); }));
}

/* ------------------------------------------------------------ assets */

async function buildFonts() {
  const fonts = [
    { family: 'Big Shoulders', file: 'node_modules/@fontsource-variable/big-shoulders/files/big-shoulders-latin-standard-normal.woff2', weight: '100 900', preload: true, extra: '' },
    { family: 'IBM Plex Sans', file: 'node_modules/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2', weight: '100 700', preload: true, extra: '' },
    { family: 'IBM Plex Sans', file: 'node_modules/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-italic.woff2', weight: '100 700', preload: false, extra: 'font-style:italic;' },
  ];
  const urls: string[] = [];
  let css = '';
  for (const f of fonts) {
    const buf = await readFile(join(paths.root, f.file));
    const name = `${f.family.toLowerCase().replace(/\s+/g, '-')}${f.extra ? '-italic' : ''}.${hash(buf)}.woff2`;
    await write(`fonts/${name}`, buf);
    css += `@font-face{font-family:"${f.family}";src:url(/fonts/${name}) format("woff2");font-weight:${f.weight};font-display:swap;${f.extra}unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`;
    if (f.preload) urls.push(`/fonts/${name}`);
  }
  return { css, urls };
}

const targets = browserslistToTargets(['chrome >= 100', 'firefox >= 100', 'safari >= 15.4', 'edge >= 100']);

async function buildCss(fontCss: string) {
  const crit = await readFile(join(paths.css, 'critical.css'), 'utf8');
  // consent.css (aviso de cookies) vai depois de main.css para sobrepor as regras antigas de .consent
  const main = (await readFile(join(paths.css, 'main.css'), 'utf8')) + '\n' + (await readFile(join(paths.css, 'consent.css'), 'utf8'));
  const min = (code: string, filename: string) =>
    transform({ filename, code: Buffer.from(code), minify: true, targets, drafts: { customMedia: true } }).code.toString();
  const criticalCss = fontCss + min(crit, 'critical.css');
  const mainMin = min(main, 'main.css');
  const name = `/css/main.${hash(mainMin)}.css`;
  await write(name, mainMin);
  return { criticalCss, mainCss: name };
}

async function buildJs() {
  const r = await esbuild.build({
    entryPoints: [join(paths.ts, 'main.ts')],
    bundle: true,
    format: 'esm',
    minify: true,
    target: ['es2020', 'safari15'],
    write: false,
    legalComments: 'none',
    // Dados do negócio chegam ao navegador como constantes (sem requisição extra)
    define: {
      __GTM_ID__: JSON.stringify(site.gtm),
      __PROD_HOST__: JSON.stringify(site.productionHost),
      __WHATSAPP__: JSON.stringify(site.whatsapp),
      __EMAIL__: JSON.stringify(site.email),
    },
  });
  const code = r.outputFiles[0].text;
  const name = `/js/main.${hash(code)}.js`;
  await write(name, code);
  return name;
}

/* ------------------------------------------------------------ páginas */

type Entry = { meta: PageMeta; file?: string; lastmod: string; images: string[]; render: (assets: Assets) => Promise<string> };

async function main() {
  await rm(paths.dist, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  await mkdir(paths.dist, { recursive: true });

  const [fonts, js] = await Promise.all([buildFonts(), buildJs()]);
  const css = await buildCss(fonts.css);
  await makeWhiteLogo('logos/abx-telecom-horizontal.png', 'logos/abx-telecom-horizontal-branco.png');
  const logoInfo = await getImage('logos/abx-telecom.png', [600]);
  const assets: Assets = { ...css, mainJs: js, fonts: fonts.urls, logoUrl: logoInfo.largest };

  const entries: Entry[] = [];
  const posts = loadPosts();

  // 1. Páginas em HTML
  const pageFiles = (await readdir(paths.pages)).filter((f) => f.endsWith('.html'));
  for (const f of pageFiles) {
    const src = await readFile(join(paths.pages, f), 'utf8');
    const { meta, body } = parsePage(src);
    const slug = f.replace(/\.html$/, '');
    const path = slug === 'index' ? '/' : slug === '404' ? '/404/' : `/${slug}/`;
    const m = { ...meta, path } as PageMeta & { ogSrc?: string };
    if (!m.title || !m.description) throw new Error(`${f}: front-matter sem title/description`);
    const ogSrc = (meta as { ogSrc?: string }).ogSrc ?? 'site/profissional-ti-analise-de-dados.png';
    entries.push({
      meta: m,
      file: join(paths.pages, f),
      lastmod: gitDate(join(paths.pages, f)),
      images: [ogSrc],
      render: async (a) => {
        m.image = await makeOgImage(ogSrc, slug === 'index' ? 'home' : slug);
        return renderPage(m, body, a);
      },
    });
  }

  // 2. Soluções
  for (const s of solutions) {
    const og = `/og/og-${s.slug}.jpg`;
    const meta = solutionMeta(s, og);
    entries.push({
      meta,
      lastmod: gitDate(join(paths.content, 'solucoes.ts')),
      images: s.hero,
      render: async (a) => {
        await makeOgImage(s.hero[0], s.slug);
        const ctx: Ctx = { meta };
        meta.preload = [];
        const body = await solutionPage(s, ctx);
        return renderPage(meta, body, a);
      },
    });
  }

  // 3. Posts
  for (const p of posts) {
    const og = p.image ? `/og/og-${p.slug}.jpg` : '/og/og-home.jpg';
    const meta = postMeta(p, og);
    entries.push({
      meta,
      lastmod: p.modified,
      images: p.image ? [p.image] : [],
      render: async (a) => {
        if (p.image) await makeOgImage(p.image, p.slug);
        const body = await postPage(p, { meta });
        return renderPage(meta, body, a);
      },
    });
  }

  // 4. Blog e categorias (paginados)
  const lists: { base: string; title: string; seoTitle: string; intro: string; posts: Post[]; cat?: string; crumbs: { name: string; path: string }[] }[] = [
    {
      base: '/blog/',
      title: 'Blog ABX Telecom',
      seoTitle: 'Blog ABX Telecom: Telecom, Redes, Segurança e TI para Empresas',
      intro: 'Artigos sobre comunicação unificada, segurança da informação, redes, videomonitoramento e gestão de TI, escritos por quem projeta e opera essas soluções.',
      posts,
      crumbs: [{ name: 'Blog', path: '/blog/' }],
    },
    ...Object.entries(categoryInfo).map(([slug, c]) => ({
      base: categoryUrl(slug),
      title: c.name,
      seoTitle: `${c.name}: artigos e guias | Blog ABX Telecom`.length > 65 ? `${c.name} | Blog ABX Telecom` : `${c.name}: artigos e guias | Blog ABX Telecom`,
      intro: c.intro,
      posts: posts.filter((p) => p.categorySlug === slug),
      cat: slug,
      crumbs: [{ name: 'Blog', path: '/blog/' }, { name: c.name, path: categoryUrl(slug) }],
    })),
  ];
  for (const l of lists) {
    const pages = Math.max(1, Math.ceil(l.posts.length / PER_PAGE));
    for (let n = 1; n <= pages; n++) {
      const path = n === 1 ? l.base : `${l.base}pagina/${n}/`;
      const slice = l.posts.slice((n - 1) * PER_PAGE, n * PER_PAGE);
      const meta: PageMeta = {
        path,
        title: n === 1 ? l.seoTitle : `${l.title} – página ${n} | ABX Telecom`,
        description: clip(n === 1 ? l.intro : `${l.title}, página ${n} de ${pages}. ${l.intro}`, 158),
        image: '/og/og-blog.jpg',
        pageType: 'CollectionPage',
        breadcrumbs: n === 1 ? l.crumbs : [...l.crumbs, { name: `Página ${n}`, path }],
        bodyClass: 'is-archive',
        schema: archiveSchema(path, l.title, slice),
      };
      entries.push({
        meta,
        lastmod: slice[0]?.modified ?? new Date().toISOString(),
        images: [],
        render: async (a) => {
          const body = await archivePage({ title: l.title, intro: l.intro, posts: slice, page: n, pages, base: l.base, activeCat: l.cat }, { meta });
          return renderPage(meta, body, a);
        },
      });
    }
  }

  // Endereços únicos
  const seen = new Map<string, string>();
  for (const e of entries) {
    if (seen.has(e.meta.path)) throw new Error(`Endereço duplicado: ${e.meta.path}`);
    seen.set(e.meta.path, e.meta.title);
  }

  await makeOgImage('site/centro-de-operacoes-equipe.jpg', 'blog');
  await makeOgImage('site/profissional-ti-analise-de-dados.png', 'home');

  let done = 0;
  await pool(entries, 6, async (e) => {
    const html = await e.render(assets);
    await write(outFor(e.meta.path), html);
    if (++done % 40 === 0) console.log(`  ${done}/${entries.length} páginas`);
  });

  /* ------------------------------------------------------------ arquivos de SEO */
  const indexable = entries.filter((e) => !e.meta.noindex && e.meta.path !== '/404/');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${(
  await Promise.all(
    indexable.map(async (e) => {
      const imgs = await Promise.all(e.images.slice(0, 4).map(async (src) => `<image:image><image:loc>${abs((await getImage(src)).largest)}</image:loc></image:image>`));
      return `<url><loc>${abs(e.meta.path)}</loc><lastmod>${new Date(e.lastmod).toISOString()}</lastmod>${imgs.join('')}</url>`;
    }),
  )
).join('\n')}
</urlset>`;
  await write('sitemap.xml', sitemap);

  await write(
    'robots.txt',
    `# ${site.name} — buscadores e assistentes de IA são bem-vindos (SEO, GEO e AEO)
User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=yes
Allow: /
Disallow: /api/

# Assistentes e buscadores de IA (citação e respostas)
User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: Bingbot
Allow: /
Disallow: /api/

Sitemap: ${site.url}/sitemap.xml
`,
  );

  // llms.txt (resumo) e llms-full.txt (conteúdo das páginas principais em texto)
  const yrs = years();
  const llms = `# ${site.name}

> ${site.description}

A ${site.name} (${site.legalName}) é uma integradora brasileira de telecomunicações e TI fundada em ${site.foundingYear} (${yrs} anos). Faz projetos, implantação, suporte técnico 24 horas, consultoria, venda e outsourcing. Atende empresas e órgãos públicos em todo o Brasil: mais de 700 cidades atendidas, mais de 3.000 localidades suportadas e mais de 70.000 usuários.

- Matriz: ${site.offices[0].street}, ${site.offices[0].district}, ${site.offices[0].city} – ${site.offices[0].region}
- Escritório Regional Sul: ${site.offices[1].street}, ${site.offices[1].district}, ${site.offices[1].city} – ${site.offices[1].region}
- Telefone: ${site.phone} · WhatsApp: ${waLink('').replace('?text=', '')} · E-mail: ${site.email}
- NOC (Centro de Operações de Rede) 24 horas, 7 dias por semana
- Setores: indústria, varejo, financeiro, hospitalar, hoteleiro e governo
- Parceiros: ${partners.map((p) => p.name).join(', ')}

## Soluções
${solutions.map((s) => `- [${s.name}](${abs(`/${s.slug}/`)}): ${s.short}. ${s.definition.a}`).join('\n')}

## Cases de sucesso
${cases.map((c) => `- [${c.client} (${c.place})](${abs(`/cases-de-sucesso/#${c.id}`)}): ${c.highlight.value} ${c.highlight.label}. ${c.solutions.join('; ')}.`).join('\n')}

## Empresa
- [Sobre nós](${abs('/sobre-nos/')})
- [Cases de sucesso](${abs('/cases-de-sucesso/')})
- [Parceiros](${abs('/parceiros/')})
- [Contato e cotação](${abs('/contato/')})

## Blog (categorias)
${Object.entries(categoryInfo).map(([slug, c]) => `- [${c.name}](${abs(categoryUrl(slug))}): ${c.intro}`).join('\n')}

## Perguntas frequentes
${generalFaq.map((f) => `### ${f.q}\n${f.a}`).join('\n\n')}

## Opcional
- [Conteúdo completo em texto](${abs('/llms-full.txt')})
- [Sitemap](${abs('/sitemap.xml')})
`;
  await write('llms.txt', llms);
  const full = `# ${site.name} — conteúdo completo\n\n${llms}\n\n${solutions
    .map(
      (s) => `---\n\n# ${s.h1}\nURL: ${abs(`/${s.slug}/`)}\n\n${s.lead}\n\n## ${s.definition.q}\n${s.definition.a}\n\n## ${s.servicesTitle}\n${s.services.map((x) => `### ${x.name}\n${x.text}${x.points ? '\n' + x.points.map((p) => `- ${p}`).join('\n') : ''}`).join('\n\n')}\n\n## ${s.howTitle}\n${s.how.map((h) => `- **${h.title}:** ${h.text}`).join('\n')}\n\n## O que a ABX entrega\n${s.delivered.map((d) => `- **${d.title}:** ${d.text}`).join('\n')}\n${s.benefits.length ? `\n## Benefícios\n${s.benefits.map((b) => `- **${b.title}:** ${b.text}`).join('\n')}\n` : ''}\n## Perguntas frequentes\n${s.faq.map((f) => `### ${f.q}\n${f.a}`).join('\n\n')}`,
    )
    .join('\n\n')}\n\n---\n\n# Cases de sucesso\n\n${cases
    .map((c) => `## ${c.client} — ${c.place}\n**Destaque:** ${c.highlight.value} ${c.highlight.label}\n\n**Desafios:**\n${c.challenges.map((x) => `- ${x}`).join('\n')}\n\n**O que a ABX fez:**\n${c.solutions.map((x) => `- ${x}`).join('\n')}\n\n**Resultados:**\n${c.results.map((x) => `- ${x}`).join('\n')}`)
    .join('\n\n')}\n\n---\n\n# Artigos do blog\n\n${posts.map((p) => `- [${p.title}](${abs(postUrl(p))}) (${p.date.slice(0, 10)}): ${p.description}`).join('\n')}\n`;
  await write('llms-full.txt', full);

  // RSS
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Blog ${site.name}</title>
<link>${site.url}/blog/</link>
<description>Telecom, redes, segurança da informação e TI para empresas.</description>
<language>pt-BR</language>
<atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml"/>
${posts
  .slice(0, 30)
  .map((p) => `<item><title>${esc(p.title)}</title><link>${abs(postUrl(p))}</link><guid>${abs(postUrl(p))}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><category>${esc(p.category)}</category><description>${esc(p.description)}</description></item>`)
  .join('\n')}
</channel>
</rss>`;
  await write('feed.xml', rss);

  await write(
    'manifest.webmanifest',
    JSON.stringify(
      {
        name: site.name,
        short_name: 'ABX',
        description: site.description,
        lang: site.lang,
        start_url: '/',
        display: 'standalone',
        background_color: '#0B1430',
        theme_color: '#0B1430',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      null,
      2,
    ),
  );
  await write('humans.txt', `/* EQUIPE */\nSite: ${site.name}\nDesenvolvido por: P12 Digital — https://p12digital.com.br/\n\n/* SITE */\nAtualizado: ${new Date().toISOString().slice(0, 10)}\nPadrões: HTML5, CSS3, TypeScript\nPublicação: Cloudflare Workers (Static Assets)\n`);
  const expires = new Date(Date.now() + 365 * 864e5).toISOString();
  await write('.well-known/security.txt', `Contact: mailto:${site.email}\nExpires: ${expires}\nPreferred-Languages: pt, en\nCanonical: ${site.url}/.well-known/security.txt\n`);

  // Ícones do app
  const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0B1430"/><path d="M13 44 L27 18 L33 30" fill="none" stroke="#4CC9F0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M31 44 C 37 34, 44 28, 53 22" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="53" cy="22" r="4.5" fill="#4CC9F0"/></svg>`;
  await makeAppIcons(favicon);

  // Arquivos estáticos (_headers, _redirects, …)
  if (existsSync(paths.static)) await cp(paths.static, paths.dist, { recursive: true });

  console.log(`✓ ${entries.length} páginas em dist/ (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
