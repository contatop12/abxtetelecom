/**
 * Mapa do Brasil em pontos (SVG gerado no build, sem JS para desenhar).
 * Contorno: build/data/brazil.geo.json (Natural Earth, domínio público, via johan/world.geo.json).
 * Cada ponto é um traço de comprimento zero com ponta redonda: um único <path> leve.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { paths } from './paths.ts';

type Pt = [number, number];

const geo = JSON.parse(readFileSync(join(paths.data, 'brazil.geo.json'), 'utf8'));
const ring: Pt[] = geo.features[0].geometry.coordinates[0];

const BOUNDS = { minLng: -74.2, maxLng: -34.6, minLat: -33.9, maxLat: 5.4 };
const K = Math.cos((-14 * Math.PI) / 180);
const W = 600;
const scale = W / ((BOUNDS.maxLng - BOUNDS.minLng) * K);
export const H = Math.round((BOUNDS.maxLat - BOUNDS.minLat) * scale);
export const VIEWBOX = `0 0 ${W} ${H}`;

export const project = (lat: number, lng: number): Pt => [
  +((lng - BOUNDS.minLng) * K * scale).toFixed(1),
  +((BOUNDS.maxLat - lat) * scale).toFixed(1),
];

function inside([x, y]: Pt, poly: Pt[]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

export const hubs = [
  { name: 'São Paulo', lat: -23.55, lng: -46.63 },
  { name: 'Curitiba', lat: -25.43, lng: -49.27 },
];

const cities = [
  { name: 'Rio de Janeiro', lat: -22.91, lng: -43.17, from: 0 },
  { name: 'Belo Horizonte', lat: -19.92, lng: -43.94, from: 0 },
  { name: 'Brasília', lat: -15.79, lng: -47.88, from: 0 },
  { name: 'Salvador', lat: -12.97, lng: -38.5, from: 0 },
  { name: 'Recife', lat: -8.05, lng: -34.88, from: 0 },
  { name: 'Fortaleza', lat: -3.73, lng: -38.52, from: 0 },
  { name: 'Manaus', lat: -3.12, lng: -60.02, from: 0 },
  { name: 'Belém', lat: -1.46, lng: -48.49, from: 0 },
  { name: 'Goiânia', lat: -16.68, lng: -49.25, from: 0 },
  { name: 'Cuiabá', lat: -15.6, lng: -56.1, from: 0 },
  { name: 'Vitória', lat: -20.32, lng: -40.34, from: 0 },
  { name: 'São Luís', lat: -2.53, lng: -44.3, from: 0 },
  { name: 'Porto Velho', lat: -8.76, lng: -63.9, from: 0 },
  { name: 'Porto Alegre', lat: -30.03, lng: -51.23, from: 1 },
  { name: 'Florianópolis', lat: -27.59, lng: -48.55, from: 1 },
  { name: 'Campo Grande', lat: -20.47, lng: -54.62, from: 1 },
];

export function brazilMap() {
  const step = 0.82;
  const d: string[] = [];
  let count = 0;
  for (let lat = BOUNDS.maxLat; lat > BOUNDS.minLat; lat -= step) {
    for (let lng = BOUNDS.minLng; lng < BOUNDS.maxLng; lng += step) {
      if (!inside([lng, lat], ring)) continue;
      const [x, y] = project(lat, lng);
      d.push(`M${x} ${y}h0`);
      count++;
    }
  }
  const hubPts = hubs.map((h) => ({ ...h, xy: project(h.lat, h.lng) }));
  const arcs = cities.map((c, i) => {
    const [x1, y1] = hubPts[c.from].xy;
    const [x2, y2] = project(c.lat, c.lng);
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    // Curva para "cima" (perpendicular), proporcional à distância
    const bend = Math.min(0.32 * len, 90);
    const nx = -dy / len;
    const ny = dx / len;
    const sign = ny > 0 ? -1 : 1;
    const cx = +(mx + nx * bend * sign).toFixed(1);
    const cy = +(my + ny * bend * sign).toFixed(1);
    return { name: c.name, x: x2, y: y2, d: `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`, delay: +((i * 0.37) % 4.2).toFixed(2), dur: +(2.4 + (len / 600) * 3).toFixed(2) };
  });
  return { viewBox: VIEWBOX, dots: d.join(''), count, hubs: hubPts, arcs };
}
