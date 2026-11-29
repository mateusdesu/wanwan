"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { acceptConsent } from "@/app/actions/profile";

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
      name: String(fd.get("name")), email: String(fd.get("email")), password, timezone: tz,
    } as Parameters<typeof authClient.signUp.email>[0]);
    if (error) {
      setLoading(false);
      return setError(error.message ?? "Não foi possível criar a conta.");
    }
    await acceptConsent();
    router.replace("/profile?welcome=1");
    router.refresh();
  }

  return (
    <form method="post" onSubmit={onSubmit} className="card space-y-3">
      <h2 className="text-lg font-semibold">Criar conta</h2>
      <input className="input" name="name" placeholder="Nome" autoComplete="name" required />
      <input className="input" name="email" type="email" placeholder="E-mail" autoComplete="email" required />
      <input className="input" name="password" type="password" placeholder="Senha (mín. 8 caracteres)" autoComplete="new-password" required />
      <label className="flex items-start gap-2 text-xs text-muted">
        <input type="checkbox" name="consent" className="mt-0.5" />
        Autorizo o tratamento dos meus dados de saúde (peso, alimentação) para o funcionamento do app. Posso exportar ou excluir tudo a qualquer momento.
      </label>
      {error && <p className="text-sm text-over" role="alert">{error}</p>}
      <button className="btn w-full" disabled={loading}>{loading ? "Criando…" : "Criar conta"}</button>
      <p className="text-center text-sm text-muted">
        Já tem conta? <Link href="/login" className="text-brand underline">Entrar</Link>
      </p>
    </form>
  );
}
