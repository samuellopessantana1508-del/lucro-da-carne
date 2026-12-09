---
status: RASCUNHO (não publicado)
titulo_seo: "Margem ou markup? Como formar o preço de um corte de carne"
url_proposta: /blog/margem-ou-markup-preco-corte
meta_description: "A diferença entre margem e markup, as duas fórmulas e um exemplo com carne para não vender abaixo do que você planejou."
grupo_palavras: C (margem e markup)
cta: "Simular o preço de venda" -> /calculadora
revisar_antes_de_publicar: autor real, conferir exemplos, data
---

# Margem ou markup? Como formar o preço de um corte de carne

**Pergunta:** quero 30% de lucro. Somo 30% no custo?

**Resposta direta:** depende do que você chama de 30%. Somar 30% ao custo é **markup** de 30%, e isso dá **23,1% de margem** sobre o preço. Para ter 30% de margem sobre o preço de venda, divida o custo por 0,70.

## As duas fórmulas

```
Margem (%) = (Preço − Custo) ÷ Preço × 100
Markup (%) = (Preço − Custo) ÷ Custo × 100

Preço para uma margem desejada = Custo ÷ (1 − Margem)
Preço para um markup desejado  = Custo × (1 + Markup)
```

- **Margem** responde: de cada R$ 100 vendidos, quanto sobra depois do custo?
- **Markup** responde: quanto eu somei em cima do custo?

## Exemplo com carne

Custo real do kg vendável: **R$ 25,00** (veja [como chegar nesse número](/blog/custo-real-por-kg-carne-desossa)).

| Objetivo | Conta | Preço/kg | Margem | Markup |
|---|---|---|---|---|
| Markup de 30% | 25 × 1,30 | R$ 32,50 | 23,1% | 30% |
| Margem de 30% | 25 ÷ 0,70 | R$ 35,71 | 30% | 42,9% |
| Vender a R$ 50 | — | R$ 50,00 | 50% | 100% |

Confira a primeira linha: (32,50 − 25) ÷ 32,50 = 0,2308 → 23,1% de margem.

A confusão entre os dois custa caro: quem quer 30% de margem e soma 30% no custo vende R$ 3,21 por kg abaixo do planejado, neste exemplo.

## Limites

- O custo aqui é o **custo médio do lote**. Cortes nobres e de segunda têm preços diferentes; a margem por corte depende de como você distribui o custo.
- Margem bruta não é lucro líquido: ainda faltam despesas da loja e impostos.
- Os preços simulados são estimativas para conferir com o mercado da sua região.

## Simule com os seus números

**[Simular o preço de venda](/calculadora)**: informe o lote, abra "Simular preço de venda" e veja margem e markup lado a lado, sem cadastro.

## Notas para revisão (não publicar)

- Exemplos conferidos com as funções `priceForMargin`, `marginOnPrice` e `markupOnCost` do produto (testes em `tests/calculations.test.mts`).
- Dados estruturados: `Article` apenas, se publicado.
