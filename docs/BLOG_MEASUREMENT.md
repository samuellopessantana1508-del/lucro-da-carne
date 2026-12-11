# Como medir o caminho do guia à calculadora

O relatório Páginas do Search Console responde quantos cliques do Google chegaram a /blog/. Ele não mede navegação interna. No Google Tag Manager, os novos eventos abaixo entram no dataLayer, sem peso, valores, e-mail ou identificação de lote.

| Evento | O que conta |
| --- | --- |
| blog_calculator_view | Chegada à calculadora a partir da URL de um artigo, no mesmo domínio, com referência disponível. |
| blog_own_calculation | Resultado válido na demonstração depois de a pessoa digitar os três campos: peso comprado, custo e peso vendável. Abrir um exemplo, trocar apenas a unidade ou mudar só a margem não conta. |

Os eventos são limitados a uma ocorrência por artigo e sessão do navegador. O parâmetro article_slug leva só o slug, sem parâmetros da URL. Uma chegada sem referência não é atribuída. Os eventos não distinguem sozinhos quem veio do Google; para medir orgânico em GA4, aplique o canal da sessão e confira a página de entrada.

## Ativação no Google Tag Manager

1. No contêiner do site, confirme qual fluxo Web do GA4 pertence a lucrodacarne.com.br e seu ID de medição. Não reutilize uma propriedade de outro negócio.
2. Use uma tag do Google para o fluxo confirmado. Crie os gatilhos de evento personalizado para os dois nomes da tabela e passe article_slug como parâmetro. Se precisar segmentar por artigo nos relatórios, cadastre também uma dimensão personalizada com escopo de evento.
3. No modo de prévia do Tag Manager e no DebugView do GA4, teste artigo → calculadora → três dados fictícios. O teste de exemplo não deve contar como cálculo com dados próprios. Verifique destino, consentimento e ausência de duplicação antes de publicar o contêiner.
4. No Search Console, filtre as páginas do blog e acompanhe impressões e cliques. Para verificar uma página nova, use a Inspeção de URL; cadastro do sitemap e um teste com a URL publicada não confirmam indexação.

Se o Clarity já estiver funcionando e o acesso ao projeto estiver disponível, use um funil ordenado de artigo do blog para /calculadora como leitura complementar. Ele mede a passagem, não o cálculo com os próprios dados.
