/**
 * Verificação do dist/ depois do build (npm run check):
 *   links internos e imagens quebradas, um <h1> por página, title e description,
 *   canonical, JSON-LD válido, imagens sem alt, sitemap coerente e crédito da P12 no rodapé.
 */
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import * as cheerio from 'cheerio';
import { paths } from './lib/paths.ts';
import { site } from './lib/site.ts';

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const files = await walk(paths.dist);
const html = files.filter((f) => f.endsWith('.html'));
const redirects = (existsSync(join(paths.dist, '_redirects')) ? await readFile(join(paths.dist, '_redirects'), 'utf8') : '')
  .split('\n')
  .filter((l) => l.trim() && !l.startsWith('#'))
  .map((l) => l.split(/\s+/)[0]);

const errors: string[] = [];
const warnings: string[] = [];
const pageUrl = (f: string) => {
  const r = '/' + relative(paths.dist, f).split(sep).join('/');
  return r === '/index.html' ? '/' : r === '/404.html' ? '/404/' : r.replace(/index\.html$/, '');
};
const exists = (p: string) => {
  const clean = decodeURIComponent(p.split(/[?#]/)[0]);
  if (!clean || clean === '/') return true;
  const abs = join(paths.dist, clean);
  return existsSync(abs) && !clean.endsWith('/') ? true : existsSync(join(abs, 'index.html')) || redirects.includes(clean);
};

const titles = new Map<string, string>();
let linksChecked = 0;

for (const f of html) {
  const url = pageUrl(f);
  const $ = cheerio.load(await readFile(f, 'utf8'));
  const where = `${url}:`;
  const noindex = ($('meta[name="robots"]').attr('content') ?? '').includes('noindex');

  const h1 = $('h1').length;
  if (h1 !== 1) errors.push(`${where} ${h1} <h1> (esperado 1)`);
  const title = $('head > title').text();
  if (!title) errors.push(`${where} sem <title>`);
  else if (title.length > 70) warnings.push(`${where} title com ${title.length} caracteres`);
  if (!noindex) {
    if (titles.has(title)) warnings.push(`${where} title repetido de ${titles.get(title)}`);
    titles.set(title, url);
  }
  const desc = $('meta[name="description"]').attr('content') ?? '';
  if (!desc) errors.push(`${where} sem meta description`);
  else if (desc.length > 170) warnings.push(`${where} description com ${desc.length} caracteres`);
  if (!noindex && !$('link[rel="canonical"]').attr('href')?.startsWith(site.url)) errors.push(`${where} canonical ausente ou fora de ${site.url}`);
  $('script[type="application/ld+json"]').each((_, s) => {
    try {
      JSON.parse($(s).text());
    } catch {
      errors.push(`${where} JSON-LD inválido`);
    }
  });
  $('img').each((_, img) => {
    if ($(img).attr('alt') === undefined) errors.push(`${where} <img> sem alt: ${$(img).attr('src')}`);
  });
  const credit = $('.credit a[href="https://p12digital.com.br/"]');
  if (!credit.length || !/Desenvolvido por/.test($('.credit').text())) errors.push(`${where} sem o crédito "Desenvolvido por P12 Digital"`);

  const refs = new Set<string>();
  $('a[href^="/"], link[href^="/"], script[src^="/"], img[src^="/"]').each((_, el) => {
    refs.add($(el).attr('href') ?? $(el).attr('src')!);
  });
  $('source[srcset], img[srcset], link[imagesrcset]').each((_, el) => {
    ($(el).attr('srcset') ?? $(el).attr('imagesrcset') ?? '').split(',').forEach((c) => {
      const u = c.trim().split(/\s+/)[0];
      if (u.startsWith('/')) refs.add(u);
    });
  });
  for (const r of refs) {
    linksChecked++;
    if (!exists(r)) errors.push(`${where} link quebrado → ${r}`);
  }
}

// Todas as URLs do sitemap precisam existir e ser indexáveis
const sitemap = await readFile(join(paths.dist, 'sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const loc of locs) {
  const p = loc.replace(site.url, '');
  if (!exists(p)) errors.push(`sitemap: ${loc} não existe no dist/`);
}

for (const required of ['robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'feed.xml', 'manifest.webmanifest', '404.html', '_headers', '_redirects']) {
  if (!existsSync(join(paths.dist, required))) errors.push(`arquivo obrigatório ausente: ${required}`);
}

console.log(`\nPáginas: ${html.length} · referências internas verificadas: ${linksChecked} · URLs no sitemap: ${locs.length}`);
if (warnings.length) console.log(`\nAvisos (${warnings.length}):\n  ${[...new Set(warnings)].slice(0, 40).join('\n  ')}`);
if (errors.length) {
  console.log(`\nErros (${errors.length}):\n  ${[...new Set(errors)].slice(0, 80).join('\n  ')}\n`);
  process.exit(1);
}
console.log('\nTudo certo.\n');
