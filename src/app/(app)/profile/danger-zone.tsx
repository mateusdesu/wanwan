"use client";
import { useRouter } from "next/navigation";
import { Download, LogOut, Trash2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { deleteAccount } from "@/app/actions/profile";

export function DangerZone() {
  const router = useRouter();
  return (
    <section className="card space-y-2">
      <h2 className="font-semibold">Conta e privacidade</h2>
      <div className="flex flex-wrap gap-2 lg:flex-col lg:items-stretch">
        <button className="btn-ghost" onClick={async () => { await authClient.signOut(); router.replace("/login"); router.refresh(); }}><LogOut size={16} aria-hidden />Sair</button>
        <a className="btn-ghost" href="/api/account/export" download><Download size={16} aria-hidden />Exportar meus dados</a>
        <button
          className="btn-ghost text-over hover:border-over/50"
          onClick={async () => {
            if (confirm("Excluir sua conta e TODOS os seus dados? Esta ação não pode ser desfeita.")) await deleteAccount();
          }}
        >
          <Trash2 size={16} aria-hidden />Excluir conta
        </button>
      </div>
    </section>
  );
}
