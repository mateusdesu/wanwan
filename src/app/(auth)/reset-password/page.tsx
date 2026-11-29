"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const invalid = !token || params.get("error") === "INVALID_TOKEN";

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const newPassword = String(fd.get("password"));
    if (newPassword.length < 8) return setError("A senha precisa ter ao menos 8 caracteres.");
    if (newPassword !== String(fd.get("confirm"))) return setError("As senhas não coincidem.");

    setLoading(true);
    const { error } = await authClient.resetPassword({ newPassword, token: token! });
    setLoading(false);
    if (error) return setError("Link inválido ou expirado. Peça um novo.");
    setDone(true);
    setTimeout(() => router.replace("/login"), 1500);
  }

  if (invalid) {
    return (
      <div className="card space-y-3 text-sm">
        <h2 className="text-lg font-semibold">Link inválido</h2>
        <p className="text-muted">Este link de redefinição é inválido ou expirou.</p>
        <Link href="/forgot-password" className="btn block text-center">Pedir novo link</Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="card space-y-2 text-sm">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><CircleCheck size={20} className="pop text-brand" aria-hidden />Senha alterada</h2>
        <p className="text-muted">Redirecionando para o login…</p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} className="card space-y-3">
      <h2 className="text-lg font-semibold">Nova senha</h2>
      <input className="input" name="password" type="password" placeholder="Nova senha (mín. 8 caracteres)" autoComplete="new-password" required />
      <input className="input" name="confirm" type="password" placeholder="Confirmar nova senha" autoComplete="new-password" required />
      {error && <p className="text-sm text-over" role="alert">{error}</p>}
      <button className="btn w-full" disabled={loading}>{loading ? "Salvando…" : "Salvar nova senha"}</button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="card text-sm text-muted">Carregando…</div>}>
      <ResetForm />
    </Suspense>
  );
}
