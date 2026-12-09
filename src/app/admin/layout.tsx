import type { Metadata } from "next";

// Área de conta: o acesso é protegido por login e RLS. O noindex só evita que a tela apareça na busca.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function PrivateAreaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
