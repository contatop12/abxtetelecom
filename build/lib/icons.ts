/**
 * Ícones: Lucide (traço) + marcas (preenchimento). Cada página recebe só o sprite dos ícones que usa.
 * Uso no HTML: <x-icon name="phone"></x-icon>  ou  icon('phone') nos templates.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { siWhatsapp, siInstagram } from 'simple-icons';
import { paths } from './paths.ts';

const lucideDir = join(paths.root, 'node_modules', 'lucide-static', 'icons');

const brand: Record<string, { body: string; fill: true }> = {
  whatsapp: { body: `<path d="${siWhatsapp.path}"/>`, fill: true },
  instagram: { body: `<path d="${siInstagram.path}"/>`, fill: true },
  linkedin: {
    body: '<path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/>',
    fill: true,
  },
};

const bodies = new Map<string, string>();

function symbolBody(name: string): { body: string; fill: boolean } {
  if (brand[name]) return brand[name];
  const file = join(lucideDir, `${name}.svg`);
  if (!existsSync(file)) throw new Error(`Ícone inexistente: ${name}`);
  if (!bodies.has(name)) {
    const svg = readFileSync(file, 'utf8');
    bodies.set(name, svg.replace(/<!--[\s\S]*?-->/g, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/\s+/g, ' ').trim());
  }
  return { body: bodies.get(name)!, fill: false };
}

export function icon(name: string, cls = '') {
  symbolBody(name); // valida o nome no build
  return `<svg class="icon${cls ? ` ${cls}` : ''}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
}

/** Extrai os nomes de ícones usados no HTML final e monta o sprite. */
export function sprite(html: string) {
  const names = [...new Set([...html.matchAll(/href="#i-([a-z0-9-]+)"/g)].map((m) => m[1]))];
  if (!names.length) return '';
  const symbols = names
    .map((n) => {
      const { body, fill } = symbolBody(n);
      return fill
        ? `<symbol id="i-${n}" viewBox="0 0 24 24" fill="currentColor">${body}</symbol>`
        : `<symbol id="i-${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${body}</symbol>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">${symbols}</svg>`;
}
