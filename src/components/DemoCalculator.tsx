"use client";

import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, Info, LogIn, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { calculateBasicLot, parseDecimalBR } from "@/lib/calculations";
import {
  DEMO_EXAMPLE, clearDemoDraft, demoTotalCost, loadDemoDraft, saveDemoDraft,
  switchDemoCostMode, type DemoCostFields, type DemoDraft,
} from "@/lib/demo";
import { formatCurrency, formatPercent, formatWeight } from "@/lib/format";
import { FREE_TRIAL_DAYS } from "@/lib/plans";
import { trackBlogCalculator, trackExampleOpened, trackFirstValidCalculation, trackSignupPrompt } from "@/lib/tracking";

type Fields = DemoCostFields & {
  inputWeight: string;
  sellableWeight: string;
  desiredMargin: string;
  salePrice: string;
};

const EMPTY: Fields = {
  inputWeight: "",
  costMode: "perkg",
  cost: "",
  sellableWeight: "",
  desiredMargin: "30",
  salePrice: "",
};

const br = (n: number) => (n > 0 ? String(n).replace(".", ",") : "");

const EXAMPLE_FIELDS: Fields = {
  inputWeight: br(DEMO_EXAMPLE.inputWeightKg),
  costMode: "perkg",
  cost: br(DEMO_EXAMPLE.costPerKg),
  sellableWeight: br(DEMO_EXAMPLE.sellableWeightKg),
  desiredMargin: br(DEMO_EXAMPLE.desiredMarginPercent),
  salePrice: br(DEMO_EXAMPLE.salePricePerKg),
};

function fromDraft(d: DemoDraft): Fields {
  return {
    inputWeight: br(d.inputWeightKg),
    costMode: d.costMode,
    cost: br(d.costMode === "perkg" ? d.costPerKg : d.totalCost),
    sellableWeight: br(d.sellableWeightKg),
    desiredMargin: br(d.desiredMarginPercent),
    salePrice: br(d.salePricePerKg),
  };
}

function num(text: string): number {
  const n = parseDecimalBR(text);
  return Number.isFinite(n) ? n : 0;
}

const requiredInputBits: Partial<Record<keyof Fields, number>> = {
  inputWeight: 1,
  cost: 2,
  sellableWeight: 4,
};

type Props = {
  startsWithExample: boolean;
  onRequestAccount: () => void;
};

export default function DemoCalculator({ startsWithExample, onRequestAccount }: Props) {
  const [fields, setFields] = useState<Fields>(() => (startsWithExample ? EXAMPLE_FIELDS : EMPTY));
  const [isExample, setIsExample] = useState(startsWithExample);
  const [touched, setTouched] = useState(startsWithExample);
  const [ownInputs, setOwnInputs] = useState(0);
  const [restored, setRestored] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const id = useId();

  // Retoma um rascunho do mesmo navegador quando o visitante não veio pelo exemplo.
  useEffect(() => {
    if (startsWithExample) {
      trackExampleOpened();
      return;
    }
    const draft = loadDemoDraft();
    if (draft) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do localStorage após montar
      setFields(fromDraft(draft));
      setTouched(true);
      setRestored(true);
    }
  }, [startsWithExample]);

  const inputWeightKg = num(fields.inputWeight);
  const totalCost = demoTotalCost(fields, inputWeightKg);

  const result = useMemo(
    () =>
      calculateBasicLot({
        inputWeightKg,
        totalCost,
        sellableWeightKg: num(fields.sellableWeight),
        desiredMarginPercent: num(fields.desiredMargin),
        salePricePerKg: num(fields.salePrice),
      }),
    [inputWeightKg, totalCost, fields.sellableWeight, fields.desiredMargin, fields.salePrice]
  );

  useEffect(() => {
    if (result.valid && touched) trackFirstValidCalculation(isExample ? "exemplo" : "proprio");
    if (result.valid && ownInputs === 7) trackBlogCalculator("blog_own_calculation");
  }, [result.valid, touched, isExample, ownInputs]);

  function update<K extends Exclude<keyof Fields, "costMode" | "conversion">>(key: K, value: Fields[K]) {
    setFields((f) => ({
      ...f,
      [key]: value,
      conversion: key === "cost" || key === "inputWeight" ? undefined : f.conversion,
    }));
    setTouched(true);
    const bit = requiredInputBits[key];
    if (bit) setOwnInputs((previous) => previous | bit);
    setIsExample(false);
    setDraftSaved(false);
  }

  function changeCostMode(mode: Fields["costMode"]) {
    if (fields.costMode === mode) return;
    setFields((f) => {
      const { costMode, cost, conversion } = switchDemoCostMode(f, mode, num(f.inputWeight));
      return { ...f, costMode, cost, conversion };
    });
    setDraftSaved(false);
  }

  function invalidText(text: string): boolean {
    return text.trim() !== "" && !Number.isFinite(parseDecimalBR(text));
  }

  function persistAndAskAccount(reason: "salvar" | "cortes") {
    const saved = saveDemoDraft({
      inputWeightKg,
      costMode: fields.costMode,
      costPerKg: inputWeightKg > 0 ? totalCost / inputWeightKg : 0,
      totalCost,
      sellableWeightKg: num(fields.sellableWeight),
      desiredMarginPercent: num(fields.desiredMargin),
      salePricePerKg: num(fields.salePrice),
    });
    setDraftSaved(saved);
    trackSignupPrompt(reason);
    onRequestAccount();
  }

  function clearAll() {
    clearDemoDraft();
    setFields(EMPTY);
    setTouched(false);
    setOwnInputs(0);
    setIsExample(false);
    setRestored(false);
    setDraftSaved(false);
  }

  const showErrors = touched && !result.valid;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-[#8B6914]">
          {isExample ? "Exemplo com dados fictícios" : "Cálculo rápido, sem cadastro"}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#4A0F14] sm:text-3xl">
          Quanto custa de verdade o kg que você vende?
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#625B55]">
          Informe quanto comprou, quanto pagou e quanto sobrou para vender depois da desossa e da
          limpeza. O cálculo acontece no seu aparelho: nada é enviado nem salvo no servidor.
        </p>
        {restored && (
          <p className="mt-2 text-sm text-[#2F7D46]" role="status">
            Recuperamos os números que você digitou antes neste navegador.
          </p>
        )}
      </header>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Formulário */}
        <form
          className="card space-y-5 p-5 sm:p-6 lg:col-span-2"
          onSubmit={(e) => e.preventDefault()}
          aria-labelledby={`${id}-form-title`}
          noValidate
        >
          <h2 id={`${id}-form-title`} className="text-lg font-bold text-[#4A0F14]">
            Dados do lote
          </h2>

          <Field
            id={`${id}-peso`}
            label="Peso comprado (kg)"
            help="Peso da peça ou do lote na nota do fornecedor."
            value={fields.inputWeight}
            onChange={(v) => update("inputWeight", v)}
            placeholder="Ex: 100"
            invalid={invalidText(fields.inputWeight)}
          />

          <fieldset>
            <legend className="label">Quanto pagou</legend>
            <div className="mb-2 inline-flex rounded-lg border border-[#E5DED3] bg-[#F7F1E8] p-1" role="radiogroup">
              {(["perkg", "total"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={fields.costMode === mode}
                  onClick={() => changeCostMode(mode)}
                  className={`rounded-md px-3 py-1.5 text-sm font-semibold ${
                    fields.costMode === mode ? "bg-white text-[#7A1E24] shadow-sm" : "text-[#625B55]"
                  }`}
                >
                  {mode === "perkg" ? "Por kg" : "Valor total"}
                </button>
              ))}
            </div>
            <Field
              id={`${id}-custo`}
              label={fields.costMode === "perkg" ? "Preço pago por kg (R$)" : "Valor total pago (R$)"}
              srOnlyLabel
              value={fields.cost}
              onChange={(v) => update("cost", v)}
              placeholder={fields.costMode === "perkg" ? "Ex: 20,00" : "Ex: 2.000,00"}
              invalid={invalidText(fields.cost)}
            />
            {totalCost > 0 && inputWeightKg > 0 && (
              <p className="mt-1 text-xs text-[#625B55]">
                {fields.costMode === "perkg"
                  ? `Total pago: ${formatCurrency(totalCost)}`
                  : `Equivale a ${formatCurrency(totalCost / inputWeightKg)} por kg comprado`}
              </p>
            )}
          </fieldset>

          <Field
            id={`${id}-vendavel`}
            label="Peso vendável (kg)"
            help="Some tudo que vai para a venda, inclusive aparas destinadas à venda. Não inclua o descarte."
            value={fields.sellableWeight}
            onChange={(v) => update("sellableWeight", v)}
            placeholder="Ex: 80"
            invalid={invalidText(fields.sellableWeight)}
          />

          <details className="rounded-lg border border-[#E5DED3] p-3">
            <summary className="cursor-pointer text-sm font-semibold text-[#4A0F14]">
              Simular preço de venda (opcional)
            </summary>
            <div className="mt-3 space-y-4">
              <Field
                id={`${id}-margem`}
                label="Margem desejada sobre o preço (%)"
                value={fields.desiredMargin}
                onChange={(v) => update("desiredMargin", v)}
                placeholder="Ex: 30"
                invalid={invalidText(fields.desiredMargin)}
              />
              <Field
                id={`${id}-preco`}
                label="Preço de venda que você pensa cobrar (R$/kg)"
                value={fields.salePrice}
                onChange={(v) => update("salePrice", v)}
                placeholder="Ex: 35,00"
                invalid={invalidText(fields.salePrice)}
              />
            </div>
          </details>

          <div className="flex flex-wrap gap-2">
            {!isExample && (
              <button
                type="button"
                className="btn-ghost text-sm"
                onClick={() => {
                  setFields(EXAMPLE_FIELDS);
                  setOwnInputs(0);
                  setIsExample(true);
                  setTouched(true);
                  trackExampleOpened();
                }}
              >
                <Sparkles className="h-4 w-4" aria-hidden />
                Usar exemplo pronto
              </button>
            )}
            <button type="button" className="btn-ghost text-sm" onClick={clearAll}>
              {isExample ? <RotateCcw className="h-4 w-4" aria-hidden /> : <Trash2 className="h-4 w-4" aria-hidden />}
              {isExample ? "Usar meus números" : "Limpar"}
            </button>
          </div>
        </form>

        {/* Resultado */}
        <section className="space-y-4 lg:col-span-3" aria-live="polite" aria-labelledby={`${id}-res-title`}>
          <h2 id={`${id}-res-title`} className="sr-only">
            Resultado
          </h2>

          {showErrors && (
            <div className="card border-[#C89B3C]/40 bg-[#FFF8E1] p-4" role="alert">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#8B6914]">
                <Info className="h-4 w-4" aria-hidden /> Falta pouco para o resultado:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-6 text-sm text-[#6B5210]">
                {result.errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {!touched && (
            <div className="card p-5 text-sm leading-6 text-[#625B55]">
              Preencha os três campos ao lado. Se quiser ver como funciona antes, toque em{" "}
              <strong>Usar exemplo pronto</strong>.
            </div>
          )}

          {result.valid && (
            <>
              <div className="card border-[#C89B3C]/50 p-5 sm:p-6">
                <p className="text-sm font-semibold text-[#625B55]">Custo real por kg vendável</p>
                <p className="mt-1 text-4xl font-bold text-[#4A0F14] sm:text-5xl" data-testid="custo-vendavel">
                  {formatCurrency(result.realCostPerSellableKg)}
                  <span className="text-lg font-semibold text-[#625B55]">/kg</span>
                </p>
                <p className="mt-2 text-sm text-[#625B55]">
                  Você pagou {formatCurrency(result.originalCostPerKg)} por kg comprado. Como só{" "}
                  {formatWeight(result.sellableWeightKg)} vão para a venda, cada kg vendável custa{" "}
                  {formatCurrency(result.realCostPerSellableKg)}.
                </p>
                <dl className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-[#E8F5E9] p-3">
                    <dt className="text-xs font-semibold uppercase text-[#2F7D46]">Rendimento</dt>
                    <dd className="text-2xl font-bold text-[#1F1F1F]" data-testid="rendimento">
                      {formatPercent(result.yieldPercent)}
                    </dd>
                    <dd className="text-xs text-[#625B55]">{formatWeight(result.sellableWeightKg)} vendáveis</dd>
                  </div>
                  <div className={`rounded-lg p-3 ${result.lossPercent > 25 ? "bg-[#FFEBEE]" : "bg-[#F7F1E8]"}`}>
                    <dt className="text-xs font-semibold uppercase text-[#7A1E24]">Quebra</dt>
                    <dd className="text-2xl font-bold text-[#1F1F1F]" data-testid="quebra">
                      {formatPercent(result.lossPercent)}
                    </dd>
                    <dd className="text-xs text-[#625B55]">
                      {formatWeight(result.lossWeightKg)} sem venda
                      {result.lossPercent > 25 ? " (acima de 25%)" : ""}
                    </dd>
                  </div>
                </dl>
                {result.warnings.map((w) => (
                  <p key={w} className="mt-3 flex items-start gap-2 text-sm text-[#8B6914]">
                    <Info className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden /> {w}
                  </p>
                ))}
              </div>

              <div className="card p-5 text-sm leading-6 text-[#625B55]">
                <h3 className="font-bold text-[#4A0F14]">Como ler este número</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>
                    É o <strong>custo médio do lote</strong>: o valor pago dividido pelo peso vendável. Não é o
                    custo de cada corte. Picanha e moída saem do mesmo lote, mas valem preços diferentes.
                  </li>
                  <li>
                    Ainda não inclui despesas da loja (funcionário, energia, embalagem, impostos) nem o
                    dinheiro de subprodutos vendidos, como osso ou sebo.
                  </li>
                </ul>
              </div>

              {(result.desiredMarginPercent > 0 || result.salePricePerKg > 0) && (
                <div className="card p-5 sm:p-6">
                  <h3 className="font-bold text-[#4A0F14]">Simulação de preço (estimativa)</h3>
                  <p className="mt-1 text-xs text-[#625B55]">
                    Calculada sobre o custo médio do lote, antes das despesas da loja.
                  </p>
                  <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                    {result.desiredMarginPercent > 0 && (
                      <div className="rounded-lg bg-[#F7F1E8] p-3">
                        <dt className="text-xs font-semibold text-[#625B55]">
                          Preço médio mínimo para {formatPercent(Math.min(result.desiredMarginPercent, 99))} de margem
                        </dt>
                        <dd className="text-xl font-bold text-[#1F1F1F]">
                          {formatCurrency(result.suggestedMinimumPricePerKg)}/kg
                        </dd>
                      </div>
                    )}
                    {result.salePricePerKg > 0 && (
                      <div className="rounded-lg bg-[#F7F1E8] p-3">
                        <dt className="text-xs font-semibold text-[#625B55]">
                          Vendendo a {formatCurrency(result.salePricePerKg)}/kg
                        </dt>
                        <dd className="text-sm text-[#1F1F1F]">
                          Margem sobre o preço: <strong>{formatPercent(result.marginOnPricePercent)}</strong>
                        </dd>
                        <dd className="text-sm text-[#1F1F1F]">
                          Markup sobre o custo: <strong>{formatPercent(result.markupOnCostPercent)}</strong>
                        </dd>
                      </div>
                    )}
                  </dl>
                  <p className="mt-3 text-xs leading-5 text-[#625B55]">
                    <strong>Margem</strong> é quanto do preço de venda sobra: (preço − custo) ÷ preço.{" "}
                    <strong>Markup</strong> é quanto você soma ao custo: (preço − custo) ÷ custo. Exemplo: custo R$
                    25 e venda a R$ 50 dá 50% de margem e 100% de markup.
                  </p>
                </div>
              )}

              <div className="card border-[#7A1E24]/20 p-5 sm:p-6">
                <h3 className="font-bold text-[#4A0F14]">Quer o custo e o lucro de cada corte?</h3>
                <p className="mt-1 text-sm leading-6 text-[#625B55]">
                  Com uma conta você lança os cortes, vê o lucro por corte, salva o histórico, compara
                  fornecedores e baixa o PDF. São {FREE_TRIAL_DAYS} dias grátis, sem cartão. Seus números
                  deste teste ficam guardados só neste navegador por 24 horas e voltam preenchidos depois
                  do login.
                </p>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <button type="button" className="btn-primary justify-center" onClick={() => persistAndAskAccount("cortes")}>
                    <LogIn className="h-4 w-4" aria-hidden />
                    Criar conta e continuar
                  </button>
                  <Link href="/planos" className="btn-ghost justify-center text-sm">
                    Ver planos e preços
                  </Link>
                </div>
                {draftSaved && (
                  <p className="mt-2 text-xs text-[#2F7D46]" role="status">
                    Números guardados neste navegador. Você pode apagá-los em “{isExample ? "Usar meus números" : "Limpar"}”.
                  </p>
                )}
              </div>
            </>
          )}

          {!result.valid && touched && (
            <p className="flex items-center gap-2 text-sm text-[#625B55]">
              <Calculator className="h-4 w-4" aria-hidden /> O resultado aparece aqui assim que os campos estiverem certos.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

type FieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  help?: string;
  invalid?: boolean;
  srOnlyLabel?: boolean;
};

function Field({ id, label, value, onChange, placeholder, help, invalid, srOnlyLabel }: FieldProps) {
  const describedBy = [help ? `${id}-help` : "", invalid ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className={srOnlyLabel ? "sr-only" : "label"}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className={`input-field ${invalid ? "border-[#B23A3A]" : ""}`}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
      />
      {help && (
        <p id={`${id}-help`} className="mt-1 text-xs text-[#625B55]">
          {help}
        </p>
      )}
      {invalid && (
        <p id={`${id}-err`} className="mt-1 text-xs font-semibold text-[#B23A3A]">
          ⚠ Use só números, com vírgula para decimais. Ex: 20,50
        </p>
      )}
    </div>
  );
}
