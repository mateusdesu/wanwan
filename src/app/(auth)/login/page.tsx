"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const { error } = await authClient.signIn.email({ email: String(fd.get("email")), password: String(fd.get("password")) });
    setLoading(false);
    if (error) return setError("E-mail ou senha incorretos.");
    router.replace("/today");
    router.refresh();
  }

  return (
    <form method="post" onSubmit={onSubmit} className="card space-y-3">
      <h1 className="section-title">Entrar</h1>
      <label className="field-label">E-mail<input className="input" name="email" type="email" placeholder="nome@exemplo.com" autoComplete="email" required /></label>
      <label className="field-label">Senha<input className="input" name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p className="text-sm text-over" role="alert">{error}</p>}
      <button className="btn w-full" disabled={loading}>{loading ? "Entrando…" : "Entrar"}</button>
      <p className="text-center text-sm">
        <Link href="/forgot-password" className="inline-block py-3 font-semibold text-brand">Esqueci minha senha</Link>
      </p>
      <p className="text-center text-sm text-muted">
        Não tem conta? <Link href="/register" className="inline-block py-3 font-semibold text-brand">Criar conta</Link>
      </p>
    </form>
  );
}
