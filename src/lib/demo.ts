// Dados e rascunho da demonstração pública da calculadora.
// O rascunho fica só no navegador (localStorage): não vai para o servidor nem para analytics.

/** Lote fictício usado em "Ver um exemplo pronto". */
export const DEMO_EXAMPLE = {
  inputWeightKg: 100,
  costPerKg: 20,
  sellableWeightKg: 80,
  desiredMarginPercent: 30,
  salePricePerKg: 35,
} as const;

export type DemoDraft = {
  inputWeightKg: number;
  costMode: "perkg" | "total";
  costPerKg: number;
  totalCost: number;
  sellableWeightKg: number;
  desiredMarginPercent: number;
  salePricePerKg: number;
};

const DRAFT_KEY = "lucro-da-carne:rascunho-demo:v1";
export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

type StoredDraft = { savedAt: number; draft: DemoDraft };

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

export function saveDemoDraft(draft: DemoDraft, now = Date.now()): boolean {
  const s = storage();
  if (!s) return false;
  try {
    s.setItem(DRAFT_KEY, JSON.stringify({ savedAt: now, draft } satisfies StoredDraft));
    return true;
  } catch {
    return false;
  }
}

export function loadDemoDraft(now = Date.now()): DemoDraft | null {
  const s = storage();
  if (!s) return null;
  try {
    const raw = s.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDraft;
    const d = parsed?.draft;
    const valid =
      isFiniteNumber(parsed?.savedAt) &&
      now - parsed.savedAt <= DRAFT_TTL_MS &&
      d &&
      (d.costMode === "perkg" || d.costMode === "total") &&
      [d.inputWeightKg, d.costPerKg, d.totalCost, d.sellableWeightKg, d.desiredMarginPercent, d.salePricePerKg].every(
        isFiniteNumber
      );
    if (!valid) {
      s.removeItem(DRAFT_KEY);
      return null;
    }
    return d;
  } catch {
    clearDemoDraft();
    return null;
  }
}

export function clearDemoDraft(): void {
  try {
    storage()?.removeItem(DRAFT_KEY);
  } catch {
    // sem acesso ao armazenamento: nada a limpar
  }
}
