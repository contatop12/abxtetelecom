/**
 * Cabeçalho, rodapé e peças fixas de todas as páginas.
 */
import { site, mainNav, legalNav, waLink } from './site.ts';
import { solutions } from '../../content/solucoes.ts';
import { icon } from './icons.ts';

const solutionHref = (slug: string) => `/${slug}/`;

export function header(path: string) {
  const current = (href: string) => (path === href || (href !== '/' && path.startsWith(href)) ? ' aria-current="page"' : '');
  const solActive = solutions.some((s) => path === solutionHref(s.slug)) || path === '/solucoes/';
  const mega = solutions
    .map(
      (s) => `<li><a class="mega__link" href="${solutionHref(s.slug)}"${current(solutionHref(s.slug))}>${icon(s.icon, 'mega__icon')}<span class="mega__name">${s.name}</span><span class="mega__desc">${s.short}</span></a></li>`,
    )
    .join('');
  const items = mainNav
    .map((n) => {
      if (n.href === '/solucoes/') {
        return `<li class="nav__item nav__item--mega">
  <a class="nav__link" href="/solucoes/"${solActive ? ' aria-current="page"' : ''}>Soluções</a>
  <button class="nav__expand" type="button" aria-expanded="false" aria-controls="mega" data-mega-toggle><span class="sr-only">Abrir a lista de soluções</span>${icon('chevron-down')}</button>
  <div class="mega" id="mega" data-mega>
    <div class="mega__inner">
      <div class="mega__intro">
        <p class="mega__title">Soluções de telecom e TI</p>
        <p>Projeto, implantação e suporte 24/7 com um único parceiro.</p>
        <a class="link-arrow" href="/solucoes/">Ver todas as soluções ${icon('arrow-right')}</a>
      </div>
      <ul class="mega__grid">${mega}</ul>
    </div>
  </div>
</li>`;
      }
      return `<li class="nav__item"><a class="nav__link" href="${n.href}"${current(n.href)}>${n.label}</a></li>`;
    })
    .join('');

  return `<header class="site-header" data-header>
  <div class="site-header__inner wrap">
    <a class="brand" href="/" aria-label="${site.name}, página inicial"><x-logo variant="white" class="brand__logo" priority></x-logo></a>
    <nav class="nav" aria-label="Principal" id="menu" data-nav>
      <ul class="nav__list">${items}</ul>
      <div class="nav__extra">
        <a class="nav__phone" href="tel:${site.phoneE164}">${icon('phone')}<span>${site.phone}</span></a>
        <a class="btn btn--signal" href="/contato/#cotacao" data-track="cta_cotacao">Solicitar cotação</a>
      </div>
    </nav>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="menu" data-menu-toggle>
      <span class="menu-toggle__bars" aria-hidden="true"></span><span class="sr-only">Menu</span>
    </button>
  </div>
</header>`;
}

export function footer() {
  const year = new Date().getFullYear();
  const sol = solutions.map((s) => `<li><a href="${solutionHref(s.slug)}">${s.name}</a></li>`).join('');
  const company = [
    { label: 'Sobre nós', href: '/sobre-nos/' },
    { label: 'Cases de sucesso', href: '/cases-de-sucesso/' },
    { label: 'Parceiros', href: '/parceiros/' },
    { label: 'Blog', href: '/blog/' },
    { label: 'Contato', href: '/contato/' },
  ]
    .map((l) => `<li><a href="${l.href}">${l.label}</a></li>`)
    .join('');
  const offices = site.offices
    .map(
      (o) => `<li><a href="${o.maps}" target="_blank" rel="noopener">${icon('map-pin')}<span><strong>${o.name}</strong>${o.street}<br>${o.district}, ${o.city} – ${o.region}</span></a></li>`,
    )
    .join('');
  return `<footer class="site-footer">
  <section class="cta-band" aria-labelledby="cta-band-title">
    <div class="wrap cta-band__inner">
      <div class="cta-band__text" data-reveal>
        <h2 class="cta-band__title" id="cta-band-title">Vamos colocar a sua operação na nossa rede?</h2>
        <p>Conte o que precisa. Um especialista da ABX responde com um diagnóstico e uma proposta sob medida.</p>
      </div>
      <div class="cta-band__actions" data-reveal>
        <a class="btn btn--signal btn--lg" href="/contato/#cotacao" data-track="cta_cotacao">Solicitar cotação ${icon('arrow-right')}</a>
        <a class="btn btn--ghost btn--lg" href="${waLink()}" target="_blank" rel="noopener" data-track="whatsapp">${icon('whatsapp')} WhatsApp</a>
      </div>
    </div>
    <div class="cta-band__fiber" aria-hidden="true"></div>
  </section>
  <div class="wrap site-footer__grid">
    <div class="site-footer__brand">
      <a class="brand" href="/" aria-label="${site.name}, página inicial"><x-logo variant="white" class="brand__logo"></x-logo></a>
      <p>Integradora de telecom e TI desde ${site.foundingYear}. Comunicações unificadas, conectividade e segurança cibernética com NOC 24/7, em todo o Brasil.</p>
      <ul class="social" aria-label="Redes sociais">
        <li><a href="${site.social.linkedin}" target="_blank" rel="noopener" aria-label="LinkedIn da ABX Telecom">${icon('linkedin')}</a></li>
        <li><a href="${site.social.instagram}" target="_blank" rel="noopener" aria-label="Instagram da ABX Telecom">${icon('instagram')}</a></li>
        <li><a href="${waLink()}" target="_blank" rel="noopener" aria-label="WhatsApp da ABX Telecom">${icon('whatsapp')}</a></li>
      </ul>
    </div>
    <nav class="site-footer__col" aria-labelledby="ft-sol"><h2 class="site-footer__title" id="ft-sol">Soluções</h2><ul>${sol}</ul></nav>
    <nav class="site-footer__col" aria-labelledby="ft-emp"><h2 class="site-footer__title" id="ft-emp">Empresa</h2><ul>${company}</ul></nav>
    <div class="site-footer__col site-footer__contact">
      <h2 class="site-footer__title">Contato</h2>
      <ul>
        <li><a href="tel:${site.phoneE164}">${icon('phone')}<span>${site.phone}</span></a></li>
        <li><a href="mailto:${site.email}">${icon('mail')}<span>${site.email}</span></a></li>
        ${offices}
      </ul>
    </div>
  </div>
  <div class="site-footer__bottom">
    <div class="wrap site-footer__bottom-inner">
      <p>© ${year} ${site.legalName}. Todos os direitos reservados.</p>
      <ul class="site-footer__legal">${legalNav.map((l) => `<li><a href="${l.href}">${l.label}</a></li>`).join('')}<li><button type="button" class="linklike" data-consent-open>Preferências de cookies</button></li></ul>
      <p class="credit">Desenvolvido por <a href="https://p12digital.com.br/" target="_blank" rel="noopener">P12 Digital</a></p>
    </div>
  </div>
</footer>
<a class="wa-float" href="${waLink()}" target="_blank" rel="noopener" aria-label="Falar com a ABX Telecom no WhatsApp" data-track="whatsapp_flutuante">${icon('whatsapp')}</a>
<div class="consent" role="region" aria-label="Aviso de cookies" data-consent hidden>
  <p>Usamos cookies para medir a audiência e melhorar o site. Veja a <a href="/politica-de-privacidade/">Política de Privacidade</a>.</p>
  <div class="consent__actions">
    <button type="button" class="btn btn--small btn--line" data-consent-choice="no">Recusar</button>
    <button type="button" class="btn btn--small btn--signal" data-consent-choice="yes">Aceitar</button>
  </div>
</div>`;
}
