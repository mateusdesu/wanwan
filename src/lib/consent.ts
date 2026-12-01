// Consentimento (LGPD). O servidor grava a data e a VERSÃO do texto aceito; o texto de cada versão fica aqui.
// Mudou o texto? Troque CONSENT_VERSION: quem aceitou uma versão antiga vê a tela de consentimento de novo.
// Rascunho da Mel (v2), conteúdo conferido pelo Wasabi; revisão jurídica humana pendente.
export const CONSENT_VERSION = "v2-2026-12";

export const CONSENT_CHECKBOX =
  "Aceito que o Wanwan guarde e trate meus dados de saúde e alimentação para montar meu plano e acompanhar meu dia, e que use um serviço de IA para responder no chat. Posso retirar meu consentimento quando quiser, excluindo minha conta.";

export const hasConsent = (u: { consentAt?: Date | string | null; consentVersion?: string | null }) =>
  !!u.consentAt && u.consentVersion === CONSENT_VERSION;
