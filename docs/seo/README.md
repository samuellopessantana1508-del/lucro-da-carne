# SEO e GEO do Lucro da Carne

Status (09/12/2026): o Guia do Açougueiro reúne **18 artigos publicados** em `/blog` (fonte em `src/content/blog/*.md`). Os arquivos em `rascunhos/` ficam como histórico com as notas de revisão. O mapa de palavras-chave continua em hipótese até chegar a exportação da Semrush.

## Feito no site nesta rodada (SEO técnico)

- `title`, `description` e `canonical` específicos para `/`, `/calculadora` e `/planos`.
- `/calculadora?exemplo=1` aponta o canonical para `/calculadora` (evita URL duplicada no índice).
- `/calculadora` agora é pública (demo sem login) e entrou no `robots` como permitida; antes estava bloqueada no robots e listada no sitemap ao mesmo tempo.
- `/conta` saiu do sitemap. Áreas privadas (`/conta`, `/admin`, `/dashboard`, `/historico`, `/lote/*`, `/definir-senha`) têm `noindex, nofollow` por metadado. O robots só bloqueia `/admin`; o resto precisa ser rastreável para o noindex ser lido. A proteção real continua sendo login + RLS.

## Search Console (conectado em 09/12/2026)

- Propriedade **prefixo de URL** `https://lucrodacarne.com.br/`, conta samuellopesrv@gmail.com, verificada pelo arquivo `public/google67b3b611fb39f052.html`. **Não apague esse arquivo**: sem ele a verificação cai.
- O sitemap `sitemap.xml` já foi enviado na primeira publicação. A solicitação inicial de indexação cobriu apenas as três URLs originais; acompanhe a descoberta e a cobertura da coleção no Search Console.
- Também ficou criada, sem verificar, uma propriedade de **domínio** `lucrodacarne.com.br`. Para verificá-la é preciso adicionar no DNS (Hostinger) um TXT em `@` com `google-site-verification=Tn0UfuJE5p2uZpkPyyz8ScUezIrzkBCA1cK1YLmG_J8`, sem apagar o TXT do SPF. Opcional: a propriedade de prefixo já cobre o site.

## Pendências técnicas para revisão

- `/calculadora` é renderizada no navegador: o HTML inicial mostra "Carregando...". O título e a descrição já vêm no HTML; para indexar o texto explicativo, mover o cabeçalho da demo para um componente de servidor.
- Ligar o Search Console ao Supermetrics (login OAuth do dono da conta) para puxar consultas e cliques nos relatórios.
- Imagem Open Graph própria (hoje não há `og:image`).

## Arquitetura do blog (implementada)

```
src/app/blog/page.tsx              lista de artigos (servidor, estático)
src/app/blog/[slug]/page.tsx       artigo (servidor, generateStaticParams)
src/content/blog/<slug>.md         conteúdo, frontmatter: title, description, author, authorRole, published, updated
src/lib/blog.ts                    leitura e Markdown (marked) no build
src/app/sitemap.ts                 inclui /blog e cada artigo
```

- Todo arquivo em `src/content/blog/` é publicado. Rascunho fica em `docs/seo/rascunhos/` até estar pronto.
- Cada artigo tem: pergunta, resposta direta no primeiro parágrafo, fórmula, exemplo conferível, limites, fontes, CTA contextual e links internos.
- Dados estruturados: `Article` com autor real e datas, só se correspondem ao conteúdo visível. Sem FAQ/HowTo para "ganhar destaque".

## GEO (busca por IA)

Respostas diretas e verificáveis logo no início, fórmulas em texto (não em imagem), exemplos com números que fecham, limites explícitos e autoria clara. Nada de páginas em massa ou repetição de termos.

## Rascunhos

1. `rascunhos/01-custo-real-por-kg-carne-desossa.md` → CTA "Calcular com os dados do seu lote"
2. `rascunhos/02-rendimento-e-quebra-na-desossa.md` → CTA "Abrir o exemplo na calculadora"
3. `rascunhos/03-margem-ou-markup-preco-corte.md` → CTA "Simular o preço de venda"

## Fila de próximos temas (condicionada a dados)

Só avançar quando a exportação da Semrush e o Search Console confirmarem interesse e chance de competir:

1. Como comparar o rendimento entre fornecedores de carne
2. Quanto custa a quebra: o efeito de cada ponto percentual no preço
3. Custo por corte: como ratear o custo do lote entre picanha, alcatra e moída
4. Preço de venda por margem desejada (tabela de referência por custo)
5. Calculadora ou planilha de desossa: quando cada uma faz sentido

## Como medir

1. Search Console: impressões e cliques por página e consulta.
2. Depois: artigo → `first_valid_calculation` → `sign_up` → compra confirmada no Supabase (ver `docs/FUNIL_E_METRICAS.md`).
3. Não atribuir venda a SEO sem evidência de origem (UTM do link interno ou referência no caminho).

## Metodologia validada em

- Google Search Central, "Criar conteúdo útil, confiável e centrado nas pessoas": https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- Semrush Knowledge Base, Keyword Magic Tool: https://www.semrush.com/kb/617-keyword-magic-tool
- Semrush Knowledge Base, Keyword Overview (análise em massa): https://www.semrush.com/kb/257-keyword-overview
