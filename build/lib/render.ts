/**
 * Monta uma página: corpo → layout → componentes <x-*> → sprite de ícones → <head> → HTML minificado.
 */
import * as cheerio from 'cheerio';
import { minify } from 'html-minifier-terser';
import { head, type PageMeta, type HeadAssets } from './seo.ts';
import { header, footer } from './layout.ts';
import { expandComponents, type Ctx } from './components.ts';
import { sprite } from './icons.ts';
import { site, years } from './site.ts';

export type Assets = HeadAssets & { logoUrl: string };

/** Front-matter em comentário HTML no topo do arquivo: <!--- chave: valor ---> (JSON para listas/objetos). */
export function parsePage(src: string): { meta: Partial<PageMeta>; body: string } {
  const m = src.match(/^\s*<!---([\s\S]*?)--->/);
  if (!m) return { meta: {}, body: src };
  const meta: Record<string, unknown> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i < 0 || !line.trim()) continue;
    const key = line.slice(0, i).trim();
    const raw = line.slice(i + 1).trim();
    meta[key] = /^[[{]/.test(raw) || raw === 'true' || raw === 'false' ? JSON.parse(raw) : raw;
  }
  return { meta: meta as Partial<PageMeta>, body: src.slice(m[0].length) };
}

/** {{ caminho.no.objeto }} → valor */
export function interpolate(html: string, vars: Record<string, unknown>) {
  return html.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, path: string) => {
    const v = path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], vars);
    if (v === undefined) throw new Error(`Variável indefinida: {{ ${path} }}`);
    return String(v);
  });
}

const selfClosing = (html: string) => html.replace(/<(x-[a-z-]+)([^>]*?)\s*\/>/g, '<$1$2></$1>');

export async function renderPage(meta: PageMeta, body: string, assets: Assets, vars: Record<string, unknown> = {}) {
  const ctx: Ctx = { meta };
  // Templates em TS já podem ter registrado a imagem LCP e o FAQ desta página
  meta.preload ??= [];
  meta.faq ??= [];
  const bodyHtml = interpolate(selfClosing(body), { site, page: meta, year: new Date().getFullYear(), years: years(), ...vars });
  const doc = `<!doctype html><html lang="${site.lang}"><head></head><body class="${meta.bodyClass ?? ''}">
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
${header(meta.path)}
<main id="conteudo" tabindex="-1">${bodyHtml}</main>
${footer()}
</body></html>`;

  const $ = cheerio.load(selfClosing(doc));
  await expandComponents($, ctx);

  // Links externos abrem em nova aba com segurança; links para o próprio domínio viram relativos
  $('a[href^="http"]').each((_, a) => {
    const el = $(a);
    const href = el.attr('href')!;
    if (href.startsWith(site.url)) {
      el.attr('href', href.slice(site.url.length) || '/');
      return;
    }
    el.attr('rel', [...new Set([...(el.attr('rel') ?? '').split(/\s+/).filter(Boolean), 'noopener'])].join(' '));
    if (!el.attr('target')) el.attr('target', '_blank');
  });
  // Âncoras vazias (CTAs antigos sem imagem) somem
  $('main a').each((_, a) => {
    const el = $(a);
    if (!el.text().trim() && !el.find('img, svg, picture').length) el.remove();
  });

  $('head').html(head(meta, assets, assets.logoUrl));
  $('body').append(sprite($.html()));

  return minify($.html(), {
    collapseWhitespace: true,
    conservativeCollapse: true,
    removeComments: true,
    collapseBooleanAttributes: true,
    removeRedundantAttributes: false,
    minifyCSS: false,
    minifyJS: true,
    sortAttributes: false,
  });
}
