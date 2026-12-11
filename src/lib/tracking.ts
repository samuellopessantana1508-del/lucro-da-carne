import { getGa4Preference, trackGa4Event } from "./ga4.ts";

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
  trackGa4Event("sign_up", { method: "email" });
}

// Eventos de funil da demonstração. Nunca enviam e-mail, nome, peso, preço ou
// qualquer dado do lote: só o nome do evento e a origem (exemplo ou próprio).
function oncePerSession(key: string): boolean {
  try {
    if (window.sessionStorage.getItem(key)) return false;
    window.sessionStorage.setItem(key, "1");
  } catch {
    // sem sessionStorage: envia mesmo assim, a deduplicação fica por conta do GA/GTM
  }
  return true;
}

export function trackExampleOpened() {
  if (typeof window === "undefined" || !oncePerSession("ldc:evt:view_example")) return;
  gtmPush({ event: "view_example" });
  trackGa4Event("view_example");
}

export function trackFirstValidCalculation(source: "exemplo" | "proprio" | "conta") {
  if (typeof window === "undefined" || !oncePerSession(`ldc:evt:first_calc:${source}`)) return;
  gtmPush({ event: "first_valid_calculation", calc_source: source });
  if (source !== "proprio") trackGa4Event("first_valid_calculation", { calc_source: source });
}

export function blogArticleReferrer(referrer: string, origin: string): string | null {
  try {
    const url = new URL(referrer);
    if (url.origin !== origin) return null;
    return /^\/blog\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(url.pathname)?.[1] ?? null;
  } catch {
    return null;
  }
}

export function trackBlogCalculator(event: "blog_calculator_view" | "blog_own_calculation") {
  if (typeof window === "undefined") return;
  const article = blogArticleReferrer(document.referrer, window.location.origin);
  if (!article) return;
  if (oncePerSession(`ldc:evt:${event}:${article}`)) gtmPush({ event, article_slug: article });
  if (getGa4Preference() === "yes" && oncePerSession(`ldc:ga4:${event}:${article}`)) {
    trackGa4Event(event, { article_slug: article });
  }
}

export function trackFunnelStage(stage: "lot_saved" | "view_plans") {
  if (typeof window === "undefined" || !oncePerSession(`ldc:evt:${stage}`)) return;
  gtmPush({ event: stage });
  trackGa4Event(stage);
}

export function trackSignupPrompt(reason: "salvar" | "cortes" | "historico") {
  gtmPush({ event: "signup_prompt", prompt_reason: reason });
  trackGa4Event("signup_prompt", { prompt_reason: reason });
}

export function trackCheckoutClick(plan: string) {
  // Clique no botão de assinar. NÃO é compra: a compra é confirmada pela Perfect Pay (webhook).
  gtmPush({ event: "checkout_click", plan });
  if (plan === "pro" || plan === "business") trackGa4Event("checkout_click", { plan });
}

export function trackLead() {
  fbq("track", "Lead");
  gtmPush({ event: "generate_lead" });
}
