/** Componentes interativos: seletor de soluções, abas, mapa sob demanda, eventos de clique. */
import { $, $$, track } from './util.ts';

/* ---------- seletor de soluções: passar o mouse ou focar uma "porta" troca a tela */
export function initSwitch() {
  $$('[data-switch]').forEach((sw) => {
    const ports = $$<HTMLAnchorElement>('[data-port]', sw);
    const panels = $$('[data-panel]', sw);
    const activate = (i: string) => {
      ports.forEach((p) => p.classList.toggle('is-active', p.dataset.port === i));
      panels.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === i));
    };
    ports.forEach((p) => {
      p.addEventListener('pointerenter', () => activate(p.dataset.port!));
      p.addEventListener('focus', () => activate(p.dataset.port!));
    });
  });
}

/* ---------- abas acessíveis (setas, Home e End) */
export function initTabs() {
  $$('[data-tabs]').forEach((root) => {
    const tabs = $$<HTMLButtonElement>('[role="tab"]', root);
    const select = (tab: HTMLButtonElement, focus = true) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls')!);
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab, false));
      tab.addEventListener('keydown', (e) => {
        const horizontal = getComputedStyle(tab.parentElement!).flexDirection === 'row';
        const prev = horizontal ? 'ArrowLeft' : 'ArrowUp';
        const next = horizontal ? 'ArrowRight' : 'ArrowDown';
        let to = -1;
        if (e.key === next) to = (i + 1) % tabs.length;
        else if (e.key === prev) to = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') to = 0;
        else if (e.key === 'End') to = tabs.length - 1;
        if (to < 0) return;
        e.preventDefault();
        select(tabs[to]);
      });
    });
  });
}

/* ---------- mapas do Google só carregam quando a pessoa pede */
export function initMapFacades() {
  $$('[data-map-facade]').forEach((box) => {
    const btn = $('button', box);
    btn?.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src = box.dataset.src!;
      iframe.title = box.dataset.title ?? 'Mapa';
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      iframe.allowFullscreen = true;
      box.replaceChildren(iframe);
    }, { once: true });
  });
}

/* ---------- eventos de clique para o GTM (data-track="nome") */
export function initTracking() {
  document.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-track], a[href^="tel:"], a[href^="mailto:"], a[href*="wa.me/"]');
    if (!el) return;
    const href = el.getAttribute('href') ?? '';
    const name = el.dataset.track ?? (href.startsWith('tel:') ? 'telefone' : href.startsWith('mailto:') ? 'email' : 'whatsapp');
    track('abx_click', { abx_action: name, abx_label: (el.textContent ?? '').trim().slice(0, 80), abx_href: href, abx_page: location.pathname });
  });
}
