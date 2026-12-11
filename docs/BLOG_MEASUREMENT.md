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

## Fluxo Web dedicado

A propriedade **Lucro da Carne** na conta da IDX usa o fluxo Web para https://lucrodacarne.com.br (ID de medição G-YV09EJ3Y02). O site carrega a tag direta somente para quem permite GA4 em Preferências de medição. O contêiner do Clarity fica separado. Não duplique este ID no GTM. A medição otimizada foi desativada para a configuração inicial; mantenha as visualizações de página manuais e confira no DebugView antes de alterar esse comportamento.

- Em DebugView e Tempo real, teste artigo → calculadora por link e pelo menu → três dados fictícios. A edição de um exemplo sem digitar os três campos não deve emitir blog_own_calculation. O rótulo proprio do evento legado não é encaminhado ao GA4.
- Confira que as rotas de administração e redefinição de senha não são medidas, que não passam parâmetros de URL e que a tag não carrega sem autorização.
- Cadastre article_slug como dimensão personalizada com escopo de evento se precisar segmentar por artigo nos relatórios.
- No Search Console, filtre as páginas do blog e acompanhe impressões e cliques. Para verificar uma página nova, use a Inspeção de URL; sitemap e teste ao vivo não confirmam indexação.

Se o Clarity já estiver funcionando e o acesso ao projeto estiver disponível, use um funil ordenado de artigo do blog para /calculadora como leitura complementar. Ele mede a passagem, não o cálculo com os próprios dados.
