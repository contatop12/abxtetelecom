/**
 * Consentimento de cookies (LGPD) + Google Tag Manager.
 * O GTM só é carregado no domínio de produção e depois que a pessoa aceita.
 * Consent Mode v2 é informado antes do carregamento.
 */
import { $ } from './util.ts';

const KEY = 'abx-consent';
type Choice = 'yes' | 'no';

function read(): Choice | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'yes' || v === 'no' ? v : null;
  } catch {
    return null;
  }
}
function save(v: Choice) {
  try {
    localStorage.setItem(KEY, v);
  } catch {}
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

function apply(v: Choice) {
  const state = v === 'yes' ? 'granted' : 'denied';
  gtag('consent', 'update', { analytics_storage: state, ad_storage: state, ad_user_data: state, ad_personalization: state });
  if (v === 'yes') loadGtm();
}

export function initConsent() {
  gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500 });
  const banner = $('[data-consent]');
  const choice = read();
  const show = () => {
    if (banner) banner.hidden = false;
  };
  if (choice) apply(choice);
  else setTimeout(show, 1200);

  banner?.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest<HTMLElement>('[data-consent-choice]');
    if (!btn) return;
    const v = btn.dataset.consentChoice as Choice;
    save(v);
    apply(v);
    banner.hidden = true;
  });
  document.addEventListener('click', (e) => {
    if ((e.target as Element).closest('[data-consent-open]')) {
      show();
      $<HTMLButtonElement>('[data-consent-choice="yes"]', banner ?? undefined)?.focus();
    }
  });
}
