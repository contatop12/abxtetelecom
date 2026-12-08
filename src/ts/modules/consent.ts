/**
 * Aviso de cookies (LGPD) + Google Tag Manager.
 * O GTM carrega desde a primeira visita (só no domínio de produção), com o Consent Mode em "granted".
 * Quem já recusou ("Não quero") tem o padrão "denied" e o GTM nem é carregado.
 * Escolha guardada por 12 meses em localStorage + cookie próprio.
 */
import { $, consentChoice, CONSENT_KEY, type ConsentChoice } from './util.ts';

const MAX_AGE = 60 * 60 * 24 * 365;
const TRACKING_COOKIES = /^(_ga.*|_gid|_gat.*|_gcl_.*|_fbp|_fbc|_clck|_clsk)$/;

function save(v: ConsentChoice) {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ v, ts: Date.now() }));
  } catch {}
  document.cookie = `${CONSENT_KEY}=${v}; max-age=${MAX_AGE}; path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
}

function gtag(..._args: unknown[]) {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}

let gtmLoaded = false;
function loadGtm() {
  const host = location.hostname.replace(/^www\./, '');
  if (gtmLoaded || host !== __PROD_HOST__ || !__GTM_ID__) return;
  gtmLoaded = true;
  window.dataLayer ??= [];
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${__GTM_ID__}`;
  document.head.append(s);
}

/** Apaga cookies de rastreamento no host atual e nos domínios pai. */
function deleteTrackingCookies() {
  const parts = location.hostname.split('.');
  const domains = ['']; // sem atributo domain = host atual
  for (let i = 0; i < parts.length - 1; i++) domains.push(`; domain=.${parts.slice(i).join('.')}`, `; domain=${parts.slice(i).join('.')}`);
  for (const pair of document.cookie.split(';')) {
    const name = pair.split('=')[0].trim();
    if (!TRACKING_COOKIES.test(name)) continue;
    for (const d of domains) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
  }
}

function revoke() {
  gtag('consent', 'update', { ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  const w = window as unknown as { fbq?: (...a: unknown[]) => void; clarity?: (...a: unknown[]) => void };
  if (typeof w.fbq === 'function') w.fbq('consent', 'revoke');
  if (typeof w.clarity === 'function') w.clarity('consent', false);
  deleteTrackingCookies();
}

export function initConsent() {
  const choice = consentChoice();
  const state = choice === 'no' ? 'denied' : 'granted';
  gtag('consent', 'default', { analytics_storage: state, ad_storage: state, ad_user_data: state, ad_personalization: state });
  if (choice === 'no') {
    deleteTrackingCookies();
  } else {
    loadGtm();
  }

  const banner = $('[data-consent]');
  if (!banner) return;
  if (!choice) setTimeout(() => (banner.hidden = false), 800);

  banner.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest<HTMLElement>('[data-consent-choice]');
    if (!btn) return;
    const v = btn.dataset.consentChoice as ConsentChoice;
    save(v);
    if (v === 'no') revoke();
    banner.hidden = true;
  });
}
