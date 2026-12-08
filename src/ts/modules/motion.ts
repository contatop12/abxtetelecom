/** Animações de rolagem e interação: revelação, contadores, NOC, mapa, relógio, botões magnéticos, progresso de leitura. */
import { $, $$, onceVisible, reducedMotion, finePointer } from './util.ts';

/* ---------- revelação (fallback para navegadores sem animation-timeline: view()) */
export function initReveal() {
  if (CSS.supports('animation-timeline', 'view()') || reducedMotion()) return;
  const els = $$('[data-reveal]');
  // Marca como visível o que já está na tela antes de esconder o resto: nada pisca
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in');
  }
  document.documentElement.classList.add('js-reveal');
  onceVisible(els.filter((el) => !el.classList.contains('is-in')), (el) => el.classList.add('is-in'), { rootMargin: '0px 0px -8% 0px' });
}

/* ---------- contadores */
export function initCounters() {
  const fmt = new Intl.NumberFormat('pt-BR');
  onceVisible($$('[data-count]'), (el) => {
    const target = Number((el as HTMLElement).dataset.count);
    const prefix = (el as HTMLElement).dataset.prefix ?? '';
    if (!target || reducedMotion()) return;
    const dur = 1600;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = prefix + fmt.format(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: 0.6 });
}

/* ---------- NOC: as verificações "acendem" uma a uma quando o painel entra na tela */
export function initNoc() {
  const noc = $('[data-noc]');
  if (!noc || reducedMotion()) return;
  const r = noc.getBoundingClientRect();
  if (r.top < innerHeight * 0.8) return;
  noc.classList.add('is-armed');
  onceVisible([noc], () => {
    noc.classList.add('is-live');
    setTimeout(() => noc.classList.remove('is-armed'), 3000);
  }, { threshold: 0.35 });
}

/* ---------- relógio de São Paulo */
export function initClocks() {
  const clocks = $$('[data-clock]');
  if (!clocks.length) return;
  const short = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
  const long = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const withSeconds = clocks.map((c) => (c.textContent ?? '').length > 5);
  const tick = () => {
    const now = new Date();
    const iso = now.toISOString();
    clocks.forEach((c, i) => {
      c.textContent = (withSeconds[i] ? long : short).format(now);
      c.setAttribute('datetime', iso);
    });
  };
  tick();
  setInterval(() => {
    if (!document.hidden) tick();
  }, 1000);
}

/* ---------- mapa da rede: inclinação 3D seguindo o cursor, brilho e nomes das cidades */
export function initMap() {
  const map = $('[data-map]');
  if (!map) return;
  const stage = $('[data-map-stage]', map);
  const hero = map.closest<HTMLElement>('.hero');
  const glow = hero ? $('.hero__glow', hero) : null;

  if (stage && hero && finePointer() && !reducedMotion()) {
    let raf = 0;
    hero.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        stage.style.setProperty('--ry', `${(-4 + x * 10).toFixed(2)}deg`);
        stage.style.setProperty('--rx', `${(9 - y * 8).toFixed(2)}deg`);
        glow?.style.setProperty('--gx', `${e.clientX - r.left}px`);
        glow?.style.setProperty('--gy', `${e.clientY - r.top}px`);
      });
    });
    hero.addEventListener('pointerleave', () => {
      stage.style.removeProperty('--ry');
      stage.style.removeProperty('--rx');
    });
  }

  // Os nomes das cidades aparecem em sequência enquanto o mapa estiver visível
  const cities = $$('.netmap__city', map);
  if (!cities.length || reducedMotion()) return;
  let i = 0;
  let timer = 0;
  let visible = false;
  const next = () => {
    cities.forEach((c) => c.classList.remove('is-label'));
    cities[i % cities.length].classList.add('is-label');
    cities[(i + 5) % cities.length].classList.add('is-label');
    i++;
  };
  const run = () => {
    clearInterval(timer);
    if (visible && !document.hidden) {
      next();
      timer = window.setInterval(next, 2200);
    }
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    run();
  }).observe(map);
  document.addEventListener('visibilitychange', run);
}

/* ---------- botões magnéticos (só mouse) */
export function initMagnetic() {
  if (!finePointer() || reducedMotion()) return;
  $$('.btn--lg').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--mx', `${((e.clientX - r.left) / r.width - 0.5) * 8}px`);
      btn.style.setProperty('--my', `${((e.clientY - r.top) / r.height - 0.5) * 6}px`);
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.removeProperty('--mx');
      btn.style.removeProperty('--my');
    });
  });
}

/* ---------- barra de progresso de leitura (fallback sem scroll-timeline) */
export function initProgress() {
  const bar = $('[data-progress]');
  if (!bar || CSS.supports('animation-timeline', 'scroll()')) return;
  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--p', String(max > 0 ? Math.min(scrollY / max, 1) : 0));
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}
