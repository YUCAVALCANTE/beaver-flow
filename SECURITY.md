# Segurança

Encontrou uma falha? Não abra uma issue pública. Use **Security → Report a vulnerability** neste repositório no GitHub (aviso privado).

## O que a página faz para se proteger

- **Sem dados pessoais.** Não há login, cookies, formulários nem métricas. O navegador guarda só o idioma e a preferência de animação (`localStorage`).
- **Content Security Policy:** nenhum script ou estilo inline, tudo servido pelo próprio site (inclusive as fontes) e nenhuma conexão externa.
- **Sem HTML vindo de fora.** Todo texto da ementa é escapado antes de ir para a página.
- **CI só de leitura** (`permissions: contents: read`), com a action de checkout fixada por hash e sem credenciais persistidas.
