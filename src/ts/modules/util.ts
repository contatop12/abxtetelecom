export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll<T>(sel));

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Observa elementos e chama `cb` na primeira vez que cada um entra na tela. */
export function onceVisible(els: Element[], cb: (el: Element) => void, options: IntersectionObserverInit = { rootMargin: '0px 0px -10% 0px' }) {
  if (!els.length) return;
  if (!('IntersectionObserver' in window)) return els.forEach(cb);
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        io.unobserve(e.target);
        cb(e.target);
      }
    }
  }, options);
  els.forEach((el) => io.observe(el));
}

export const CONSENT_KEY = 'abx-consent';
export type ConsentChoice = 'yes' | 'no';

/** Escolha de cookies guardada (null = ainda não respondeu; expira em 12 meses). */
export function consentChoice(): ConsentChoice | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (raw) {
      const o = JSON.parse(raw) as { v?: string; ts?: number };
      if ((o.v === 'yes' || o.v === 'no') && typeof o.ts === 'number' && Date.now() - o.ts < 365 * 864e5) return o.v;
    }
  } catch {}
  const m = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_KEY}=(yes|no)`));
  return m ? (m[1] as ConsentChoice) : null;
}

export function track(event: string, data: Record<string, unknown> = {}) {
  if (consentChoice() === 'no') return;
  (window.dataLayer ??= []).push({ event, ...data });
}
