import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Planos e preços",
  description:
    "Teste o Lucro da Carne por 3 dias grátis, sem cartão. Depois, plano mensal de R$ 49,90 ou anual de R$ 149,90.",
  alternates: { canonical: "/planos" },
};

export default function PlanosLayout({ children }: { children: React.ReactNode }) {
  return children;
}
