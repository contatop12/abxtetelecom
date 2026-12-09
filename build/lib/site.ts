/**
 * Fonte única dos dados do negócio: usada no HTML, no JSON-LD, no llms.txt, no rodapé e no formulário.
 * Mudou telefone, endereço ou rede social? Edite só aqui.
 */
export const site = {
  /** Marca atual (logo, títulos, schema), igual ao site oficial. */
  name: 'ABX Soluções',
  /** Nome antigo da marca: continua no domínio (abxtelecom.com.br) e em buscas; vai como alternateName no schema. */
  alternateName: 'ABX Telecom',
  legalName: 'ABX Telecomunicações',
  url: 'https://abxtelecom.com.br',
  lang: 'pt-BR',
  locale: 'pt_BR',
  foundingYear: 1999,
  tagline: 'Telecom e TI para empresas que não podem parar',
  description:
    'Integradora de telecom e TI desde 1999: comunicação unificada, telefonia em nuvem, conectividade, segurança cibernética, cloud, CFTV e radiocomunicação, com NOC 24/7 e atendimento em todo o Brasil.',
  phone: '(11) 5591-7711',
  phoneE164: '+551155917711',
  whatsapp: '551155917711',
  email: 'vendas@abxtelecom.com.br',
  social: {
    instagram: 'https://www.instagram.com/abxtelecom/',
    linkedin: 'https://www.linkedin.com/company/abx-telecom/',
  },
  /** Google Tag Manager do site atual. Só carrega no domínio de produção e depois do aceite de cookies. */
  gtm: 'GTM-MCP2ZG6M',
  productionHost: 'abxtelecom.com.br',
  offices: [
    {
      id: 'sao-paulo',
      name: 'Matriz São Paulo',
      street: 'Rua Afonso Celso, 552 – 4º andar',
      district: 'Vila Mariana',
      city: 'São Paulo',
      region: 'SP',
      geo: { lat: -23.5916, lng: -46.6385 },
      maps: 'https://www.google.com/maps/search/?api=1&query=Rua+Afonso+Celso+552+Vila+Mariana+S%C3%A3o+Paulo',
      embed: 'https://maps.google.com/maps?q=Rua%20Afonso%20Celso%20552%20Vila%20Mariana%20S%C3%A3o%20Paulo&t=m&z=15&output=embed&iwloc=near',
    },
    {
      id: 'curitiba',
      name: 'Escritório Regional Sul',
      street: 'Rua Comendador Araújo, 499 – 10º andar',
      district: 'Centro',
      city: 'Curitiba',
      region: 'PR',
      geo: { lat: -25.4337, lng: -49.2793 },
      maps: 'https://www.google.com/maps/search/?api=1&query=Rua+Comendador+Ara%C3%BAjo+499+Curitiba',
      embed: 'https://maps.google.com/maps?q=Rua%20Comendador%20Ara%C3%BAjo%20499%20Centro%20Curitiba&t=m&z=15&output=embed&iwloc=near',
    },
  ],
  hours: 'NOC e suporte técnico 24 horas, 7 dias por semana.',
};

export const waLink = (msg = `Olá! Vim pelo site da ${site.name} e gostaria de falar com um especialista.`) =>
  `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(msg)}`;

export const years = () => new Date().getFullYear() - site.foundingYear;

/** Números do site antigo (contadores da home). */
export const stats = [
  { value: 25, prefix: '+', suffix: '', label: 'anos de experiência em telecom e TI', dynamic: true },
  { value: 700, prefix: '+', suffix: '', label: 'cidades atendidas em todo o Brasil' },
  { value: 3000, prefix: '+', suffix: '', label: 'localidades suportadas' },
  { value: 70000, prefix: '+', suffix: '', label: 'usuários dos nossos serviços e produtos' },
];

export type NavItem = { label: string; href: string };

export const mainNav: NavItem[] = [
  { label: 'Soluções', href: '/solucoes/' },
  { label: 'Sobre nós', href: '/sobre-nos/' },
  { label: 'Cases', href: '/cases-de-sucesso/' },
  { label: 'Parceiros', href: '/parceiros/' },
  { label: 'Blog', href: '/blog/' },
  { label: 'Contato', href: '/contato/' },
];

export const legalNav: NavItem[] = [
  { label: 'Política de Privacidade', href: '/politica-de-privacidade/' },
  { label: 'Termos de Uso', href: '/termos-de-uso/' },
];

/** Os 6 pilares que aparecem no site antigo (home e contato). */
export const pillars = [
  { icon: 'shield-check', title: 'Segurança cibernética avançada', text: 'Firewall de nova geração, Zero Trust, NAC e EDR protegendo rede, usuários e dados.' },
  { icon: 'layers', title: 'Ampla gama de soluções', text: 'Voz, dados, nuvem, vídeo e rádio com um único parceiro responsável pelo projeto.' },
  { icon: 'cpu', title: 'Tecnologia de ponta', text: 'Fabricantes líderes como Huawei, Fortinet, Cisco, Hytera, Hikvision e Yealink.' },
  { icon: 'ruler', title: 'Soluções personalizadas', text: 'Consultoria que parte da sua operação real, não de um pacote pronto.' },
  { icon: 'badge-check', title: 'Compromisso com a excelência', text: 'Equipe de consultores, engenheiros e técnicos em constante aprimoramento.' },
  { icon: 'clock', title: 'Suporte 24h', text: 'Centro de Operações de Rede (NOC) ativo 24/7, com resposta a incidentes em tempo real.' },
];

/** "Por que escolher a ABX?" do site antigo. */
export const reasons = [
  {
    title: 'Personalização e consultoria especializada',
    text: 'A ABX Soluções se destaca pela consultoria e pelo desenvolvimento de soluções personalizadas, garantindo que cada cliente receba atendimento específico às suas necessidades.',
  },
  {
    title: 'Inovação e suporte contínuo',
    text: 'Foco constante em inovação e escalabilidade futura, com um Centro de Operações de Rede ativo 24/7 para monitoramento e suporte técnico imediato.',
  },
  {
    title: 'Soluções integradas de alta qualidade',
    text: 'Portfólio que vai da infraestrutura de conectividade avançada (SD-WAN, Wi-Fi 6, fibra óptica) até a segurança cibernética de ponta.',
  },
  {
    title: 'Parcerias estratégicas',
    text: 'Colaboração com marcas líderes como Hytera, Microsoft Azure, Huawei, Hikvision e Intelbras para entregar soluções inovadoras e de alta qualidade.',
  },
];

/** Capacidades do NOC (home). */
export const nocChecks = [
  { title: 'Diagnóstico e resolução de falhas', text: 'Identificação proativa de falhas e interrupções no sistema, com resolução rápida para minimizar o tempo de inatividade.' },
  { title: 'Gestão integral de recursos', text: 'Administração da disponibilidade de CPU, memória, qualidade de serviço (QoS) e outros recursos críticos de rede.' },
  { title: 'Monitoramento avançado de tráfego', text: 'Análise contínua do tráfego de rede para prevenir congestionamentos e garantir a fluidez das operações.' },
  { title: 'Supervisão de conexões com operadoras', text: 'Vigilância constante dos links fornecidos pelas operadoras, assegurando estabilidade e qualidade da conexão.' },
  { title: 'Relatórios detalhados de desempenho', text: 'Relatórios sobre desempenho e problemas identificados, com insights para decisões bem informadas.' },
  { title: 'Visualização estratégica da rede', text: 'Mapeamento da topologia e do dimensionamento da rede, facilitando a identificação de pontos de melhoria.' },
  { title: 'Previsão de escalabilidade futura', text: 'Avaliação antecipada das necessidades de crescimento, para a infraestrutura estar sempre preparada.' },
  { title: 'Planejamento de manutenção preventiva', text: 'Manutenções programadas para evitar falhas e assegurar a continuidade dos negócios sem interrupções.' },
];

export const sectors = [
  { name: 'Indústria', icon: 'factory' },
  { name: 'Varejo', icon: 'store' },
  { name: 'Financeiro', icon: 'landmark' },
  { name: 'Hospitalar', icon: 'hospital' },
  { name: 'Hoteleiro', icon: 'hotel' },
  { name: 'Governo', icon: 'building-2' },
];

export const outcomes = [
  'Modernização da infraestrutura de TI e telecom',
  'Melhor gerenciamento dos recursos',
  'Otimização da rede e do armazenamento',
  'Melhor comunicação e mais mobilidade',
  'Mais segurança para a empresa',
  'Maior proteção dos dados',
  'Redução de custos',
];

export const clients = [
  ['policia-militar-sp', 'Polícia Militar do Estado de São Paulo'],
  ['transamerica-expo-center', 'Transamerica Expo Center'],
  ['prefeitura-sao-caetano-do-sul', 'Prefeitura de São Caetano do Sul'],
  ['ge', 'GE'],
  ['siemens', 'Siemens'],
  ['ericsson', 'Ericsson'],
  ['hcor', 'HCor'],
  ['rede-dor-sao-luiz', "Rede D'Or São Luiz"],
  ['copel', 'Copel'],
  ['atacadao', 'Atacadão'],
  ['ctg-brasil', 'CTG Brasil'],
  ['hoteis-transamerica', 'Hotéis Transamérica'],
  ['policia-civil-sp', 'Polícia Civil do Estado de São Paulo'],
  ['camara-municipal-sao-paulo', 'Câmara Municipal de São Paulo'],
  ['tmf-group', 'TMF Group'],
  ['gail', 'GAIL'],
  ['sabis', 'SABIS International School'],
  ['complexo-hospitalar-sao-bernardo', 'Complexo Hospitalar Municipal de São Bernardo do Campo'],
  ['saesa', 'SAESA São Caetano do Sul'],
  ['camara-braganca-paulista', 'Câmara Municipal de Bragança Paulista'],
  ['camara-itatiba', 'Câmara Municipal de Itatiba'],
  ['radio-99fm', 'Rádio 99 FM'],
].map(([file, name]) => ({ file: `logos/clientes/${file}.png`, name }));

export const partners = [
  ['huawei', 'Huawei'],
  ['fortinet', 'Fortinet'],
  ['cisco', 'Cisco'],
  ['microsoft-azure', 'Microsoft Azure'],
  ['huawei-cloud', 'Huawei Cloud'],
  ['hytera', 'Hytera'],
  ['hikvision', 'Hikvision'],
  ['intelbras', 'Intelbras'],
  ['yealink', 'Yealink'],
  ['mitel', 'Mitel'],
  ['innovaphone', 'innovaphone'],
  ['commscope', 'CommScope'],
  ['ericsson-lg', 'Ericsson-LG'],
  ['leucotron', 'Leucotron Telecom'],
  ['digifort', 'Digifort'],
  ['zkteco', 'ZKTeco'],
  ['horion', 'Horion'],
  ['kandao', 'Kandao'],
  ['vox', 'VOX Soluções em TI'],
].map(([file, name]) => ({ file: `logos/parceiros/${file}.png`, name }));

export type Case = {
  id: string;
  client: string;
  place: string;
  logo: string;
  highlight: { value: string; label: string };
  challenges: string[];
  solutions: string[];
  results: string[];
};

export const cases: Case[] = [
  {
    id: 'policia-militar-sp',
    client: 'Polícia Militar',
    place: 'Estado de São Paulo',
    logo: 'logos/clientes/policia-militar-sp.png',
    highlight: { value: '645', label: 'municípios com suporte da ABX' },
    challenges: [
      'Inclusão na plataforma do atendimento emergencial 190 em todo o estado',
      'Contact center com alta disponibilidade para receber ligações',
      'Painel de informações para tomadas de decisão rápidas',
      'Integração com o sistema proprietário da PMESP',
    ],
    solutions: [
      'Substituição dos servidores nos 11 Centros de Operações da PM e no 190',
      'Projeto customizado de roteamento de voz IP usando a rede interna da PM',
      'Suporte nos 645 municípios de atuação da PMESP, com mais de 2.000 prédios',
      'Substituição de mais de 200 equipamentos de telefonia no estado',
    ],
    results: [
      'Atendimento do 190 mais ágil para a população',
      'Sistemas integrados, com estatísticas em tempo real',
      'Detecção imediata de problemas com gerenciamento centralizado via NOC',
      'Rede de voz moderna com roteamento avançado',
    ],
  },
  {
    id: 'transamerica-expo-center',
    client: 'Transamerica Expo Center',
    place: 'São Paulo',
    logo: 'logos/clientes/transamerica-expo-center.png',
    highlight: { value: '25 mil', label: 'usuários conectados ao mesmo tempo' },
    challenges: [
      'Equipamentos obsoletos e sem suporte do fabricante',
      'Baixa densidade de usuários conectados',
      'Baixa performance e instabilidade de rede',
      'Usuários e clientes insatisfeitos',
    ],
    solutions: [
      'Switch core com capacidade de até Tbit/s',
      'Outsourcing e substituição de todos os equipamentos de dados (core, distribuição e acesso)',
      'Rede com centenas de access points de alta densidade e tecnologia Wi-Fi 6',
      'WLAN integrada ao switch core, com capacidade final de 4.000 access points e até 64.000 usuários',
    ],
    results: [
      'Tecnologias testadas em centros de eventos e estádios',
      'Capacidade para 25 mil usuários conectados',
      'Autenticação de usuários conforme o Marco Civil da Internet e a LGPD',
      'Navegação transparente, com roaming e balanceamento de carga entre as antenas',
    ],
  },
  {
    id: 'prefeitura-sao-caetano-do-sul',
    client: 'Prefeitura de São Caetano do Sul',
    place: 'São Caetano do Sul (SP)',
    logo: 'logos/clientes/prefeitura-sao-caetano-do-sul.png',
    highlight: { value: '100 km', label: 'de fibra óptica em anel' },
    challenges: [
      'Problemas de infraestrutura e de comunicação entre os departamentos',
      'Falta de gerenciamento',
      'Alto custo de ligações telefônicas entre os departamentos',
      'Impossibilidade de implementar tecnologias para atender a população',
    ],
    solutions: [
      'Implantação de 100 km de fibra óptica com backbone em anel óptico',
      'Rede metro ethernet de alta capacidade com tecnologia SDN',
      'Plataforma de telefonia IP para 2.100 usuários',
      'Serviços disponíveis 24x7 com atendimento pelo NOC',
    ],
    results: [
      'Maior disponibilidade para os serviços da prefeitura',
      'Rede preparada para internet de alta velocidade para a população',
      'Mais de 150 prédios públicos com acesso à banda larga',
    ],
  },
];

/** Perguntas gerais (home e contato). Respostas baseadas só no que a empresa informa no site. */
export const generalFaq = [
  {
    q: 'O que a ABX Soluções faz?',
    a: 'A ABX Soluções é uma integradora de telecomunicações e TI fundada em 1999. Faz projetos, implantação, suporte técnico 24 horas, consultoria, venda e outsourcing de soluções de comunicação unificada, telefonia em nuvem, conectividade, segurança cibernética, cloud, CFTV e radiocomunicação para empresas e órgãos públicos.',
  },
  {
    q: 'A ABX Soluções atende em quais regiões?',
    a: 'Todo o Brasil. A matriz fica na Vila Mariana, em São Paulo (SP), e o escritório regional Sul fica no Centro de Curitiba (PR). A empresa já atendeu mais de 700 cidades e dá suporte a mais de 3.000 localidades.',
  },
  {
    q: 'O que é o NOC 24/7 da ABX?',
    a: 'É o Centro de Operações de Rede da ABX, que monitora a infraestrutura dos clientes 24 horas por dia, 7 dias por semana: tráfego, links das operadoras, recursos críticos (CPU, memória, QoS) e falhas, com resposta a incidentes em tempo real e relatórios de desempenho.',
  },
  {
    q: 'Com quais fabricantes a ABX trabalha?',
    a: 'Entre os parceiros estão Huawei, Huawei Cloud, Fortinet, Cisco, Microsoft Azure, Hytera, Hikvision, Intelbras, Yealink, Mitel, innovaphone, CommScope, Ericsson-LG, Leucotron, Digifort, ZKTeco, Horion e Kandao.',
  },
  {
    q: 'Como solicitar uma cotação?',
    a: `Preencha o formulário da página de contato, ligue para ${site.phone}, envie um e-mail para ${site.email} ou chame no WhatsApp. Um especialista retorna para entender a sua operação e indicar a solução adequada.`,
  },
];
