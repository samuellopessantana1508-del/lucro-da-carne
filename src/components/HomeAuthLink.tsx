"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";

/**
 * Para quem já entrou: atalho "Meus lotes". Para visitantes não mostra nada aqui:
 * o "Entrar" já fica visível no cabeçalho (celular e desktop), sem disputar com a conta.
 */
export default function HomeAuthLink() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <>
      <span aria-hidden className="mx-2 text-[#8A8178]">·</span>
      <Link href="/historico" className="font-semibold text-[#7A1E24] underline underline-offset-2">
        Meus lotes
      </Link>
    </>
  );
}
