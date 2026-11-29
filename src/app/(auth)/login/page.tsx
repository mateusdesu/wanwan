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
      <h2 className="text-lg font-semibold">Entrar</h2>
      <input className="input" name="email" type="email" placeholder="E-mail" autoComplete="email" required />
      <input className="input" name="password" type="password" placeholder="Senha" autoComplete="current-password" required />
      {error && <p className="text-sm text-over" role="alert">{error}</p>}
      <button className="btn w-full" disabled={loading}>{loading ? "Entrando…" : "Entrar"}</button>
      <p className="text-center text-sm">
        <Link href="/forgot-password" className="text-muted underline">Esqueci minha senha</Link>
      </p>
      <p className="text-center text-sm text-muted">
        Não tem conta? <Link href="/register" className="text-brand underline">Criar conta</Link>
      </p>
    </form>
  );
}
