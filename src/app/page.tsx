import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import { calculateBasicLot } from "@/lib/calculations";
import { DEMO_EXAMPLE } from "@/lib/demo";
import { formatCurrency, formatPercent } from "@/lib/format";
import {
  Beef,
  Calculator,
  Scale,
  DollarSign,
  Truck,
  BarChart3,
  ArrowRight,
  Store,
  ShoppingCart,
  Package,
  Target,
  Percent,
  Weight,
} from "lucide-react";

const AUDIENCE = [
  { icon: Store, label: "Açougues" },
  { icon: Beef, label: "Casas de carne" },
  { icon: ShoppingCart, label: "Mercadinhos" },
  { icon: Package, label: "Pequenos distribuidores" },
];

const FEATURES = [
  {
    icon: Scale,
    title: "Quanto a peça realmente rendeu",
    desc: "Saiba exatamente o peso vendável e a quebra de cada lote.",
  },
  {
    icon: Weight,
    title: "Quanto foi perdido em osso, sebo e quebra",
    desc: "Visualize a perda real e o impacto no custo de cada corte.",
  },
  {
    icon: DollarSign,
    title: "Qual é o custo real por kg vendável",
    desc: "Descubra o custo verdadeiro após descontar a quebra.",
  },
  {
    icon: Target,
    title: "Por quanto vender cada corte",
    desc: "Preço mínimo sugerido com a margem que você deseja.",
  },
  {
    icon: Percent,
    title: "Margem e lucro por lote",
    desc: "Saiba se o lote deu lucro ou prejuízo antes de vender.",
  },
  {
    icon: Truck,
    title: "Qual fornecedor entrega melhor rendimento",
    desc: "Compare fornecedores e negocie com dados na mão.",
  },
];

export const metadata: Metadata = {
  title: { absolute: "Lucro da Carne | Custo real por kg, rendimento e quebra para açougues" },
  description:
    "Descubra quanto custa de verdade o kg de carne que vai para o balcão depois da desossa. Calcule rendimento, quebra e custo real por kg grátis, sem cadastro.",
  alternates: { canonical: "/" },
};

// Resultado ilustrativo calculado com a mesma fórmula da calculadora (dados fictícios).
const SAMPLE = calculateBasicLot({
  inputWeightKg: DEMO_EXAMPLE.inputWeightKg,
  totalCost: DEMO_EXAMPLE.inputWeightKg * DEMO_EXAMPLE.costPerKg,
  sellableWeightKg: DEMO_EXAMPLE.sellableWeightKg,
});

export default function HomePage() {
  return (
    <>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-[#4A0F14] to-[#7A1E24]" />
          <div className="relative max-w-7xl mx-auto grid gap-10 px-4 sm:px-6 py-14 sm:py-24 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-[#E8C77A]">
                Para donos e gerentes de açougue e casa de carnes
              </p>
              <h1 className="mt-3 text-3xl sm:text-5xl font-bold text-white leading-tight">
                Você paga o kg da peça. Mas quanto custa o kg que{" "}
                <span className="text-[#E8C77A]">vai para o balcão?</span>
              </h1>
              <p className="mt-6 text-lg text-white/85 leading-relaxed max-w-xl">
                Depois da desossa, osso, sebo e aparas ficam para trás e o custo de cada kg vendável
                sobe. Informe o peso comprado, quanto pagou e quanto sobrou: o rendimento, a quebra e o
                custo real por kg aparecem na hora, sem cadastro.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link
                  href="/calculadora"
                  className="inline-flex items-center justify-center gap-2 bg-[#C89B3C] hover:bg-[#B8892E] text-[#1F1F1F] font-bold px-6 py-4 rounded-xl text-lg transition-colors sm:whitespace-nowrap"
                >
                  <Calculator className="w-5 h-5" aria-hidden />
                  Calcular custo real por kg
                </Link>
                <Link
                  href="/calculadora?exemplo=1"
                  className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold px-6 py-4 rounded-xl text-lg transition-colors border border-white/30 sm:whitespace-nowrap"
                >
                  Ver um exemplo pronto
                  <ArrowRight className="w-5 h-5" aria-hidden />
                </Link>
              </div>
              <p className="mt-4 text-sm text-white/75">
                Cálculo básico grátis e sem cadastro. Conta só para salvar, ver lucro por corte e histórico.
              </p>
            </div>

            <figure className="rounded-2xl bg-white p-5 shadow-xl sm:p-6" aria-label="Exemplo de resultado da calculadora">
              <figcaption className="text-xs font-semibold uppercase tracking-wide text-[#8B6914]">
                Exemplo com dados fictícios
              </figcaption>
              <p className="mt-2 text-sm text-[#625B55]">
                {DEMO_EXAMPLE.inputWeightKg} kg comprados a {formatCurrency(DEMO_EXAMPLE.costPerKg)}/kg.
                Sobraram {DEMO_EXAMPLE.sellableWeightKg} kg para vender.
              </p>
              <p className="mt-4 text-sm font-semibold text-[#625B55]">Custo real por kg vendável</p>
              <p className="text-4xl font-bold text-[#4A0F14]">
                {formatCurrency(SAMPLE.realCostPerSellableKg)}
                <span className="text-lg font-semibold text-[#625B55]">/kg</span>
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-[#E8F5E9] p-3">
                  <dt className="text-xs font-semibold uppercase text-[#2F7D46]">Rendimento</dt>
                  <dd className="text-2xl font-bold text-[#1F1F1F]">{formatPercent(SAMPLE.yieldPercent)}</dd>
                </div>
                <div className="rounded-lg bg-[#F7F1E8] p-3">
                  <dt className="text-xs font-semibold uppercase text-[#7A1E24]">Quebra</dt>
                  <dd className="text-2xl font-bold text-[#1F1F1F]">{formatPercent(SAMPLE.lossPercent)}</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-5 text-[#625B55]">
                Custo médio do lote, antes das despesas da loja e sem a receita de subprodutos. Não é o
                custo de cada corte.
              </p>
            </figure>
          </div>
        </section>

        {/* Para quem é */}
        <section className="py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#4A0F14] text-center mb-12">
              Para quem é
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
              {AUDIENCE.map((item) => (
                <div
                  key={item.label}
                  className="card p-6 text-center hover:shadow-md transition-shadow"
                >
                  <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#F7F1E8] flex items-center justify-center">
                    <item.icon className="w-7 h-7 text-[#7A1E24]" />
                  </div>
                  <p className="font-semibold text-[#1F1F1F]">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* O que você descobre */}
        <section className="py-16 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#4A0F14] text-center mb-4">
              O que você descobre
            </h2>
            <p className="text-center text-[#625B55] mb-12 max-w-2xl mx-auto">
              Tudo que você precisa para precificar seus cortes com segurança.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((f) => (
                <div key={f.title} className="flex gap-4 p-5 rounded-xl bg-[#F7F1E8]">
                  <div className="w-12 h-12 flex-shrink-0 rounded-lg bg-[#7A1E24] flex items-center justify-center">
                    <f.icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-[#1F1F1F] mb-1">{f.title}</h3>
                    <p className="text-sm text-[#625B55]">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 sm:py-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
            <div className="p-8 sm:p-12 rounded-xl bg-gradient-to-br from-[#4A0F14] to-[#7A1E24] shadow-lg">
              <BarChart3 className="w-12 h-12 text-[#C89B3C] mx-auto mb-6" />
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
                Faça a conta com o seu último lote
              </h2>
              <p className="text-white/70 mb-8 max-w-md mx-auto">
                Leva menos de um minuto e não precisa de cadastro. Se quiser salvar e ver o lucro por
                corte, crie a conta com 3 dias grátis.
              </p>
              <Link
                href="/calculadora"
                className="inline-flex items-center gap-2 bg-[#C89B3C] hover:bg-[#B8892E] text-[#1F1F1F] font-bold px-8 py-4 rounded-xl text-lg transition-colors"
              >
                <Calculator className="w-5 h-5" aria-hidden />
                Calcular custo real por kg
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
