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
import { trackCheckoutClick, trackFunnelStage } from "@/lib/tracking";

export default function PlanosPage() {
  const { configured, user, subscription } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  useEffect(() => {
    trackFunnelStage("view_plans");
  }, []);

  const activePlan = subscription?.plan ?? "gratis";
  const hasAccess = hasSubscriptionAccess(subscription);
  const trialExpired = Boolean(user && subscription?.plan === "gratis" && !hasAccess);
  const paidCheckoutConfigured = APP_PLANS.some((plan) => plan.id !== "gratis" && plan.checkoutUrl);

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
              Escolha como manter sua margem sob controle.
            </h1>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-[#8A8178]">
              Crie a conta e use tudo por {FREE_TRIAL_DAYS} dias, sem cartão. Depois, continue no plano
              mensal ou no anual. Quer só ver como funciona?{" "}
              <Link href="/calculadora?exemplo=1" className="font-semibold text-[#7A1E24] underline">
                Abra o exemplo pronto
              </Link>
              , sem cadastro.
            </p>
          </div>

          <div className="card p-4 sm:min-w-64">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-[#F7F1E8] p-2 text-[#7A1E24]">
                <User className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-[#8A8178]">Plano atual</p>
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
                    <p className="mt-1 text-sm text-[#8A8178]">{plan.description}</p>
                  </div>
                  {plan.badge && (
                    <span className="rounded-full bg-[#FFF8E1] px-3 py-1 text-xs font-bold text-[#8B6914]">
                      {plan.badge}
                    </span>
                  )}
                </div>

                <div className="mb-5">
                  <p className="text-3xl font-bold text-[#1F1F1F]">{plan.price}</p>
                  <p className="text-sm text-[#8A8178]">{plan.cadence}</p>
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
                      Entrar para assinar
                    </button>
                  ) : paidPlan && plan.checkoutUrl ? (
                    <a
                      href={plan.checkoutUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => trackCheckoutClick(plan.id)}
                      className="btn-primary w-full justify-center"
                    >
                      <CreditCard className="h-4 w-4" />
                      Assinar agora
                      <ExternalLink className="h-4 w-4" />
                    </a>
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
