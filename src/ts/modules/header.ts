/** Cabeçalho: esconde ao descer, volta ao subir; mega menu de soluções; menu mobile. */
import { $, $$ } from './util.ts';

export function initHeader() {
  const header = $('[data-header]');
  if (!header) return;
  const nav = $('[data-nav]');
  const toggle = $<HTMLButtonElement>('[data-menu-toggle]');
  const megaBtn = $<HTMLButtonElement>('[data-mega-toggle]');
  const megaItem = megaBtn?.closest<HTMLElement>('.nav__item--mega');

  /* ---------- esconder/mostrar ao rolar */
  let lastY = scrollY;
  let ticking = false;
  const supportsTimeline = CSS.supports('animation-timeline', 'scroll()');
  const onScroll = () => {
    const y = scrollY;
    const menuOpen = nav?.classList.contains('is-open') || megaItem?.classList.contains('is-open');
    if (!menuOpen) header.classList.toggle('is-hidden', y > 320 && y > lastY + 4);
    if (y < lastY - 4 || y < 320) header.classList.remove('is-hidden');
    if (!supportsTimeline) {
      const max = document.documentElement.scrollHeight - innerHeight;
      header.style.setProperty('--scroll', String(max > 0 ? Math.min(y / max, 1) : 0));
    }
    lastY = y;
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  // Quem navega pelo teclado sempre encontra o cabeçalho
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));

  /* ---------- mega menu */
  const setMega = (open: boolean) => {
    if (!megaBtn || !megaItem) return;
    megaBtn.setAttribute('aria-expanded', String(open));
    megaItem.classList.toggle('is-open', open);
  };
  megaBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    setMega(megaBtn.getAttribute('aria-expanded') !== 'true');
  });
  document.addEventListener('click', (e) => {
    if (megaItem?.classList.contains('is-open') && !megaItem.contains(e.target as Node)) setMega(false);
  });

  /* ---------- menu mobile */
  const setMenu = (open: boolean) => {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    if (open) header.classList.remove('is-hidden');
    else setMega(false);
  };
  toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav ?? undefined).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  matchMedia('(min-width: 1024px)').addEventListener('change', () => setMenu(false));

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (megaItem?.classList.contains('is-open')) {
      setMega(false);
      megaBtn?.focus();
    } else if (nav?.classList.contains('is-open')) {
      setMenu(false);
      toggle?.focus();
    }
  });
}
