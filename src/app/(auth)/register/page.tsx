"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { CONSENT_CHECKBOX, CONSENT_VERSION } from "@/lib/consent";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password"));
    if (password.length < 8) return setError("A senha precisa ter ao menos 8 caracteres.");
    if (!fd.get("consent")) return setError("É necessário aceitar o tratamento de dados de saúde.");
    setLoading(true);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const { error } = await authClient.signUp.email({
      name: String(fd.get("name")), email: String(fd.get("email")), password, timezone: tz, consentVersion: CONSENT_VERSION,
    } as Parameters<typeof authClient.signUp.email>[0]);
    if (error) {
      setLoading(false);
      return setError(error.message ?? "Não foi possível criar a conta.");
    }
    router.replace("/profile?welcome=1");
    router.refresh();
  }

  return (
    <form method="post" onSubmit={onSubmit} className="card space-y-3">
      <h1 className="section-title">Criar conta</h1>
      <label className="field-label">Nome<input className="input" name="name" placeholder="Seu nome" autoComplete="name" required /></label>
      <label className="field-label">E-mail<input className="input" name="email" type="email" placeholder="nome@exemplo.com" autoComplete="email" required /></label>
      <label className="field-label">Senha<input className="input" name="password" type="password" placeholder="Mínimo de 8 caracteres" autoComplete="new-password" required /></label>
      <label className="flex cursor-pointer items-start gap-3 py-1 text-xs text-muted">
        <input type="checkbox" name="consent" className="mt-0.5 h-6 w-6 shrink-0 accent-brand" />
        <span>{CONSENT_CHECKBOX}{" "}<Link href="/privacidade" target="_blank" rel="noopener" className="font-semibold text-brand underline">Saber mais</Link></span>
      </label>
      {error && <p className="text-sm text-over" role="alert">{error}</p>}
      <button className="btn w-full" disabled={loading}>{loading ? "Criando…" : "Criar conta"}</button>
      <p className="text-center text-sm text-muted">
        Já tem conta? <Link href="/login" className="inline-block py-3 font-semibold text-brand">Entrar</Link>
      </p>
    </form>
  );
}
