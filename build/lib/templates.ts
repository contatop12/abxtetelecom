/**
 * Templates em TypeScript para as páginas geradas a partir de dados:
 * soluções (content/solucoes.ts), posts (content/posts/*.json) e listas do blog.
 */
import { esc, abs, ids, type PageMeta } from './seo.ts';
import { icon } from './icons.ts';
import { faqHtml, postCard, postMedia, picture, type Ctx } from './components.ts';
import { solutions, type Solution } from '../../content/solucoes.ts';
import { site } from './site.ts';
import { categoryInfo, categoryUrl, formatDate, postUrl, readingTime, relatedPosts, postsMatching, type Post } from './posts.ts';

export type Built = { meta: PageMeta; body: string; ctxHtml?: (ctx: Ctx) => Promise<string> };

const quoteHref = (name: string) => `/contato/?solucao=${encodeURIComponent(name)}#cotacao`;

/* ============================================================ solução */

export async function solutionPage(s: Solution, ctx: Ctx): Promise<string> {
  const mosaic = (
    await Promise.all(
      s.hero.map((src, i) =>
        picture(src, i === 0 ? `${s.name}: ${s.tagline}` : '', ctx, {
          priority: i === 0,
          sizes: i === 0 ? '(min-width: 1000px) 34vw, 70vw' : '(min-width: 1000px) 17vw, 34vw',
          widths: i === 0 ? [420, 640, 860, 1100] : [280, 420, 560],
          pictureCls: `mosaic__item mosaic__item--${i + 1}`,
        }),
      ),
    )
  ).join('');

  let services: string;
  if (s.servicesFlow) {
    const steps = await Promise.all(
      s.services.map(
        async (sv, i) => `<li class="flow__step" data-reveal style="--i:${i}">
  <span class="flow__node" aria-hidden="true">${i + 1}</span>
  <div class="flow__card">
    ${await picture(sv.img, sv.name, ctx, { sizes: '(min-width: 1000px) 300px, 90vw', widths: [360, 560], cls: 'flow__img' })}
    <h3 class="flow__title"><span class="sr-only">Etapa ${i + 1}: </span>${sv.name}</h3>
    <p>${sv.text}</p>
  </div>
</li>`,
      ),
    );
    services = `<ol class="flow" data-flow>${steps.join('')}</ol>`;
  } else {
    const tabs = s.services
      .map(
        (sv, i) => `<button class="tabs__tab" role="tab" type="button" id="tab-${i}" aria-controls="painel-${i}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}><span class="tabs__led" aria-hidden="true"></span>${sv.name}</button>`,
      )
      .join('');
    const panels = await Promise.all(
      s.services.map(
        async (sv, i) => `<div class="tabs__panel" role="tabpanel" id="painel-${i}" aria-labelledby="tab-${i}" tabindex="0"${i ? ' hidden' : ''}>
  ${await picture(sv.img, sv.name, ctx, { sizes: '(min-width: 1000px) 440px, 90vw', widths: [440, 660, 880], cls: 'tabs__img' })}
  <div class="tabs__text">
    <h3 class="tabs__title">${sv.name}</h3>
    <p>${sv.text}</p>
    ${sv.points ? `<ul class="ticks">${sv.points.map((p) => `<li>${icon('check')}<span>${p}</span></li>`).join('')}</ul>` : ''}
  </div>
</div>`,
      ),
    );
    services = `<div class="tabs" data-tabs><div class="tabs__list" role="tablist" aria-label="${esc(s.servicesTitle)}">${tabs}</div><div class="tabs__panels">${panels.join('')}</div></div>`;
  }

  const how = `<ol class="how${s.howSequence ? ' how--seq' : ''}">${s.how
    .map((h, i) => `<li class="how__item" data-reveal style="--i:${i}">${s.howSequence ? `<span class="how__n" aria-hidden="true">${i + 1}</span>` : `<span class="how__line" aria-hidden="true"></span>`}<h3 class="how__title">${h.title}</h3><p>${h.text}</p></li>`)
    .join('')}</ol>`;

  const delivered = `<ul class="delivered">${s.delivered
    .map((d) => `<li class="delivered__item" data-reveal>${icon('package-check', 'delivered__icon')}<div><h3 class="delivered__title">${d.title}</h3><p>${d.text}</p></div></li>`)
    .join('')}</ul>`;

  const benefits = s.benefits.length
    ? `<section class="section section--paper" aria-labelledby="beneficios">
  <div class="wrap">
    <div class="section-head"><h2 class="section-title" id="beneficios">Benefícios de ${s.name.toLowerCase().startsWith('cftv') ? 'um sistema de CFTV' : s.name.toLowerCase()}</h2></div>
    <ul class="benefits">${s.benefits.map((b, i) => `<li class="benefit" data-reveal style="--i:${i % 4}"><h3 class="benefit__title">${b.title}</h3><p>${b.text}</p></li>`).join('')}</ul>
  </div>
</section>`
    : '';

  const posts = postsMatching(s.related, 3);
  const postsHtml = posts.length
    ? `<section class="section" aria-labelledby="leia-mais"><div class="wrap"><div class="section-head section-head--row"><h2 class="section-title" id="leia-mais">Leia no blog</h2><a class="link-arrow" href="/blog/">Todos os artigos ${icon('arrow-right')}</a></div><div class="post-grid">${(await Promise.all(posts.map((p) => postCard(p, ctx)))).join('')}</div></div></section>`
    : '';

  const others = solutions
    .filter((o) => o.slug !== s.slug)
    .map((o) => `<li><a class="other-sol" href="/${o.slug}/">${icon(o.icon)}<span>${o.name}</span></a></li>`)
    .join('');

  return `<section class="page-hero page-hero--solution">
  <div class="wrap page-hero__grid">
    <div class="page-hero__text">
      <x-breadcrumbs dark></x-breadcrumbs>
      <p class="page-hero__tag">${icon(s.icon)}${s.tagline}</p>
      <h1 class="page-hero__title">${s.h1}</h1>
      <p class="page-hero__lead">${s.lead}</p>
      <div class="page-hero__actions">
        <a class="btn btn--signal btn--lg" href="${quoteHref(s.name)}" data-track="cta_cotacao">Solicitar cotação ${icon('arrow-right')}</a>
        <a class="btn btn--ghost btn--lg" href="#servicos">Ver a solução</a>
      </div>
    </div>
    <div class="mosaic" data-mosaic>${mosaic}</div>
  </div>
</section>

<section class="section section--answer" aria-labelledby="definicao">
  <div class="wrap answer-wrap">
    <div class="answer" data-reveal>
      <h2 id="definicao">${s.definition.q}</h2>
      <p>${s.definition.a}</p>
    </div>
  </div>
</section>

<section class="section" id="servicos" aria-labelledby="servicos-t">
  <div class="wrap">
    <div class="section-head"><h2 class="section-title" id="servicos-t">${s.servicesTitle}</h2><p class="section-lead">${s.servicesIntro}</p></div>
    ${services}
  </div>
</section>

<section class="section section--dark" id="como-funciona" aria-labelledby="como-funciona-t">
  <div class="wrap">
    <div class="section-head"><h2 class="section-title" id="como-funciona-t">${s.howTitle}</h2></div>
    ${how}
  </div>
</section>

<section class="section" aria-labelledby="entrega">
  <div class="wrap delivered-wrap">
    <div class="section-head delivered-wrap__head">
      <h2 class="section-title" id="entrega">O que a ABX entrega</h2>
      <p class="section-lead">Projeto, implantação e suporte com o mesmo time, e o NOC 24/7 acompanhando depois da entrega.</p>
      <a class="btn btn--primary" href="${quoteHref(s.name)}" data-track="cta_cotacao">Falar com um especialista ${icon('arrow-right')}</a>
    </div>
    ${delivered}
  </div>
</section>

${benefits}

<section class="section" aria-labelledby="perguntas-frequentes">
  <div class="wrap wrap--narrow">${faqHtml(s.faq, ctx)}</div>
</section>

${postsHtml}

<section class="section section--tight section--paper" aria-labelledby="outras">
  <div class="wrap"><h2 class="section-title section-title--sm" id="outras">Outras soluções da ABX</h2><ul class="other-sols">${others}</ul></div>
</section>`;
}

export function solutionMeta(s: Solution, og: string): PageMeta {
  const path = `/${s.slug}/`;
  return {
    path,
    title: `${s.seoTitle} | ${site.name}`,
    description: s.description,
    h1: s.h1,
    image: og,
    imageAlt: s.h1,
    pageType: 'WebPage',
    breadcrumbs: [
      { name: 'Soluções', path: '/solucoes/' },
      { name: s.name, path },
    ],
    bodyClass: 'is-solution',
    schema: [
      {
        '@type': 'Service',
        '@id': `${abs(path)}#servico`,
        name: s.h1,
        serviceType: s.serviceType,
        description: s.description,
        url: abs(path),
        image: abs(og),
        provider: { '@id': ids.org },
        areaServed: { '@type': 'Country', name: 'Brasil' },
        availableChannel: { '@type': 'ServiceChannel', servicePhone: { '@type': 'ContactPoint', telephone: site.phoneE164 }, serviceUrl: abs('/contato/') },
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: s.servicesTitle,
          itemListElement: s.services.map((sv) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: sv.name, description: sv.text } })),
        },
      },
    ],
  };
}

/* ============================================================ post */

export async function postPage(p: Post, ctx: Ctx): Promise<string> {
  const cat = categoryInfo[p.categorySlug];
  const sol = solutions.find((s) => s.slug === cat?.solution) ?? solutions[0];
  const cover = p.image
    ? `<figure class="article__cover">${await picture(p.image, p.imageAlt, ctx, { priority: true, sizes: '(min-width: 1100px) 760px, 100vw', widths: [400, 600, 760, 1000, 1400] })}</figure>`
    : '';
  const related = await Promise.all(relatedPosts(p, 3).map((r) => postCard(r, ctx)));
  const mins = readingTime(p.words);
  return `<div class="read-progress" aria-hidden="true"><span data-progress></span></div>
<article class="article">
  <header class="article-hero${p.image ? '' : ' article-hero--plain'}">
    <div class="wrap wrap--article">
      <x-breadcrumbs dark></x-breadcrumbs>
      <a class="article-hero__cat" href="${categoryUrl(p.categorySlug)}">${esc(cat?.name ?? p.category)}</a>
      <h1 class="article-hero__title">${esc(p.title)}</h1>
      <p class="article-hero__meta"><span>${icon('calendar')}<time datetime="${p.date}">${formatDate(p.date)}</time></span><span>${icon('clock')}${mins} min de leitura</span><span>${icon('pen-line')}Equipe ${site.name}</span></p>
    </div>
  </header>
  <div class="wrap wrap--article article__body">
    ${cover}
    ${p.description ? `<p class="article__lead answer">${esc(p.description)}</p>` : ''}
    <div class="prose">${p.html}</div>
    <aside class="article__cta" aria-label="Solução relacionada">
      <span class="article__cta-icon">${icon(sol.icon)}</span>
      <div>
        <p class="article__cta-title">${sol.name} com a ${site.name}</p>
        <p>${sol.short}. Projeto, implantação e suporte 24/7 em todo o Brasil.</p>
      </div>
      <a class="btn btn--primary" href="/${sol.slug}/">Conhecer a solução ${icon('arrow-right')}</a>
    </aside>
  </div>
</article>
<section class="section section--paper" aria-labelledby="relacionados">
  <div class="wrap">
    <div class="section-head section-head--row"><h2 class="section-title" id="relacionados">Continue lendo</h2><a class="link-arrow" href="${categoryUrl(p.categorySlug)}">Mais sobre ${esc(cat?.name ?? p.category)} ${icon('arrow-right')}</a></div>
    <div class="post-grid">${related.join('')}</div>
  </div>
</section>`;
}

export function postMeta(p: Post, og: string): PageMeta {
  const path = postUrl(p);
  const cat = categoryInfo[p.categorySlug];
  const title = (p.seoTitle || p.title).length > 58 ? p.seoTitle || p.title : `${p.seoTitle || p.title} | ${site.name}`;
  return {
    path,
    title,
    description: p.description || p.title,
    h1: p.title,
    image: og,
    imageAlt: p.imageAlt,
    ogType: 'article',
    pageType: 'WebPage',
    published: p.date,
    modified: p.modified,
    breadcrumbs: [
      { name: 'Blog', path: '/blog/' },
      { name: cat?.name ?? p.category, path: categoryUrl(p.categorySlug) },
      { name: p.title, path },
    ],
    bodyClass: 'is-post',
    schema: [
      {
        '@type': 'BlogPosting',
        '@id': `${abs(path)}#artigo`,
        headline: p.title.slice(0, 110),
        description: p.description,
        datePublished: p.date,
        dateModified: p.modified,
        inLanguage: site.lang,
        mainEntityOfPage: { '@id': `${abs(path)}#webpage` },
        image: abs(og),
        articleSection: cat?.name ?? p.category,
        keywords: p.tags.length ? p.tags.join(', ') : undefined,
        wordCount: p.words,
        author: { '@id': ids.org },
        publisher: { '@id': ids.org },
      },
    ],
  };
}

/* ============================================================ listas (blog e categorias) */

export const PER_PAGE = 12;

export async function archivePage(
  opts: { title: string; intro: string; posts: Post[]; page: number; pages: number; base: string; activeCat?: string },
  ctx: Ctx,
): Promise<string> {
  const cards = await Promise.all(opts.posts.map((p, i) => (i === 0 && opts.page === 1 ? featuredCard(p, ctx) : postCard(p, ctx, 'h2'))));
  const chips = `<ul class="chips chips--dark" aria-label="Categorias"><li><a class="chip" href="/blog/"${!opts.activeCat ? ' aria-current="page"' : ''}>Todos</a></li>${Object.entries(categoryInfo)
    .map(([slug, c]) => `<li><a class="chip" href="${categoryUrl(slug)}"${opts.activeCat === slug ? ' aria-current="page"' : ''}>${c.name}</a></li>`)
    .join('')}</ul>`;
  const pageHref = (n: number) => (n === 1 ? opts.base : `${opts.base}pagina/${n}/`);
  const pager =
    opts.pages > 1
      ? `<nav class="pager" aria-label="Paginação">${opts.page > 1 ? `<a class="pager__nav" href="${pageHref(opts.page - 1)}" rel="prev">${icon('arrow-left')}<span>Anteriores</span></a>` : '<span></span>'}<ol class="pager__list">${Array.from({ length: opts.pages }, (_, i) => i + 1)
          .map((n) => `<li>${n === opts.page ? `<span aria-current="page">${n}</span>` : `<a href="${pageHref(n)}">${n}</a>`}</li>`)
          .join('')}</ol>${opts.page < opts.pages ? `<a class="pager__nav" href="${pageHref(opts.page + 1)}" rel="next"><span>Próximos</span>${icon('arrow-right')}</a>` : '<span></span>'}</nav>`
      : '';
  return `<section class="page-hero page-hero--compact">
  <div class="wrap">
    <x-breadcrumbs dark></x-breadcrumbs>
    <h1 class="page-hero__title">${opts.title}${opts.page > 1 ? `<span class="page-hero__page"> – página ${opts.page}</span>` : ''}</h1>
    <p class="page-hero__lead">${opts.intro}</p>
    ${chips}
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="post-grid post-grid--archive">${cards.join('')}</div>
    ${pager}
  </div>
</section>`;
}

async function featuredCard(p: Post, ctx: Ctx) {
  const img = p.image ? await picture(p.image, p.imageAlt, ctx, { priority: true, sizes: '(min-width: 1100px) 640px, 100vw', widths: [400, 640, 960, 1280], cls: 'post-card__img' }) : '';
  return `<article class="post-card post-card--featured">
  <a class="post-card__link" href="${postUrl(p)}">
    ${postMedia(p, img)}
    <div class="post-card__body">
      <p class="post-card__meta"><span class="post-card__cat">${esc(categoryInfo[p.categorySlug]?.name ?? p.category)}</span><time datetime="${p.date}">${formatDate(p.date)}</time></p>
      <h2 class="post-card__title">${esc(p.title)}</h2>
      <p class="post-card__excerpt">${esc(p.description)}</p>
    </div>
  </a>
</article>`;
}

export function archiveSchema(path: string, name: string, posts: Post[]) {
  return [
    {
      '@type': 'ItemList',
      '@id': `${abs(path)}#lista`,
      name,
      numberOfItems: posts.length,
      itemListElement: posts.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(postUrl(p)), name: p.title })),
    },
  ];
}
