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

/** Converte texto digitado no padrão brasileiro ("1.234,56", "20,5", "R$ 20") em número. */
export function parseDecimalBR(raw: string): number {
  const text = raw.trim().replace(/[^\d.,-]/g, "");
  if (!text) return NaN;
  let normalized = text;
  if (text.includes(",")) {
    normalized = text.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
    normalized = text.replace(/\./g, "");
  }
  const n = Number(normalized);
  return Number.isFinite(n) ? n : NaN;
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
  const sellableWeightKg = safeCuts
    .filter((c) => c.salePricePerKg > 0)
    .reduce((sum, c) => sum + c.weightKg, 0);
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

  if (sellableWeightKg === 0 && safeCuts.length > 0) {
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
    const proportionalCost = cut.salePricePerKg > 0
      ? cut.weightKg * realCostPerSellableKg
      : 0;
    const profit = revenue - proportionalCost;
    const marginPercent = revenue > 0 ? (profit / revenue) * 100 : 0;

    if (
      cut.salePricePerKg === 0 &&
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

  if (expectedRevenue < safeCost && safeCost > 0) {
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
