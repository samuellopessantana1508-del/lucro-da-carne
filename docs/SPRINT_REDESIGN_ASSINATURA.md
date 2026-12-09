# Sprint: redesign da experiência e do caminho até a assinatura

Branch: `redesign/caminho-assinatura`. **Não publicado.** Produção continua na `main`.

## Jornada testada

Ver uma conta útil → calcular com os próprios números → salvar → consultar no próximo lote → decidir se vale assinar.

## O que mudou

| Área | Antes | Depois |
|---|---|---|
| Home | Título e dois botões; conta só em outra página | Conta funcional no primeiro bloco, com exemplo identificado (100 kg, R$ 20/kg, 80 kg → R$ 25,00/kg) e botão "Calcular meu lote" |
| Campos | Três campos com alternância por kg/total e simulação de preço | Três campos com rótulo fixo: Peso comprado (kg), Preço pago por kg (R$), Peso que foi para venda (kg). Erro junto do campo, sem apagar o que foi digitado |
| Resultado | Custo, rendimento, quebra e simulação | Custo médio de compra por kg vendável em destaque, a conta em uma linha, diferença para a nota, rendimento e peso fora do vendável |
| Salvar | "Criar conta e continuar" | "Salvar este lote" com motivo. Sem conta: abre o cadastro dizendo por quê, guarda os números só no aparelho e salva sozinho depois do login, sem redigitar |
| Histórico | Status, rendimento, receita e lucro; anônimo via "Nenhum lote salvo" | Data, custo por kg vendável e rendimento em destaque; anônimo vê "Seus lotes ficam na sua conta" com Entrar |
| Lote da conta rápida | Não existia | Salvo no mesmo `cuts` JSON com a linha `countsAsSellable`. Sem preço de venda: não aparece como "Prejuízo", sem PDF, fora de lucro e margem no dashboard |
| Calculadora interna | Só corte a corte | Abas "Conta rápida" e "Corte a corte"; teste vencido mantém a conta rápida grátis |
| Planos | Lista de planos | O que é grátis, teste e pago; anual com total cobrado; renovação; aviso do mesmo e-mail antes de sair; botão "Ir para o pagamento na Perfect Pay"; estados aguardando, confirmado, não aprovado e encerrado |
| Login | Modal sem motivo | Motivo da conta, modo inicial, rótulos ligados aos campos, Esc fecha, rolagem com teclado aberto |
| Acessibilidade | Foco fraco nos campos | Foco visível vinho (branco no cabeçalho), teclado decimal, áreas de toque maiores, sem rolagem lateral |

## Regras preservadas

- Nenhuma coluna, tabela, política de RLS ou função do banco alterada.
- `calculateLot` dá o mesmo resultado para todos os lotes já salvos (teste automatizado).
- Integração Perfect Pay, liberação de acesso e URLs externas intocadas. O acesso só é liberado pelo mecanismo existente no backend.
- `/calculadora?exemplo=1` continua abrindo o exemplo, sem login.
- Blog, sitemap, canonical e Search Console sem mudanças.

## Como abrir o preview

```bash
git fetch origin redesign/caminho-assinatura
git checkout redesign/caminho-assinatura
npm ci
npm run dev
```

Abra `http://localhost:3000`. Com o `.env.local` de produção, login e salvamento falam com o Supabase real: use uma conta de teste. Sem `.env.local`, o app roda em modo local (salva no navegador).

## Como reproduzir o fluxo principal

1. Aba anônima no celular (ou 360 px no navegador). Home: veja R$ 25,00/kg.
2. "Calcular meu lote". Digite 20 / 24 / 19,4 → R$ 24,74/kg, 97% e 0,6 kg fora do vendável.
3. "Salvar este lote" → cadastro com motivo. Entre com uma conta de teste → o lote é salvo sozinho.
4. "Ver meus lotes" → o lote aparece com data, custo por kg e rendimento.
5. "Calcular outro lote", salve um segundo lote diferente → aparece embaixo do primeiro.
6. `/planos` → aviso do e-mail, botão de pagamento (não pagar), estado "aguardando".

## Checagens feitas

- `npm test`: 13 testes da conta (inclui 100×20/80, 20×24/19,4, vazio, zero, negativo, texto inválido, maior que o comprado, peso integral, 1.234,50 e lotes antigos inalterados).
- `npm run lint` (1 aviso antigo do GTM), `npm run typecheck`, `npm run build`, `npm run test:perfectpay` (23 cenários), `npm run test:launch` (24 checagens).
- Navegador (Playwright), 360 e 390 px e desktop: exemplo, edição com vírgula, erros, rascunho fora da URL, recarga, Esc, ordem de Tab com foco visível, sem rolagem lateral.
- Login, cadastro com confirmação de e-mail, recuperação de senha, retomada do rascunho, histórico, teste vencido e estados de pagamento com o Supabase simulado no navegador.
- RLS real em PostgreSQL 16 local com `supabase-schema.sql`: loja A não lê, altera, apaga nem grava lotes da loja B; anônimo barrado; teste vencido não grava.

## O que não foi testado

- Supabase real, e-mail de confirmação de verdade e checkout real da Perfect Pay (sem sandbox disponível; nenhuma compra feita).
- Teclado virtual de celular real e leitor de tela real (VoiceOver/TalkBack).

## Pendências e achados para decisão

1. **Possível dupla contagem de `Purchase` no Meta** (`/conta` dispara no navegador e a Perfect Pay também). Ver `docs/FUNIL_E_METRICAS.md`.
2. **Schema divergente:** `supabase-schema.sql` ainda bloqueia por "limite de usos grátis" e as migrations novas usam teste de 3 dias. A migration `20260711140000` depende de `public.plans`, que nenhuma migration anterior cria. Vale alinhar antes de recriar o banco em outro ambiente.
3. **Comparação entre lotes:** hoje o histórico mostra os lotes lado a lado com o mesmo critério (custo por kg vendável). Uma comparação automática ("R$ x/kg a mais que o lote anterior do mesmo fornecedor") é proposta separada, não implementada.
4. **"Calcular outro lote" no celular com teclado aberto:** o botão fica abaixo do resultado; com o teclado aberto, a pessoa fecha o teclado ("OK") para ver. Validar no teste com donos.

## Antes e depois

Capturas em `docs/sprint-capturas/`.
