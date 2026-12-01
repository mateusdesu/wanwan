"use client";
import { useRouter } from "next/navigation";
import { Download, LogOut, Trash2 } from "lucide-react";
import { clearChatHistory } from "@/lib/chat-storage";
import { authClient } from "@/lib/auth-client";
import { deleteAccount } from "@/app/actions/profile";
import { ConfirmButton } from "@/components/confirm-button";

const row = "flex min-h-12 w-full cursor-pointer items-center gap-3 text-left active:opacity-50";

export function DangerZone() {
  const router = useRouter();
  return (
    <section>
      <h2 className="section-title mb-2 px-4">Conta e privacidade</h2>
      <div className="card divide-y divide-border !py-1">
        <a className={row} href="/api/account/export" download><Download size={20} className="text-brand" aria-hidden />Exportar meus dados</a>
        <button className={row} onClick={async () => { clearChatHistory(); await authClient.signOut(); router.replace("/login"); router.refresh(); }}>
          <LogOut size={20} className="text-brand" aria-hidden />Sair
        </button>
        <div>
        <ConfirmButton
          action={() => { clearChatHistory(); return deleteAccount(); }}
          title="Excluir conta?"
          message="Sua conta e todos os seus dados serão apagados. Não dá para desfazer."
          confirmLabel="Excluir conta"
          className={`${row} text-over`}
        >
          <Trash2 size={20} aria-hidden />Excluir conta
        </ConfirmButton>
        </div>
      </div>
    </section>
  );
}
