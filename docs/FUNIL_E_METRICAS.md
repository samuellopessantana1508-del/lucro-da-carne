# Funil e métricas do Lucro da Carne

Objetivo: medir cada passo do funil separadamente, sem coletar números do açougue.

## Indicador principal

**Compra confirmada por visitante de entrada** = compras aprovadas confirmadas pela Perfect Pay no período ÷ visitantes únicos que entraram no site no mesmo período.

Os passos intermediários servem de diagnóstico: mostram onde o visitante para.

## Passos e fonte de cada um

| # | Passo | Evento / fonte | Onde dispara | Observação |
|---|-------|----------------|--------------|------------|
| 1 | Visita | `page_view` (GTM) e `PageView` (Pixel) | `layout.tsx` e `TrackPageView` | Já existia. |
| 2 | Abriu o exemplo | `view_example` (dataLayer) | `DemoCalculator` ao abrir `/calculadora?exemplo=1` ou tocar em "Usar exemplo pronto" | 1 vez por sessão do navegador. |
| 3 | Primeiro cálculo válido | `first_valid_calculation` com `calc_source` = `exemplo`, `proprio` ou `conta` | Demo (quando os três campos ficam válidos) e calculadora completa (ao calcular) | 1 vez por sessão por origem. O que importa é `proprio` e `conta`: `exemplo` só mostra que o visitante viu o exemplo. |
| 4 | Pedido de conta | `signup_prompt` com `prompt_reason` | Botão "Criar conta e continuar" da demo | Mostra interesse, não cadastro. |
| 5 | Cadastro concluído | `sign_up` (GTM) e `CompleteRegistration` (Pixel) | `AuthModal` depois do `signUp` | Já existia. Dispara ao criar a conta, mesmo antes de confirmar o e-mail. |
| 6 | Início da assinatura (clique) | `checkout_click` com `plan` = `pro` ou `business` | Botão "Assinar agora" em `/planos` | **Clique, não compra.** `InitiateCheckout` continua sendo disparado pela própria página de checkout da Perfect Pay. |
| 7 | Compra confirmada | Tabela `billing_events` / `subscriptions` no Supabase (webhook Perfect Pay, `sale_status_enum = 2`) | Backend | **Fonte autorizada.** Já é idempotente por código de venda: reenvio do webhook não duplica. O `Purchase` do Pixel é disparado pela Perfect Pay. |

## O que nunca é enviado

Nenhum evento leva e-mail, nome, nome do negócio, peso, preço, custo, margem, fornecedor ou qualquer conteúdo do lote. Os eventos novos levam só o nome do evento e um rótulo fixo (`calc_source`, `prompt_reason`, `plan`). A demo calcula no navegador e não grava nada no servidor. O rascunho fica no `localStorage` do próprio navegador por até 24 horas e pode ser apagado no botão "Limpar".

## Como ligar no GTM (passo manual, não feito no código)

1. No container `GTM-WQ74TKVK`, crie acionadores de **Evento personalizado** para `view_example`, `first_valid_calculation`, `signup_prompt` e `checkout_click`.
2. Crie variáveis de camada de dados para `calc_source`, `prompt_reason` e `plan`.
3. Se houver tag do GA4 no container, crie tags de evento GA4 com esses nomes. Se não houver GA4, os eventos ficam no dataLayer sem efeito até alguém configurar.
4. Não marque `checkout_click` como conversão de compra.

## Consentimento

O site já carrega GTM e Pixel sem banner de consentimento. Este trabalho não mudou isso. Recomendação para revisão: decidir com apoio jurídico se haverá banner de cookies e, se houver, condicionar GTM e Pixel ao aceite.

## Como ler o funil (consulta sugerida)

- Visitantes únicos (GA4 ou Meta)
- ÷ `first_valid_calculation` com `calc_source = proprio`: o produto entrega valor antes do cadastro?
- ÷ `sign_up`: o pedido de conta convence?
- ÷ `checkout_click`: o preço e a oferta convencem depois do teste?
- ÷ compras aprovadas no Supabase: o checkout converte?

Contar compras sempre pelo Supabase, não pelo Pixel, para não somar reenvios ou bloqueios de navegador.
