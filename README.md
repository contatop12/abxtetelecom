# Site ABX Soluções

Site institucional da [ABX Soluções](https://abxtelecom.com.br) (antiga ABX Telecom): integradora de telecom e TI desde 1999.
HTML, CSS e TypeScript gerados por um build próprio em Node, publicado no **Cloudflare Workers** (Static Assets + um Worker só para o formulário).

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm install` | Instala as dependências (Node 22 ou mais novo) |
| `npm run dev` | Gera o site, serve em `http://localhost:4321` e refaz o build a cada alteração |
| `npm run build` | Gera o site completo em `dist/` |
| `npm run check` | Verifica o `dist/`: links e imagens quebrados, h1, title, description, canonical, JSON-LD, sitemap e crédito no rodapé |
| `npm run typecheck` | Checagem de tipos do projeto inteiro |
| `npm run cf:dev` | Roda o site com o Worker real (`wrangler dev`), inclusive `/api/contato` |
| `npm run deploy` | Build + publicação manual no Cloudflare Workers (normalmente não é preciso: veja Deploy) |
| `npm run import:wp` | Reimporta os posts do WordPress de homologação e corrige os links antigos |

Use `PORT=5000 npm run dev` se a porta 4321 estiver ocupada.

## Onde editar

```text
content/
  solucoes.ts          as 9 páginas de solução (textos, serviços, FAQ, SEO)
  posts/*.json         os artigos do blog (importados do WordPress)
src/
  pages/*.html         páginas fixas (home, sobre, cases, parceiros, contato, legais, 404)
  css/critical.css     CSS da primeira dobra (vai inline no <head>)
  css/main.css         restante do CSS (carregado sem bloquear)
  ts/                  scripts do navegador (menu, animações, formulário, cookies/GTM)
  assets/img/          imagens originais (o build gera AVIF e WebP em várias larguras)
  assets/img/logos/abx-solucoes.svg, abx-solucoes-branco.svg, abx-marca.svg   logo oficial em vetor (ver "Logo" abaixo)
  static/              _headers, _redirects e arquivos copiados como estão
build/
  lib/site.ts          dados da empresa: nome da marca, telefone, endereços, números, clientes, cases, FAQ
  lib/logo.ts          variações da logo (colorida, negativa, favicon, PNG do schema)
  lib/components.ts    componentes <x-...> usados nas páginas
  lib/templates.ts     modelos das páginas de solução, posts e listas do blog
  lib/seo.ts           metatags, Open Graph e dados estruturados (JSON-LD)
worker/index.ts        API do formulário (/api/contato)
```

Páginas em `src/pages` começam com um bloco de metadados:

```html
<!---
title: Título da aba e do Google
description: Descrição para buscadores (até ~155 caracteres)
ogSrc: site/imagem-de-compartilhamento.jpg
--->
```

## Logo

A logo sai dos arquivos vetoriais que o cliente enviou (Illustrator, em `tools/logo/`):
`Logotipo-ABX-Novo.pdf` (colorida) e `Logotipo-ABX-Novo-Branco.pdf` (negativa). O script converte as
curvas do PDF em SVG sem redesenhar nada; o "SOLUÇÕES" (Montserrat no PDF) vira contorno. Para refazer:

```bash
pip install pymupdf
python -P tools/logo/pdf-to-svg.py tools/logo src/assets/img/logos
```

Gera `abx-solucoes.svg` (colorida, cabeçalho branco), `abx-solucoes-branco.svg` (negativa oficial: rodapé e
imagens de compartilhamento) e `abx-marca.svg` (só o "abx": favicon e ícones do app sobre fundo branco).

## Identidade

As cores do site saem das duas cores da logo: azul-marinho `#2B296E` e ciano `#00AEEF`. Os tokens ficam no
topo de `src/css/critical.css`:

- `--navy-950` a `--navy-600`: fundos escuros, no matiz do azul-marinho da logo (`--navy-600` é a própria cor);
- `--signal`: o ciano da logo, acento em fundo escuro (botão "Solicitar cotação", destaques);
- `--accent`: o ciano escurecido para texto, ícones e links em fundo claro (contraste AA);
- botão primário em fundo claro: azul-marinho da logo.

Tipografia: Montserrat em todo o site (Bold 700, Regular 400 e Light 300), a família da identidade visual.

## O que o build gera

- Imagens AVIF + WebP responsivas, com cache imutável e pré-carregamento da imagem principal de cada página
- Fontes próprias em WOFF2 (Montserrat 300, 400 e 700), com pré-carregamento
- CSS crítico inline, JS em módulo com `defer`, HTML minificado
- Pré-renderização das próximas páginas (Speculation Rules) e transições entre páginas
- `sitemap.xml` (com imagens), `robots.txt`, `llms.txt`, `llms-full.txt`, `feed.xml`, `manifest.webmanifest`, `humans.txt`, `.well-known/security.txt`
- Imagens de compartilhamento (Open Graph 1200×630) para cada página e post
- JSON-LD: Organization com as unidades de São Paulo e Curitiba (ProfessionalService), WebSite, WebPage, BreadcrumbList, FAQPage, Service, BlogPosting, CollectionPage

## Formulário de cotação

O formulário envia para `POST /api/contato` (Worker). Configure **pelo menos um** destino:

```bash
# Webhook (n8n, Make, Zapier, CRM…): recebe o lead em JSON
npx wrangler secret put LEAD_WEBHOOK_URL
npx wrangler secret put LEAD_WEBHOOK_TOKEN   # opcional, vai como Bearer

# ou e-mail pela Resend (LEAD_TO e LEAD_FROM ficam em wrangler.jsonc)
npx wrangler secret put RESEND_API_KEY
```

Sem destino configurado, o Worker responde 503 e o site oferece o envio pelo WhatsApp com os dados já preenchidos, então nenhum lead se perde.
Há honeypot contra robôs e limite de 5 envios por minuto por IP.

## Google Tag Manager e cookies

O GTM (`GTM-MCP2ZG6M`, em `build/lib/site.ts`) só carrega no domínio de produção e depois que a pessoa aceita os cookies (LGPD), com Consent Mode v2.
Eventos enviados ao `dataLayer`: `abx_click` (WhatsApp, telefone, e-mail, CTAs), `abx_form_start`, `abx_lead`, `abx_form_error`.

## Deploy

O Worker `abxtelecom-site` está ligado a este repositório pelo Workers Builds do Cloudflare:
cada push na `main` roda `npm run build` e `npx wrangler deploy` automaticamente.
Acompanhe os builds em **Workers & Pages → abxtelecom-site → Deployments**.

## Domínio

O canônico é `https://abxtelecom.com.br`. Depois do primeiro deploy, adicione o domínio em
**Workers & Pages → abxtelecom-site → Settings → Domains & Routes → Custom domain**.
Os endereços `*.workers.dev` recebem `X-Robots-Tag: noindex` para não competir com o domínio.

Redirecionamentos 301 das URLs antigas do WordPress (`/blog/<post>/`, `/<categoria>/<post>/`, `/produtos-solucoes/...`, `/fale-conosco/`, `/feed/`...) estão em `src/static/_redirects`.

---

Desenvolvido por [P12 Digital](https://p12digital.com.br/).
