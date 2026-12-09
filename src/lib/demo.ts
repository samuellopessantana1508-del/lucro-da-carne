// Exemplo e rascunho da conta rápida.
// O rascunho fica só no localStorage deste navegador: não vai para o servidor, para a URL nem para analytics.

/** Lote fictício do exemplo. */
export const DEMO_EXAMPLE = {
  inputWeightKg: 100,
  costPerKg: 20,
  sellableWeightKg: 80,
  desiredMarginPercent: 30,
  salePricePerKg: 35,
} as const;

/** Mesmo exemplo, como o texto que aparece nos campos. */
export const QUICK_EXAMPLE = { purchasedKg: "100", pricePerKg: "20,00", sellableKg: "80" } as const;

export type QuickDraft = {
  purchasedKg: string;
  pricePerKg: string;
  sellableKg: string;
  name: string;
  /** A pessoa tocou em "Salvar este lote" e foi entrar ou criar conta. */
  pendingSave: boolean;
};

const DRAFT_KEY = "lucro-da-carne:conta-rapida:v2";
const LEGACY_KEYS = ["lucro-da-carne:rascunho-demo:v1"];
export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

const isText = (v: unknown, max = 40): v is string => typeof v === "string" && v.length <= max;

export function saveQuickDraft(draft: QuickDraft, now = Date.now()): boolean {
  const s = storage();
  if (!s) return false;
  try {
    s.setItem(DRAFT_KEY, JSON.stringify({ savedAt: now, draft }));
    return true;
  } catch {
    return false;
  }
}

export function loadQuickDraft(now = Date.now()): QuickDraft | null {
  const s = storage();
  if (!s) return null;
  try {
    for (const k of LEGACY_KEYS) s.removeItem(k);
    const raw = s.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt?: unknown; draft?: Partial<QuickDraft> };
    const d = parsed?.draft;
    const ok =
      typeof parsed?.savedAt === "number" &&
      now - parsed.savedAt <= DRAFT_TTL_MS &&
      d &&
      isText(d.purchasedKg) &&
      isText(d.pricePerKg) &&
      isText(d.sellableKg) &&
      isText(d.name, 80) &&
      typeof d.pendingSave === "boolean";
    if (!ok) {
      s.removeItem(DRAFT_KEY);
      return null;
    }
    return d as QuickDraft;
  } catch {
    clearQuickDraft();
    return null;
  }
}

export function clearQuickDraft(): void {
  try {
    const s = storage();
    s?.removeItem(DRAFT_KEY);
    for (const k of LEGACY_KEYS) s?.removeItem(k);
  } catch {
    // sem acesso ao armazenamento: nada a limpar
  }
}
