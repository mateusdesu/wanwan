/**
 * Heurísticas de intenção do chat (puras, sem banco): decidem quando uma fala é
 * pergunta sobre o passado, pedido de outra porção, escolha de opção ou assunto
 * sensível. Ficam aqui para poderem ser testadas sem subir o app.
 */

/** A pessoa está perguntando sobre o que já foi feito ("registrou a banana?")? */
export function asksAboutPast(u: string): boolean {
  const t = u.trim();
  if (!/\?\s*$/.test(t)) return false;
  // passado de verdade vale mesmo dentro de pedido educado:
  // "pode registrar uma banana?" é pedido; "pode confirmar se registrou?" é pergunta
  if (/\b(registrou|registrada?|anotou|anotada?|marcou|marcada?|j[áa] (foi|est[áa]|tinha))\b/i.test(t)) return true;
  return /\b(confirma|confirmar|confere|conferir|verifica|verificar|checa|checar)\b[^?]*\bse\b/i.test(t);
}

/** A pessoa está pedindo outra porção do mesmo alimento ("mais uma", "outra")? */
export const asksAnother = (u: string) =>
  /\b(mais uma|mais um|outra|outro|de novo|segunda por[çc][ãa]o|mais|de tarde|à tarde|de manh[ãa]|de noite|depois|mais tarde|meio-dia|cedo)\b/i.test(u);

/** A pessoa pediu uma sugestão/troca, sem dizer que já comeu? (não é para gravar) */
export const asksSuggestion = (u: string) =>
  /\b(sugir[ae]|sugest[ãa]o|me sugere|o que (posso|poderia)|qual seria|quais (s[ãa]o )?as op[çc][õo]es|op[çc][õo]es de troca|ideias? de troca)\b/i.test(u) &&
  !/\b(comi|tomei|bebi|troquei|j[áa] comi|quero trocar|pode trocar|coloca)\b/i.test(u);

/**
 * Pedido de sugestão de troca sem autorização explícita — vale mesmo quando a
 * pessoa também conta o que comeu ("comi arroz, me sugira uma troca para o frango").
 */
export const asksSuggestionOnly = (u: string) =>
  /\b(sugir[ae]|sugest[ãa]o|me sugere|o que (posso|poderia)|qual seria|quais (s[ãa]o )?as op[çc][õo]es|op[çc][õo]es de troca|ideias? de troca)\b/i.test(u) &&
  !/\b(pode trocar|troque|troca por|quero trocar|manda ver|pode ser|faz a troca|aplica|substitui)\b/i.test(u);

/** A pessoa está corrigindo algo que já foi registrado ("na verdade foram 2 bananas")? */export const isCorrection = (u: string) =>
  u.trim().length <= 120 && /\b(na verdade|corrige|corrigir|me enganei|eram \d|foram \d|n[ãa]o eram|n[ãa]o foi isso|era s[óo]|eram s[óo])\b/i.test(u);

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

/** Pedido de resumo/consulta do que já foi registrado ("resume meu dia", "o que eu comi hoje"): não é pedido de escrita, mesmo sem "?". */
export const asksSummary = (u: string) => {
  const t = u.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\bregistros\b/g, "");
  if (/(registr|marc|adicion|anot|remov|apag|lanc|inclu|troc|corrig)/.test(t)) return false;
  return /\b(resum|o que (eu )?(comi|bebi|tomei)|como (foi|esta|ta) (o )?(meu )?dia|(me )?(mostra|mostre|lista|liste|diz|diga|fala|fale) .*\b(dia|hoje|comi|refeico|registro)|quanto (eu )?(comi|bebi|tomei)|quantas? (calorias?|kcal|agua)|o que (ja )?(foi|tem) (hoje|no meu dia))/.test(t);
};
