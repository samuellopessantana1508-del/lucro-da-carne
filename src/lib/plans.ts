import type { SubscriptionPlan } from "./database.types";

export type AppPlan = {
  id: SubscriptionPlan;
  name: string;
  price: string;
  cadence: string;
  badge?: string;
  lotLimit: string;
  description: string;
  features: string[];
  checkoutUrl?: string;
};

export const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  gratis: "Gratuito",
  pro: "Mensal",
  business: "Anual",
};

export const PLAN_DISPLAY_ORDER: SubscriptionPlan[] = ["gratis", "pro", "business"];

export const FREE_TRIAL_DAYS = 3;

export const PLAN_DEFAULT_LIMITS: Record<SubscriptionPlan, number> = {
  gratis: 9999,
  pro: 9999,
  business: 9999,
};

export const APP_PLANS: AppPlan[] = [
  {
    id: "gratis",
    name: PLAN_LABELS.gratis,
    price: "R$ 0",
    cadence: `${FREE_TRIAL_DAYS} dias grátis`,
    lotLimit: `Uso ilimitado por ${FREE_TRIAL_DAYS} dias`,
    description: "Para testar tudo com os seus lotes antes de assinar. Sem cartão.",
    features: [
      `Cálculos ilimitados por ${FREE_TRIAL_DAYS} dias`,
      "Salvar lotes e consultar o histórico",
      "Corte a corte: custo e lucro por corte",
      "Relatório copiável e PDF",
      `Depois dos ${FREE_TRIAL_DAYS} dias, assine para continuar usando`,
    ],
  },
  {
    id: "pro",
    name: PLAN_LABELS.pro,
    price: "R$ 49,90",
    cadence: "cobrados por mês · renova todo mês até você cancelar",
    badge: "Mais indicado",
    lotLimit: "Uso ilimitado",
    description: "Acesso completo, pago mês a mês.",
    features: [
      "Lotes e cálculos ilimitados",
      "Dashboard por lote e fornecedor",
      "PDFs para conferência interna",
      "Histórico seguro na nuvem",
    ],
    checkoutUrl:
      process.env.NEXT_PUBLIC_PERFECTPAY_MONTHLY_CHECKOUT_URL ||
      process.env.NEXT_PUBLIC_KIRVANO_PRO_CHECKOUT_URL,
  },
  {
    id: "business",
    name: PLAN_LABELS.business,
    price: "R$ 149,90",
    cadence: "cobrados uma vez por ano (equivale a R$ 12,49/mês) · renova todo ano até você cancelar",
    lotLimit: "Uso ilimitado",
    description: "O mesmo acesso completo, pago uma vez por ano.",
    features: [
      "Lotes e cálculos ilimitados",
      "Dashboard por lote e fornecedor",
      "PDFs para conferência interna",
      "Histórico seguro na nuvem",
    ],
    checkoutUrl:
      process.env.NEXT_PUBLIC_PERFECTPAY_ANNUAL_CHECKOUT_URL ||
      process.env.NEXT_PUBLIC_KIRVANO_BUSINESS_CHECKOUT_URL,
  },
];

export function getPlanLabel(plan?: SubscriptionPlan | null): string {
  return plan ? PLAN_LABELS[plan] : PLAN_LABELS.gratis;
}

export function hasSubscriptionAccess(
  subscription?: {
    plan: SubscriptionPlan;
    status: string;
    expires_at: string | null;
  } | null,
  now = Date.now()
): boolean {
  if (!subscription || subscription.status !== "active") return false;

  const expiresAt = subscription.expires_at
    ? new Date(subscription.expires_at).getTime()
    : null;
  if (expiresAt !== null && (!Number.isFinite(expiresAt) || expiresAt <= now)) return false;

  return subscription.plan === "gratis" ? expiresAt !== null : true;
}
