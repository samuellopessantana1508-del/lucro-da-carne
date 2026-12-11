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
import { DEMO_EXAMPLE, demoTotalCost, switchDemoCostMode } from "../src/lib/demo.ts";

import { GA4_ID, measurementPath, measurementReferrer, setGa4Preference, trackGa4Event, trackGa4Page } from "../src/lib/ga4.ts";
import { blogArticleReferrer } from "../src/lib/tracking.ts";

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

test("a troca da unidade preserva R$ 2.000 no exemplo público e volta ao valor digitado", () => {
  const initial = { costMode: "perkg", cost: "20" } as const;
  const total = switchDemoCostMode(initial, "total", 100);
  assert.equal(total.cost, "2000");
  assert.equal(demoTotalCost(total, 100), 2000);
  const result = calculateBasicLot({
    inputWeightKg: 100,
    totalCost: demoTotalCost(total, 100),
    sellableWeightKg: 80,
  });
  assert.equal(result.realCostPerSellableKg, 25);
  assert.deepEqual(switchDemoCostMode(total, "perkg", 100), initial);
});

test("total para preço por kg preserva o valor original mesmo com divisão não exata", () => {
  const initial = { costMode: "total", cost: "100,01" } as const;
  const perkg = switchDemoCostMode(initial, "perkg", 3);
  assert.equal(perkg.cost, "33,336666666667");
  assert.equal(demoTotalCost(perkg, 3), 100.01);
  assert.deepEqual(switchDemoCostMode(perkg, "total", 3), initial);
});

test("a troca limpa o custo quando o peso ou valor não permite conversão", () => {
  const perkg = { costMode: "perkg", cost: "20" } as const;
  assert.equal(switchDemoCostMode(perkg, "total", 0).cost, "");
  assert.equal(switchDemoCostMode({ costMode: "total", cost: "560" }, "perkg", -1).cost, "");
  assert.equal(switchDemoCostMode({ costMode: "perkg", cost: "inválido" }, "total", 28).cost, "");
  assert.strictEqual(switchDemoCostMode(perkg, "perkg", 0), perkg);
});

test("um lote digitado mantém R$ 560 pagos e R$ 22,40 por kg vendável", () => {
  const total = switchDemoCostMode({ costMode: "perkg", cost: "20,00" }, "total", 28);
  assert.equal(total.cost, "560");
  const result = calculateBasicLot({
    inputWeightKg: 28,
    totalCost: demoTotalCost(total, 28),
    sellableWeightKg: 25,
  });
  assert.equal(result.realCostPerSellableKg, 22.4);
});

test("atribui a visita à URL de um artigo no mesmo site, sem parâmetros", () => {
  const origin = "https://lucrodacarne.com.br";
  assert.equal(blogArticleReferrer(`${origin}/blog/planilha-de-desossa-para-acougue?x=1#modelo`, origin), "planilha-de-desossa-para-acougue");
  assert.equal(blogArticleReferrer(`${origin}/blog`, origin), null);
  assert.equal(blogArticleReferrer("https://exemplo.com/blog/planilha-de-desossa-para-acougue", origin), null);
  assert.equal(blogArticleReferrer("", origin), null);
});

test("analytics omite rotas de autenticação, IDs internos e parâmetros do referrer", () => {
  const site = "https://lucrodacarne.com.br";
  assert.equal(measurementPath("/definir-senha"), null);
  assert.equal(measurementPath("/admin"), null);
  assert.equal(measurementPath("/lote/123-abcd"), "/lote");
  assert.equal(measurementReferrer(`${site}/blog/rendimento-do-acem-no-acougue?email=teste#titulo`, site),
    `${site}/blog/rendimento-do-acem-no-acougue`);
  assert.equal(measurementReferrer("https://www.google.com/search?q=consulta", site), "https://www.google.com/");
});

test("GA4 carrega apenas após permissão e não envia valores do lote nem UTM/referrer bruto", () => {
  const values = new Map<string, string>();
  const scripts: Array<{ src: string }> = [];
  const origin = "https://lucrodacarne.com.br";
  const win = {
    location: { origin, pathname: "/calculadora" },
    localStorage: { getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value) },
    dispatchEvent: () => true,
    lucroAnalyticsLayer: [] as IArguments[],
  };
  const wDescriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  const dDescriptor = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "window", { configurable: true, value: win });
  Object.defineProperty(globalThis, "document", { configurable: true, value: {
    referrer: `${origin}/blog/rendimento-do-acem-no-acougue?email=teste`,
    createElement: () => ({ src: "" }),
    head: { appendChild: (script: { src: string }) => scripts.push(script) },
  } });
  try {
    trackGa4Page("/calculadora");
    assert.equal(trackGa4Event("blog_calculator_view"), false);
    assert.equal(scripts.length, 0);
    setGa4Preference("yes");
    trackGa4Page("/calculadora");
    assert.equal(scripts.length, 1);
    assert.match(scripts[0].src, new RegExp(GA4_ID));
    assert.equal(trackGa4Event("blog_own_calculation", { article_slug: "rendimento-do-acem-no-acougue" }), true);
    const events = win.lucroAnalyticsLayer.map((event) => Array.from(event)).filter(([kind]) => kind === "event");
    assert.deepEqual(events.map((event) => event[1]), ["page_view", "blog_own_calculation"]);
    assert.equal(events[1][2].page_referrer, `${origin}/blog/rendimento-do-acem-no-acougue`);
    assert.deepEqual(Object.keys(events[1][2]).sort(), ["article_slug", "page_location", "page_referrer", "send_to"]);
    setGa4Preference("no");
    assert.equal(trackGa4Event("blog_own_calculation"), false);
    assert.equal(scripts.length, 1);
  } finally {
    if (wDescriptor) Object.defineProperty(globalThis, "window", wDescriptor);
    else Reflect.deleteProperty(globalThis, "window");
    if (dDescriptor) Object.defineProperty(globalThis, "document", dDescriptor);
    else Reflect.deleteProperty(globalThis, "document");
  }
});
