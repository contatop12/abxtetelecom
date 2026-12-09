/**
 * ABX Soluções — script do site (ESM, carregado com defer).
 * Cada módulo verifica se o elemento existe na página; nada aqui bloqueia a renderização.
 */
import { initHeader } from './modules/header.ts';
import { initReveal, initCounters, initNoc, initClocks, initMap, initMagnetic, initProgress } from './modules/motion.ts';
import { initSwitch, initTabs, initMapFacades, initTracking } from './modules/widgets.ts';
import { initForms } from './modules/form.ts';
import { initConsent } from './modules/consent.ts';
import { captureAttribution } from './modules/attribution.ts';

const steps = [captureAttribution, initConsent, initHeader, initReveal, initClocks, initMap, initNoc, initCounters, initSwitch, initTabs, initForms, initMapFacades, initMagnetic, initProgress, initTracking];

for (const step of steps) {
  try {
    step();
  } catch (err) {
    console.error(`[abx] ${step.name}`, err);
  }
}
