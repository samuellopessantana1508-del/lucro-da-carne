# Como medir o caminho do guia à calculadora

O relatório Páginas do Search Console responde quantos cliques do Google chegaram a /blog/. Ele não mede navegação interna. No Google Tag Manager, os eventos novos e existentes abaixo entram no dataLayer, sem peso, valores, e-mail ou identificação de lote.

| Evento | O que conta |
| --- | --- |
| blog_calculator_view | Chegada à calculadora a partir da URL de um artigo, no mesmo domínio, com referência disponível. |
| blog_own_calculation | Resultado válido na demonstração depois de a pessoa digitar os três campos: peso comprado, custo e peso vendável. Abrir um exemplo, trocar apenas a unidade ou mudar só a margem não conta. |

As duas medições do blog são limitadas a uma ocorrência por artigo e sessão do navegador. O parâmetro article_slug leva só o slug, sem parâmetros da URL. Uma chegada sem referência não é atribuída. Os eventos não distinguem sozinhos quem veio do Google; no GA4, aplique o canal da sessão e confira a página de entrada. Para a entrada no guia, use page_view com caminho /blog/ junto do canal Organic Search.

## Mapa de tags e validação

| Etapa | Evento do dataLayer | Evento do GA4 | Parâmetros permitidos |
| --- | --- | --- | --- |
| Página inicial e navegação | page_view nas trocas de rota | page_view | page_location, page_referrer sem PII |
| Artigo → calculadora | blog_calculator_view | blog_calculator_view | article_slug |
| Cálculo com dados próprios no caminho do blog | blog_own_calculation | blog_own_calculation | article_slug |
| Exemplo aberto | view_example | view_example | nenhum |
| Qualquer primeiro cálculo válido | first_valid_calculation | first_valid_calculation | calc_source: exemplo, proprio ou conta; proprio também inclui edição de exemplo e não serve como prova de dados próprios |
| Convite de cadastro | signup_prompt | signup_prompt | prompt_reason |
| Cadastro aceito pelo sistema | sign_up | sign_up | method: email; pode ainda exigir confirmação |
| Primeiro lote salvo em cada sessão autenticada | lot_saved | lot_saved | nenhum; só após retorno bem-sucedido, não no clique |
| Página de planos | view_plans | view_plans | nenhum |
| Clique para sair para o checkout | checkout_click | checkout_click | plan; não prova que abriu o checkout ou pagou |
| Cobrança confirmada | provedor de pagamento | purchase, após integração verificada | transaction_id da cobrança, currency BRL, value real e items |

Evite contar page_view duas vezes. Use a tag do Google para a visualização inicial e escolha **um** método para a navegação do aplicativo: Histórico na medição otimizada ou o evento page_view emitido após navegação, nunca ambos. Preserve o Microsoft Clarity já publicado. Valide consentimento conforme a configuração vigente e não envie dados de lote, cadastro ou contatos.

Não encaminhe como receita o purchase legado disparado pela página da conta: ele usa valor de tabela, depende de retorno recente à página e usa identificador de assinatura. Para o GA4, só habilite receita após teste autorizado com cobrança aprovada pelo provedor e deduplicação por identificador único da cobrança. Não marque checkout_click como venda.

## Ativação no Google Tag Manager

1. No contêiner do site, confirme qual fluxo Web do GA4 pertence a lucrodacarne.com.br e seu ID de medição. Não reutilize uma propriedade de outro negócio.
2. Use uma tag do Google para o fluxo confirmado. Crie os gatilhos de evento personalizado das etapas verificadas na tabela e passe article_slug como parâmetro. Se precisar segmentar por artigo nos relatórios, cadastre também uma dimensão personalizada com escopo de evento.
3. No modo de prévia do Tag Manager e no DebugView do GA4, teste artigo → calculadora → três dados fictícios. O teste de exemplo não deve contar como cálculo com dados próprios. Verifique destino, consentimento e ausência de duplicação antes de publicar o contêiner.
4. No Search Console, filtre as páginas do blog e acompanhe impressões e cliques. Para verificar uma página nova, use a Inspeção de URL; cadastro do sitemap e um teste com a URL publicada não confirmam indexação.

Se o Clarity já estiver funcionando e o acesso ao projeto estiver disponível, use um funil ordenado de artigo do blog para /calculadora como leitura complementar. Ele mede a passagem, não o cálculo com os próprios dados.
