import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "../db";
import * as schema from "../db/schema";
import { sendEmail } from "../email";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
    },
  }),
  // Só em dev: aceita o login vindo dos hosts de DEV_HOSTS (além do BETTER_AUTH_URL).
  trustedOrigins:
    process.env.NODE_ENV === "development"
      ? (process.env.DEV_HOSTS?.split(",").map((h) => h.trim()).filter(Boolean) ?? []).map((h) => `http://${h}:*`)
      : [],
  emailAndPassword: {
    enabled: true,
    resetPasswordTokenExpiresIn: 60 * 60, // 1h
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Redefinir sua senha — Wanwan",
        text: `Olá, ${user.name}.\n\nRecebemos um pedido para redefinir a senha da sua conta Wanwan. Abra o link abaixo (válido por 1 hora):\n\n${url}\n\nSe não foi você, ignore este e-mail — sua senha continua a mesma.`,
        html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto">
          <h2>Redefinir senha</h2>
          <p>Olá, ${user.name}. Recebemos um pedido para redefinir a senha da sua conta <b>Wanwan</b>.</p>
          <p><a href="${url}" style="display:inline-block;background:#4d6a36;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Criar nova senha</a></p>
          <p style="color:#666;font-size:13px">O link vale por 1 hora. Se não foi você, ignore este e-mail — sua senha continua a mesma.</p>
        </div>`,
      });
    },
  },
  socialProviders:
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET } }
      : {},
  user: {
    additionalFields: {
      timezone: { type: "string", required: false, defaultValue: "America/Sao_Paulo" },
    },
  },
  // Em produção o better-auth liga rate limit por padrão. Desligamos apenas no servidor de teste
  // (DISABLE_RATE_LIMIT=1), onde muitas chamadas de auth rodam em sequência.
  ...(process.env.DISABLE_RATE_LIMIT === "1" ? { rateLimit: { enabled: false } } : {}),
  plugins: [nextCookies()],
});
