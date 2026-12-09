import type { Cut, LotCalculation, LotStatus, CutCalculation } from "./types";

/**
 * Núcleo do cálculo de rendimento. É a única fórmula de rendimento, quebra e
 * custo por kg vendável do produto: a calculadora completa (calculateLot) e a
 * demonstração pública (calculateBasicLot) chamam esta função.
 */
export type YieldBasics = {
  inputWeightKg: number;
  totalCost: number;
  sellableWeightKg: number;
  lossWeightKg: number;
  yieldPercent: number;
  lossPercent: number;
  originalCostPerKg: number;
  realCostPerSellableKg: number;
};

export function calculateYieldBasics(
  inputWeightKg: number,
  totalCost: number,
  sellableWeightKg: number
): YieldBasics {
  const safeInput = finiteNonNegative(inputWeightKg);
  const safeCost = finiteNonNegative(totalCost);
  const safeSellable = finiteNonNegative(sellableWeightKg);
  const lossWeightKg = Math.max(0, safeInput - safeSellable);

  return {
    inputWeightKg: safeInput,
    totalCost: safeCost,
    sellableWeightKg: safeSellable,
    lossWeightKg,
    yieldPercent: safeInput > 0 ? (safeSellable / safeInput) * 100 : 0,
    lossPercent: safeInput > 0 ? (lossWeightKg / safeInput) * 100 : 0,
    originalCostPerKg: safeInput > 0 ? safeCost / safeInput : 0,
    realCostPerSellableKg: safeSellable > 0 ? safeCost / safeSellable : 0,
  };
}

/** Preço de venda por kg que entrega a margem desejada sobre o preço de venda. */
export function priceForMargin(costPerKg: number, marginPercent: number): number {
  const cost = finiteNonNegative(costPerKg);
  const margin = Math.min(finiteNonNegative(marginPercent), 99) / 100;
  return cost > 0 ? cost / (1 - margin) : 0;
}

/** Margem sobre o preço de venda: (preço - custo) / preço. */
export function marginOnPrice(costPerKg: number, salePricePerKg: number): number {
  const price = finiteNonNegative(salePricePerKg);
  return price > 0 ? ((price - finiteNonNegative(costPerKg)) / price) * 100 : 0;
}

/** Markup sobre o custo: (preço - custo) / custo. */
export function markupOnCost(costPerKg: number, salePricePerKg: number): number {
  const cost = finiteNonNegative(costPerKg);
  return cost > 0 ? ((finiteNonNegative(salePricePerKg) - cost) / cost) * 100 : 0;
}

export type BasicLotInput = {
  inputWeightKg: number;
  totalCost: number;
  sellableWeightKg: number;
  desiredMarginPercent?: number;
  salePricePerKg?: number;
};

export type BasicLotResult = YieldBasics & {
  valid: boolean;
  errors: string[];
  warnings: string[];
  suggestedMinimumPricePerKg: number;
  desiredMarginPercent: number;
  salePricePerKg: number;
  marginOnPricePercent: number;
  markupOnCostPercent: number;
};

/** Cálculo básico de lote (sem cortes) usado na demonstração pública. */
export function calculateBasicLot(input: BasicLotInput): BasicLotResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const desiredMarginPercent = finiteNonNegative(input.desiredMarginPercent ?? 0);
  const salePricePerKg = finiteNonNegative(input.salePricePerKg ?? 0);

  if (!(input.inputWeightKg > 0)) errors.push("Informe o peso comprado, maior que zero.");
  if (!(input.totalCost > 0)) errors.push("Informe quanto pagou: preço por kg ou valor total.");
  if (!(input.sellableWeightKg > 0)) {
    errors.push("Informe o peso vendável que sobrou depois da desossa e da limpeza.");
  } else if (input.inputWeightKg > 0 && input.sellableWeightKg > input.inputWeightKg) {
    errors.push("O peso vendável não pode ser maior que o peso comprado.");
  }
  if (desiredMarginPercent >= 100) {
    warnings.push("A margem sobre o preço de venda precisa ser menor que 100%. Usamos 99% como limite.");
  }

  const basics = calculateYieldBasics(
    input.inputWeightKg,
    input.totalCost,
    errors.length === 0 ? input.sellableWeightKg : 0
  );

  if (errors.length === 0 && basics.lossPercent > 25) {
    warnings.push("A quebra passou de 25%. Confira o fornecedor, o tipo de peça e o padrão de limpeza.");
  }

  return {
    ...basics,
    valid: errors.length === 0,
    errors,
    warnings,
    desiredMarginPercent,
    salePricePerKg,
    suggestedMinimumPricePerKg:
      errors.length === 0 ? priceForMargin(basics.realCostPerSellableKg, desiredMarginPercent) : 0,
    marginOnPricePercent:
      errors.length === 0 ? marginOnPrice(basics.realCostPerSellableKg, salePricePerKg) : 0,
    markupOnCostPercent:
      errors.length === 0 ? markupOnCost(basics.realCostPerSellableKg, salePricePerKg) : 0,
  };
}

/**
 * Converte texto digitado no padrão brasileiro em número.
 * "19,4" = 19,4 · "1.234,50" = 1234,5 · "1.200" = 1200 · "19.4" = 19,4 · "R$ 20" = 20 · "80 kg" = 80.
 * Qualquer outra coisa (letras no meio, duas vírgulas, "1,2,3") devolve NaN.
 */
export function parseDecimalBR(raw: string): number {
  const text = raw
    .trim()
    .replace(/^r\$\s*/i, "")
    .replace(/\s*(kg|r\$\/kg|\/kg)$/i, "")
    .replace(/\s+/g, "");
  if (!text) return NaN;
  let normalized: string | null = null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(text)) {
    normalized = text.replace(/\./g, "").replace(",", "."); // 1.234,50 ou 1.200
  } else if (/^-?\d+(,\d+)?$/.test(text)) {
    normalized = text.replace(",", "."); // 19,4
  } else if (/^-?\d+\.\d+$/.test(text)) {
    normalized = text; // 19.4 (ponto como decimal)
  } else if (/^-?,\d+$/.test(text)) {
    normalized = text.replace(",", "0."); // ,5
  }
  if (normalized === null) return NaN;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : NaN;
}

// ---------------------------------------------------------------------------
// Conta rápida: peso comprado, preço pago por kg e peso que foi para venda.
// Custo médio = (peso comprado × preço por kg) ÷ peso vendável, via calculateYieldBasics.
// ---------------------------------------------------------------------------

export type QuickField = "purchasedKg" | "pricePerKg" | "sellableKg";

export type QuickInput = Record<QuickField, string>;

export type QuickResult = {
  /** Erros por campo, para mostrar junto do campo. */
  errors: Partial<Record<QuickField, string>>;
  /** true quando há custo por kg vendável válido. */
  valid: boolean;
  /** true quando dá para mostrar rendimento (inclui peso vendável zero). */
  hasYield: boolean;
  purchasedKg: number;
  pricePerKg: number;
  sellableKg: number;
  totalPaid: number;
  yieldPercent: number;
  weightOutsideKg: number;
  /** null quando não existe custo válido (peso vendável zero ou erro). */
  costPerSellableKg: number | null;
  /** Diferença entre o custo por kg vendável e o preço da nota. */
  differenceFromInvoicePerKg: number | null;
};

function readPositive(
  raw: string,
  emptyMsg: string,
  allowZero: boolean
): { value: number; error?: string } {
  if (raw.trim() === "") return { value: NaN, error: emptyMsg };
  const n = parseDecimalBR(raw);
  if (Number.isNaN(n)) return { value: NaN, error: "Use só números, com vírgula para decimais. Ex.: 19,4" };
  if (n < 0) return { value: NaN, error: "O valor não pode ser negativo." };
  if (n === 0 && !allowZero) return { value: NaN, error: "Precisa ser maior que zero." };
  return { value: n };
}

export function calculateQuickLot(input: QuickInput): QuickResult {
  const errors: QuickResult["errors"] = {};
  const purchased = readPositive(input.purchasedKg, "Informe o peso comprado.", false);
  const price = readPositive(input.pricePerKg, "Informe o preço pago por kg.", false);
  const sellable = readPositive(input.sellableKg, "Informe o peso que foi para venda.", true);
  if (purchased.error) errors.purchasedKg = purchased.error;
  if (price.error) errors.pricePerKg = price.error;
  if (sellable.error) errors.sellableKg = sellable.error;

  if (!purchased.error && !sellable.error && sellable.value > purchased.value) {
    errors.sellableKg = "O peso para venda não pode passar do peso comprado.";
  }

  const empty: QuickResult = {
    errors,
    valid: false,
    hasYield: false,
    purchasedKg: purchased.value,
    pricePerKg: price.value,
    sellableKg: sellable.value,
    totalPaid: NaN,
    yieldPercent: NaN,
    weightOutsideKg: NaN,
    costPerSellableKg: null,
    differenceFromInvoicePerKg: null,
  };
  if (Object.keys(errors).length > 0) return empty;

  const totalPaid = purchased.value * price.value;
  const basics = calculateYieldBasics(purchased.value, totalPaid, sellable.value);
  const valid = sellable.value > 0;
  return {
    errors,
    valid,
    hasYield: true,
    purchasedKg: purchased.value,
    pricePerKg: price.value,
    sellableKg: sellable.value,
    totalPaid,
    yieldPercent: basics.yieldPercent,
    weightOutsideKg: basics.lossWeightKg,
    costPerSellableKg: valid ? basics.realCostPerSellableKg : null,
    differenceFromInvoicePerKg: valid ? basics.realCostPerSellableKg - price.value : null,
  };
}

/** Monta um lote salvável a partir da conta rápida, sem cortes e sem preço de venda. */
export function buildQuickLot(
  r: QuickResult,
  opts: { name: string; date: string; id: string; desiredMarginPercent: number }
) {
  if (!r.valid || r.costPerSellableKg === null) throw new Error("Conta incompleta: não dá para salvar.");
  return {
    name: opts.name,
    type: "outro" as const,
    supplier: "",
    date: opts.date,
    inputWeightKg: r.purchasedKg,
    costPerKg: r.pricePerKg,
    totalCost: Math.round(r.totalPaid * 100) / 100,
    desiredMarginPercent: opts.desiredMarginPercent,
    notes: "Conta rápida",
    cuts: [
      {
        id: opts.id,
        name: "Peso que foi para venda",
        category: "outro" as const,
        weightKg: r.sellableKg,
        salePricePerKg: 0,
        countsAsSellable: true,
      },
    ],
  };
}

/** Lote salvo pela conta rápida (sem cortes detalhados). */
export function isQuickLot(lot: { cuts: Cut[] }): boolean {
  return lot.cuts.length > 0 && lot.cuts.every((c) => c.countsAsSellable === true);
}

function finiteNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function calculateLot(
  inputWeightKg: number,
  totalCost: number,
  desiredMarginPercent: number,
  cuts: Cut[]
): LotCalculation {
  const warnings: string[] = [];
  const recommendations: string[] = [];

  const safeInput = Math.max(0, inputWeightKg);
  const safeCost = Math.max(0, totalCost);
  const safeCuts = cuts.map((c) => ({
    ...c,
    weightKg: Math.max(0, c.weightKg),
    salePricePerKg: Math.max(0, c.salePricePerKg),
  }));

  const totalCutsWeightKg = safeCuts.reduce((sum, c) => sum + c.weightKg, 0);
  const isSellable = (c: Cut) => c.salePricePerKg > 0 || c.countsAsSellable === true;
  const sellableWeightKg = safeCuts.filter(isSellable).reduce((sum, c) => sum + c.weightKg, 0);
  const hasSalePrices = safeCuts.some((c) => c.salePricePerKg > 0);
  const lossWeightKg = Math.max(0, safeInput - sellableWeightKg);

  if (totalCutsWeightKg > safeInput * 1.01 && safeInput > 0) {
    warnings.push(
      `O peso total dos cortes (${fmtW(totalCutsWeightKg)}) é maior que o peso de entrada (${fmtW(safeInput)}). Verifique os dados.`
    );
  }

  if (totalCutsWeightKg < safeInput * 0.8 && totalCutsWeightKg > 0) {
    warnings.push(
      "O peso total dos cortes é bem menor que o peso de entrada. Verifique se você registrou todos os cortes, incluindo perdas."
    );
  }

  if (sellableWeightKg === 0 && safeCuts.length > 0 && !safeCuts.some((c) => c.countsAsSellable)) {
    warnings.push("Nenhum corte com preço de venda foi informado.");
  }

  const { yieldPercent, lossPercent, originalCostPerKg, realCostPerSellableKg } =
    calculateYieldBasics(safeInput, safeCost, sellableWeightKg);

  const expectedRevenue = safeCuts.reduce((sum, c) => sum + c.weightKg * c.salePricePerKg, 0);
  const grossProfit = expectedRevenue - safeCost;
  const grossMarginPercent = expectedRevenue > 0 ? (grossProfit / expectedRevenue) * 100 : 0;

  const suggestedMinimumPricePerKg = priceForMargin(realCostPerSellableKg, desiredMarginPercent);

  if (desiredMarginPercent >= 100) {
    warnings.push("A margem desejada não pode ser 100% ou mais. Usando 99% como limite.");
  }

  const cutCalculations: CutCalculation[] = safeCuts.map((cut) => {
    const revenue = cut.weightKg * cut.salePricePerKg;
    const proportionalCost = isSellable(cut) ? cut.weightKg * realCostPerSellableKg : 0;
    const profit = revenue - proportionalCost;
    const marginPercent = revenue > 0 ? (profit / revenue) * 100 : 0;

    if (
      cut.salePricePerKg === 0 &&
      !cut.countsAsSellable &&
      !["perda", "osso", "sebo", "retalho"].includes(cut.category)
    ) {
      warnings.push(`O corte "${cut.name}" está sem preço de venda, mas não é perda/osso/sebo.`);
    }

    if (cut.salePricePerKg > 0 && marginPercent < 0) {
      warnings.push(`O corte "${cut.name}" está com margem negativa.`);
    }

    return {
      cutId: cut.id,
      name: cut.name,
      category: cut.category,
      weightKg: cut.weightKg,
      salePricePerKg: cut.salePricePerKg,
      revenue,
      proportionalCost,
      profit,
      marginPercent,
    };
  });

  const status = getStatus(grossMarginPercent, grossProfit);

  if (realCostPerSellableKg > originalCostPerKg && originalCostPerKg > 0) {
    recommendations.push(
      "Seu custo real por kg vendável ficou acima do custo de compra. Isso é normal após a desossa, mas exige atenção na precificação."
    );
  }

  if (lossPercent > 25) {
    recommendations.push(
      "A quebra passou de 25%. Verifique se o fornecedor, o tipo de peça ou o padrão de limpeza estão prejudicando sua margem."
    );
  }

  if (grossMarginPercent >= 20) {
    recommendations.push(
      "Este lote apresentou boa margem bruta. Salve o fornecedor para comparar com os próximos lotes."
    );
  }

  if (hasSalePrices && expectedRevenue < safeCost && safeCost > 0) {
    recommendations.push(
      "A receita prevista é menor que o custo. Revise os preços de venda dos seus cortes."
    );
  }

  const cutsWithNegativeMargin = cutCalculations.filter(
    (c) => c.salePricePerKg > 0 && c.marginPercent < 0
  );
  if (cutsWithNegativeMargin.length > 0) {
    recommendations.push(
      "O preço de venda de alguns cortes pode estar abaixo do custo real. Revise os cortes com margem negativa."
    );
  }

  return {
    totalCost: safeCost,
    inputWeightKg: safeInput,
    totalCutsWeightKg,
    sellableWeightKg,
    lossWeightKg,
    yieldPercent,
    lossPercent,
    originalCostPerKg,
    realCostPerSellableKg,
    expectedRevenue,
    grossProfit,
    grossMarginPercent,
    suggestedMinimumPricePerKg,
    status,
    hasSalePrices,
    cuts: cutCalculations,
    warnings,
    recommendations,
  };
}

function getStatus(margin: number, profit: number): LotStatus {
  if (profit < 0) return "prejuizo";
  if (margin >= 30) return "excelente";
  if (margin >= 20) return "saudavel";
  if (margin >= 10) return "atencao";
  return "risco";
}

function fmtW(kg: number): string {
  return kg.toFixed(2).replace(".", ",") + " kg";
}
