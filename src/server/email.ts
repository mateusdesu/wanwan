import "server-only";

type Mail = { to: string; subject: string; html: string; text: string };

/**
 * Envio de e-mail transacional.
 * - Com RESEND_API_KEY definido: envia via Resend (https://resend.com).
 * - Sem a chave (dev): apenas registra no console para facilitar o fluxo local.
 */
export async function sendEmail({ to, subject, html, text }: Mail): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Wanwan <onboarding@resend.dev>";

  if (!key) {
    console.warn(
      `\n[email:dev] (defina RESEND_API_KEY para enviar de verdade)\n  Para: ${to}\n  Assunto: ${subject}\n  ${text}\n`,
    );
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from, to, subject, html, text }),
  });

  if (!res.ok) {
    throw new Error(`Falha ao enviar e-mail (${res.status}): ${await res.text()}`);
  }
}
