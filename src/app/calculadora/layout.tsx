import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Calculadora de custo real por kg de carne",
  description:
    "Calcule grátis, sem cadastro, o rendimento, a quebra e o custo real por kg vendável de um lote de carne depois da desossa.",
  // /calculadora?exemplo=1 aponta para a mesma URL canônica.
  alternates: { canonical: "/calculadora" },
};

export default function CalculadoraLayout({ children }: { children: React.ReactNode }) {
  return children;
}
