import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildQuickLot,
  calculateBasicLot,
  calculateLot,
  calculateQuickLot,
  isQuickLot,
  calculateYieldBasics,
  markupOnCost,
  marginOnPrice,
  parseDecimalBR,
  priceForMargin,
} from "../src/lib/calculations.ts";
import { DEMO_EXAMPLE } from "../src/lib/demo.ts";

const close = (actual: number, expected: number, msg?: string) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, msg ?? `${actual} != ${expected}`);

test("exemplo da demo: 100 kg a R$ 20/kg, 80 kg vendáveis", () => {
  const r = calculateBasicLot({
    inputWeightKg: DEMO_EXAMPLE.inputWeightKg,
    totalCost: DEMO_EXAMPLE.inputWeightKg * DEMO_EXAMPLE.costPerKg,
    sellableWeightKg: DEMO_EXAMPLE.sellableWeightKg,
    desiredMarginPercent: DEMO_EXAMPLE.desiredMarginPercent,
    salePricePerKg: DEMO_EXAMPLE.salePricePerKg,
  });
  assert.equal(r.valid, true);
  close(r.yieldPercent, 80);
  close(r.lossPercent, 20);
  close(r.lossWeightKg, 20);
  close(r.originalCostPerKg, 20);
  close(r.realCostPerSellableKg, 25);
});

test("calculadora completa e demo usam a mesma fórmula", () => {
  const full = calculateLot(100, 2000, 30, [
    { id: "a", name: "Alcatra", category: "corte_nobre", weightKg: 50, salePricePerKg: 45 },
    { id: "b", name: "Moída", category: "moida", weightKg: 30, salePricePerKg: 30 },
    { id: "c", name: "Sebo", category: "sebo", weightKg: 20, salePricePerKg: 0 },
  ]);
  const basic = calculateYieldBasics(100, 2000, 80);
  close(full.yieldPercent, basic.yieldPercent);
  close(full.lossPercent, basic.lossPercent);
  close(full.realCostPerSellableKg, basic.realCostPerSellableKg);
  close(full.suggestedMinimumPricePerKg, priceForMargin(25, 30));
  // Rateio por corte inalterado: custo proporcional = peso x custo médio vendável.
  close(full.cuts[0].proportionalCost, 50 * 25);
  close(full.cuts[2].proportionalCost, 0);
});

test("margem sobre preço versus markup sobre custo", () => {
  close(marginOnPrice(25, 50), 50);
  close(markupOnCost(25, 50), 100);
  close(priceForMargin(25, 30), 25 / 0.7);
  close(priceForMargin(25, 150), 25 / 0.01, "margem limitada a 99%");
  assert.equal(markupOnCost(0, 10), 0);
  assert.equal(marginOnPrice(10, 0), 0);
});

test("validação: sem peso vendável, vendável maior que comprado, campos zerados", () => {
  const semVendavel = calculateBasicLot({ inputWeightKg: 100, totalCost: 2000, sellableWeightKg: 0 });
  assert.equal(semVendavel.valid, false);
  assert.equal(semVendavel.realCostPerSellableKg, 0);
  assert.match(semVendavel.errors.join(" "), /peso vendável/);

  const maior = calculateBasicLot({ inputWeightKg: 100, totalCost: 2000, sellableWeightKg: 120 });
  assert.equal(maior.valid, false);

  const vazio = calculateBasicLot({ inputWeightKg: 0, totalCost: 0, sellableWeightKg: 0 });
  assert.equal(vazio.errors.length, 3);

  const nan = calculateYieldBasics(Number.NaN, Infinity, -5);
  assert.deepEqual([nan.yieldPercent, nan.realCostPerSellableKg], [0, 0]);
});

test("quebra alta gera aviso", () => {
  const r = calculateBasicLot({ inputWeightKg: 100, totalCost: 2000, sellableWeightKg: 70 });
  assert.equal(r.valid, true);
  assert.match(r.warnings.join(" "), /25%/);
});

test("vírgula decimal e separador de milhar", () => {
  assert.equal(parseDecimalBR("20,5"), 20.5);
  assert.equal(parseDecimalBR("1.234,56"), 1234.56);
  assert.equal(parseDecimalBR("1.200"), 1200);
  assert.equal(parseDecimalBR("R$ 20"), 20);
  assert.equal(parseDecimalBR("20.5"), 20.5);
  assert.equal(parseDecimalBR("19,4"), 19.4, "19,4 nunca vira 194");
  assert.equal(parseDecimalBR("1.234,50"), 1234.5, "1.234,50 nunca vira 1,23");
  assert.equal(parseDecimalBR("80 kg"), 80);
  assert.equal(parseDecimalBR(" 0,5 "), 0.5);
  assert.equal(parseDecimalBR("-3"), -3);
  assert.ok(Number.isNaN(parseDecimalBR("")));
  assert.ok(Number.isNaN(parseDecimalBR("abc")));
  assert.ok(Number.isNaN(parseDecimalBR("1a2")), "letra no meio é inválido");
  assert.ok(Number.isNaN(parseDecimalBR("1,2,3")));
});

const q = (purchasedKg: string, pricePerKg: string, sellableKg: string) =>
  calculateQuickLot({ purchasedKg, pricePerKg, sellableKg });

test("conta rápida: 100 kg x R$ 20 / 80 kg = R$ 25,00", () => {
  const r = q("100", "20,00", "80");
  assert.equal(r.valid, true);
  close(r.costPerSellableKg!, 25);
  close(r.yieldPercent, 80);
  close(r.weightOutsideKg, 20);
  close(r.differenceFromInvoicePerKg!, 5);
  close(r.totalPaid, 2000);
});

test("conta rápida: 20 kg x R$ 24 / 19,4 kg = R$ 24,74", () => {
  const r = q("20", "24", "19,4");
  assert.equal(r.valid, true);
  assert.equal(r.costPerSellableKg!.toFixed(2), "24.74");
  assert.equal(r.yieldPercent.toFixed(1), "97.0");
  close(r.weightOutsideKg, 0.6);
});

test("conta rápida: peso integral (vendável igual ao comprado) é aceito", () => {
  const r = q("50", "30", "50");
  assert.equal(r.valid, true);
  close(r.costPerSellableKg!, 30);
  close(r.yieldPercent, 100);
  close(r.weightOutsideKg, 0);
});

test("conta rápida: vazios, zero, negativos, texto inválido e vendável maior", () => {
  const vazio = q("", "", "");
  assert.equal(vazio.valid, false);
  assert.deepEqual(Object.keys(vazio.errors).sort(), ["pricePerKg", "purchasedKg", "sellableKg"]);

  assert.match(q("0", "20", "0").errors.purchasedKg!, /maior que zero/);
  assert.match(q("100", "0", "80").errors.pricePerKg!, /maior que zero/);
  assert.match(q("-100", "20", "80").errors.purchasedKg!, /negativo/);
  assert.match(q("100", "-20", "80").errors.pricePerKg!, /negativo/);
  assert.match(q("100", "20", "-1").errors.sellableKg!, /negativo/);
  assert.match(q("10o", "20", "80").errors.purchasedKg!, /números/);
  assert.match(q("100", "20", "120").errors.sellableKg!, /passar do peso comprado/);
  // erro num campo não apaga os outros valores lidos
  const parcial = q("100", "abc", "80");
  assert.equal(parcial.purchasedKg, 100);
  assert.equal(parcial.sellableKg, 80);
});

test("conta rápida: peso vendável zero dá 0% de rendimento e nenhum custo por kg", () => {
  const r = q("100", "20", "0");
  assert.equal(r.valid, false);
  assert.equal(r.hasYield, true);
  assert.equal(r.yieldPercent, 0);
  assert.equal(r.costPerSellableKg, null);
  assert.deepEqual(r.errors, {});
});

test("lote salvo pela conta rápida reproduz a mesma conta e não aparece como prejuízo", () => {
  const r = q("20", "24", "19,4");
  const lot = buildQuickLot(r, { name: "Teste", date: "2026-12-09", id: "x", desiredMarginPercent: 30 });
  assert.equal(isQuickLot(lot), true);
  const calc = calculateLot(lot.inputWeightKg, lot.totalCost, lot.desiredMarginPercent, lot.cuts);
  assert.equal(calc.hasSalePrices, false);
  assert.equal(calc.realCostPerSellableKg.toFixed(2), "24.74");
  assert.equal(calc.yieldPercent.toFixed(1), "97.0");
  assert.equal(calc.warnings.length, 0);
  assert.ok(!calc.recommendations.some((t) => /receita prevista/i.test(t)));
  assert.throws(() => buildQuickLot(q("100", "20", "0"), { name: "x", date: "2026-12-09", id: "y", desiredMarginPercent: 30 }));
});

test("lotes antigos (sem a marca da conta rápida) continuam com o mesmo resultado", () => {
  const cuts = [
    { id: "a", name: "Alcatra", category: "corte_nobre" as const, weightKg: 50, salePricePerKg: 45 },
    { id: "b", name: "Sebo", category: "sebo" as const, weightKg: 20, salePricePerKg: 0 },
  ];
  const calc = calculateLot(100, 2000, 30, cuts);
  close(calc.sellableWeightKg, 50);
  close(calc.realCostPerSellableKg, 40);
  assert.equal(calc.hasSalePrices, true);
  assert.equal(isQuickLot({ cuts }), false);
});
