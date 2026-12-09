# Funil e métricas do Lucro da Carne

Objetivo: medir intenção passo a passo, sem coletar números do açougue. Clique, cadastro e exemplo aberto **não são venda**.

## Indicador principal

**Pagamento confirmado por visitante da calculadora** = pagamentos aprovados registrados no Supabase pela Perfect Pay no período ÷ sessões com `calculator_view` no mesmo período.

## Eventos (dataLayer do GTM `GTM-WQ74TKVK`)

| # | Passo | Evento | Quando dispara | Deduplicação |
|---|-------|--------|----------------|--------------|
| 1 | Visita à calculadora | `calculator_view` (`calc_place` = `home` ou `calculadora`) | A conta rápida aparece na tela | 1 por sessão e por lugar |
| 2 | Exemplo aberto | `example_open` | Link "Ver exemplo" (`/calculadora?exemplo=1`) ou botão "Ver o exemplo de novo". **A carga inicial da home, que já mostra o exemplo, não conta.** | 1 por sessão |
| 3 | Cálculo válido com valores editados | `valid_calculation` (`calc_kind` = `rapida` ou `cortes`) | Conta válida depois de a pessoa trocar os números do exemplo. Não indica lote real. | 1 por sessão e por tipo |
| 4 | Clique para salvar | `save_click` (`calc_kind`) | Toque em "Salvar este lote" (antes de qualquer login) | a cada clique |
| 5 | Cadastro concluído | `sign_up` (GTM) e `CompleteRegistration` (Pixel) | Conta criada no modal | a cada cadastro (já existia) |
| 6 | Lote real salvo | `lot_saved` (`calc_kind`) | Gravação confirmada de um lote fora do modo exemplo | a cada lote salvo |
| 7 | Segundo lote real distinto | `second_lot_saved` | A conta passa a ter 2 lotes com números diferentes (peso, valor pago e peso vendável) | 1 vez por conta neste navegador |
| 8 | Planos vistos | `plans_view` | Abertura de `/planos` | 1 por sessão |
| 9 | Checkout iniciado | `checkout_click` (`plan` = `pro` ou `business`) | Clique em "Ir para o pagamento na Perfect Pay". **Não é pagamento.** | a cada clique |
| 10 | Pagamento confirmado | Supabase: `billing_events` / `subscriptions` (Perfect Pay, `sale_status_enum = 2`) | Backend, idempotente por código de venda | — |

Recarregar a página não repete 1, 2, 3 e 8 (deduplicados por sessão). 6 e 7 só disparam depois que o servidor confirma a gravação.

## Denominadores do funil (leitura sugerida)

- Exemplo aberto ÷ visitas à calculadora
- Cálculo válido editado ÷ visitas à calculadora (o produto entrega valor sem cadastro?)
- Clique para salvar ÷ cálculo válido editado (a pessoa quer guardar?)
- Cadastro ÷ clique para salvar (o pedido de conta convence?)
- Lote real salvo ÷ cadastro (o fluxo termina?)
- **Segundo lote distinto ÷ lote real salvo** (o histórico tem utilidade? principal sinal de retenção)
- Checkout iniciado ÷ planos vistos
- Pagamento confirmado ÷ checkout iniciado (contar sempre pelo Supabase)

## O que nunca é enviado

Nenhum evento leva e-mail, nome, nome do açougue, peso, preço, custo, fornecedor ou qualquer valor do lote. Só o nome do evento e um rótulo fixo (`calc_place`, `calc_kind`, `plan`). O rascunho da conta fica só no `localStorage` deste navegador (até 24 h) e é apagado ao salvar ou em "Calcular outro lote".

## Atribuição

Os parâmetros de origem que o GTM/GA4 já captura (UTM, referenciador) continuam como estão. Para marcar uma aula ou um link de busca, use UTM no link (`?utm_source=aula&utm_medium=...`). Nada de origem é guardado no banco.

## Pendências para o dono decidir

1. **Possível dupla contagem de compra no Meta.** `src/app/conta/page.tsx` dispara `Purchase` no navegador quando o backend confirma a assinatura nos últimos 5 minutos. A Perfect Pay também dispara `Purchase`. Se as duas tags chegam ao mesmo pixel, a venda conta duas vezes. Não foi alterado neste sprint.
2. **Consentimento.** O site carrega GTM e Pixel sem banner de consentimento. Nenhum rastreador novo foi instalado.
3. **Ligar no GTM:** criar acionadores de evento personalizado para os nomes acima e variáveis de camada de dados `calc_place`, `calc_kind`, `plan`. Não marcar `checkout_click` como conversão de compra.
