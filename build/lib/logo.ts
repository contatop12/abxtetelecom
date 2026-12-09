/**
 * Logo oficial da ABX Soluções em vetor (traçada do PNG do site oficial: ver tools/logo/trace-logo.py).
 * Todas as variações saem do mesmo SVG, sem redesenho:
 * - colorida (fundos claros: cabeçalho);
 * - negativa, com "abx" e "SOLUÇÕES" em branco e o detalhe ciano mantido (fundos escuros: rodapé, imagem OG);
 * - favicon com a marca "abx" (igual ao favicon do site oficial);
 * - PNG para o schema Organization.logo.
 */
import sharp from 'sharp';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { paths } from './paths.ts';

export const BRAND = { navy: '#2b296e', cyan: '#00aeef' } as const;

export type LogoFile = { url: string; width: number; height: number };
export type Logos = { color: LogoFile; negative: LogoFile; negativeSvg: string; schemaPng: string; favicon: string };

const hashOf = (s: string | Buffer) => createHash('sha1').update(s).digest('hex').slice(0, 8);

const viewBox = (svg: string) => {
  const m = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  if (!m) throw new Error('SVG da logo sem viewBox "0 0 w h"');
  return { width: Math.round(+m[1]), height: Math.round(+m[2]) };
};

/** Troca a cor do "abx"/"SOLUÇÕES" e mantém o ciano. */
const recolor = (svg: string, ink: string) => svg.replaceAll(`fill="${BRAND.navy}"`, `fill="${ink}"`);

async function emit(name: string, svg: string): Promise<LogoFile> {
  const file = `${name}.${hashOf(svg)}.svg`;
  await mkdir(paths.distImg, { recursive: true });
  await writeFile(join(paths.distImg, file), svg);
  return { url: `/img/${file}`, ...viewBox(svg) };
}

/** Favicon quadrado com a marca centralizada; no tema escuro do navegador o azul-marinho vira branco. */
function faviconSvg(mark: string) {
  const { width: w, height: h } = viewBox(mark);
  const side = Math.round(w * 1.1);
  const x = Math.round((side - w) / 2);
  const y = Math.round((side - h) / 2);
  const inner = mark.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(`fill="${BRAND.navy}"`, `class="ink" fill="${BRAND.navy}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-x} ${-y} ${side} ${side}"><style>@media (prefers-color-scheme:dark){.ink{fill:#fff}}</style>${inner}</svg>`;
}

let built: Promise<Logos> | undefined;

export function logos(): Promise<Logos> {
  return (built ??= (async () => {
    const full = await readFile(join(paths.img, 'logos/abx-solucoes.svg'), 'utf8');
    const mark = await readFile(join(paths.img, 'logos/abx-marca.svg'), 'utf8');
    const negativeSvg = recolor(full, '#fff');
    const [color, negative] = await Promise.all([emit('abx-solucoes', full), emit('abx-solucoes-negativo', negativeSvg)]);
    const png = await sharp(Buffer.from(full)).resize({ width: 600 }).png({ compressionLevel: 9 }).toBuffer();
    const pngFile = `abx-solucoes.${hashOf(png)}-600.png`;
    await writeFile(join(paths.distImg, pngFile), png);
    return { color, negative, negativeSvg, schemaPng: `/img/${pngFile}`, favicon: faviconSvg(mark) };
  })());
}
