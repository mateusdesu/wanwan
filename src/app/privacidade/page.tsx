import Link from "next/link";
import { CONSENT_VERSION } from "@/lib/consent";

export const metadata = { title: { absolute: "Privacidade — Wanwan" } };

// Texto "Saber mais" v6 da Mel, conteúdo conferido pelo Wasabi. RASCUNHO: não publicar antes das pendências e da
// revisão jurídica humana. As marcas entre colchetes ([Nota: ...]) ficam visíveis de propósito e não podem ser removidas
// sem a Mel/Wasabi/jurídico. Não afirmar nada além deste texto.
function Note({ children }: { children: React.ReactNode }) {
  return <span className="mt-1 block rounded-lg border border-dashed border-border px-2 py-1 text-xs text-muted">[Nota de revisão: {children}]</span>;
}
const h2 = "section-title mt-6";
const p = "mt-2 text-sm leading-relaxed";

export default function PrivacyPage() {
  return (
    <div className="field min-h-dvh p-2 md:p-3">
      <main className="sheet mx-auto w-full max-w-2xl rounded-[1.75rem] px-4 py-8 md:px-8">
        <p className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted">
          RASCUNHO: este texto ainda passa por revisão jurídica humana e não deve ser publicado antes das pendências.
        </p>
        <h1 className="title-large mt-4">Seus dados, com cuidado</h1>
        <p className={p}>Aqui você descobre, em poucas palavras, o que o Wanwan guarda, por quê, com quem passa e como você decide.</p>

        <h2 className={h2}>1. O que guardamos</h2>
        <p className={p}>
          Seu plano, seus registros (comida, água e peso), o que você pede para registrar no chat, seu perfil e suas preferências. Da conta, guardamos e-mail, nome e fuso horário.
          Também contamos quantas vezes a IA é usada, sem guardar o texto. Dados de alimentação e de saúde são sensíveis, por isso pedimos o seu &ldquo;sim&rdquo;.
        </p>

        <h2 className={h2}>2. Para que usamos</h2>
        <p className={p}>
          Para montar seu plano e acompanhar seu dia.
          <Note>manter só se for sempre verdade; se o Missô for medir uso com dados pessoais, atualizar antes.</Note>
        </p>

        <h2 className={h2}>3. Onde ficam</h2>
        <p className={p}>
          Seus dados ficam em um banco de dados em nuvem (Neon), em servidores nos Estados Unidos. O aplicativo roda em serviços de nuvem de terceiros, que podem operar fora do Brasil.
          Por isso seus dados podem ser tratados fora do Brasil.
        </p>

        <h2 className={h2}>4. Com quem passamos</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>
            IA: para responder no chat e ler planilhas, enviamos sua mensagem e o contexto do seu plano à OpenRouter. Configuramos o serviço para não guardar esses dados nem usá-los para treinar modelos.
            A OpenRouter encaminha a mensagem a modelos de IA de outras empresas para gerar a resposta.
          </li>
          <li>
            E-mails da conta: usamos a Resend para enviar, por exemplo, o link de redefinir senha (vão seu e-mail e nome).
            <Note>incluir o Google só se o login com Google for ligado.</Note>
          </li>
        </ul>
        <p className={p}>
          Para a IA e o envio de e-mails usamos serviços de empresas que podem tratar dados fora do Brasil.
          <Note>jurídico/Wasabi: conferir termos e DPA da OpenRouter e da Resend antes de publicar; não afirmar país.</Note>
        </p>

        <h2 className={h2}>5. E o chat?</h2>
        <p className={p}>
          A conversa fica só na sua aba e some ao fechá-la. Ela não fica guardada no servidor. O que você pede para registrar vira registro no seu plano.
        </p>

        <h2 className={h2}>6. Você no comando</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>Exportar: Perfil &gt; Conta e privacidade &gt; Exportar meus dados.</li>
          <li>Excluir: Perfil &gt; Conta e privacidade &gt; Excluir conta. Apaga tudo e não dá para desfazer.</li>
          <li>Retirar o consentimento: a qualquer momento; hoje, excluindo a conta.</li>
          <li>Correção ou dúvidas: pelo contato abaixo, com resposta em até 15 dias.</li>
        </ul>

        <h2 className={h2}>7. Por quanto tempo guardamos</h2>
        <p className={p}>Enquanto sua conta existir. Ao excluir a conta, tudo é apagado.</p>

        <h2 className={h2}>8. Quem cuida dos seus dados</h2>
        <p className={p}>
          Responsável pelos dados: Wanwan, projeto pessoal de Mateus. O encarregado é o próprio responsável, pelo contato abaixo.
          <Note>revisão jurídica: confirmar quem é o controlador; um projeto pessoal sem CNPJ pode responder como pessoa física. Não afirmar que é empresa.</Note>
        </p>
        <p className={p}>
          Contato de privacidade:{" "}
          <a href="https://github.com/mateusdesu/wanwan/issues" target="_blank" rel="noopener" className="font-semibold text-brand underline">
            issues do repositório no GitHub
          </a>.
        </p>
        <p className={p}>Se achar que algo não está certo, você também pode reclamar à ANPD (Autoridade Nacional de Proteção de Dados).</p>

        <p className="mt-6 text-xs text-muted">Última atualização: dezembro de 2026 (versão {CONSENT_VERSION})</p>
        <p className="mt-4 text-sm"><Link href="/consentimento" className="font-semibold text-brand">Voltar</Link></p>
      </main>
    </div>
  );
}
