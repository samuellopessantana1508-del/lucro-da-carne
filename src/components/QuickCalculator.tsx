"use client";

import { type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, History, Loader2, RotateCcw, Save } from "lucide-react";
import AuthModal from "@/components/AuthModal";
import { useAuth } from "@/hooks/useAuth";
import { useLotsStore } from "@/hooks/useLots";
import { buildQuickLot, calculateQuickLot, type QuickField, type QuickInput } from "@/lib/calculations";
import { DEFAULT_DESIRED_MARGIN } from "@/lib/constants";
import { QUICK_EXAMPLE, clearQuickDraft, loadQuickDraft, saveQuickDraft } from "@/lib/demo";
import { formatCurrency, formatDateBR, todayISO } from "@/lib/format";
import { FREE_TRIAL_DAYS, hasSubscriptionAccess } from "@/lib/plans";
import { generateId } from "@/lib/storage";
import {
  trackCalculatorView,
  trackExampleOpen,
  trackLotSaved,
  trackSaveClick,
  trackValidCalculation,
} from "@/lib/tracking";
import type { Lot } from "@/lib/types";

const EMPTY: QuickInput = { purchasedKg: "", pricePerKg: "", sellableKg: "" };

const FIELDS: { key: QuickField; label: string; help?: string; placeholder: string }[] = [
  { key: "purchasedKg", label: "Peso comprado (kg)", placeholder: "Ex.: 100" },
  { key: "pricePerKg", label: "Preço pago por kg (R$)", placeholder: "Ex.: 20,00" },
  {
    key: "sellableKg",
    label: "Peso que foi para venda (kg)",
    help: "Tudo que você vende, inclusive aparas vendidas. Não entra o que foi descartado.",
    placeholder: "Ex.: 80",
  },
];

type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; lotName: string }
  | { kind: "error"; message: string }
  | { kind: "no-access" };

const kg = (n: number) =>
  `${n.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} kg`;
const pct = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

function lotKey(l: Pick<Lot, "inputWeightKg" | "totalCost" | "cuts">) {
  const sellable = l.cuts.reduce((s, c) => s + (c.countsAsSellable || c.salePricePerKg > 0 ? c.weightKg : 0), 0);
  return `${l.inputWeightKg}|${l.totalCost}|${sellable}`;
}

type Props = {
  place: "home" | "calculadora";
  /** "example": começa com o exemplo identificado; "blank": começa vazio. */
  start: "example" | "blank";
  /** true quando a pessoa chegou pelo link "Ver exemplo" (conta como exemplo aberto). */
  explicitExample?: boolean;
  /** Texto à esquerda no desktop / acima no celular. */
  intro?: ReactNode;
};

export default function QuickCalculator({ place, start, explicitExample = false, intro }: Props) {
  const id = useId();
  const firstInput = useRef<HTMLInputElement>(null);
  const { configured, loading, user, subscription } = useAuth();
  const userId = user?.id ?? null;
  const addLot = useLotsStore((s) => s.addLot);
  const loadLots = useLotsStore((s) => s.loadLots);

  const [values, setValues] = useState<QuickInput>(start === "example" ? { ...QUICK_EXAMPLE } : EMPTY);
  const [isExample, setIsExample] = useState(start === "example");
  const [touched, setTouched] = useState<Partial<Record<QuickField, boolean>>>({});
  const [name, setName] = useState("");
  const [pendingSave, setPendingSave] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  const [authOpen, setAuthOpen] = useState(false);
  const [restored, setRestored] = useState(false);
  const autoSaveTried = useRef(false);

  const result = useMemo(() => calculateQuickLot(values), [values]);
  // Logo depois do login o usuário chega antes da assinatura: até ela carregar, não concluímos nada.
  const accountReady = !configured || (!loading && Boolean(user) && subscription !== null);
  const canAccess = !configured || hasSubscriptionAccess(subscription);

  // Eventos de visita e de exemplo aberto de propósito.
  useEffect(() => {
    trackCalculatorView(place);
    if (explicitExample) trackExampleOpen();
  }, [place, explicitExample]);

  // Retoma o rascunho deste navegador (ex.: volta da confirmação de e-mail).
  useEffect(() => {
    if (explicitExample) return;
    const d = loadQuickDraft();
    if (!d) return;
    /* eslint-disable react-hooks/set-state-in-effect -- leitura única do localStorage após montar */
    setValues({ purchasedKg: d.purchasedKg, pricePerKg: d.pricePerKg, sellableKg: d.sellableKg });
    setName(d.name);
    setPendingSave(d.pendingSave);
    setIsExample(false);
    setTouched({ purchasedKg: true, pricePerKg: true, sellableKg: true });
    setRestored(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [explicitExample]);

  useEffect(() => {
    if (result.valid && !isExample) trackValidCalculation("rapida");
  }, [result.valid, isExample]);

  const doSave = useCallback(async () => {
    if (!result.valid) return;
    setSaveState({ kind: "saving" });
    try {
      await loadLots(userId);
      const lotName = name.trim() || `Lote de ${formatDateBR(todayISO())}`;
      const payload = buildQuickLot(result, {
        name: lotName,
        date: todayISO(),
        id: generateId(),
        desiredMarginPercent: DEFAULT_DESIRED_MARGIN,
      });
      await addLot(payload);
      const all = useLotsStore.getState().lots;
      trackLotSaved("rapida", new Set(all.map(lotKey)).size, userId ?? "local");
      clearQuickDraft();
      setPendingSave(false);
      setSaveState({ kind: "saved", lotName });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (/assinatura|periodo gratis|row-level|free_usage_limit|subscription_access_expired/i.test(message)) {
        setSaveState({ kind: "no-access" });
      } else {
        setSaveState({ kind: "error", message: "Não foi possível salvar agora. Seus números continuam aqui; tente de novo." });
      }
    }
  }, [addLot, loadLots, name, result, userId]);

  // Depois de entrar: termina o salvamento que a pessoa pediu, sem redigitar nada.
  useEffect(() => {
    if (!pendingSave || autoSaveTried.current || !accountReady) return;
    if (!result.valid || isExample) return;
    autoSaveTried.current = true;
    if (!canAccess) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reflete o estado da assinatura recém-carregada
      setSaveState({ kind: "no-access" });
      return;
    }
    void doSave();
  }, [pendingSave, accountReady, result.valid, isExample, canAccess, doSave]);

  function update(key: QuickField, text: string) {
    setValues((v) => ({ ...v, [key]: text }));
    setIsExample(false);
    if (saveState.kind !== "saving") setSaveState({ kind: "idle" });
  }

  function startBlank() {
    clearQuickDraft();
    setValues(EMPTY);
    setTouched({});
    setIsExample(false);
    setPendingSave(false);
    setRestored(false);
    setName("");
    setSaveState({ kind: "idle" });
    requestAnimationFrame(() => firstInput.current?.focus());
  }

  function showExample() {
    clearQuickDraft();
    setValues({ ...QUICK_EXAMPLE });
    setTouched({});
    setIsExample(true);
    setPendingSave(false);
    setRestored(false);
    setSaveState({ kind: "idle" });
    trackExampleOpen();
  }

  function handleSaveClick() {
    setTouched({ purchasedKg: true, pricePerKg: true, sellableKg: true });
    if (!result.valid || isExample) return;
    trackSaveClick("rapida");
    if (configured && !user) {
      saveQuickDraft({ ...values, name, pendingSave: true });
      setPendingSave(true);
      autoSaveTried.current = false;
      setAuthOpen(true);
      return;
    }
    // Assinatura ainda carregando: tenta salvar e deixa o servidor decidir (RLS); erro de acesso vira o aviso certo.
    if (accountReady && !canAccess) {
      setSaveState({ kind: "no-access" });
      return;
    }
    void doSave();
  }

  const showError = (k: QuickField) => {
    const err = result.errors[k];
    if (!err) return undefined;
    return touched[k] || values[k].trim() !== "" ? err : undefined;
  };

  const r = result;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-10">
      {intro && <div className="lg:pt-4">{intro}</div>}

      <section
        aria-labelledby={`${id}-titulo`}
        className={`rounded-xl border border-[#E5DED3] bg-white shadow-sm ${intro ? "" : "lg:col-span-2"}`}
      >
        <h2 id={`${id}-titulo`} className="sr-only">
          Conta do lote
        </h2>

        {isExample && (
          <p className="mx-4 mt-4 rounded-lg bg-[#FFF8E1] px-3 py-1.5 text-sm text-[#6B5210] sm:mx-5" role="note">
            <strong>Exemplo</strong> com números fictícios.
          </p>
        )}
        {restored && !isExample && saveState.kind === "idle" && (
          <p className="mx-4 mt-4 rounded-lg bg-[#E8F5E9] px-3 py-2 text-sm text-[#1F4D2B] sm:mx-5" role="status">
            Seus números voltaram como você deixou.
          </p>
        )}

        <form
          className="grid gap-3 p-4 sm:grid-cols-3 sm:gap-4 sm:p-5"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setTouched({ purchasedKg: true, pricePerKg: true, sellableKg: true });
          }}
        >
          {FIELDS.map((f, i) => {
            const err = showError(f.key);
            const inputId = `${id}-${f.key}`;
            return (
              <div key={f.key}>
                <label htmlFor={inputId} className="label sm:flex sm:min-h-[2.75rem] sm:items-end">
                  {f.label}
                </label>
                <input
                  ref={i === 0 ? firstInput : undefined}
                  id={inputId}
                  type="text"
                  inputMode="decimal"
                  enterKeyHint={i < FIELDS.length - 1 ? "next" : "done"}
                  autoComplete="off"
                  className={`input-field h-12 text-lg tabular-nums ${err ? "border-[#B23A3A]" : ""}`}
                  placeholder={f.placeholder}
                  value={values[f.key]}
                  onChange={(e) => update(f.key, e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, [f.key]: true }))}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={[f.help ? `${inputId}-help` : "", err ? `${inputId}-err` : ""].filter(Boolean).join(" ") || undefined}
                />
                {err ? (
                  <p id={`${inputId}-err`} className="mt-1 text-sm font-semibold text-[#B23A3A]">
                    ⚠ {err}
                  </p>
                ) : null}
                {f.help && (
                  <p id={`${inputId}-help`} className="mt-1 text-xs leading-5 text-[#625B55]">
                    {f.help}
                  </p>
                )}
              </div>
            );
          })}
        </form>

        {/* Resultado */}
        <div className="border-t border-[#E5DED3] px-4 py-5 sm:px-5" aria-live="polite">
          {r.valid && r.costPerSellableKg !== null ? (
            <div>
              <p className="text-sm font-semibold text-[#625B55]">Custo médio de compra por kg vendável</p>
              <p className="mt-0.5 text-4xl font-bold tabular-nums text-[#4A0F14] sm:text-5xl" data-testid="custo-vendavel">
                {formatCurrency(r.costPerSellableKg)}
                <span className="text-lg font-semibold text-[#625B55]">/kg</span>
              </p>
              <p className="mt-2 text-sm text-[#2B2622]" data-testid="explica-conta">
                {formatCurrency(r.totalPaid)} pagos ÷ {kg(r.sellableKg)} vendáveis
              </p>
              <dl className="mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
                <div className="rounded-lg bg-[#F7F1E8] p-3">
                  <dt className="text-xs font-semibold text-[#625B55]">Diferença para o preço da nota</dt>
                  <dd className="font-bold tabular-nums text-[#1F1F1F]" data-testid="diferenca">
                    {r.differenceFromInvoicePerKg! >= 0.005 ? "+" : ""}
                    {formatCurrency(r.differenceFromInvoicePerKg!)}/kg
                  </dd>
                  <dd className="text-xs text-[#625B55]">nota: {formatCurrency(r.pricePerKg)}/kg</dd>
                </div>
                <div className="rounded-lg bg-[#F7F1E8] p-3">
                  <dt className="text-xs font-semibold text-[#625B55]">Rendimento</dt>
                  <dd className="font-bold tabular-nums text-[#1F1F1F]" data-testid="rendimento">
                    {pct(r.yieldPercent)}
                  </dd>
                  <dd className="text-xs text-[#625B55]">{kg(r.sellableKg)} de {kg(r.purchasedKg)}</dd>
                </div>
                <div className="rounded-lg bg-[#F7F1E8] p-3">
                  <dt className="text-xs font-semibold text-[#625B55]">Fora do peso vendável</dt>
                  <dd className="font-bold tabular-nums text-[#1F1F1F]" data-testid="fora">
                    {kg(r.weightOutsideKg)}
                  </dd>
                  <dd className="text-xs text-[#625B55]">comprado − vendável</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs leading-5 text-[#625B55]">
                É o custo médio do lote, antes das despesas da loja. Não é o custo de cada corte.
              </p>
            </div>
          ) : r.hasYield ? (
            <div role="status">
              <p className="text-sm font-semibold text-[#625B55]">Rendimento</p>
              <p className="text-3xl font-bold tabular-nums text-[#4A0F14]" data-testid="rendimento">
                {pct(r.yieldPercent)}
              </p>
              <p className="mt-2 text-sm text-[#2B2622]">
                Com 0 kg para venda não existe custo por kg vendável. Confira o peso que foi para venda.
              </p>
            </div>
          ) : (
            <p className="text-sm text-[#625B55]">
              Preencha os três campos. O resultado aparece aqui na hora, sem cadastro.
            </p>
          )}
        </div>

        {/* Próxima ação */}
        <div className="border-t border-[#E5DED3] px-4 py-4 sm:px-5">
          {isExample ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="button" onClick={startBlank} className="btn-primary h-12 justify-center text-base">
                Calcular meu lote
              </button>
              <p className="text-xs text-[#625B55]">Abre os campos em branco. Nada é enviado.</p>
            </div>
          ) : saveState.kind === "saved" ? (
            <div role="status" className="space-y-3">
              <p className="flex items-center gap-2 font-semibold text-[#1F4D2B]">
                <Check className="h-5 w-5" aria-hidden /> “{saveState.lotName}” salvo no seu histórico.
              </p>
              <p className="text-sm text-[#625B55]">
                Na próxima compra, faça a conta de novo e salve: os lotes ficam um embaixo do outro, com o custo
                por kg de cada um.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link href="/historico" className="btn-primary h-12 justify-center">
                  <History className="h-4 w-4" aria-hidden /> Ver meus lotes
                </Link>
                <button type="button" onClick={startBlank} className="btn-secondary h-12 justify-center">
                  Calcular outro lote
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {r.valid && (
                <div>
                  <label htmlFor={`${id}-nome`} className="text-xs font-semibold text-[#625B55]">
                    Nome do lote (opcional)
                  </label>
                  <input
                    id={`${id}-nome`}
                    type="text"
                    maxLength={80}
                    className="input-field mt-1"
                    placeholder={`Lote de ${formatDateBR(todayISO())}`}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleSaveClick}
                  disabled={saveState.kind === "saving"}
                  className="btn-primary h-12 justify-center text-base disabled:opacity-60"
                >
                  {saveState.kind === "saving" ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden />
                  )}
                  {saveState.kind === "saving" ? "Salvando..." : "Salvar este lote"}
                </button>
                <button type="button" onClick={startBlank} className="btn-ghost h-12 justify-center">
                  Calcular outro lote
                </button>
              </div>
              <p className="text-xs leading-5 text-[#625B55]">
                Fica no seu histórico para comparar o custo por kg com a próxima compra.
                {configured && !user ? ` Para salvar, crie sua conta (${FREE_TRIAL_DAYS} dias grátis, sem cartão).` : ""}
              </p>
              {saveState.kind === "error" && (
                <p role="alert" className="text-sm font-semibold text-[#B23A3A]">
                  ⚠ {saveState.message}
                </p>
              )}
              {saveState.kind === "no-access" && (
                <div role="alert" className="rounded-lg border border-[#C89B3C]/40 bg-[#FFF8E1] p-3 text-sm text-[#6B5210]">
                  Seu teste grátis terminou, então não dá para salvar novos lotes. A conta continua grátis aqui;
                  para salvar e ver o histórico,{" "}
                  <Link href="/planos" className="font-semibold text-[#7A1E24] underline">
                    veja os planos
                  </Link>
                  .
                </div>
              )}
              <button type="button" onClick={showExample} className="inline-flex items-center gap-1 text-sm font-semibold text-[#7A1E24] underline">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Ver o exemplo de novo
              </button>
            </div>
          )}
        </div>
      </section>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        initialMode="signup"
        reason={`Para guardar este lote e comparar com a próxima compra, você precisa de uma conta. São ${FREE_TRIAL_DAYS} dias grátis, sem cartão. Os números que você digitou continuam aqui.`}
      />
    </div>
  );
}
