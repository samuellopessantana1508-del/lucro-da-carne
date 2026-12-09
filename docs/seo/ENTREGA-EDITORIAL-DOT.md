# Guia do Açougueiro: revisão de 18 artigos

Esta branch integra a revisão editorial ao redesign. Preserva as três URLs existentes e acrescenta 15 textos para revisão. Não altera calculadora, home, autenticação, checkout, infraestrutura de deploy ou banco de dados.

## Conferir localmente

1. Instale as dependências com `npm ci`.
2. Em PowerShell, execute `$env:BLOG_EDITORIAL_PREVIEW="1"; npm run dev -- --hostname 127.0.0.1`. Em Bash, execute `BLOG_EDITORIAL_PREVIEW=1 npm run dev -- --hostname 127.0.0.1`.
3. Abra `http://localhost:3000/blog`. O modo de revisão não deve ser hospedado: `noindex` não é controle de acesso.

Sem a variável, só as três rotas existentes são geradas. O comprimento dos textos ainda está abaixo da referência editorial de 8 mil caracteres; amplie com exemplos e situações que merecem explicação, sem preencher espaço. Volume e dificuldade da Semrush e consultas privadas do Search Console não foram validados.

## Antes de publicar

- Aprove os textos individualmente. Confira se os links para a calculadora correspondem ao que o visitante consegue fazer sem conta.
- Na data de publicação, atualize as datas quando fizer sentido e marque como `published` somente os artigos aprovados. Desative o modo de revisão e valide o build antes de publicar.
- Depois de publicar, confirme HTTP 200, canônicas, metadados, links internos, dados estruturados, sitemap público e ausência de `noindex` nas páginas aprovadas. Envie o sitemap na propriedade verificada do Search Console e inspecione as URLs prioritárias. Envio não garante indexação ou posição.
