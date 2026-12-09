/**
 * Componentes de build: <x-nome atributos></x-nome> no HTML vira o markup final.
 * Também exporta os pedaços usados pelos templates em TypeScript (cartão de post, FAQ, trilha).
 */
import type { CheerioAPI, Cheerio } from 'cheerio';
import { getImage } from './images.ts';
import { logos } from './logo.ts';
import { icon } from './icons.ts';
import { esc, type PageMeta } from './seo.ts';
import { brazilMap } from './brazil.ts';
import { site, stats, years, nocChecks, clients, partners, cases, sectors, generalFaq, pillars, reasons, outcomes, waLink } from './site.ts';
import { solutions } from '../../content/solucoes.ts';
import { loadPosts, postUrl, formatDate, categoryUrl, categoryInfo, type Post } from './posts.ts';

export type Ctx = { meta: PageMeta };
type Attrs = Record<string, string>;

/* ---------------------------------------------------------------- imagens */

export async function picture(
  src: string,
  alt: string,
  ctx: Ctx,
  opts: { sizes?: string; cls?: string; pictureCls?: string; priority?: boolean; widths?: number[]; lazy?: boolean } = {},
) {
  const info = await getImage(src, opts.widths);
  const sizes = opts.sizes ?? '100vw';
  if (opts.priority) {
    ctx.meta.preload ??= [];
    ctx.meta.preload.push(`<link rel="preload" as="image" type="image/avif" imagesrcset="${info.avif}" imagesizes="${sizes}" fetchpriority="high">`);
  }
  const loading = opts.priority ? 'eager" fetchpriority="high' : 'lazy';
  return `<picture${opts.pictureCls ? ` class="${opts.pictureCls}"` : ''}><source type="image/avif" srcset="${info.avif}" sizes="${sizes}"><source type="image/webp" srcset="${info.webp}" sizes="${sizes}"><img src="${info.fallback}" width="${info.width}" height="${info.height}" alt="${esc(alt)}" loading="${loading}" decoding="async"${opts.cls ? ` class="${opts.cls}"` : ''}></picture>`;
}

/** Logo oficial em SVG: colorida no cabeçalho (fundo branco), negativa no rodapé (fundo escuro). */
async function logo(variant: string, cls: string, priority: boolean) {
  const l = (await logos())[variant === 'white' ? 'negative' : 'color'];
  const load = priority ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<img src="${l.url}" width="${l.width}" height="${l.height}" alt="${esc(site.name)}" ${load} decoding="async"${cls ? ` class="${cls}"` : ''}>`;
}

/* ---------------------------------------------------------------- pedaços compartilhados */

export function breadcrumbsHtml(meta: PageMeta, dark = false) {
  const crumbs = [{ name: 'Início', path: '/' }, ...(meta.breadcrumbs ?? [])];
  return `<nav class="crumbs${dark ? ' crumbs--dark' : ''}" aria-label="Trilha de navegação"><ol>${crumbs
    .map((c, i) => (i === crumbs.length - 1 ? `<li><span aria-current="page">${esc(c.name)}</span></li>` : `<li><a href="${c.path}">${esc(c.name)}</a></li>`))
    .join('')}</ol></nav>`;
}

export function faqHtml(items: { q: string; a: string }[], ctx: Ctx, title = 'Perguntas frequentes') {
  ctx.meta.faq = [...(ctx.meta.faq ?? []), ...items];
  return `<div class="faq">
  <h2 class="section-title" id="perguntas-frequentes">${title}</h2>
  <div class="faq__list">${items
    .map(
      (f, i) => `<details class="faq__item"${i === 0 ? ' open' : ''}><summary><span>${esc(f.q)}</span>${icon('plus', 'faq__icon')}</summary><div class="faq__answer"><p>${esc(f.a)}</p></div></details>`,
    )
    .join('')}</div>
</div>`;
}

/** Área de imagem do card; post sem imagem ganha um fundo da marca com o nome da categoria. */
export function postMedia(p: Post, img: string) {
  if (img) return `<div class="post-card__media">${img}</div>`;
  return `<div class="post-card__media post-card__media--empty" aria-hidden="true"><span>${esc(categoryInfo[p.categorySlug]?.name ?? p.category)}</span></div>`;
}

export async function postCard(p: Post, ctx: Ctx, headingTag = 'h3') {
  const img = p.image
    ? await picture(p.image, p.imageAlt, ctx, { sizes: '(min-width: 1100px) 360px, (min-width: 700px) 45vw, 100vw', widths: [360, 560, 760], cls: 'post-card__img' })
    : '';
  return `<article class="post-card">
  <a class="post-card__link" href="${postUrl(p)}">
    ${postMedia(p, img)}
    <div class="post-card__body">
      <p class="post-card__meta"><span class="post-card__cat">${esc(categoryInfo[p.categorySlug]?.name ?? p.category)}</span><time datetime="${p.date}">${formatDate(p.date)}</time></p>
      <${headingTag} class="post-card__title">${esc(p.title)}</${headingTag}>
    </div>
  </a>
</article>`;
}

/* ---------------------------------------------------------------- componentes */

type Component = (attrs: Attrs, ctx: Ctx, inner: string) => Promise<string> | string;

const components: Record<string, Component> = {
  'x-img': (a, ctx) =>
    picture(a.src, a.alt ?? '', ctx, {
      sizes: a.sizes,
      cls: a.class,
      pictureCls: a['picture-class'],
      priority: 'priority' in a,
      widths: a.widths ? a.widths.split(',').map(Number) : undefined,
    }),

  'x-logo': (a) => logo(a.variant ?? 'color', a.class ?? '', 'priority' in a),

  'x-icon': (a) => icon(a.name, a.class ?? ''),

  'x-year': () => String(new Date().getFullYear()),
  'x-years': () => String(years()),

  'x-breadcrumbs': (a, ctx) => breadcrumbsHtml(ctx.meta, 'dark' in a),

  'x-brazil-map': () => {
    const m = brazilMap();
    const arcs = m.arcs
      .map((a) => `<path class="netmap__arc" d="${a.d}"/><path class="netmap__pulse" d="${a.d}" pathLength="1" style="--d:${a.delay}s;--t:${a.dur}s"/>`)
      .join('');
    const cities = m.arcs
      .map((a) => `<g class="netmap__city" style="--d:${a.delay}s"><circle class="netmap__ring" cx="${a.x}" cy="${a.y}" r="3"/><circle cx="${a.x}" cy="${a.y}" r="2.6"/><text x="${a.x + 6}" y="${a.y + 3.5}">${a.name}</text></g>`)
      .join('');
    const hubs = m.hubs
      .map((h, i) => `<g class="netmap__hub"><circle class="netmap__halo" cx="${h.xy[0]}" cy="${h.xy[1]}" r="14"/><circle cx="${h.xy[0]}" cy="${h.xy[1]}" r="5.5"/><text x="${h.xy[0] + (i ? -10 : 10)}" y="${h.xy[1] + (i ? 18 : -10)}" text-anchor="${i ? 'end' : 'start'}">${h.name}</text></g>`)
      .join('');
    return `<figure class="netmap" data-map>
  <div class="netmap__stage" data-map-stage>
    <svg class="netmap__svg" viewBox="${m.viewBox}" role="img" aria-labelledby="netmap-t netmap-d">
      <title id="netmap-t">Rede de atendimento da ${site.name} no Brasil</title>
      <desc id="netmap-d">Mapa do Brasil em pontos com rotas que partem da matriz em São Paulo e do escritório de Curitiba para capitais de todas as regiões.</desc>
      <path class="netmap__dots" d="${m.dots}"/>
      <g class="netmap__arcs">${arcs}</g>
      <g class="netmap__cities">${cities}</g>
      <g class="netmap__hubs">${hubs}</g>
    </svg>
  </div>
  <figcaption class="netmap__caption">
    <span class="live"><span class="live__dot" aria-hidden="true"></span>NOC 24/7 operando</span>
    <span class="netmap__clock">São Paulo <time data-clock>--:--</time></span>
  </figcaption>
</figure>`;
  },

  'x-ticker': () => {
    const words = ['Comunicações unificadas', 'Segurança cibernética', 'Conectividade', 'Telefonia em nuvem', 'Cloud', 'CFTV', 'Radiocomunicação', 'NOC 24/7'];
    const row = words.map((w) => `<span>${w}</span>`).join('');
    return `<div class="ticker" aria-hidden="true" data-ticker><div class="ticker__track">${row}${row}</div></div>`;
  },

  'x-solution-switch': async (_a, ctx) => {
    const ports = solutions
      .map(
        (s, i) => `<li><a class="switch__port${i === 0 ? ' is-active' : ''}" href="/${s.slug}/" data-port="${i}">
  <span class="switch__led" aria-hidden="true"></span>${icon(s.icon, 'switch__icon')}
  <span class="switch__name">${s.name}</span><span class="switch__short">${s.short}</span>${icon('arrow-up-right', 'switch__go')}
</a></li>`,
      )
      .join('');
    const panels = await Promise.all(
      solutions.map(
        async (s, i) => `<div class="switch__panel${i === 0 ? ' is-active' : ''}" data-panel="${i}" aria-hidden="true">
  ${await picture(s.hero[0], '', ctx, { sizes: '(min-width: 1000px) 520px, 1px', widths: [560, 760, 1040], cls: 'switch__img' })}
  <div class="switch__caption"><p class="switch__tag">${s.tagline}</p><p>${s.lead}</p></div>
</div>`,
      ),
    );
    return `<div class="switch" data-switch>
  <ul class="switch__ports" role="list">${ports}</ul>
  <div class="switch__screen" aria-hidden="true">${panels.join('')}</div>
</div>`;
  },

  'x-stats': (a) => {
    const items = stats
      .map((s) => {
        const v = s.dynamic ? years() : s.value;
        const shown = v.toLocaleString('pt-BR');
        return `<div class="stat" data-reveal><dt class="stat__label">${s.label.replace(/^anos/, s.dynamic ? 'anos' : 'anos')}</dt><dd class="stat__value"><span data-count="${v}" data-prefix="${s.prefix}">${s.prefix}${shown}</span></dd></div>`;
      })
      .join('');
    return `<dl class="stats${a.class ? ` ${a.class}` : ''}">${items}</dl>`;
  },

  'x-noc': () => {
    const rows = nocChecks
      .map(
        (c, i) => `<li class="noc__row" style="--i:${i}"><span class="noc__status" aria-hidden="true"></span><div class="noc__text"><h3>${c.title}</h3><p>${c.text}</p></div></li>`,
      )
      .join('');
    return `<div class="noc" data-noc>
  <div class="noc__bar"><span class="live"><span class="live__dot" aria-hidden="true"></span>Centro de Operações de Rede</span><span class="noc__clock">São Paulo <time data-clock>--:--:--</time></span></div>
  <ul class="noc__list">${rows}</ul>
</div>`;
  },

  'x-pillars': () =>
    `<ul class="pillars">${pillars.map((p) => `<li class="pillar" data-reveal>${icon(p.icon, 'pillar__icon')}<h3 class="pillar__title">${p.title}</h3><p>${p.text}</p></li>`).join('')}</ul>`,

  'x-reasons': () =>
    `<ol class="reasons">${reasons.map((r) => `<li class="reason" data-reveal><h3 class="reason__title">${r.title}</h3><p>${r.text}</p></li>`).join('')}</ol>`,

  'x-outcomes': () => `<ul class="outcomes">${outcomes.map((o) => `<li>${icon('check')}<span>${o}</span></li>`).join('')}</ul>`,

  'x-sectors': () =>
    `<ul class="sectors">${sectors.map((s) => `<li class="sector">${icon(s.icon, 'sector__icon')}<span>${s.name}</span></li>`).join('')}</ul>`,

  'x-clients': async (a, ctx) => {
    const imgs = await Promise.all(
      clients.map(async (c) => `<li class="logo-tile">${await picture(c.file, c.name, ctx, { sizes: '120px', widths: [168] })}</li>`),
    );
    if ('marquee' in a) {
      const half = Math.ceil(imgs.length / 2);
      const rowA = imgs.slice(0, half).join('');
      const rowB = imgs.slice(half).join('');
      return `<div class="marquee" data-marquee>
  <ul class="marquee__row" role="list">${rowA}</ul><ul class="marquee__row" aria-hidden="true">${rowA}</ul>
</div>
<div class="marquee marquee--reverse" data-marquee>
  <ul class="marquee__row" role="list">${rowB}</ul><ul class="marquee__row" aria-hidden="true">${rowB}</ul>
</div>`;
    }
    return `<ul class="logo-wall">${imgs.join('')}</ul>`;
  },

  'x-partners': async (_a, ctx) => {
    const imgs = await Promise.all(
      partners.map(async (p) => `<li class="logo-tile logo-tile--wide" data-reveal>${await picture(p.file, p.name, ctx, { sizes: '180px', widths: [300] })}</li>`),
    );
    return `<ul class="logo-wall logo-wall--partners">${imgs.join('')}</ul>`;
  },

  'x-cases': async (a, ctx) => {
    if ('teaser' in a) {
      const items = await Promise.all(
        cases.map(
          async (c) => `<li class="case-teaser" data-reveal>
  <div class="case-teaser__logo">${await picture(c.logo, c.client, ctx, { sizes: '64px', widths: [168] })}</div>
  <p class="case-teaser__value">${c.highlight.value}</p>
  <p class="case-teaser__label">${c.highlight.label}</p>
  <p class="case-teaser__client">${c.client} · ${c.place}</p>
  <a class="link-arrow" href="/cases-de-sucesso/#${c.id}">Ver o case ${icon('arrow-right')}<span class="sr-only"> de ${c.client}</span></a>
</li>`,
        ),
      );
      return `<ul class="case-teasers">${items.join('')}</ul>`;
    }
    const col = (cls: string, title: string, ic: string, list: string[]) =>
      `<section class="case__col case__col--${cls}"><h3 class="case__col-title">${icon(ic)}${title}</h3><ul>${list.map((l) => `<li>${l}</li>`).join('')}</ul></section>`;
    const items = await Promise.all(
      cases.map(
        async (c) => `<article class="case" id="${c.id}" data-reveal>
  <header class="case__head">
    <div class="case__logo">${await picture(c.logo, c.client, ctx, { sizes: '88px', widths: [168] })}</div>
    <div class="case__who"><h2 class="case__client">${c.client}</h2><p>${c.place}</p></div>
    <p class="case__highlight"><strong>${c.highlight.value}</strong><span>${c.highlight.label}</span></p>
  </header>
  <div class="case__flow">
    ${col('challenge', 'Desafios', 'triangle-alert', c.challenges)}
    ${col('solution', 'O que a ABX fez', 'wrench', c.solutions)}
    ${col('result', 'Resultados', 'circle-check', c.results)}
  </div>
</article>`,
      ),
    );
    return `<div class="cases">${items.join('')}</div>`;
  },

  'x-faq': (a, ctx) => faqHtml(a.src === 'general' ? generalFaq : [], ctx, a.title),

  'x-posts': async (a, ctx) => {
    const n = Number(a.limit ?? 3);
    let list = loadPosts();
    if (a.match) list = list.filter((p) => new RegExp(a.match).test(p.slug + ' ' + p.categorySlug));
    const cards = await Promise.all(list.slice(0, n).map((p) => postCard(p, ctx)));
    return `<div class="post-grid">${cards.join('')}</div>`;
  },

  'x-categories': () =>
    `<ul class="chips">${Object.entries(categoryInfo)
      .map(([slug, c]) => `<li><a class="chip" href="${categoryUrl(slug)}">${c.name}</a></li>`)
      .join('')}</ul>`,

  'x-offices': () =>
    `<div class="offices">${site.offices
      .map(
        (o) => `<article class="office" data-reveal>
  <h3 class="office__name">${o.name}</h3>
  <p class="office__addr">${icon('map-pin')}<span>${o.street}<br>${o.district}, ${o.city} – ${o.region}</span></p>
  <div class="office__map" data-map-facade data-src="${o.embed}" data-title="Mapa: ${o.name} da ${site.name}">
    <button type="button" class="office__map-btn">${icon('map')}<span>Carregar mapa</span></button>
  </div>
  <a class="link-arrow" href="${o.maps}" target="_blank" rel="noopener">Como chegar ${icon('arrow-up-right')}</a>
</article>`,
      )
      .join('')}</div>`,

  'x-contact-form': () => {
    const opts = solutions.map((s) => `<option>${s.name}</option>`).join('');
    return `<form class="form" action="/api/contato" method="post" data-form novalidate>
  <div class="form__grid">
    <div class="field"><label for="f-nome">Nome<span aria-hidden="true">*</span></label><input id="f-nome" name="nome" autocomplete="name" required maxlength="120"></div>
    <div class="field"><label for="f-empresa">Empresa</label><input id="f-empresa" name="empresa" autocomplete="organization" maxlength="120"></div>
    <div class="field"><label for="f-email">E-mail corporativo<span aria-hidden="true">*</span></label><input id="f-email" name="email" type="email" autocomplete="email" required maxlength="160"></div>
    <div class="field"><label for="f-tel">Telefone ou WhatsApp<span aria-hidden="true">*</span></label><input id="f-tel" name="telefone" type="tel" autocomplete="tel" inputmode="tel" required maxlength="20" placeholder="(11) 90000-0000"></div>
    <div class="field field--full"><label for="f-sol">Solução de interesse</label><select id="f-sol" name="solucao"><option value="">Ainda não sei / quero orientação</option>${opts}</select></div>
    <div class="field field--full"><label for="f-msg">Conte um pouco sobre a sua necessidade</label><textarea id="f-msg" name="mensagem" rows="4" maxlength="2000" placeholder="Ex.: 3 filiais, 120 ramais, queremos migrar o PABX para a nuvem."></textarea></div>
    <div class="field field--hp" aria-hidden="true"><label for="f-site">Não preencha</label><input id="f-site" name="website" tabindex="-1" autocomplete="off"></div>
    <div class="field field--full field--check"><input id="f-lgpd" name="consentimento" type="checkbox" value="sim" required><label for="f-lgpd">Autorizo a ${site.name} a usar estes dados para responder ao meu contato, conforme a <a href="/politica-de-privacidade/">Política de Privacidade</a>.</label></div>
  </div>
  <input type="hidden" name="origem" value="">
  <div class="form__foot">
    <button class="btn btn--signal btn--lg" type="submit">${icon('send')}<span>Enviar solicitação</span></button>
    <p class="form__alt">Prefere conversar agora? <a href="${waLink()}" target="_blank" rel="noopener">WhatsApp</a> ou <a href="tel:${site.phoneE164}">${site.phone}</a>.</p>
  </div>
  <p class="form__status" role="status" aria-live="polite" data-form-status></p>
</form>`;
  },
};

export const componentNames = Object.keys(components);

/** Expande todos os <x-*> (inclusive os gerados por outros componentes). */
export async function expandComponents($: CheerioAPI, ctx: Ctx) {
  const selector = componentNames.join(',');
  for (let pass = 0; pass < 6; pass++) {
    const els = $(selector).toArray();
    if (!els.length) break;
    for (const node of els) {
      const el = $(node) as Cheerio<any>;
      if (!el.parents('html').length) continue;
      const name = (node as unknown as { tagName: string }).tagName;
      const html = await components[name]({ ...(node as unknown as { attribs: Attrs }).attribs }, ctx, el.html() ?? '');
      el.replaceWith(html);
    }
  }
  const left = $('*')
    .toArray()
    .find((n) => (n as unknown as { tagName?: string }).tagName?.startsWith('x-'));
  if (left) throw new Error(`Componente desconhecido: <${(left as unknown as { tagName: string }).tagName}> em ${ctx.meta.path}`);
}
