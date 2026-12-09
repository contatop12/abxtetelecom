/**
 * Formulário de cotação: validação no navegador, envio para /api/contato (Worker)
 * e plano B pelo WhatsApp quando o envio não for possível.
 */
import { $, $$, track } from './util.ts';
import { ATTR_KEYS, getAttribution } from './attribution.ts';
import { telefoneBrasileiro } from '../../../worker/antispam.ts';

const messages: Record<string, string> = {
  nome: 'Informe o seu nome.',
  email: 'Informe um e-mail válido, como nome@empresa.com.br.',
  telefone: 'Confira o número: informe DDD e telefone válidos, como (11) 91234-5678.',
  consentimento: 'Marque a autorização para podermos responder.',
};

function setError(field: HTMLElement, msg: string | null) {
  field.classList.toggle('is-invalid', !!msg);
  const input = $<HTMLInputElement>('input, select, textarea', field);
  let err = $('.field__error', field);
  if (msg) {
    if (!err) {
      err = document.createElement('p');
      err.className = 'field__error';
      err.id = `${input?.id}-erro`;
      field.append(err);
    }
    err.textContent = msg;
    input?.setAttribute('aria-invalid', 'true');
    input?.setAttribute('aria-describedby', err.id);
  } else {
    err?.remove();
    input?.removeAttribute('aria-invalid');
    input?.removeAttribute('aria-describedby');
  }
}

function validate(form: HTMLFormElement) {
  let first: HTMLElement | null = null;
  for (const input of $$<HTMLInputElement>('input[required]', form)) {
    const field = input.closest<HTMLElement>('.field')!;
    let ok = input.type === 'checkbox' ? input.checked : input.value.trim().length > 0;
    if (ok && input.type === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim());
    if (ok && input.name === 'telefone') ok = !!telefoneBrasileiro(input.value);
    setError(field, ok ? null : messages[input.name] ?? 'Preencha este campo.');
    if (!ok && !first) first = input;
  }
  first?.focus();
  return !first;
}

/** Máscara leve de telefone brasileiro: (11) 91234-5678 */
function maskPhone(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function whatsappText(data: FormData) {
  const lines = [
    'Olá! Gostaria de uma cotação.',
    `Nome: ${data.get('nome')}`,
    data.get('empresa') ? `Empresa: ${data.get('empresa')}` : '',
    data.get('solucao') ? `Solução: ${data.get('solucao')}` : '',
    data.get('mensagem') ? `Necessidade: ${data.get('mensagem')}` : '',
    `E-mail: ${data.get('email')}`,
    `Telefone: ${data.get('telefone')}`,
  ];
  return `https://wa.me/${__WHATSAPP__}?text=${encodeURIComponent(lines.filter(Boolean).join('\n'))}`;
}

export function initForms() {
  $$<HTMLFormElement>('[data-form]').forEach((form) => {
    const status = $('[data-form-status]', form)!;
    const submit = $<HTMLButtonElement>('button[type="submit"]', form)!;

    // Volta do envio sem JavaScript que não pôde ser entregue
    if (new URLSearchParams(location.search).get('envio') === 'erro') {
      status.dataset.state = 'error';
      status.innerHTML = `Não foi possível enviar a sua solicitação. Tente de novo, chame no <a href="https://wa.me/${__WHATSAPP__}" target="_blank" rel="noopener">WhatsApp</a> ou escreva para <a href="mailto:${__EMAIL__}">${__EMAIL__}</a>.`;
    }

    // Pré-seleciona a solução vinda de ?solucao= (botões "Solicitar cotação" das páginas de solução)
    const wanted = new URLSearchParams(location.search).get('solucao');
    const select = $<HTMLSelectElement>('select[name="solucao"]', form);
    if (wanted && select) {
      const opt = Array.from(select.options).find((o) => o.text.toLowerCase() === wanted.toLowerCase());
      if (opt) select.value = opt.value || opt.text;
    }

    // Origem do lead: página, campanha (utm_*) e de onde a pessoa veio
    const origem = $<HTMLInputElement>('input[name="origem"]', form);
    if (origem) {
      const p = new URLSearchParams(location.search);
      const fromUrl = ATTR_KEYS.filter((k) => p.get(k)).map((k) => [k, p.get(k)!] as const);
      // Sem UTMs na página atual, usa a atribuição guardada na primeira visita da campanha
      const stored = getAttribution();
      const pairs = fromUrl.length ? fromUrl : Object.entries(stored.utm);
      const utm = pairs.map(([k, v]) => `${k}=${v}`).join('&');
      const ref = document.referrer || stored.referrer;
      origem.value = [location.pathname, utm, ref && `ref=${ref}`].filter(Boolean).join(' | ').slice(0, 500);
    }

    const tel = $<HTMLInputElement>('input[name="telefone"]', form);
    tel?.addEventListener('input', () => (tel.value = maskPhone(tel.value)));

    // Corrige o erro assim que o campo fica válido
    form.addEventListener('input', (e) => {
      const field = (e.target as HTMLElement).closest<HTMLElement>('.field.is-invalid');
      if (field) setError(field, null);
    });
    form.addEventListener('change', (e) => {
      const field = (e.target as HTMLElement).closest<HTMLElement>('.field.is-invalid');
      if (field) setError(field, null);
    });

    let started = false;
    form.addEventListener('focusin', () => {
      if (!started) {
        started = true;
        track('abx_form_start', { abx_page: location.pathname });
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.textContent = '';
      status.removeAttribute('data-state');
      if (!validate(form)) {
        status.dataset.state = 'error';
        status.textContent = 'Revise os campos destacados.';
        return;
      }
      const data = new FormData(form);
      const attr = getAttribution();
      data.set('utm_json', JSON.stringify(attr.utm));
      data.set('landing', attr.landing);
      data.set('referrer', attr.referrer);
      form.classList.add('is-sending');
      submit.disabled = true;
      const label = $('span', submit);
      const original = label?.textContent ?? '';
      if (label) label.textContent = 'Enviando…';
      try {
        const res = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !json.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
        track('abx_lead', { abx_solucao: data.get('solucao') || 'nao-informada', abx_page: location.pathname });
        location.assign('/obrigado/');
      } catch {
        status.dataset.state = 'error';
        status.innerHTML = `Não foi possível enviar agora. <a href="${whatsappText(data)}" target="_blank" rel="noopener">Envie pelo WhatsApp</a> com os dados já preenchidos, ou escreva para <a href="mailto:${__EMAIL__}">${__EMAIL__}</a>.`;
        track('abx_form_error', { abx_page: location.pathname });
      } finally {
        form.classList.remove('is-sending');
        submit.disabled = false;
        if (label) label.textContent = original;
      }
    });
  });
}
