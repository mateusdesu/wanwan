/**
 * Heurísticas de intenção do chat (puras, sem banco): decidem quando uma fala é
 * pergunta sobre o passado, pedido de outra porção, escolha de opção ou assunto
 * sensível. Ficam aqui para poderem ser testadas sem subir o app.
 */

/** A pessoa está perguntando sobre o que já foi feito ("registrou a banana?")? */
export function asksAboutPast(u: string): boolean {
  const t = u.trim();
  if (!/\?\s*$/.test(t)) return false;
  // pedido educado em forma de pergunta ("pode registrar uma banana?") não é passado
  const semPassado = t.replace(/\bregistrou\b|\banotou\b|\bmarcou\b/g, "");
  if (/\b(pode|poderia|consegue|d[áa] pra|quero que|gostaria que|por favor|registra|anota|marca|adiciona)\b/i.test(semPassado)) return false;
  return /\b(registrou|registrei|registrado|anotou|anotei|anotado|marcou|marquei|marcado|j[áa] (foi|est[áa]|tinha|registrou))\b/i.test(t);
}

/** A pessoa está pedindo outra porção do mesmo alimento ("mais uma", "outra")? */
export const asksAnother = (u: string) => /\b(mais uma|mais um|outra|outro|de novo|segunda por[çc][ãa]o|mais)\b/i.test(u);

/** O assunto é comida/corpo/compensação? (decide se a recusa vira resposta de cuidado) */
export const sensitiveTopic = (u: string) =>
  /(comi|comer|comida|refei[çc]|jantar|almo[çc]o|caf[ée]|lanche|pular|pulei|compens|culpa|vomit|peso|corpo|caloria|dieta|fome|restri)/i.test(u);

/** A pessoa disse qual opção? "opção 2", "a primeira" ou um prato de alguma opção. */
export function optionChosen(text: string, items: { description: string; optionId: string | null }[]): boolean {
  const t = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/(^|\s)opcao\s*\d/.test(t)) return true;
  // ordinal só quando é resposta curta; "segunda" pode ser dia da semana
  const short = text.trim().length <= 40 && !/\b(hoje|ontem|amanha|semana|feira)\b/.test(t);
  if (short && /\b(primeir[ao]|segund[ao]|terceir[ao]|quart[ao]|quint[ao])\b/.test(t)) return true;
  const words = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/\s+/).filter((w) => w.length > 3);
  return items.some((i) => i.optionId && words(i.description).some((w) => t.includes(w)));
}

/** Duas descrições falam do mesmo alimento? ("Pão francês" ~ "Pão, trigo, francês") */
export function sameFood(a: string, b: string): boolean {
  const tokens = (s: string) =>
    new Set(
      s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2),
    );
  const A = tokens(a), B = tokens(b);
  const [small, big] = A.size <= B.size ? [A, B] : [B, A];
  return small.size > 0 && [...small].every((w) => big.has(w));
}
