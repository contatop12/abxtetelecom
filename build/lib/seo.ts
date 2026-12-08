/**
 * <head> de cada página e dados estruturados (JSON-LD em um único @graph).
 */
import { site, partners } from './site.ts';

export type Crumb = { name: string; path: string };

export type PageMeta = {
  path: string;
  title: string;
  description: string;
  h1?: string;
  image?: string;
  imageAlt?: string;
  ogType?: 'website' | 'article';
  pageType?: string;
  noindex?: boolean;
  breadcrumbs?: Crumb[];
  published?: string;
  modified?: string;
  bodyClass?: string;
  schema?: Record<string, unknown>[];
  /** Preenchido durante a renderização */
  preload?: string[];
  faq?: { q: string; a: string }[];
};

export const esc = (s: string) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const abs = (p: string) => (p.startsWith('http') ? p : site.url + p);

export const ids = {
  org: `${site.url}/#organizacao`,
  website: `${site.url}/#website`,
  logo: `${site.url}/#logo`,
};

export function organization(logoUrl: string) {
  return {
    '@type': 'Organization',
    '@id': ids.org,
    name: site.name,
    legalName: site.legalName,
    alternateName: ['ABX', 'ABX Telecomunicações', 'ABX Soluções'],
    url: site.url + '/',
    description: site.description,
    foundingDate: String(site.foundingYear),
    email: site.email,
    telephone: site.phoneE164,
    logo: { '@type': 'ImageObject', '@id': ids.logo, url: abs(logoUrl), contentUrl: abs(logoUrl), caption: site.name },
    image: { '@id': ids.logo },
    sameAs: Object.values(site.social),
    areaServed: { '@type': 'Country', name: 'Brasil' },
    address: officeAddress(site.offices[0]),
    contactPoint: [
      { '@type': 'ContactPoint', contactType: 'sales', telephone: site.phoneE164, email: site.email, areaServed: 'BR', availableLanguage: 'Portuguese' },
      { '@type': 'ContactPoint', contactType: 'technical support', telephone: site.phoneE164, areaServed: 'BR', availableLanguage: 'Portuguese', hoursAvailable: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '00:00', closes: '23:59' } },
    ],
    department: site.offices.map((o) => ({
      '@type': 'ProfessionalService',
      '@id': `${site.url}/#${o.id}`,
      name: `${site.name} – ${o.name}`,
      address: officeAddress(o),
      telephone: site.phoneE164,
      email: site.email,
      hasMap: o.maps,
      parentOrganization: { '@id': ids.org },
    })),
    knowsAbout: [
      'Comunicação unificada', 'Telefonia em nuvem', 'PABX IP', 'VoIP', 'Session Border Controller', 'Microsoft Teams',
      'Segurança cibernética', 'Zero Trust (ZTNA)', 'NAC', 'Next Generation Firewall', 'SASE', 'EDR',
      'Wi-Fi 6', 'Switches de rede', 'Fibra óptica', 'SD-WAN', 'Cloud computing', 'CFTV', 'Radiocomunicação', 'NOC', 'SOC',
    ],
    brand: partners.slice(0, 8).map((p) => ({ '@type': 'Brand', name: p.name })),
  };
}

function officeAddress(o: (typeof site.offices)[number]) {
  return {
    '@type': 'PostalAddress',
    streetAddress: o.street,
    addressLocality: o.city,
    addressRegion: o.region,
    addressCountry: 'BR',
  };
}

export function website() {
  return { '@type': 'WebSite', '@id': ids.website, url: site.url + '/', name: site.name, description: site.description, inLanguage: site.lang, publisher: { '@id': ids.org } };
}

export function breadcrumbList(meta: PageMeta) {
  const crumbs = [{ name: 'Início', path: '/' }, ...(meta.breadcrumbs ?? [])];
  return {
    '@type': 'BreadcrumbList',
    '@id': `${abs(meta.path)}#breadcrumb`,
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.path) })),
  };
}

export function webpage(meta: PageMeta) {
  const node: Record<string, unknown> = {
    '@type': meta.pageType ?? 'WebPage',
    '@id': `${abs(meta.path)}#webpage`,
    url: abs(meta.path),
    name: meta.title,
    description: meta.description,
    inLanguage: site.lang,
    isPartOf: { '@id': ids.website },
    about: { '@id': ids.org },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.answer'] },
  };
  if (meta.image) node.primaryImageOfPage = { '@type': 'ImageObject', url: abs(meta.image), width: 1200, height: 630 };
  if (meta.path !== '/') node.breadcrumb = { '@id': `${abs(meta.path)}#breadcrumb` };
  if (meta.published) node.datePublished = meta.published;
  if (meta.modified) node.dateModified = meta.modified;
  return node;
}

export function faqPage(meta: PageMeta) {
  if (!meta.faq?.length) return null;
  return {
    '@type': 'FAQPage',
    '@id': `${abs(meta.path)}#faq`,
    isPartOf: { '@id': `${abs(meta.path)}#webpage` },
    mainEntity: meta.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function jsonLd(meta: PageMeta, logoUrl: string) {
  const graph: unknown[] = [organization(logoUrl), website(), webpage(meta)];
  if (meta.path !== '/') graph.push(breadcrumbList(meta));
  const faq = faqPage(meta);
  if (faq) graph.push(faq);
  if (meta.schema) graph.push(...meta.schema);
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
}

export type HeadAssets = { criticalCss: string; mainCss: string; mainJs: string; fonts: string[] };

export function head(meta: PageMeta, assets: HeadAssets, logoUrl: string) {
  const url = abs(meta.path);
  const image = abs(meta.image ?? '/og/og-home.jpg');
  const robots = meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const preloads = [
    ...assets.fonts.map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`),
    ...(meta.preload ?? []),
  ].join('');
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#0B1430">
<meta name="color-scheme" content="light">
<meta name="format-detection" content="telephone=no">
<meta property="og:locale" content="${site.locale}">
<meta property="og:type" content="${meta.ogType ?? 'website'}">
<meta property="og:site_name" content="${site.name}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(meta.imageAlt ?? meta.title)}">
${meta.published ? `<meta property="article:published_time" content="${meta.published}">` : ''}${meta.modified ? `<meta property="article:modified_time" content="${meta.modified}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(meta.title)}">
<meta name="twitter:description" content="${esc(meta.description)}">
<meta name="twitter:image" content="${image}">
<meta name="geo.region" content="BR-SP">
<meta name="geo.placename" content="São Paulo">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="alternate" type="application/rss+xml" title="Blog ABX Telecom" href="/feed.xml">
<link rel="alternate" type="text/plain" title="Resumo para IAs (llms.txt)" href="/llms.txt">
${preloads}
<style>${assets.criticalCss}</style>
<link rel="preload" href="${assets.mainCss}" as="style">
<link rel="stylesheet" href="${assets.mainCss}" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="${assets.mainCss}"></noscript>
<script type="module" src="${assets.mainJs}"></script>
<script type="speculationrules">{"prerender":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":["/api/*","/*.xml","/*.txt"]}},{"not":{"selector_matches":"[rel~=nofollow],[download]"}}]},"eagerness":"moderate"}]}</script>
${jsonLd(meta, logoUrl)}`;
}
