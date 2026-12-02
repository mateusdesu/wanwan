"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, LogOut, Trash2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { clearChatHistory } from "@/lib/chat-storage";
import { acceptConsent, deleteAccount } from "@/app/actions/profile";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/ui";

// Textos da Mel (v2), conteúdo conferido pelo Wasabi; revisão jurídica humana pendente.
export function ConsentScreen() {
  const router = useRouter();
  const [declined, setDeclined] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  // a tela troca de conteúdo: leva o foco ao título para o leitor de tela anunciar a nova tela
  useEffect(() => { title.current?.focus(); }, [declined]);
  const row = "flex min-h-12 w-full cursor-pointer items-center gap-3 text-left active:opacity-50";

  return (
    <div className="field min-h-dvh p-2 md:p-3">
      <main className="sheet mx-auto flex min-h-[calc(100dvh-1rem)] w-full max-w-xl flex-col justify-center gap-4 rounded-[1.75rem] px-4 py-8 md:px-8">
        {!declined ? (
          <>
            <h1 ref={title} tabIndex={-1} className="title-large outline-none">Um combinado rapidinho</h1>
            <p className="text-sm text-muted">
              Seus dados de alimentação e de saúde são sensíveis, então precisamos do seu &ldquo;sim&rdquo; para continuar. É rápido, e você pode mudar de ideia depois.
            </p>
            <ul className="card space-y-3 text-sm">
              <li><b>O que guardamos:</b> seu plano, seus registros (comida, água, peso) e seu perfil, para você acompanhar seu dia.</li>
              <li><b>IA:</b> para responder no chat e ler planilhas, enviamos sua mensagem e o contexto do seu plano a um serviço de IA, que não guarda nem usa esses dados para treinar modelos.</li>
              <li><b>Chat:</b> a conversa não fica guardada no servidor. O que você pede para registrar vira registro no seu plano.</li>
              <li><b>Seus dados são seus:</b> em Perfil &gt; Conta e privacidade você exporta (Exportar meus dados) ou exclui tudo (Excluir conta, sem desfazer). Excluir a conta também retira seu consentimento.</li>
            </ul>
            <p className="text-sm"><a href="/privacidade" target="_blank" rel="noopener" className="font-semibold text-brand underline">Saber mais</a></p>
            <form action={acceptConsent} className="grid">
              <SubmitButton className="btn w-full">Aceito e quero continuar</SubmitButton>
            </form>
            <button type="button" className="btn-ghost w-full" onClick={() => setDeclined(true)}>Agora não</button>
          </>
        ) : (
          <>
            <h1 ref={title} tabIndex={-1} className="title-large outline-none">Tudo bem!</h1>
            <p className="text-sm text-muted">
              Sem esse &ldquo;sim&rdquo; não conseguimos abrir seu plano. Se preferir, você pode exportar ou excluir seus dados.
            </p>
            <div className="card divide-y divide-border !py-1">
              <a className={row} href="/api/account/export" download><Download size={20} className="text-brand" aria-hidden />Exportar meus dados</a>
              <ConfirmButton
                action={() => { clearChatHistory(); return deleteAccount(); }}
                title="Excluir conta?"
                message="Sua conta e todos os seus dados serão apagados. Não dá para desfazer."
                confirmLabel="Excluir conta"
                className={`${row} text-over`}
              >
                <Trash2 size={20} aria-hidden />Excluir conta
              </ConfirmButton>
              <button className={row} onClick={async () => { clearChatHistory(); await authClient.signOut(); router.replace("/login"); router.refresh(); }}>
                <LogOut size={20} className="text-brand" aria-hidden />Sair
              </button>
            </div>
            <button type="button" className="btn w-full" onClick={() => setDeclined(false)}>Voltar ao combinado</button>
          </>
        )}
      </main>
    </div>
  );
}
