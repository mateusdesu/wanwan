"use client";
import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const email = String(new FormData(e.currentTarget).get("email"));
    // Resposta sempre genérica: não revela se o e-mail existe.
    await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setLoading(false);
    setSent(true);
  }

  if (sent) {
    return (
      <div className="card space-y-3 text-sm">
        <h1 className="section-title">Verifique seu e-mail</h1>
        <p className="text-muted">
          Se houver uma conta com esse e-mail, enviamos um link para redefinir a senha. O link vale por 1 hora.
        </p>
        <Link href="/login" className="btn-ghost w-full">Voltar ao login</Link>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} className="card space-y-3">
      <h1 className="section-title">Recuperar senha</h1>
      <p className="text-sm text-muted">Informe seu e-mail e enviaremos um link para criar uma nova senha.</p>
      <label className="field-label">E-mail<input className="input" name="email" type="email" placeholder="nome@exemplo.com" autoComplete="email" required /></label>
      <button className="btn w-full" disabled={loading}>{loading ? "Enviando…" : "Enviar link"}</button>
      <p className="text-center text-sm text-muted">
        Lembrou? <Link href="/login" className="inline-block py-3 font-semibold text-brand">Entrar</Link>
      </p>
    </form>
  );
}
