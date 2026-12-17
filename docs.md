# HC Caixilharia : website institucional (tier 1)

Site estático, sem framework e sem dependências. O formulário está ligado ao
Formspree (alternativa Resend/Cloudflare preparada em `functions/api/contact.js`).

## Estrutura

```
index.html                 página principal
styles.css                 todos os estilos (organizados por secções)
fonts.css                  @font-face das fontes self-hosted
main.js                    navegação, hero (vídeo), carrossel, modais, lightbox, formulário
404.html                   página de erro
_headers                   cabeçalhos de segurança/cache (Cloudflare Pages / Netlify)
robots.txt                 indexação
sitemap.xml                sitemap
site.webmanifest           PWA básico
assets/
  img/                     imagens (hero, sistemas, obras)
  video/                   vídeos do hero (hero.mp4 primeiro, restantes aleatórios)
  logos/                   logos dos parceiros (redimensionados)
  icons/favicon.svg        favicon
  fonts/                   Barlow Condensed + Open Sans (.woff2, subset latino)
functions/api/contact.js   endpoint POST /api/contact (Resend)
```

## Correr localmente

Com o Formspree ativo, o formulário pode ser testado localmente. O endpoint
Resend (`/api/contact`) só funciona em Cloudflare Pages ou com
`wrangler pages dev`.

```bash
cd ~/Documents/HC
python3 -m http.server 8080
# abrir http://localhost:8080
```

## Hero em vídeo

O hero tenta sempre `assets/video/hero.mp4` primeiro. Depois reproduz os
restantes vídeos (`machinery.mp4`, `slice-of-life.mp4` e `work.mp4`) por ordem
aleatória a cada ciclo. A imagem `assets/img/hc_rgb_h_normal.jpg` só aparece se
nenhum vídeo conseguir carregar. Para trocar ou acrescentar vídeos, editar a
lista `OTHER_VIDEOS` no fim do `main.js`.

## Domínio de produção (importante perceber)

O site funciona em qualquer domínio porque os recursos usam caminhos relativos
(`assets/img/...`). No entanto, as tags de SEO e de partilha social exigem URLs
**absolutas**, porque o Google, o WhatsApp, o Facebook e o LinkedIn não conseguem
inferir o domínio a partir de um caminho relativo.

Enquanto o domínio final não está decidido, foi usado **`https://hcaixilharia.com`
como placeholder**. Quando o domínio real existir, substituir **apenas** estas
ocorrências:

| Ficheiro | Ocorrência | Para que serve |
|---|---|---|
| `index.html` | `<link rel="canonical">` | Diz ao Google qual é a URL oficial da página |
| `index.html` | `og:url` | URL partilhada nas redes sociais |
| `index.html` | `og:image` | Imagem de pré-visualização (ideal 1200×630, < 1 MB) |
| `index.html` | `twitter:image` | Imagem do card no X/Twitter |
| `index.html` | JSON-LD `url`, `image`, `logo` | Ficha da empresa nos resultados de pesquisa |
| `robots.txt` | `Sitemap:` | Onde está o sitemap |
| `sitemap.xml` | `<loc>` | Lista de páginas do site |

Comando para localizar tudo:

```bash
grep -rn "hcaixilharia.com" index.html robots.txt sitemap.xml
```

### Não substituir às cegas

- **Emails** (`geral@hcaixilharia.com`) e as variáveis `CONTACT_TO`/`CONTACT_FROM`
  são endereços de email, não o domínio do site. Só mudam se o email mudar.
- O domínio do site e o domínio do email podem ser diferentes.
- Escolher **um** formato canónico : com ou sem `www` : e usar sempre o mesmo.
  Recomendado: `https://hcaixilharia.com/` (sem `www`), com redirecionamento
  `www` → raiz na Cloudflare.

### Ordem recomendada

1. Preencher **tudo o que mexe no JSON-LD** (domínio, email, código postal,
   morada, redes sociais).
2. Só no fim, **recalcular o hash da CSP** : instruções no topo do `_headers`.
   Se o JSON-LD for alterado depois, o hash deixa de corresponder e o JSON-LD
   não é carregado.

## O que falta preencher antes de publicar

Procurar por `[A PREENCHER]` e pelos comentários `TODO`:

1. **Dados legais** : textos definitivos dos três modais (privacidade, cookies,
   termos) e razão social / NIF / morada no rodapé e no JSON-LD.
2. **Código postal e morada** no JSON-LD (`address.postalCode` está como
   `2460-000`, placeholder).
3. **Redes sociais** : trocar os `href="#"` dos botões no rodapé e preencher
   `sameAs` no JSON-LD.
4. **Imagens e obras** : editar os slides no `index.html` (bloco
   `data-carousel-track`). Basta duplicar um `<li class="carousel-slide">` e
   ajustar `src`, `alt`, `data-full`, `data-caption` e o texto do overlay.
   O carrossel é circular.
5. **Imagem Open Graph** (opcional) : criar `assets/img/og-image.jpg` em
   1200×630 para a partilha nas redes sociais.

## Envio de email (formulário)

O formulário suporta **duas opções** (escolher uma). Por defeito está no Formspree.

### Opção A : Formspree (atual, mais simples)

- O `action` do formulário em `index.html` aponta para `https://formspree.io/f/xpwardbj`.
- **Para ativar:** confirmar o email no painel do Formspree (o primeiro envio pede
  confirmação), verificar o endereço de destino e fazer um teste (ver também o spam).
- A CSP em `_headers` já permite `https://formspree.io`.

### Opção B : Resend + Cloudflare Pages Function

- O endpoint está pronto em `functions/api/contact.js` (validação server-side,
  honeypot, rate limit, escape de HTML).
- **Para ativar:**
  1. Em `index.html`, trocar o `action` do formulário para `/api/contact`.
  2. Publicar em Cloudflare Pages (a pasta `functions/` é detetada automaticamente).
  3. Verificar o domínio no Resend (SPF/DKIM/DMARC).
  4. Definir variáveis no Cloudflare Pages: `RESEND_API_KEY`, `CONTACT_TO`,
     `CONTACT_FROM`.
  5. (Recomendado) Criar regra de Rate Limiting no WAF para `/api/contact`.
  6. (Opcional) Remover `https://formspree.io` do `connect-src`/`form-action` na CSP.

### Trocar de opção

Basta mudar o `action` do `<form id="quote-form">` no `index.html`. O JavaScript
(`main.js`) usa `form.action` automaticamente, por isso não precisa de mais alterações.
A CSP atual permite ambas as opções (`'self'` e `https://formspree.io`).

## Publicar na Cloudflare Pages

1. Criar o projeto em **Workers & Pages → Create → Pages**.
2. Ligar um repositório Git ou usar **upload direto** (Wrangler). Como o projeto
   não tem git, o upload direto é a via mais simples; confirmar que a pasta
   `functions/` é incluída no deploy.
3. Não há comando de build; a raiz do projeto é o output.
4. Definir o domínio personalizado e confirmar que o HTTPS está ativo.
5. Confirmar que o `_headers` está a ser aplicado (ver resposta HTTP).
6. Criar a regra de rate limiting para `/api/contact`.
7. Ativar 2FA na conta Cloudflare e na conta Resend.

## Segurança implementada

- Validação de todos os campos **no servidor** (não confiar no cliente).
- Limite de tamanho do corpo (10 KB) e de cada campo.
- Honeypot invisível + limite de pedidos por IP.
- Escape de HTML no email (evita injeção).
- Remoção de caracteres de controlo dos campos (evita header injection).
- Respostas de erro genéricas (sem expor detalhes internos).
- Cabeçalhos `nosniff`, `X-Frame-Options`, `Referrer-Policy`,
  `Permissions-Policy`, HSTS (`_headers`).
- **CSP estrita** em `_headers` (só recursos do próprio domínio; o JSON-LD inline
  é autorizado por hash SHA-256). Se o bloco JSON-LD for editado, recalcular o
  hash : instruções no topo do `_headers`.
- Chave do Resend apenas em variável de ambiente do servidor.
- Zero dependências externas e zero pedidos automáticos a terceiros (fontes,
  imagens e vídeos locais).

### Limites conhecidos

- O rate limit do endpoint é **em memória, por instância** : não substitui a
  regra de rate limiting no edge da Cloudflare.
- O formulário é público e pode atrair spam; se acontecer, adicionar
  **Cloudflare Turnstile**.
- O `_headers` só é aplicado em Cloudflare Pages/Netlify. Noutro alojamento, os
  cabeçalhos têm de ser configurados à parte.

## SEO

- `title`, `meta description`, canonical, Open Graph e Twitter Card.
- JSON-LD `HomeAndConstructionBusiness` (dados locais).
- `robots.txt`, `sitemap.xml`, `404.html`, favicon e manifest.
- HTML semântico, um único `h1`, `alt` descritivos, navegação acessível.
- Imagens locais com `width`/`height` e `loading="lazy"`.

## Imagens

Todas as imagens e vídeos são proprietários da HC Caixilharia. Não existe página pública de créditos de imagens.

## Acessibilidade / mobile

- Navegação mobile com botão hamburger (`aria-expanded`) : corrige o problema
  anterior em que a navegação desaparecia abaixo de 960px.
- Foco visível em todos os elementos interativos.
- Contraste ajustado: vermelho escuro (`#C4301F`) para texto/botões sobre fundo
  claro e vermelho claro (`#FF6B5A`) sobre fundo escuro.
- Modais nativos (`<dialog>`) centrados, com fecho por ESC, clique fora e botão.
- Carrossel circular, com teclado (setas), swipe e `prefers-reduced-motion`.

## Notas

- **Fontes self-hosted** em `assets/fonts` (Barlow Condensed e Open Sans, `.woff2`,
  subset latino). Não há pedidos a servidores da Google, o que resolve a questão
  RGPD da transferência de IP para terceiros.
- Sem analytics e sem cookies de rastreio → não há banner de cookies.
- `docs.md` (este ficheiro) pode ser atualizado conforme o projeto evolui.

