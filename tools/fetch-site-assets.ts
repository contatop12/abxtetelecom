/**
 * Baixa as imagens das páginas do site antigo (staging) para src/assets/img com nomes descritivos.
 * Uso único na migração:  npx tsx tools/fetch-site-assets.ts
 * Os decorativos do Elementor (efeitos, setas, círculos, ícones) não vêm: o novo layout desenha os seus.
 */
import { mkdir, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ORIGIN = 'https://abxtelecom.sitespdoze.com.br/wp-content/uploads/';
const IMG = fileURLToPath(new URL('../src/assets/img/', import.meta.url));

const map: Record<string, string> = {
  // Marca
  '2024/03/logo-abx-azul-1.png': 'logos/abx-telecom.png',
  '2024/03/cropped-logo-abx-azul-1.png': 'logos/abx-telecom-horizontal.png',
  // Home / institucional
  '2024/03/banner2.png': 'site/profissional-ti-analise-de-dados.png',
  '2024/03/banner1.png': 'site/cidade-conectada-a-noite.png',
  '2024/03/banner3.png': 'site/inteligencia-artificial-automacao.png',
  '2024/03/business-people-shaking-hands-meeting-room-1.png': 'site/reuniao-parceria-empresarial.png',
  '2024/03/portrait-factory-worker-protective-equipment-holding-thumbs-up-production-hall-1.png': 'site/setor-industria.png',
  '2024/03/happy-waiter-using-cash-register-while-checking-orders-working-pub-1.png': 'site/setor-varejo.png',
  '2024/03/workplace-results-professional-report-accounting-during-1.png': 'site/setor-financeiro.png',
  '2024/03/operador-de-centro-de-chamada-com-foco-digitando-no-laptop-2.png': 'site/noc-operador-monitoramento.png',
  '2024/03/operador-de-centro-de-chamada-com-foco-digitando-no-laptop-1.png': 'site/soc-analista-seguranca.png',
  '2024/03/2.png': 'site/servicos-gerenciados-ti.png',
  '2024/03/3-1.png': 'site/projetos-wlan.png',
  '2024/03/4.png': 'site/seguranca-da-informacao.png',
  '2024/03/sobre.jpg': 'site/equipe-abx-reuniao-1.jpg',
  '2024/03/sobre2.jpg': 'site/equipe-abx-reuniao-2.jpg',
  '2024/03/sobre3.jpg': 'site/equipe-abx-reuniao-3.jpg',
  '2024/03/75934.jpg': 'site/data-center-tecnico.jpg',
  '2024/03/77693.jpg': 'site/centro-de-operacoes-equipe.jpg',
  '2024/03/36456.jpg': 'site/skyline-conectado.jpg',
  '2024/03/parceiros.png': 'site/parceria-aperto-de-maos.png',
  // Comunicação unificada / colaboração
  '2024/03/solucao1.png': 'site/comunicacao-unificada-1.png',
  '2024/03/solucao3.png': 'site/comunicacao-unificada-2.png',
  '2024/03/solucao5.png': 'site/comunicacao-unificada-3.png',
  '2024/03/solucao6.png': 'site/comunicacao-unificada-4.png',
  '2024/03/PABX.jpg': 'site/pabx-ip.jpg',
  '2024/03/Solucoes-para-UCC-Chat-e-Video.jpg': 'site/ucc-chat-e-video.jpg',
  '2024/03/Session-Border-Controller-SBC.jpg': 'site/session-border-controller-sbc.jpg',
  '2024/03/Terminais-SIP-e-Softphones-com-Integracao-ao-Teams.jpg': 'site/terminais-sip-softphones-teams.jpg',
  '2024/03/Terminais-DECT.jpg': 'site/terminais-dect.jpg',
  '2024/03/Solucoes-Innovaphone.jpg': 'site/solucoes-innovaphone.jpg',
  // Telefonia em nuvem
  '2024/04/telefonia-01.jpg': 'site/telefonia-em-nuvem-1.jpg',
  '2024/04/telefonia-02.jpg': 'site/telefonia-em-nuvem-2.jpg',
  '2024/04/telefonia-03.jpg': 'site/telefonia-em-nuvem-3.jpg',
  '2024/04/telefonia-04.jpg': 'site/telefonia-em-nuvem-4.jpg',
  '2024/04/voz.jpg': 'site/voip-codificacao-de-voz.jpg',
  '2024/04/transmissao.jpg': 'site/voip-transmissao-pela-internet.jpg',
  '2024/04/roteamento.jpg': 'site/voip-roteamento-e-processamento.jpg',
  '2024/04/chamada.jpg': 'site/voip-chamada-para-destino.jpg',
  '2024/04/codificacao.jpg': 'site/voip-recepcao-e-decodificacao.jpg',
  '2024/04/comunicacao.jpg': 'site/voip-comunicacao-bidirecional.jpg',
  // Cloud
  '2024/04/cloud4.jpg': 'site/cloud-1.jpg',
  '2024/04/cloud3.jpg': 'site/cloud-2.jpg',
  '2024/04/cloud2.jpg': 'site/cloud-3.jpg',
  '2024/04/cloud1.png': 'site/cloud-4.png',
  '2024/04/cloud11.png': 'site/cloud-iaas.png',
  '2024/04/cloud22.png': 'site/cloud-saas.png',
  '2024/04/cloud33.png': 'site/cloud-paas.png',
  // Segurança cibernética
  '2024/04/seguranca4.jpg': 'site/seguranca-cibernetica-1.jpg',
  '2024/04/seguranca3.jpg': 'site/seguranca-cibernetica-2.jpg',
  '2024/04/seguranca2.jpg': 'site/seguranca-cibernetica-3.jpg',
  '2024/04/seguranca1.jpg': 'site/seguranca-cibernetica-4.jpg',
  '2024/04/seguranca11.jpg': 'site/ztna-zero-trust.jpg',
  '2024/04/seguranca22.jpg': 'site/nac-controle-de-acesso-a-rede.jpg',
  '2024/04/seguranca33.jpg': 'site/filtragem-de-url.jpg',
  '2024/04/seguranca44.jpg': 'site/next-generation-firewall.jpg',
  '2024/04/seguranca55.jpg': 'site/sase-secure-access-service-edge.jpg',
  '2024/04/seguranca66.jpg': 'site/iam-gestao-de-identidade.jpg',
  '2024/04/seguranca77.jpg': 'site/ips-prevencao-de-intrusos.jpg',
  // Conectividade
  '2024/04/conectividade4.jpg': 'site/conectividade-1.jpg',
  '2024/04/conectividade3.jpg': 'site/conectividade-2.jpg',
  '2024/04/conectividade2.jpg': 'site/conectividade-3.jpg',
  '2024/04/conectividade1.jpg': 'site/conectividade-4.jpg',
  '2024/04/conectividade11.png': 'site/switches-de-rede.png',
  '2024/04/conectividade22.png': 'site/roteadores-alta-performance.png',
  '2024/04/conectividade33.png': 'site/access-points-wifi-6.png',
  '2024/04/conectividade44.png': 'site/fibra-optica-olt-onu.png',
  // Radiocomunicação
  '2024/04/radio4.jpg': 'site/radiocomunicacao-1.jpg',
  '2024/04/radio3.jpg': 'site/radiocomunicacao-2.jpg',
  '2024/04/radio2.jpg': 'site/radiocomunicacao-3.jpg',
  '2024/04/radio1.jpg': 'site/radiocomunicacao-4.jpg',
  '2024/04/radio11.jpg': 'site/radios-hytera.jpg',
  '2024/04/radio22.jpg': 'site/gerenciamento-de-frota.jpg',
  '2024/04/radio33.jpg': 'site/comunicacao-instantanea-seguranca.jpg',
  '2024/04/radio44.jpg': 'site/integracao-de-sistemas.jpg',
  // CFTV
  '2024/04/1987-1-1.png': 'site/cftv-1.png',
  '2024/04/231-1-1.png': 'site/cftv-2.png',
  '2024/04/1988-1-1.png': 'site/cftv-3.png',
  '2024/04/621-1-1-1.png': 'site/cftv-4.png',
  '2024/04/2150808003-1.png': 'site/cameras-ip.png',
  '2024/04/268-1.png': 'site/cameras-ptz.png',
  '2024/04/95279-1.png': 'site/controle-de-acesso-biometrico.png',
  '2024/04/15953-1.png': 'site/nvr-network-video-recorder.png',
  // Clientes
  '2024/03/logo1.png': 'logos/clientes/ge.png',
  '2024/03/logo2.png': 'logos/clientes/hcor.png',
  '2024/03/logo3.png': 'logos/clientes/saesa.png',
  '2024/03/logo4.png': 'logos/clientes/camara-itatiba.png',
  '2024/03/logo5.png': 'logos/clientes/transamerica-expo-center.png',
  '2024/03/logo6.png': 'logos/clientes/radio-99fm.png',
  '2024/03/logo7.png': 'logos/clientes/prefeitura-sao-caetano-do-sul.png',
  '2024/03/logo8.png': 'logos/clientes/policia-militar-sp.png',
  '2024/03/logo9.png': 'logos/clientes/siemens.png',
  '2024/03/logo10.png': 'logos/clientes/policia-civil-sp.png',
  '2024/03/logo11.png': 'logos/clientes/copel.png',
  '2024/03/logo12.png': 'logos/clientes/atacadao.png',
  '2024/03/logo13.png': 'logos/clientes/ctg-brasil.png',
  '2024/03/logo14.png': 'logos/clientes/hoteis-transamerica.png',
  '2024/03/logo15.png': 'logos/clientes/gail.png',
  '2024/03/logo16.png': 'logos/clientes/sabis.png',
  '2024/03/logo17.png': 'logos/clientes/complexo-hospitalar-sao-bernardo.png',
  '2024/03/logo18.png': 'logos/clientes/tmf-group.png',
  '2024/03/logo19.png': 'logos/clientes/camara-municipal-sao-paulo.png',
  '2024/03/logo20.png': 'logos/clientes/rede-dor-sao-luiz.png',
  '2024/03/logo21.png': 'logos/clientes/camara-braganca-paulista.png',
  '2024/03/logo22.png': 'logos/clientes/ericsson.png',
  // Parceiros
  '2024/03/logoparceiro1.png': 'logos/parceiros/yealink.png',
  '2024/03/logoparceiro3.png': 'logos/parceiros/digifort.png',
  '2024/03/logoparceiro4.png': 'logos/parceiros/zkteco.png',
  '2024/03/logoparceiro5.png': 'logos/parceiros/ericsson-lg.png',
  '2024/03/logoparceiro6.png': 'logos/parceiros/huawei.png',
  '2024/03/logoparceiro8.png': 'logos/parceiros/intelbras.png',
  '2024/03/logoparceiro9.png': 'logos/parceiros/commscope.png',
  '2024/03/logoparceiro12.png': 'logos/parceiros/mitel.png',
  '2024/03/logoparceiro13.png': 'logos/parceiros/cisco.png',
  '2024/03/logoparceiro14.png': 'logos/parceiros/hikvision.png',
  '2024/03/logoparceiro15.png': 'logos/parceiros/vox.png',
  '2024/03/logoparceiro16.png': 'logos/parceiros/leucotron.png',
  '2024/03/logoparceiro17.png': 'logos/parceiros/fortinet.png',
  '2024/03/logoparceiro18.png': 'logos/parceiros/innovaphone.png',
  '2024/04/Group-3714.png': 'logos/parceiros/microsoft-azure.png',
  '2024/04/Group-3715.png': 'logos/parceiros/kandao.png',
  '2024/04/Group-3716.png': 'logos/parceiros/huawei-cloud.png',
  '2024/04/Group-3717.png': 'logos/parceiros/horion.png',
  '2024/04/Group-3718.png': 'logos/parceiros/hytera.png',
};

const exists = (p: string) => access(p).then(() => true, () => false);

let ok = 0;
await Promise.all(
  Object.entries(map).map(async ([from, to]) => {
    const out = join(IMG, to);
    if (await exists(out)) return ok++;
    await mkdir(dirname(out), { recursive: true });
    const res = await fetch(ORIGIN + from, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; site-migration)' } });
    if (!res.ok) return console.warn(`✗ ${res.status} ${from}`);
    await writeFile(out, Buffer.from(await res.arrayBuffer()));
    ok++;
  }),
);
console.log(`✓ ${ok}/${Object.keys(map).length} imagens em src/assets/img`);
