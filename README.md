# HC Caixilharia — website

Site institucional estático (HTML/CSS/JS puro, sem dependências) para a HC Caixilharia.

- `index.html`, `styles.css`, `main.js`, `fonts.css`
- `assets/` — imagens, vídeos e fontes self-hosted
- `functions/api/contact.js` — endpoint opcional com Resend (Cloudflare Pages)
- `docs.md` — notas de desenvolvimento e publicação

## Correr localmente

```bash
python3 -m http.server 8080
# http://localhost:8080
```

O formulário usa Formspree; o envio real requer ligação à internet.

## Estado

Projeto em desenvolvimento: domínio ainda placeholder e textos legais provisórios.
Todos os direitos reservados.
