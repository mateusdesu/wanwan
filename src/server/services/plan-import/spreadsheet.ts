import { num } from "@/lib/nutrition";

/** `option`: número da opção da refeição (1, 2, 3...); ausente = item de base (conta sempre). */
export type ImportedItem = { description: string; quantity: number; unit: string; kcal: number; protein: number; carbs: number; fat: number; option?: number };
export type ImportedMeal = { name: string; time: string | null; items: ImportedItem[] };
export type ImportedPlan = { meals: ImportedMeal[]; warnings: string[] };

const norm = (s: unknown) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const HEADERS: Record<string, string[]> = {
  meal: ["refeicao", "refeição", "meal", "horario da refeicao"],
  time: ["horario", "hora", "time"],
  option: ["opcao", "opcoes", "option", "alternativa", "opcao da refeicao"],
  food: ["alimento", "item", "food", "descricao", "descrição"],
  qty: ["quantidade", "qtd", "qty", "porcao", "gramas", "g"],
  unit: ["unidade", "un", "unit", "medida"],
  kcal: ["kcal", "calorias", "caloria", "energia"],
  protein: ["proteina", "proteinas", "prot", "p", "protein"],
  carbs: ["carboidrato", "carboidratos", "carb", "c", "carbs"],
  fat: ["gordura", "gorduras", "lipidios", "gord", "g (gordura)", "fat"],
};

function detectColumns(header: string[]): Record<string, number> | null {
  const cols: Record<string, number> = {};
  header.forEach((h, i) => {
    const n = norm(h);
    for (const [key, aliases] of Object.entries(HEADERS)) {
      if (!(key in cols) && aliases.map(norm).includes(n)) cols[key] = i;
    }
  });
  return "meal" in cols && "food" in cols ? cols : null;
}

const MAX_OPTION = 10;
const BASE_WORDS = ["base", "sempre", "todas", "todos", "fixo", "-", "—"];

/** "Opção 2", "2", "opcao2" -> 2. "base"/"sempre"/"-" -> null (item de base). Outro texto -> undefined (não entendi). */
export function parseOption(raw: unknown): number | null | undefined {
  const n = norm(raw);
  if (BASE_WORDS.includes(n)) return null;
  const m = n.match(/^(?:opcao|option|alternativa|op\.?)?\s*(\d{1,2})$/);
  const v = m ? parseInt(m[1], 10) : NaN;
  return v >= 1 && v <= MAX_OPTION ? v : undefined;
}

/** Converte linhas (matriz) em plano. Retorna null se não reconhecer o cabeçalho. */
export function parseRows(rows: unknown[][]): ImportedPlan | null {
  const headerIdx = rows.findIndex((r) => detectColumns(r.map((c) => String(c ?? ""))) !== null);
  if (headerIdx < 0) return null;
  const cols = detectColumns(rows[headerIdx].map((c) => String(c ?? "")))!;
  const warnings: string[] = [];
  const meals = new Map<string, ImportedMeal>();
  let lastMeal = "";
  let lastOption: number | undefined; // célula de opção vazia/mesclada herda a da linha anterior da mesma refeição

  rows.slice(headerIdx + 1).forEach((row, i) => {
    const cell = (k: string) => (k in cols ? row[cols[k]] : undefined);
    const food = String(cell("food") ?? "").trim();
    const mealName = String(cell("meal") ?? "").trim() || lastMeal; // células mescladas/vazias herdam a refeição anterior
    if (!food) return;
    if (!mealName) {
      warnings.push(`Linha ${headerIdx + i + 2}: item "${food}" sem refeição, ignorado.`);
      return;
    }
    if (mealName !== lastMeal) lastOption = undefined; // a herança da opção não atravessa refeições
    lastMeal = mealName;
    const meal = meals.get(mealName) ?? { name: mealName, time: null, items: [] };
    const t = String(cell("time") ?? "").trim();
    if (t && !meal.time) meal.time = /^\d{1,2}:\d{2}/.test(t) ? t.slice(0, 5).padStart(5, "0") : null;
    const quantity = num(cell("qty")) || 100;
    if (!num(cell("qty"))) warnings.push(`"${food}": quantidade ausente, assumido 100.`);
    const rawOpt = String(cell("option") ?? "").trim();
    if (rawOpt) {
      const o = parseOption(rawOpt);
      if (o === undefined) warnings.push(`Linha ${headerIdx + i + 2}: opção "${rawOpt}" não entendida, item tratado como da base.`);
      lastOption = o ?? undefined;
    }
    meal.items.push({
      description: food,
      ...(lastOption ? { option: lastOption } : {}),
      quantity,
      unit: String(cell("unit") ?? "").trim() || "g",
      kcal: num(cell("kcal")),
      protein: num(cell("protein")),
      carbs: num(cell("carbs")),
      fat: num(cell("fat")),
    });
    meals.set(mealName, meal);
  });

  return { meals: [...meals.values()], warnings };
}

export function parseCsv(text: string): unknown[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const first = clean.split(/\r?\n/, 1)[0] ?? "";
  const delim = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : first.includes("\t") ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (q) {
      if (ch === '"' && clean[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(cur); cur = "";
      rows.push(row); row = [];
    } else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export type Sheet = { name: string; rows: unknown[][] };

/** Lê TODAS as abas de um XLSX (valores de fórmula/rich text já resolvidos). */
export async function readXlsxSheets(buffer: ArrayBuffer): Promise<Sheet[]> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  return wb.worksheets.map((ws) => {
    const rows: unknown[][] = [];
    ws.eachRow({ includeEmpty: false }, (row) => {
      const vals = (row.values as unknown[]).slice(1).map((v) => {
        if (v && typeof v === "object" && "result" in (v as object)) return (v as { result: unknown }).result;
        if (v && typeof v === "object" && "richText" in (v as object)) return (v as { richText: { text: string }[] }).richText.map((t) => t.text).join("");
        if (v && typeof v === "object" && "text" in (v as object)) return (v as { text: unknown }).text;
        if (v instanceof Date) return v.toISOString().slice(11, 16) === "00:00" ? v.toISOString().slice(0, 10) : v.toISOString().slice(11, 16);
        return v;
      });
      rows.push(vals);
    });
    return { name: ws.name, rows };
  });
}

export async function parseXlsx(buffer: ArrayBuffer): Promise<unknown[][]> {
  for (const s of await readXlsxSheets(buffer)) if (parseRows(s.rows)) return s.rows;
  return [];
}

/** CSV/TXT/XLSX -> abas (CSV/TXT = uma aba). Lança erro claro para formatos não suportados. */
export async function readSheets(name: string, data: ArrayBuffer): Promise<Sheet[]> {
  const lower = name.toLowerCase();
  if (lower.endsWith(".csv") || lower.endsWith(".txt")) return [{ name: "Plano", rows: parseCsv(new TextDecoder().decode(data)) }];
  if (lower.endsWith(".xlsx")) return readXlsxSheets(data);
  if (lower.endsWith(".pdf")) throw new Error("Importação de PDF ainda não disponível. Use planilha (XLSX/CSV) ou crie o plano manualmente.");
  throw new Error("Formato não suportado. Envie XLSX ou CSV.");
}

export async function parsePlanFile(name: string, data: ArrayBuffer): Promise<ImportedPlan> {
  const lower = name.toLowerCase();
  let rows: unknown[][];
  if (lower.endsWith(".csv") || lower.endsWith(".txt")) rows = parseCsv(new TextDecoder().decode(data));
  else if (lower.endsWith(".xlsx")) rows = await parseXlsx(data);
  else if (lower.endsWith(".pdf")) throw new Error("Importação de PDF ainda não disponível. Use planilha (XLSX/CSV) ou crie o plano manualmente.");
  else throw new Error("Formato não suportado. Envie XLSX ou CSV.");
  const plan = parseRows(rows);
  if (!plan || !plan.meals.length)
    throw new Error('Não encontrei as colunas. A planilha precisa ter ao menos "Refeição" e "Alimento" (opcionais: Horário, Quantidade, Unidade, Kcal, Proteína, Carboidrato, Gordura, Opção).');
  return plan;
}
