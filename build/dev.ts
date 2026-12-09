/**
 * Servidor local.
 *   npm run dev      → gera o site, serve dist/ e refaz o build quando algo muda (com recarga automática)
 *   npm run preview  → só serve o dist/ já gerado
 * Para testar o Worker (/api/contato) de verdade, use `npm run cf:dev`.
 */
import { createServer, type ServerResponse } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { paths } from './lib/paths.ts';

const PORT = Number(process.env.PORT ?? 4321);
const preview = process.argv.includes('--preview');

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

const clients = new Set<ServerResponse>();
const reloadSnippet = `<script>new EventSource('/__reload').onmessage=()=>location.reload()</script>`;

async function file(p: string) {
  try {
    const s = await stat(p);
    return s.isFile() ? p : null;
  } catch {
    return null;
  }
}

async function resolve(urlPath: string) {
  const clean = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
  const base = join(paths.dist, clean);
  if (!base.startsWith(paths.dist)) return null;
  return (await file(base)) ?? (await file(join(base, 'index.html'))) ?? (await file(`${base}.html`));
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);

  if (url.pathname === '/__reload') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
    res.write('\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    res.writeHead(503, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'use npm run cf:dev para testar o Worker' }));
    return;
  }
  // Igual ao Workers Static Assets (auto-trailing-slash): /pasta → /pasta/
  if (!url.pathname.endsWith('/') && !extname(url.pathname) && (await file(join(paths.dist, url.pathname, 'index.html')))) {
    res.writeHead(307, { location: `${url.pathname}/${url.search}` });
    res.end();
    return;
  }

  const found = await resolve(url.pathname);
  const target = found ?? join(paths.dist, '404.html');
  try {
    let body: Buffer | string = await readFile(target);
    const type = types[extname(target)] ?? 'application/octet-stream';
    if (!preview && type.startsWith('text/html')) body = body.toString().replace('</body>', `${reloadSnippet}</body>`);
    res.writeHead(found ? 200 : 404, { 'content-type': type, 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('Rode npm run build primeiro.');
  }
}).listen(PORT, () => console.log(`\n  ABX Soluções → http://localhost:${PORT}\n`));

if (!preview) {
  let running = false;
  let queued = false;
  const build = () => {
    if (running) {
      queued = true;
      return;
    }
    running = true;
    const t = Date.now();
    const child = spawn(process.execPath, ['--import', 'tsx', join(paths.root, 'build', 'build.ts')], { stdio: 'inherit', cwd: paths.root });
    child.on('exit', (code) => {
      running = false;
      if (code === 0) {
        console.log(`  build ok em ${Date.now() - t} ms — recarregando`);
        clients.forEach((c) => c.write('data: reload\n\n'));
      }
      if (queued) {
        queued = false;
        build();
      }
    });
  };
  build();
  let timer: NodeJS.Timeout | undefined;
  for (const dir of [paths.src, paths.content, join(paths.root, 'build')]) {
    watch(dir, { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(build, 250);
    });
  }
}
