"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { X, KeyRound, LogIn, UserPlus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { trackSignUp } from "@/lib/tracking";

type AuthModalProps = {
  open: boolean;
  onClose: () => void;
  /** Por que a conta é necessária agora (ex.: para salvar o lote). */
  reason?: string;
  initialMode?: "login" | "signup";
};

export default function AuthModal({ open, onClose, reason, initialMode = "login" }: AuthModalProps) {
  const { configured, signIn, signUp, resetPassword } = useAuth();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(initialMode);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setMode(initialMode);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      if (mode === "login") {
        await signIn(email.trim(), password);
        onClose();
        return;
      }

      if (mode === "forgot") {
        await resetPassword(email.trim());
        setMessage("Se o e-mail estiver cadastrado, enviaremos um link para redefinir a senha.");
        return;
      }

      if (password.length < 8) {
        setMessage("Use uma senha com pelo menos 8 caracteres.");
        return;
      }

      if (!termsAccepted) {
        setMessage("Leia e aceite os Termos de Uso e a Política de Privacidade.");
        return;
      }

      const result = await signUp({
        email: email.trim(),
        password,
        name: name.trim(),
        businessName: businessName.trim(),
      });

      trackSignUp();

      if (result.needsEmailConfirmation) {
        setMessage(
          "Conta criada. Abra o e-mail que enviamos e toque no link de confirmação. Os números que você digitou ficam guardados neste aparelho por 24 horas."
        );
        return;
      }

      onClose();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível concluir o acesso.");
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode: "login" | "signup" | "forgot") {
    setMode(nextMode);
    setMessage(null);
  }

  const title = mode === "login" ? "Entrar" : mode === "signup" ? "Criar conta" : "Redefinir senha";

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/50 px-4 py-6 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className="w-full max-w-md rounded-lg bg-white border border-[#E5DED3] shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-[#E5DED3] px-5 py-4">
          <div>
            <h2 id="auth-title" className="text-lg font-bold text-[#4A0F14]">
              {title}
            </h2>
            <p className="text-xs text-[#625B55]">Lucro da Carne</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#8A8178] hover:bg-[#F7F1E8] hover:text-[#1F1F1F]"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {reason && mode !== "forgot" && (
            <p className="rounded-lg bg-[#F7F1E8] p-3 text-sm leading-6 text-[#4A0F14]">{reason}</p>
          )}
          {!configured && (
            <div className="rounded-lg border border-[#C89B3C]/30 bg-[#FFF8E1] p-3 text-sm text-[#8B6914]">
              Configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` para habilitar contas.
            </div>
          )}

          {mode === "signup" && (
            <>
              <div>
                <label htmlFor="auth-nome" className="label">Nome</label>
                <input
                  id="auth-nome"
                  className="input-field"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Seu nome"
                  autoComplete="name"
                  required
                />
              </div>
              <div>
                <label htmlFor="auth-negocio" className="label">Nome do açougue (opcional)</label>
                <input
                  id="auth-negocio"
                  className="input-field"
                  value={businessName}
                  onChange={(event) => setBusinessName(event.target.value)}
                  placeholder="Açougue, casa de carnes..."
                  autoComplete="organization"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="label">E-mail</label>
            <input
              id="auth-email"
              className="input-field"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="voce@empresa.com"
              autoComplete="email"
              required
            />
          </div>

          {mode !== "forgot" && (
            <div>
              <label htmlFor="auth-senha" className="label">
                Senha{mode === "signup" ? " (mínimo 8 caracteres)" : ""}
              </label>
              <input
                id="auth-senha"
                className="input-field"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Sua senha"
                minLength={mode === "signup" ? 8 : undefined}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
              />
            </div>
          )}

          {mode === "signup" && (
            <label className="flex items-start gap-3 text-sm leading-5 text-[#625B55]">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(event) => setTermsAccepted(event.target.checked)}
                className="mt-1 h-4 w-4 accent-[#7A1E24]"
                required
              />
              <span>
                Li e aceito os{" "}
                <Link href="/termos-de-uso" target="_blank" className="font-semibold text-[#7A1E24] hover:underline">
                  Termos de Uso
                </Link>{" "}
                e a{" "}
                <Link href="/politica-de-privacidade" target="_blank" className="font-semibold text-[#7A1E24] hover:underline">
                  Política de Privacidade
                </Link>
                .
              </span>
            </label>
          )}

          {message && (
            <div role="status" className="rounded-lg border border-[#E5DED3] bg-[#F7F1E8] p-3 text-sm text-[#4A0F14]">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={!configured || busy}
            className="btn-primary w-full justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {mode === "login" ? (
              <LogIn className="w-4 h-4" />
            ) : mode === "signup" ? (
              <UserPlus className="w-4 h-4" />
            ) : (
              <KeyRound className="w-4 h-4" />
            )}
            {busy ? "Aguarde..." : mode === "login" ? "Entrar" : mode === "signup" ? "Criar conta" : "Enviar link"}
          </button>

          <div className="flex flex-col items-center gap-2 text-sm font-semibold text-[#7A1E24]">
            {mode === "login" && (
              <>
                <button type="button" onClick={() => changeMode("forgot")} className="hover:underline">
                  Esqueci minha senha
                </button>
                <button type="button" onClick={() => changeMode("signup")} className="hover:underline">
                  Ainda não tenho conta: criar agora
                </button>
              </>
            )}
            {mode !== "login" && (
              <button type="button" onClick={() => changeMode("login")} className="hover:underline">
                {mode === "signup" ? "Já tenho conta: entrar" : "Voltar para entrar"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
