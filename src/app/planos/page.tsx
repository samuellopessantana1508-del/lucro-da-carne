"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckCircle,
  CreditCard,
  ExternalLink,
  LockKeyhole,
  ShieldCheck,
  User,
} from "lucide-react";
import AlertBox from "@/components/AlertBox";
import AuthModal from "@/components/AuthModal";
import Header from "@/components/Header";
import { useAuth } from "@/hooks/useAuth";
import { APP_PLANS, FREE_TRIAL_DAYS, getPlanLabel, hasSubscriptionAccess } from "@/lib/plans";
import { trackCheckoutClick, trackPlansView } from "@/lib/tracking";
import { formatDateBR } from "@/lib/format";

const CHECKOUT_FLAG = "lucro-da-carne:checkout-iniciado";
const PENDING_WINDOW_MS = 72 * 60 * 60 * 1000;

/** Guarda neste navegador que a pessoa saiu para o checkout (só para mostrar "aguardando"; não libera nada). */
function markCheckoutStarted(): number {
  const at = Date.now();
  try {
    window.localStorage.setItem(CHECKOUT_FLAG, String(at));
  } catch {
    // sem armazenamento
  }
  return at;
}

export default function PlanosPage() {
  const { configured, user, subscription } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const activePlan = subscription?.plan ?? "gratis";
  const hasAccess = hasSubscriptionAccess(subscription);
  const trialExpired = Boolean(user && subscription?.plan === "gratis" && !hasAccess);
  const paidCheckoutConfigured = APP_PLANS.some((plan) => plan.id !== "gratis" && plan.checkoutUrl);
  const [checkoutStartedAt, setCheckoutStartedAt] = useState<number | null>(null);

  useEffect(() => {
    trackPlansView();
    try {
      const raw = window.localStorage.getItem(CHECKOUT_FLAG);
      const at = raw ? Number(raw) : NaN;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do localStorage após montar
      if (Number.isFinite(at) && Date.now() - at < PENDING_WINDOW_MS) setCheckoutStartedAt(at);
      else window.localStorage.removeItem(CHECKOUT_FLAG);
    } catch {
      // sem armazenamento: não mostra o estado "aguardando"
    }
  }, []);

  // Estado do pagamento. Quem libera acesso é só a confirmação da Perfect Pay no backend; aqui só mostramos o que já foi registrado.
  const paidActive = Boolean(subscription && subscription.plan !== "gratis" && hasAccess);
  const paymentState: "confirmado" | "encerrado" | "falhou" | "aguardando" | null = !user
    ? null
    : paidActive
      ? "confirmado"
      : subscription?.status === "past_due"
        ? "falhou"
        : subscription?.provider === "perfectpay" && subscription?.status === "expired"
          ? "encerrado"
          : checkoutStartedAt
            ? "aguardando"
            : null;

  function startCheckout(planId: string) {
    trackCheckoutClick(planId);
    setCheckoutStartedAt(markCheckoutStarted());
  }

  return (
    <>
      <Header />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-10">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#C89B3C]">
              Planos
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#4A0F14]">
              O que é grátis, o que é teste e o que é pago
            </h1>
            <ul className="mt-3 max-w-2xl space-y-1 text-sm leading-6 text-[#2B2622] sm:text-base">
              <li>
                <strong>Grátis, sem cadastro:</strong> a{" "}
                <Link href="/calculadora" className="font-semibold text-[#7A1E24] underline">
                  conta rápida
                </Link>{" "}
                do custo por kg vendável e do rendimento. Não salva nada.
              </li>
              <li>
                <strong>Teste de {FREE_TRIAL_DAYS} dias:</strong> ao criar a conta, sem cartão. Salvar lotes, histórico,
                corte a corte, PDF e dashboard.
              </li>
              <li>
                <strong>Pago:</strong> o mesmo do teste, sem prazo, no plano mensal ou anual.
              </li>
            </ul>
          </div>

          <div className="card p-4 sm:min-w-64">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-[#F7F1E8] p-2 text-[#7A1E24]">
                <User className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-[#625B55]">Plano atual</p>
                <p className="text-lg font-bold text-[#4A0F14]">
                  {user ? (hasAccess ? getPlanLabel(activePlan) : "Acesso encerrado") : "Sem conta"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {!configured && (
          <div className="mb-6">
            <AlertBox
              type="warning"
              message="Contas e assinaturas estao temporariamente indisponiveis. Tente novamente em instantes."
            />
          </div>
        )}

        {configured && !paidCheckoutConfigured && (
          <div className="mb-6">
            <AlertBox
              type="info"
              message="As novas assinaturas estao temporariamente indisponiveis. Fale com o suporte se precisar de ajuda."
            />
          </div>
        )}

        {paymentState && (
          <div
            role="status"
            className={`mb-6 rounded-lg border p-4 text-sm leading-6 ${
              paymentState === "confirmado"
                ? "border-[#2F7D46]/30 bg-[#E8F5E9] text-[#1F4D2B]"
                : paymentState === "aguardando"
                  ? "border-[#C89B3C]/40 bg-[#FFF8E1] text-[#6B5210]"
                  : "border-[#B23A3A]/30 bg-[#FFEBEE] text-[#7A1E24]"
            }`}
          >
            {paymentState === "confirmado" && (
              <>
                <strong>Pagamento confirmado.</strong> Plano {getPlanLabel(activePlan)} ativo
                {subscription?.expires_at ? ` até ${formatDateBR(subscription.expires_at.slice(0, 10))}` : ""}.
              </>
            )}
            {paymentState === "aguardando" && (
              <>
                <strong>Aguardando a confirmação do pagamento.</strong> O acesso é liberado sozinho quando a Perfect
                Pay confirmar a compra, sem precisar recarregar. Pagamentos que não são na hora podem demorar mais.
                Se já faz tempo, confira se usou no pagamento o mesmo e-mail desta conta ({user?.email}) ou fale com o
                suporte.
              </>
            )}
            {paymentState === "falhou" && (
              <>
                <strong>O pagamento não foi aprovado.</strong> Seus lotes continuam salvos. Tente de novo abaixo ou fale
                com o suporte.
              </>
            )}
            {paymentState === "encerrado" && (
              <>
                <strong>Sua assinatura foi encerrada</strong> (cancelamento, reembolso ou contestação registrados pela
                Perfect Pay). Seus lotes continuam salvos.
              </>
            )}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-3">
          {APP_PLANS.map((plan) => {
            const current = Boolean(user && hasAccess && activePlan === plan.id);
            const paidPlan = plan.id !== "gratis";

            return (
              <section
                key={plan.id}
                className={`card flex flex-col p-5 sm:p-6 ${
                  plan.badge ? "border-[#C89B3C] shadow-md" : ""
                }`}
              >
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-[#4A0F14]">{plan.name}</h2>
                    <p className="mt-1 text-sm text-[#625B55]">{plan.description}</p>
                  </div>
                  {plan.badge && (
                    <span className="rounded-full bg-[#FFF8E1] px-3 py-1 text-xs font-bold text-[#8B6914]">
                      {plan.badge}
                    </span>
                  )}
                </div>

                <div className="mb-5">
                  <p className="text-3xl font-bold text-[#1F1F1F]">{plan.price}</p>
                  <p className="text-sm text-[#625B55]">{plan.cadence}</p>
                  <p className="mt-2 inline-flex rounded-full bg-[#F7F1E8] px-3 py-1 text-xs font-semibold text-[#4A0F14]">
                    {plan.lotLimit}
                  </p>
                </div>

                <ul className="mb-6 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm text-[#1F1F1F]">
                      <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#2F7D46]" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto">
                  {current ? (
                    <button className="btn-secondary w-full justify-center opacity-70" disabled>
                      <ShieldCheck className="h-4 w-4" />
                      Plano atual
                    </button>
                  ) : paidPlan && !user ? (
                    <button onClick={() => setAuthOpen(true)} className="btn-primary w-full justify-center">
                      <User className="h-4 w-4" />
                      Entrar para assinar (pedimos a conta antes)
                    </button>
                  ) : paidPlan && plan.checkoutUrl ? (
                    <div className="space-y-2">
                      <p className="rounded-lg bg-[#F7F1E8] p-2.5 text-xs leading-5 text-[#2B2622]">
                        No pagamento, use o mesmo e-mail desta conta: <strong className="break-all">{user?.email}</strong>.
                        É ele que libera o acesso.
                      </p>
                      <a
                        href={plan.checkoutUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => startCheckout(plan.id)}
                        className="btn-primary h-12 w-full justify-center"
                      >
                        <CreditCard className="h-4 w-4" aria-hidden />
                        Ir para o pagamento na Perfect Pay
                        <ExternalLink className="h-4 w-4" aria-hidden />
                        <span className="sr-only">(abre em nova aba)</span>
                      </a>
                    </div>
                  ) : paidPlan ? (
                    <button className="btn-secondary w-full justify-center opacity-70" disabled>
                      <LockKeyhole className="h-4 w-4" />
                      Checkout pendente
                    </button>
                  ) : plan.id === "gratis" && trialExpired ? (
                    <button className="btn-secondary w-full justify-center opacity-70" disabled>
                      <LockKeyhole className="h-4 w-4" />
                      Período encerrado
                    </button>
                  ) : configured && !user ? (
                    <button onClick={() => setAuthOpen(true)} className="btn-primary w-full justify-center">
                      <User className="h-4 w-4" />
                      Criar conta grátis
                    </button>
                  ) : (
                    <Link href="/calculadora" className="btn-primary w-full justify-center">
                      Começar cálculo
                    </Link>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        <section className="mt-8 card p-5 sm:p-6" aria-labelledby="como-funciona">
          <h2 id="como-funciona" className="text-lg font-bold text-[#4A0F14]">Como funciona a assinatura</h2>
          <dl className="mt-4 grid gap-5 text-sm leading-6 text-[#625B55] md:grid-cols-2">
            <div>
              <dt className="font-semibold text-[#1F1F1F]">Teste grátis</dt>
              <dd>
                {FREE_TRIAL_DAYS} dias de uso ilimitado contados a partir do cadastro. Não pedimos cartão. Ao
                fim do teste, seus lotes continuam salvos, mas para calcular de novo é preciso assinar.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#1F1F1F]">Cobrança</dt>
              <dd>
                Mensal: R$ 49,90 por mês. Anual: R$ 149,90 por ano. Cada pagamento aprovado libera 1 mês
                (mensal) ou 12 meses (anual) de acesso. O pagamento é feito no ambiente da Perfect Pay.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#1F1F1F]">Use o mesmo e-mail</dt>
              <dd>
                Entre na sua conta antes de assinar e use no pagamento o mesmo e-mail da conta. A liberação
                acontece automaticamente depois que a Perfect Pay confirma a compra.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#1F1F1F]">Cancelamento e suporte</dt>
              <dd>
                Veja prazos e regras na{" "}
                <Link href="/cancelamento-e-reembolso" className="font-semibold text-[#7A1E24] underline">
                  política de cancelamento e reembolso
                </Link>
                . Dúvidas: suporte@lucrodacarne.com.br.
              </dd>
            </div>
          </dl>
        </section>
      </main>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}
