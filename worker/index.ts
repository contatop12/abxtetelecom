/**
 * Worker do site da ABX Telecom.
 *
 * Tudo é servido como arquivo estático (dist/) pelo Workers Static Assets.
 * O Worker só roda antes dos assets em /api/* (ver run_worker_first no wrangler.jsonc):
 *
 *   POST /api/contato  →  valida o lead e entrega por:
 *     - LEAD_WEBHOOK_URL (secret): POST JSON para n8n, Make, Zapier, CRM etc.
 *     - RESEND_API_KEY (secret) + LEAD_TO / LEAD_FROM (vars): e-mail pela API da Resend
 *   Sem nenhum canal configurado, responde 503 e o site oferece o envio pelo WhatsApp.
 */

import { telefoneBrasileiro, temLink } from './antispam.ts';

interface RateLimit {
  limit(opts: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  LEAD_WEBHOOK_URL?: string;
  LEAD_WEBHOOK_TOKEN?: string;
  RESEND_API_KEY?: string;
  LEAD_TO?: string;
  LEAD_FROM?: string;
  LEAD_LIMITER?: RateLimit;
}

type Lead = {
  nome: string;
  empresa: string;
  email: string;
  telefone: string;
  solucao: string;
  mensagem: string;
  origem: string;
  landing: string;
  referrer: string;
  utm: Record<string, string>;
  consentimento: boolean;
  recebido_em: string;
  ip_pais: string;
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const redirect = (url: URL, path: string) => Response.redirect(new URL(path, url.origin).toString(), 303);

const clean = (v: FormDataEntryValue | null, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max) : '');

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'gbraid', 'wbraid'];

function parseUtm(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    for (const k of UTM_KEYS) if (typeof o[k] === 'string' && o[k]) out[k] = (o[k] as string).slice(0, 200);
  } catch {
    /* ignora JSON inválido */
  }
  return out;
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

async function deliver(lead: Lead, env: Env): Promise<boolean> {
  const jobs: Promise<boolean>[] = [];

  if (env.LEAD_WEBHOOK_URL) {
    jobs.push(
      fetch(env.LEAD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(env.LEAD_WEBHOOK_TOKEN ? { authorization: `Bearer ${env.LEAD_WEBHOOK_TOKEN}` } : {}) },
        body: JSON.stringify({ fonte: 'site-abxtelecom', ...lead }),
      }).then((r) => r.ok, () => false),
    );
  }

  if (env.RESEND_API_KEY && env.LEAD_TO && env.LEAD_FROM) {
    const rows = Object.entries(lead)
      .map(([k, v]) => `<tr><th align="left" style="padding:4px 12px 4px 0">${k}</th><td>${escapeHtml(typeof v === 'object' ? JSON.stringify(v) : String(v)).replace(/\n/g, '<br>')}</td></tr>`)
      .join('');
    jobs.push(
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${env.RESEND_API_KEY}` },
        body: JSON.stringify({
          from: env.LEAD_FROM,
          to: env.LEAD_TO.split(',').map((s) => s.trim()),
          reply_to: lead.email,
          subject: `Nova cotação pelo site: ${lead.nome}${lead.empresa ? ` (${lead.empresa})` : ''}`,
          html: `<h2>Nova solicitação de cotação</h2><table>${rows}</table>`,
        }),
      }).then((r) => r.ok, () => false),
    );
  }

  if (!jobs.length) return false;
  const results = await Promise.all(jobs);
  return results.some(Boolean);
}

async function contato(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const fail = (status: number, error: string) => (wantsJson ? json({ ok: false, error }, status) : redirect(url, `/contato/?envio=erro#cotacao`));

  if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);

  // Só aceita envios do próprio site
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== url.host) return fail(403, 'origin');

  if (env.LEAD_LIMITER) {
    const ip = request.headers.get('cf-connecting-ip') ?? 'anon';
    const { success } = await env.LEAD_LIMITER.limit({ key: ip });
    if (!success) return fail(429, 'rate_limited');
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, 'invalid_body');
  }

  // Honeypot: robôs preenchem o campo escondido. Responde "ok" sem entregar nada.
  if (clean(form.get('website'), 200)) return wantsJson ? json({ ok: true }) : redirect(url, '/obrigado/');

  const lead: Lead = {
    nome: clean(form.get('nome'), 120),
    empresa: clean(form.get('empresa'), 120),
    email: clean(form.get('email'), 160).toLowerCase(),
    telefone: clean(form.get('telefone'), 20),
    solucao: clean(form.get('solucao'), 120),
    mensagem: clean(form.get('mensagem'), 2000),
    origem: clean(form.get('origem'), 500),
    landing: clean(form.get('landing'), 300),
    referrer: clean(form.get('referrer'), 300),
    utm: parseUtm(clean(form.get('utm_json'), 2000)),
    consentimento: clean(form.get('consentimento'), 5) === 'sim',
    recebido_em: new Date().toISOString(),
    ip_pais: request.headers.get('cf-ipcountry') ?? '',
  };

  // Link num campo que o visitante digita: spam. Responde "ok" sem entregar nada, como o campo invisível.
  // (landing, referrer, origem e utm guardam URL de propósito; o e-mail é validado à parte.)
  if ([lead.nome, lead.empresa, lead.solucao, lead.mensagem].some(temLink)) return wantsJson ? json({ ok: true }) : redirect(url, '/obrigado/');

  const invalid =
    !lead.nome ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email) ||
    !telefoneBrasileiro(lead.telefone) ||
    !lead.consentimento;
  if (invalid) return fail(422, 'invalid_fields');

  const delivered = await deliver(lead, env);
  if (!delivered) return fail(503, 'delivery_unavailable');

  return wantsJson ? json({ ok: true }) : redirect(url, '/obrigado/');
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/contato' || url.pathname === '/api/contato/') return contato(request, env);
    if (url.pathname.startsWith('/api/')) return json({ ok: false, error: 'not_found' }, 404);
    return env.ASSETS.fetch(request);
  },
};
