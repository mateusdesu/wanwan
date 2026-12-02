// Defesas no servidor do chat (não dependem do modelo). Funções puras, com testes em chat-guards.test.ts.
// FAIXAS e TEXTO FIXO são propostas do Tofu: faixas aguardam aprovação da Aveia; textos aprovados pela Mel.

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Frase fixa quando a resposta do modelo veio corrompida (texto aprovado pela Mel). */
export const GARBLED_FALLBACK = "Ops, me atrapalhei aqui e minha resposta não saiu como eu queria. Pode me contar de novo? Estou por aqui.";
export const GARBLED_WITH_ACTIONS = "Pronto! Confira abaixo o que foi feito. Se algo não estiver como você queria, é só me dizer que a gente ajusta.";

// ---------- defesa 2: registro com alimento estimado ----------

// Palavras que nunca são alimento. Lista curta e conservadora: só o que é claramente não comestível.
const NOT_FOOD = [
  "estanho", "solda", "chumbo", "mercurio", "metal", "plastico", "borracha", "cimento",
  "gasolina", "diesel", "alcool etilico", "detergente", "sabao", "sabonete", "desinfetante", "agua sanitaria",
  "cloro", "veneno", "inseticida", "verniz", "bateria", "papelao", "tecido", "cigarro", "remedio", "cola de sapateiro",
  "xampu", "shampoo", "acetona", "thinner", "esmalte", "amaciante", "isqueiro", "fosforo",
];
// Palavras ambíguas (macarrão parafuso, papel de arroz, tinta de lula...) ficam de fora de propósito:
// a regra de kcal zero e a de kcal por grama já pegam o erro sem barrar comida real.
// Podem ter 0 kcal de verdade.
const ZERO_KCAL_OK = /\b(agua|cha|cafe|cafezinho|espresso|mate|chimarrao|zero|diet|light|sal|temperos?|pimenta|oregano|adocante|vinagre|limao|ervas?|gelo)\b/;

const MAX_KCAL_PER_GRAM = 9.5; // gordura pura ~9
const MIN_GRAMS = 0.1; // pitada de sal
const MAX_GRAMS = 3000; // acima disso é quase sempre erro de digitação
const ALCOHOL = /\b(cerveja|chope|vinho|caipirinha|cachaca|vodka|whisky|gin|rum|licor|espumante|champanhe|drink)\b/; // álcool (7 kcal/g) não aparece nos macros

export type Estimate = { description?: string | null; grams: number; kcal?: number | null; protein?: number | null; carbs?: number | null; fat?: number | null };

/** Devolve a mensagem de erro (para o modelo perguntar à pessoa) ou null se o registro é plausível. */
export function validateEstimate(e: Estimate): string | null {
  const ask = " Não registre ainda; pergunte qual alimento e quanto foi.";
  const d = norm(e.description ?? "");
  if (d.replace(/[^a-z]/g, "").length < 2) return "Descrição de alimento inválida." + ask;
  const words = ` ${d.replace(/[^a-z0-9]+/g, " ")} `;
  const bad = NOT_FOOD.find((w) => words.includes(` ${w} `));
  // tom: nada de dizer que a pessoa errou; remédio e cigarro não são comentados
  if (bad) return `Não ficou claro o que é "${e.description}".` + ask;
  if (e.grams > MAX_GRAMS) return `Quantidade de ${e.grams} g parece fora do esperado para um item.` + " Pergunte quanto foi, em gramas ou medida caseira.";
  if (e.grams < MIN_GRAMS) return "Quantidade inválida." + ask;
  const kcal = e.kcal ?? 0;
  if (kcal <= 0 && !ZERO_KCAL_OK.test(d)) return `Estimativa sem calorias para "${e.description}".` + " Refaça a estimativa da porção inteira ou pergunte à pessoa.";
  if (kcal / e.grams > MAX_KCAL_PER_GRAM) return `Calorias incompatíveis com ${e.grams} g de "${e.description}".` + " Refaça a estimativa da porção inteira.";
  const p = e.protein ?? 0, c = e.carbs ?? 0, f = e.fat ?? 0;
  if (p + c + f > e.grams * 1.05 + 1) return "Macros somam mais que a quantidade em gramas. Refaça a estimativa da porção inteira.";
  const fromMacros = 4 * p + 4 * c + 9 * f;
  if (fromMacros >= 40 && kcal > 0 && (kcal < fromMacros * 0.5 || (kcal > fromMacros * 2 && !ALCOHOL.test(d)))) return "Calorias e macros não batem. Refaça a estimativa da porção inteira.";
  return null;
}

// ---------- defesa 1: texto corrompido ----------

/** Texto que não deveria sair em português: alfabetos errados, caracteres de substituição, " ?" solto, repetição. */
export function isGarbledReply(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (/�/.test(t)) return true;
  // CJK, cirílico, árabe, hebraico, tailandês, devanágari etc. (emoji e acentos latinos ficam de fora)
  // μ (micro, "2,4 μg") e Ω (ohm) são símbolos legítimos e ficam de fora
  if (/[Ͱ-ϿЀ-ӿ֐-ۿऀ-෿฀-໿぀-ヿ㐀-鿿가-힯]/.test(t.replace(/[μµΩ]/g, ""))) return true;
  // pontuação com espaço antes, vinda de palavra cortada ("Leswi ?")
  // (fechos comuns como "Tudo bem ?" e listas não contam)
  if (/[\p{L}\d]\s+[?!](?!\w)/u.test(t) && !/\n[-*] /.test(t) && !/\b(bem|certo|ok|né|combinado|beleza)\s+[?!]/iu.test(t)) return true;
  // mesma palavra 4+ vezes seguidas
  if (/\b(\p{L}{2,})(?:\s+\1\b){3,}/iu.test(t)) return true;
  // mesma frase (12+ caracteres) repetida em prosa; linhas de lista ("- Banana, 90 g") podem repetir
  const sentences = t.split(/(?<=[.!?])\s+|\n+/).filter((s) => !/^\s*(?:[-*•]|\d+[.)])\s/.test(s)).map((s) => norm(s).replace(/[^a-z0-9 ]/g, "").trim()).filter((s) => s.length >= 12);
  if (new Set(sentences).size < sentences.length) return true;
  return false;
}

// ---------- defesa 3: alegação de alteração em pedido de consulta ----------

const FP_STEMS = String.raw`registr|marc|adicion|anot|remov|lan[çc]|inclu|apag|conclu|atualiz|corrig|alter|troc`;
const FP_NEGATED = new RegExp(String.raw`\b(?:não|nao|nada|nunca|sem)\b[^.!?\n]{0,30}\b(?:${FP_STEMS}|consig|posso|pude)`, "i");
const FP_CLAIM = new RegExp(
  [
    String.raw`\b(?:vou|vamos|irei) (?:${FP_STEMS})[a-zç]*(?:ar|er|ir)\b`, // promessa do chat: "vou registrar"
    String.raw`\b(?:registrei|marquei|adicionei|anotei|removi|lancei|lançei|incluí|inclui|apaguei|concluí|conclui|atualizei|corrigi|alterei|troquei)\b`, // 1ª pessoa
  ].join("|"),
  "i",
);
/**
 * Versão estreita de claimsChange, para pedidos de consulta ("resume meu dia"): só conta o que o próprio chat diz que fez ou fará.
 * Descrever o histórico da pessoa ("você registrou", "foram registrados", "marcado no plano") não é alegação.
 */
export const claimsChangeFirstPerson = (s: string) => !FP_NEGATED.test(s) && FP_CLAIM.test(s);
