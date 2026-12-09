# SEO e GEO do Lucro da Carne

Status: **planejamento e rascunhos. Nada aqui está publicado.** A rota `/blog` não foi criada nesta rodada para não atrasar o P0; abaixo está a arquitetura proposta.

## Feito no site nesta rodada (SEO técnico)

- `title`, `description` e `canonical` específicos para `/`, `/calculadora` e `/planos`.
- `/calculadora?exemplo=1` aponta o canonical para `/calculadora` (evita URL duplicada no índice).
- `/calculadora` agora é pública (demo sem login) e entrou no `robots` como permitida; antes estava bloqueada no robots e listada no sitemap ao mesmo tempo.
- `/conta` saiu do sitemap. Áreas privadas (`/conta`, `/admin`, `/dashboard`, `/historico`, `/lote/*`, `/definir-senha`) têm `noindex, nofollow` por metadado. O robots só bloqueia `/admin`; o resto precisa ser rastreável para o noindex ser lido. A proteção real continua sendo login + RLS.

## Pendências técnicas para revisão

- `/calculadora` é renderizada no navegador: o HTML inicial mostra "Carregando...". O título e a descrição já vêm no HTML; para indexar o texto explicativo, mover o cabeçalho da demo para um componente de servidor.
- Conectar o Search Console (no Supermetrics aparece como não autenticado) e enviar o sitemap.
- Imagem Open Graph própria (hoje não há `og:image`).

## Arquitetura proposta do blog

```
src/app/blog/page.tsx              lista de artigos (servidor, estático)
src/app/blog/[slug]/page.tsx       artigo (servidor, generateStaticParams)
src/content/blog/<slug>.md(x)      conteúdo, com frontmatter: titulo, descricao, autor, publicado_em, atualizado_em, status
src/app/sitemap.ts                 incluir só artigos com status "publicado"
```

- Artigo com `status: rascunho` não gera rota nem entra no sitemap.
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
