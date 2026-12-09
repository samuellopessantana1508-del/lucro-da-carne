import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateBasicLot,
  calculateLot,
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
  assert.ok(Number.isNaN(parseDecimalBR("")));
  assert.ok(Number.isNaN(parseDecimalBR("abc")));
});
