import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { paths } from './paths.ts';

export type Post = {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  date: string;
  modified: string;
  category: string;
  categorySlug: string;
  tags: string[];
  image: string | null;
  imageAlt: string;
  html: string;
  words: number;
};

export const categoryInfo: Record<string, { name: string; intro: string; solution: string }> = {
  'seguranca-da-informacao': {
    name: 'Segurança da Informação',
    intro: 'Artigos sobre proteção de dados, segurança cibernética, LGPD, ataques hackers e boas práticas para manter a informação da empresa segura.',
    solution: 'inteligencia-cibernetica',
  },
  'sistema-de-comunicacao': {
    name: 'Sistema de Comunicação',
    intro: 'Comunicação unificada, telefonia IP e em nuvem, videoconferência e ferramentas para equipes presenciais, remotas e híbridas.',
    solution: 'comunicacao-unificada-uc',
  },
  'ativos-de-rede': {
    name: 'Ativos de Rede',
    intro: 'Switches, roteadores, access points e Wi-Fi corporativo: como escolher, gerenciar e proteger os equipamentos que sustentam a rede.',
    solution: 'conectividade',
  },
  'tecnologia-da-informacao-e-comunicacao': {
    name: 'Tecnologia da Informação e Comunicação',
    intro: 'Como a TIC transforma empresas: infraestrutura, telecom, transformação digital e tendências para gestores de tecnologia.',
    solution: 'servicos-de-t-i',
  },
  'gestao-de-ativos': {
    name: 'Gestão de Ativos',
    intro: 'Inventário, manutenção e ciclo de vida dos ativos de TI para reduzir custos e evitar paradas.',
    solution: 'servicos-de-t-i',
  },
  videomonitoramento: {
    name: 'Videomonitoramento',
    intro: 'CFTV, câmeras de monitoramento IP, térmicas e com infravermelho, reconhecimento facial e segurança eletrônica para empresas.',
    solution: 'cftv',
  },
  'gestao-de-ti': {
    name: 'Gestão de TI',
    intro: 'Gestão da tecnologia da informação, outsourcing de TI, BYOD e o papel do gestor na estratégia da empresa.',
    solution: 'servicos-de-t-i',
  },
  'infraestrutura-de-ti': {
    name: 'Infraestrutura de TI',
    intro: 'Servidores, storage, redes e data center: como planejar e modernizar a infraestrutura de TI da empresa.',
    solution: 'servicos-de-t-i',
  },
  ciberseguranca: {
    name: 'Cibersegurança',
    intro: 'Firewall, Zero Trust, NAC, EDR, SIEM e resposta a incidentes: estratégias práticas para proteger a empresa contra ataques e vazamentos.',
    solution: 'inteligencia-cibernetica',
  },
  conectividade: {
    name: 'Conectividade',
    intro: 'Internet corporativa, fibra óptica, SD-WAN e Wi-Fi: como manter matriz e filiais conectadas com estabilidade e segurança.',
    solution: 'conectividade',
  },
  'comunicacao-unificada': {
    name: 'Comunicação Unificada',
    intro: 'Voz, vídeo, mensagens e colaboração em uma única plataforma: como integrar a comunicação da empresa e ganhar produtividade.',
    solution: 'comunicacao-unificada-uc',
  },
  'telefonia-em-nuvem': {
    name: 'Telefonia em Nuvem',
    intro: 'Telefonia em nuvem e PABX virtual: como funciona, quanto economiza e como integrar ao CRM e ao atendimento.',
    solution: 'telefonia-em-nuvem',
  },
  radiocomunicacao: {
    name: 'Radiocomunicação',
    intro: 'Rádios digitais DMR e comunicação crítica para segurança, indústria, logística e operações que não podem parar.',
    solution: 'radiocomunicacao',
  },
  'solucao-de-colaboracao-empresarial': {
    name: 'Solução de Colaboração Empresarial',
    intro: 'Videoconferência, telas interativas e salas de reunião inteligentes para equipes presenciais, remotas e híbridas.',
    solution: 'solucoes-de-colaboracao',
  },
};

let cached: Post[] | null = null;

export function loadPosts(): Post[] {
  if (cached) return cached;
  cached = readdirSync(paths.posts)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(paths.posts, f), 'utf8')) as Post)
    .sort((a, b) => b.date.localeCompare(a.date));
  return cached;
}

export const postUrl = (p: Post) => `/${p.slug}/`;
export const categoryUrl = (slug: string) => `/categoria/${slug}/`;

export function readingTime(words: number) {
  return Math.max(1, Math.round(words / 200));
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
}

/** Posts relacionados: mesma categoria primeiro, depois afinidade de palavras do slug. */
export function relatedPosts(post: Post, n = 3): Post[] {
  const words = new Set(post.slug.split('-').filter((w) => w.length > 3));
  return loadPosts()
    .filter((p) => p.slug !== post.slug)
    .map((p) => ({
      p,
      score: (p.categorySlug === post.categorySlug ? 3 : 0) + p.slug.split('-').filter((w) => words.has(w)).length * 2,
    }))
    .sort((a, b) => b.score - a.score || b.p.date.localeCompare(a.p.date))
    .slice(0, n)
    .map((x) => x.p);
}

export function postsMatching(re: RegExp, n = 3): Post[] {
  return loadPosts()
    .filter((p) => re.test(p.slug) || re.test(p.categorySlug))
    .slice(0, n);
}
