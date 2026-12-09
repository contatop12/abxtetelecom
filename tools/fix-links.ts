/**
 * Corrige os links internos herdados das versões antigas do site dentro de content/posts/*.json.
 *
 * Formatos antigos encontrados:
 *   /<categoria>/<slug>/            (permalink da produção)  → /<slug>/
 *   /blog/AAAA/MM/DD/<slug>/        (permalink mais antigo)  → /<slug>/
 *   /blog/<slug>/                                            → /<slug>/
 *   /produtos-solucoes/..., /fale-conosco/, /quem-somos/     → página equivalente do site novo
 * Quando o destino não existe no site novo (post que só existe na produção, e-book removido),
 * o link é retirado e o texto fica. Imagens que não puderam ser baixadas saem junto com o link.
 * Também troca o nome antigo da marca ("ABX Telecom") pelo atual ("ABX Soluções") em todos os campos;
 * a razão social "ABX Telecomunicações", URLs e e-mails não mudam.
 *
 * Uso: npx tsx tools/fix-links.ts   (roda sozinho depois do import:wp)
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const POSTS = join(ROOT, 'content', 'posts');
const IMG = join(ROOT, 'src', 'assets', 'img');

const files = readdirSync(POSTS).filter((f) => f.endsWith('.json'));
const slugs = new Set(files.map((f) => f.replace(/\.json$/, '')));
const categories = new Set(files.map((f) => JSON.parse(readFileSync(join(POSTS, f), 'utf8')).categorySlug as string));

/** Páginas e seções da produção que têm equivalente direto. */
export const legacyPages: Record<string, string> = {
  '/fale-conosco/': '/contato/',
  '/quem-somos/': '/sobre-nos/',
  '/produtos-solucoes/': '/solucoes/',
  '/produtos-solucoes/seguranca-cibernetica/': '/inteligencia-cibernetica/',
  '/produtos-solucoes/ativos-de-rede/': '/conectividade/',
  '/produtos-solucoes/storage-corporativo/': '/cloud/',
  '/produtos-solucoes/data-center/': '/cloud/',
  '/produtos-solucoes/sistemas-de-comunicacao-e-telefonia/': '/comunicacao-unificada-uc/',
  '/produtos-solucoes/video-monitoramento-ip/': '/cftv/',
  '/servicos/': '/servicos-de-t-i/',
  '/servicos/customizacao-integracao-sistemas-solucoes/': '/servicos-de-t-i/',
  '/servicos/manutencao-equipamentos-telecomunicaoes-ti/': '/servicos-de-t-i/',
  '/gestao-de-ti-2/': '/categoria/gestao-de-ti/',
  '/conectividade-3/': '/conectividade/',
  '/seguranca-cibernetica-2/': '/inteligencia-cibernetica/',
  // Post sem conteúdo no WordPress (não importado): os links vão para o artigo de mesmo tema
  '/protecao-cibernetica-estrategias-para-proteger-sua-empresa-contra-ataques/':
    '/como-garantir-protecao-contra-ataques-hacker-em-empresas-e-fortalecer-a-ciberseguranca-com-medidas-praticas/',
  '/seguranca-da-informacao-politicas-seguranca/': '/seguranca-informacao-politicas-seguranca/',
  '/gestao-ativos/': '/categoria/gestao-de-ativos/',
  // Slugs antigos que o WordPress redireciona (301) para posts que existem
  '/next-generation-firewall-ngfw-facil-para-empresas/': '/next-generation-firewall-ngfw-protecao-de-rede-avancada/',
  '/controle-de-acesso-a-rede-empresarial-nac/': '/nac-controle-acesso-rede-corporativa/',
  '/o-que-e-zero-trust-na-ciberseguranca/': '/zero-trust-seguranca-digital/', // o WP manda para o post de bancos; este é o introdutório
  '/seguranca-cibernetica-para-empresas-proteja-seus-dados/': '/ciberseguranca-para-empresas-proteja-seus-dados/',
  // Erros de digitação nos links dos posts
  '/boas-praticas-de-ciberseganca-com-autenticacao-multifator/': '/boas-praticas-de-ciberseguranca-com-autenticacao-multifator/',
  '/melhores-praticas-para-gerenciamento-de-garantias-e-rma-de-ativos-de-rede-com-integracao-a-cmdb-e-rastreamamento-automatico-de-sns-em-ambientes-distribuidos/':
    '/melhores-praticas-para-gerenciamento-de-garantias-e-rma-de-ativos-de-rede-com-integracao-a-cmdb-e-rastreamento-automatico-de-sns-em-ambientes-distribuidos/',
};

const PAGES = new Set([
  '/', '/sobre-nos/', '/cases-de-sucesso/', '/parceiros/', '/contato/', '/solucoes/', '/blog/', '/termos-de-uso/', '/politica-de-privacidade/',
  '/comunicacao-unificada-uc/', '/telefonia-em-nuvem/', '/solucoes-de-colaboracao/', '/inteligencia-cibernetica/', '/conectividade/', '/cloud/', '/cftv/', '/radiocomunicacao/', '/servicos-de-t-i/',
]);

/** Caminho novo para um link interno antigo, ou null quando não há destino. */
export function resolveLegacy(href: string): string | null {
  let path = href;
  // Link colado duas vezes: "/blog/a/https://www.abxtelecom.com.br/blog/b/" → usa o último
  const nested = path.lastIndexOf('http');
  if (nested > 0) path = new URL(path.slice(nested)).pathname;
  const [base, hash = ''] = path.split('#');
  let p = base.split('?')[0];
  if (!p.endsWith('/')) p += '/';
  const suffix = hash ? `#${hash}` : '';

  if (PAGES.has(p)) return p + suffix;
  if (legacyPages[p]) return legacyPages[p] + suffix;
  const seg = p.split('/').filter(Boolean);
  if (seg[0] === 'categoria' && categories.has(seg[1])) return p + suffix;
  const last = seg[seg.length - 1];
  if (last && slugs.has(last)) return `/${last}/${suffix}`;
  if (seg.length === 1 && categories.has(seg[0])) return `/categoria/${seg[0]}/`;
  return null;
}

/** Nome atual da marca no lugar do antigo. O \b depois de "Telecom" preserva "Telecomunicações". */
export const renameBrand = (s: string) => s.replace(/\bABX TELECOM\b/g, 'ABX SOLUÇÕES').replace(/\bABX Telecom\b/gi, 'ABX Soluções');

let changed = 0;
let renamed = 0;
let unwrapped = 0;
let removedFigures = 0;
const unresolved = new Map<string, number>();

for (const f of files) {
  const file = join(POSTS, f);
  const post = JSON.parse(readFileSync(file, 'utf8'));
  const $ = cheerio.load(post.html, null, false);
  let dirty = false;

  // Imagens ausentes: some a figura inteira (eram banners de materiais que não existem mais)
  $('x-img').each((_, el) => {
    const src = $(el).attr('src')!;
    if (!existsSync(join(IMG, src))) {
      const fig = $(el).closest('figure');
      (fig.length ? fig : $(el).closest('a').length ? $(el).closest('a') : $(el)).remove();
      removedFigures++;
      dirty = true;
    }
  });

  $('a[href^="/"]').each((_, el) => {
    const a = $(el);
    const href = a.attr('href')!;
    const to = resolveLegacy(href);
    if (to === href) return;
    dirty = true;
    if (to) {
      a.attr('href', to);
      changed++;
    } else {
      unresolved.set(href, (unresolved.get(href) ?? 0) + 1);
      a.replaceWith(a.html() ?? '');
      unwrapped++;
    }
  });

  if (dirty) post.html = $.html();
  const json = JSON.stringify(post, null, 2) + '\n';
  const out = renameBrand(json);
  if (out !== json) renamed++;
  if (dirty || out !== json) writeFileSync(file, out);
}

console.log(`Links reescritos: ${changed} · links retirados (sem destino): ${unwrapped} · figuras removidas: ${removedFigures} · posts com a marca atualizada: ${renamed}`);
if (unresolved.size) console.log('Sem destino no site novo:\n  ' + [...unresolved].map(([h, n]) => `${n}× ${h}`).join('\n  '));
