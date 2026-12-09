import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import HomeAuthLink from "@/components/HomeAuthLink";
import QuickCalculator from "@/components/QuickCalculator";
import { calculateQuickLot } from "@/lib/calculations";
import { formatCurrency } from "@/lib/format";

export const metadata: Metadata = {
  title: { absolute: "Lucro da Carne | Quanto custa o quilo que seu açougue realmente vende" },
  description:
    "Use o peso da nota e o peso que foi para o balcão e veja na hora o custo médio por kg vendável e o rendimento do lote. Grátis e sem cadastro para calcular.",
  alternates: { canonical: "/" },
};

// Amostra do histórico com números fictícios, calculada com a mesma conta da calculadora.
const SAMPLE_LOTS = [
  { date: "02/12", name: "Traseiro (exemplo)", input: { purchasedKg: "100", pricePerKg: "20", sellableKg: "80" } },
  { date: "25/11", name: "Traseiro (exemplo)", input: { purchasedKg: "96", pricePerKg: "20", sellableKg: "74" } },
].map((l) => ({ ...l, r: calculateQuickLot(l.input) }));

export default function HomePage() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <section className="border-b border-[#E5DED3] bg-[#F7F1E8]">
          <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-12">
            <QuickCalculator
              place="home"
              start="example"
              intro={
                <div>
                  <h1 className="text-[1.5rem] font-bold leading-tight text-[#4A0F14] sm:text-4xl">
                    Quanto custa o quilo que seu açougue realmente vende?
                  </h1>
                  <p className="mt-2 text-base leading-6 text-[#2B2622] sm:mt-3 sm:text-lg sm:leading-7">
                    Use o peso da nota e o peso que foi para o balcão. Veja quanto custou cada quilo vendável.
                  </p>
                  <p className="mt-2 text-sm text-[#2B2622] sm:mt-4">
                    <strong>Sem cadastro para calcular.</strong>{" "}
                    <Link href="/planos" className="font-semibold text-[#7A1E24] underline underline-offset-2">
                      Ver planos
                    </Link>
                    <HomeAuthLink />
                  </p>
                </div>
              }
            />
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold text-[#4A0F14]">Calcule um lote</h2>
            <p className="mt-2 leading-7 text-[#2B2622]">
              Três números da nota e da balança: peso comprado, preço pago por kg e o peso que foi para venda.
              A conta é o valor pago dividido pelos quilos vendáveis. Grátis e sem cadastro.
            </p>
            <h2 className="mt-8 text-xl font-bold text-[#4A0F14]">Acompanhe seus lotes</h2>
            <p className="mt-2 leading-7 text-[#2B2622]">
              Com uma conta, cada lote salvo fica no histórico com data, custo por kg vendável e rendimento. Na
              próxima compra você calcula de novo e vê os dois lado a lado. Quem quiser pode detalhar corte a
              corte, com preço de venda e lucro por corte.
            </p>
          </div>

          <figure className="rounded-xl border border-[#E5DED3] bg-white p-4 sm:p-5">
            <figcaption className="text-xs font-semibold uppercase tracking-wide text-[#8B6914]">
              Assim aparece o histórico · números fictícios
            </figcaption>
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5DED3] text-left text-xs text-[#625B55]">
                  <th scope="col" className="py-2 font-semibold">Data</th>
                  <th scope="col" className="py-2 font-semibold">Lote</th>
                  <th scope="col" className="py-2 text-right font-semibold">Custo/kg vendável</th>
                  <th scope="col" className="py-2 text-right font-semibold">Rendimento</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_LOTS.map((l) => (
                  <tr key={l.date} className="border-b border-[#E5DED3]/60 last:border-0">
                    <td className="py-3 tabular-nums text-[#625B55]">{l.date}</td>
                    <td className="py-3 text-[#1F1F1F]">{l.name}</td>
                    <td className="py-3 text-right font-bold tabular-nums text-[#4A0F14]">
                      {formatCurrency(l.r.costPerSellableKg ?? 0)}
                    </td>
                    <td className="py-3 text-right tabular-nums">
                      {l.r.yieldPercent.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </figure>
        </section>
      </main>
    </>
  );
}
