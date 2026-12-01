// Defesas no servidor do chat (não dependem do modelo). Funções puras, com testes em chat-guards.test.ts.
// FAIXAS e TEXTO FIXO são propostas do Tofu: faixas aguardam aprovação da Aveia; textos aprovados pela Mel.

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Frase fixa quando a resposta do modelo veio corrompida (texto aprovado pela Mel). */
export const GARBLED_FALLBACK = "Ops, me atrapalhei aqui e minha resposta não saiu como eu queria. Pode me contar de novo? Estou por aqui.";
export const GARBLED_WITH_ACTIONS = "Pronto! Confira abaixo o que foi feito. Se algo não estiver como você queria, é só me dizer que a gente ajusta.";

// ---------- defesa 2: registro com alimento estimado ----------

// Palavras que nunca são alimento. Lista curta e conservadora: só o que é claramente não comestível.
const NOT_FOOD = [
  "estanho", "solda", "chumbo", "mercurio", "ferro", "aco", "metal", "plastico", "borracha", "vidro", "cimento",
  "gasolina", "diesel", "alcool etilico", "detergente", "sabao", "sabonete", "desinfetante", "agua sanitaria",
  "cloro", "veneno", "inseticida", "tinta", "verniz", "pilha", "bateria", "papel", "papelao", "tecido",
  "cigarro", "remedio", "pedra", "prego", "parafuso", "moeda", "cola de sapateiro",
];
// Podem ter 0 kcal de verdade.
const ZERO_KCAL_OK = /\b(agua|cha|cafe|zero|diet|light|sal|tempero|vinagre|limao|ervas?|gelo)\b/;

const MAX_KCAL_PER_GRAM = 9.5; // gordura pura ~9
const MIN_GRAMS = 1;

export type Estimate = { description?: string | null; grams: number; kcal?: number | null; protein?: number | null; carbs?: number | null; fat?: number | null };

/** Devolve a mensagem de erro (para o modelo perguntar à pessoa) ou null se o registro é plausível. */
export function validateEstimate(e: Estimate): string | null {
  const ask = " Não registre; pergunte à pessoa qual alimento e quanto foi.";
  const d = norm(e.description ?? "");
  if (d.replace(/[^a-z]/g, "").length < 2) return "Descrição de alimento inválida." + ask;
  const words = ` ${d.replace(/[^a-z0-9]+/g, " ")} `;
  const bad = NOT_FOOD.find((w) => words.includes(` ${w} `));
  if (bad) return `"${e.description}" não parece um alimento.` + ask;
  if (e.grams < MIN_GRAMS) return "Quantidade inválida." + ask;
  const kcal = e.kcal ?? 0;
  if (kcal <= 0 && !ZERO_KCAL_OK.test(d)) return `Estimativa sem calorias para "${e.description}".` + " Refaça a estimativa da porção inteira ou pergunte à pessoa.";
  if (kcal / e.grams > MAX_KCAL_PER_GRAM) return `Calorias incompatíveis com ${e.grams} g de "${e.description}".` + " Refaça a estimativa da porção inteira.";
  const p = e.protein ?? 0, c = e.carbs ?? 0, f = e.fat ?? 0;
  if (p + c + f > e.grams * 1.05 + 1) return "Macros somam mais que a quantidade em gramas. Refaça a estimativa da porção inteira.";
  const fromMacros = 4 * p + 4 * c + 9 * f;
  if (fromMacros >= 40 && kcal > 0 && (kcal < fromMacros * 0.5 || kcal > fromMacros * 2)) return "Calorias e macros não batem. Refaça a estimativa da porção inteira.";
  return null;
}

// ---------- defesa 1: texto corrompido ----------

/** Texto que não deveria sair em português: alfabetos errados, caracteres de substituição, " ?" solto, repetição. */
export function isGarbledReply(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (/�/.test(t)) return true;
  // CJK, cirílico, árabe, hebraico, tailandês, devanágari etc. (emoji e acentos latinos ficam de fora)
  if (/[Ͱ-ϿЀ-ӿ֐-ۿऀ-෿฀-໿぀-ヿ㐀-鿿가-힯]/.test(t)) return true;
  // pontuação com espaço antes, vinda de palavra cortada ("Leswi ?")
  if (/[\p{L}\d]\s+[?!](?!\w)/u.test(t) && !/\n[-*] /.test(t)) return true;
  // mesma palavra 4+ vezes seguidas
  if (/\b(\p{L}{2,})(?:\s+\1\b){3,}/iu.test(t)) return true;
  // mesma frase (12+ caracteres) repetida
  const sentences = t.split(/(?<=[.!?])\s+|\n+/).map((s) => norm(s).replace(/[^a-z0-9 ]/g, "").trim()).filter((s) => s.length >= 12);
  if (new Set(sentences).size < sentences.length) return true;
  return false;
}
