declare global {
  interface Window {
    fbq: (...args: unknown[]) => void;
    dataLayer: Record<string, unknown>[];
  }
}

function fbq(...args: unknown[]) {
  if (typeof window !== "undefined" && window.fbq) {
    window.fbq(...args);
  }
}

function gtmPush(data: Record<string, unknown>) {
  if (typeof window !== "undefined" && window.dataLayer) {
    window.dataLayer.push(data);
  }
}

export function trackPageView() {
  fbq("track", "PageView");
  gtmPush({ event: "page_view" });
}

export function trackInitiateCheckout(plan: string, value: number) {
  fbq("track", "InitiateCheckout", {
    content_name: plan,
    content_category: "subscription",
    currency: "BRL",
    value,
  });
  gtmPush({
    event: "initiate_checkout",
    plan,
    value,
    currency: "BRL",
  });
}

export function trackPurchase(plan: string, value: number, transactionId?: string) {
  fbq("track", "Purchase", {
    content_name: plan,
    content_category: "subscription",
    currency: "BRL",
    value,
  });
  gtmPush({
    event: "purchase",
    plan,
    value,
    currency: "BRL",
    transaction_id: transactionId || "",
  });
}

export function trackSignUp() {
  fbq("track", "CompleteRegistration");
  gtmPush({ event: "sign_up" });
}

// ---------------------------------------------------------------------------
// Eventos de intenção (funil). Nunca enviam e-mail, nome, peso, preço, fornecedor
// ou qualquer valor do lote: só o nome do evento e um rótulo fixo.
// Denominadores e definições: docs/FUNIL_E_METRICAS.md
// ---------------------------------------------------------------------------

function onceIn(store: "session" | "local", key: string): boolean {
  try {
    const s = store === "session" ? window.sessionStorage : window.localStorage;
    if (s.getItem(key)) return false;
    s.setItem(key, "1");
  } catch {
    // sem armazenamento: envia, e a deduplicação fica no GA/GTM
  }
  return true;
}

/** Visita à calculadora (home ou /calculadora). 1 vez por sessão e por página. */
export function trackCalculatorView(where: "home" | "calculadora") {
  if (typeof window === "undefined" || !onceIn("session", `ldc:evt:calculator_view:${where}`)) return;
  gtmPush({ event: "calculator_view", calc_place: where });
}

/** A pessoa abriu o exemplo de propósito (link "Ver exemplo" ou botão). A carga inicial da home não conta. */
export function trackExampleOpen() {
  if (typeof window === "undefined" || !onceIn("session", "ldc:evt:example_open")) return;
  gtmPush({ event: "example_open" });
}

/** Conta válida com valores editados (fora do exemplo). 1 vez por sessão. Não significa lote real. */
export function trackValidCalculation(kind: "rapida" | "cortes") {
  if (typeof window === "undefined" || !onceIn("session", `ldc:evt:valid_calculation:${kind}`)) return;
  gtmPush({ event: "valid_calculation", calc_kind: kind });
}

/** Clique em "Salvar este lote" (antes de qualquer login). */
export function trackSaveClick(kind: "rapida" | "cortes") {
  gtmPush({ event: "save_click", calc_kind: kind });
}

/**
 * Lote real salvo (fora do modo exemplo). Recebe quantos lotes DISTINTOS a conta tem
 * depois do salvamento para disparar second_lot_saved uma única vez por conta.
 */
export function trackLotSaved(kind: "rapida" | "cortes", distinctLots: number, accountKey: string) {
  gtmPush({ event: "lot_saved", calc_kind: kind });
  if (distinctLots >= 2 && typeof window !== "undefined" && onceIn("local", `ldc:evt:second_lot:${accountKey}`)) {
    gtmPush({ event: "second_lot_saved" });
  }
}

/** Página de planos vista. 1 vez por sessão. */
export function trackPlansView() {
  if (typeof window === "undefined" || !onceIn("session", "ldc:evt:plans_view")) return;
  gtmPush({ event: "plans_view" });
}

/**
 * Checkout iniciado = clique que leva para a Perfect Pay. NÃO é pagamento.
 * Pagamento confirmado só existe no backend (webhook da Perfect Pay).
 */
export function trackCheckoutClick(plan: string) {
  gtmPush({ event: "checkout_click", plan });
}

export function trackLead() {
  fbq("track", "Lead");
  gtmPush({ event: "generate_lead" });
}
