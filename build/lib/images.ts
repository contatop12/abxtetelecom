/**
 * Pipeline de imagens: AVIF + WebP em várias larguras a partir dos originais em src/assets/img.
 * Saída com hash de conteúdo (cache imutável) e cache em disco (.cache/img) para builds incrementais.
 */
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile, mkdir, copyFile, access, writeFile } from 'node:fs/promises';
import { join, parse } from 'node:path';
import { paths } from './paths.ts';

sharp.concurrency(0);

export type ImageInfo = {
  width: number;
  height: number;
  avif: string;
  webp: string;
  fallback: string;
  largest: string;
  alpha: boolean;
};

const DEFAULT_WIDTHS = [360, 560, 760, 960, 1280, 1600];
const cache = new Map<string, Promise<ImageInfo>>();
const exists = (p: string) => access(p).then(() => true, () => false);
const hashOf = (buf: Buffer | string) => createHash('sha1').update(buf).digest('hex').slice(0, 8);

export function getImage(src: string, widths?: number[]): Promise<ImageInfo> {
  const key = `${src}|${widths?.join(',') ?? ''}`;
  if (!cache.has(key)) cache.set(key, processImage(src, widths));
  return cache.get(key)!;
}

async function processImage(src: string, widths = DEFAULT_WIDTHS): Promise<ImageInfo> {
  const input = join(paths.img, src);
  const raw = await readFile(input).catch(() => {
    throw new Error(`Imagem não encontrada: src/assets/img/${src}`);
  });
  // Logos vêm com muita margem em volta: corta a borda uniforme para o logo ocupar o espaço reservado
  let buf = raw;
  // (clientes e parceiros vêm dentro de um cartão branco: achata no branco antes de cortar; sempre aparecem em fundo branco)
  // (o sharp aplica trim antes de flatten no mesmo pipeline, por isso são duas etapas)
  if (/^logos\/(clientes|parceiros)\//.test(src)) {
    const flat = await sharp(raw).flatten({ background: '#ffffff' }).png().toBuffer();
    buf = await sharp(flat).trim({ background: '#ffffff', threshold: 24 }).extend({ top: 4, bottom: 4, left: 4, right: 4, background: '#ffffff' }).png().toBuffer().catch(() => flat);
  }
  else if (src.startsWith('logos/')) buf = await sharp(raw).trim({ threshold: 18 }).toBuffer().catch(() => raw);
  const hash = hashOf(buf);
  const meta = await sharp(buf).metadata();
  const ow = meta.width!;
  const oh = meta.height!;
  // Logos/recortes têm transparência real; fotos PNG com canal alfa opaco viram imagem comum
  const alpha = !!meta.hasAlpha && (await sharp(buf).stats()).channels[3]?.min < 250;
  const name = parse(src).name.replace(/[^a-z0-9-]/gi, '-').toLowerCase().slice(0, 80);
  const cap = Math.min(ow, Math.max(...widths));
  let ws = widths.filter((w) => w < cap);
  ws.push(cap);
  ws = [...new Set(ws)].sort((a, b) => a - b);

  await mkdir(paths.imgCache, { recursive: true });
  await mkdir(paths.distImg, { recursive: true });

  await Promise.all(
    ws.flatMap((w) =>
      (['avif', 'webp'] as const).map(async (fmt) => {
        const file = `${name}.${hash}-${w}.${fmt}`;
        const cached = join(paths.imgCache, file);
        if (!(await exists(cached))) {
          const pipe = sharp(buf).resize({ width: w, withoutEnlargement: true });
          if (fmt === 'avif') await pipe.avif({ quality: alpha ? 60 : 50, effort: 4, chromaSubsampling: alpha ? '4:4:4' : '4:2:0' }).toFile(cached);
          else await pipe.webp({ quality: alpha ? 88 : 74, effort: 5, smartSubsample: true, alphaQuality: 90 }).toFile(cached);
        }
        await copyFile(cached, join(paths.distImg, file));
      }),
    ),
  );

  const url = (w: number, fmt: string) => `/img/${name}.${hash}-${w}.${fmt}`;
  const mid = ws.find((w) => w >= 760) ?? ws[ws.length - 1];
  return {
    width: ow,
    height: oh,
    alpha,
    avif: ws.map((w) => `${url(w, 'avif')} ${w}w`).join(', '),
    webp: ws.map((w) => `${url(w, 'webp')} ${w}w`).join(', '),
    fallback: url(mid, 'webp'),
    largest: url(ws[ws.length - 1], 'webp'),
  };
}

/** Logo em branco (para fundos escuros), gerado a partir do canal alfa do logo colorido. */
export async function makeWhiteLogo(src: string, out: string) {
  const file = join(paths.img, out);
  if (await exists(file)) return;
  const { data, info } = await sharp(join(paths.img, src)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = 255;
  }
  await sharp(data, { raw: info }).png({ compressionLevel: 9 }).toFile(file);
}

/** Imagem Open Graph 1200×630 (JPEG) composta com a marca. */
export async function makeOgImage(src: string, slug: string): Promise<string> {
  const file = `og-${slug}.jpg`;
  const out = join(paths.dist, 'og', file);
  const source = await readFile(join(paths.img, src));
  const cached = join(paths.imgCache, `og-${slug}-${hashOf(source)}-v3.jpg`);
  await mkdir(join(paths.dist, 'og'), { recursive: true });
  await mkdir(paths.imgCache, { recursive: true });
  if (!(await exists(cached))) {
    const W = 1200, H = 630;
    let dots = '';
    for (let y = 30; y < H; y += 26) for (let x = 30; x < 560; x += 26) dots += `<circle cx="${x}" cy="${y}" r="1.6"/>`;
    const bg = Buffer.from(
      `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B1430"/><stop offset="1" stop-color="#17244E"/></linearGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/>
        <g fill="#4CC9F0" fill-opacity=".18">${dots}</g>
        <path d="M60 470 C 260 420, 380 520, 560 440" fill="none" stroke="#4CC9F0" stroke-width="3" stroke-linecap="round" stroke-opacity=".8"/>
        <rect x="60" y="560" width="120" height="6" rx="3" fill="#0171B9"/>
      </svg>`,
    );
    const mask = Buffer.from('<svg width="560" height="550" xmlns="http://www.w3.org/2000/svg"><rect width="560" height="550" rx="28"/></svg>');
    const photo = await sharp(source).resize({ width: 560, height: 550, fit: 'cover' }).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
    await makeWhiteLogo('logos/abx-telecom.png', 'logos/abx-telecom-branco.png');
    const logo = await sharp(join(paths.img, 'logos/abx-telecom-branco.png')).resize({ width: 420 }).png().toBuffer();
    await sharp(bg)
      .composite([
        { input: logo, left: 60, top: 150 },
        { input: photo, left: 600, top: 40 },
      ])
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(cached);
  }
  await copyFile(cached, out);
  return `/og/${file}`;
}

/** Ícones do app (favicon PNG, apple-touch, PWA) gerados do SVG da marca. */
export async function makeAppIcons(svg: string) {
  const sizes: [string, number, boolean][] = [
    ['favicon-32.png', 32, false],
    ['apple-touch-icon.png', 180, true],
    ['icon-192.png', 192, true],
    ['icon-512.png', 512, true],
    ['icon-maskable-512.png', 512, true],
  ];
  for (const [name, size, bg] of sizes) {
    const maskable = name.includes('maskable');
    const inner = Math.round(size * (maskable ? 0.62 : bg ? 0.78 : 1));
    const icon = await sharp(Buffer.from(svg)).resize(inner, inner).png().toBuffer();
    await sharp({ create: { width: size, height: size, channels: 4, background: bg ? '#0B1430' : { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: icon, gravity: 'center' }])
      .png({ compressionLevel: 9 })
      .toFile(join(paths.dist, name));
  }
  await writeFile(join(paths.dist, 'favicon.svg'), svg);
}
