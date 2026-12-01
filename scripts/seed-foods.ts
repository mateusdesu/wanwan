// Popula a base global de alimentos (userId = null). Idempotente.
//   bun scripts/seed-foods.ts                  -> TACO oficial (data/taco.csv) se existir; senão, lista starter embutida
//   bun scripts/seed-foods.ts data/taco.csv    -> importa CSV explícito: nome;kcal;proteina;carboidrato;gordura
// data/taco.csv: 591 alimentos da TACO 4ª ed. (NEPA/UNICAMP), por 100 g.
import { config } from "dotenv";
config({ path: [".env.development.local", ".env"], quiet: true });
import { readFileSync, existsSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { parseCsv } from "../src/server/services/plan-import/spreadsheet";

type F = [name: string, kcal: number, p: number, c: number, g: number];

// Valores aproximados (por 100 g) para uso inicial. Substitua pela TACO oficial via CSV para precisão.
const STARTER: F[] = [
  ["Arroz branco cozido", 128, 2.5, 28.1, 0.2], ["Arroz integral cozido", 124, 2.6, 25.8, 1.0], ["Feijão carioca cozido", 76, 4.8, 13.6, 0.5],
  ["Feijão preto cozido", 77, 4.5, 14.0, 0.5], ["Lentilha cozida", 93, 6.3, 16.3, 0.5], ["Grão-de-bico cozido", 164, 8.9, 27.4, 2.6],
  ["Macarrão cozido", 122, 4.4, 24.9, 0.5], ["Batata inglesa cozida", 52, 1.2, 11.9, 0.0], ["Batata-doce cozida", 77, 0.6, 18.4, 0.1],
  ["Mandioca cozida", 125, 0.6, 30.1, 0.3], ["Inhame cozido", 97, 2.1, 23.2, 0.1], ["Cuscuz de milho cozido", 113, 2.2, 25.3, 0.7],
  ["Tapioca (goma hidratada)", 240, 0.0, 60.0, 0.0], ["Aveia em flocos", 394, 13.9, 66.6, 8.5], ["Pão francês", 300, 8.0, 58.6, 3.1],
  ["Pão de forma integral", 253, 9.4, 49.9, 3.7], ["Pão de forma branco", 253, 8.0, 49.0, 3.0], ["Torrada", 377, 11.0, 75.0, 4.0],
  ["Peito de frango grelhado", 159, 32.0, 0.0, 2.5], ["Peito de frango cozido", 163, 31.5, 0.0, 3.2], ["Coxa de frango assada", 215, 26.0, 0.0, 12.0],
  ["Carne bovina patinho grelhado", 219, 35.9, 0.0, 7.3], ["Carne bovina moída refogada", 212, 26.7, 0.0, 10.9], ["Alcatra grelhada", 241, 31.9, 0.0, 11.9],
  ["Filé de tilápia grelhado", 128, 26.0, 0.0, 2.7], ["Salmão grelhado", 229, 24.0, 0.0, 14.0], ["Atum em conserva (água)", 116, 26.0, 0.0, 1.0],
  ["Sardinha em conserva", 208, 24.6, 0.0, 11.5], ["Ovo de galinha cozido", 146, 13.3, 0.6, 9.5], ["Ovo de galinha mexido", 167, 11.0, 1.2, 12.5],
  ["Clara de ovo cozida", 59, 13.4, 0.0, 0.1], ["Presunto", 94, 14.4, 1.0, 3.5], ["Peito de peru (fatiado)", 100, 17.0, 2.0, 2.5],
  ["Leite integral", 61, 3.2, 4.6, 3.3], ["Leite desnatado", 35, 3.4, 4.9, 0.1], ["Iogurte natural", 51, 4.1, 1.9, 3.0],
  ["Iogurte grego natural", 97, 9.0, 4.0, 5.0], ["Queijo mussarela", 330, 22.6, 3.0, 25.2], ["Queijo minas frescal", 264, 17.4, 3.2, 20.2],
  ["Requeijão cremoso", 257, 9.6, 2.4, 23.4], ["Ricota", 140, 12.6, 3.8, 8.1], ["Cottage", 98, 11.1, 3.4, 4.3],
  ["Whey protein (pó)", 400, 80.0, 8.0, 6.0], ["Banana prata", 98, 1.3, 26.0, 0.1], ["Maçã", 56, 0.3, 15.2, 0.0],
  ["Laranja", 46, 1.0, 11.5, 0.1], ["Mamão papaia", 40, 0.5, 10.4, 0.1], ["Melancia", 33, 0.9, 8.1, 0.0],
  ["Manga", 64, 0.4, 16.7, 0.3], ["Abacaxi", 48, 0.9, 12.3, 0.1], ["Uva", 53, 0.7, 13.6, 0.2],
  ["Morango", 30, 0.9, 6.8, 0.3], ["Abacate", 96, 1.2, 6.0, 8.4], ["Pera", 53, 0.6, 14.0, 0.1],
  ["Alface", 11, 1.3, 1.7, 0.2], ["Tomate", 15, 1.1, 3.1, 0.2], ["Cenoura crua", 34, 1.3, 7.7, 0.2],
  ["Cenoura cozida", 30, 0.8, 6.7, 0.2], ["Brócolis cozido", 25, 2.1, 4.4, 0.5], ["Couve refogada", 90, 1.7, 8.7, 6.6],
  ["Abobrinha cozida", 15, 1.1, 3.0, 0.2], ["Pepino", 10, 0.9, 2.0, 0.0], ["Beterraba cozida", 32, 1.3, 7.2, 0.1],
  ["Chuchu cozido", 19, 0.4, 4.8, 0.0], ["Espinafre cozido", 23, 3.0, 3.8, 0.3], ["Azeite de oliva", 884, 0.0, 0.0, 100.0],
  ["Manteiga", 726, 0.4, 0.1, 82.4], ["Castanha-do-pará", 643, 14.5, 15.1, 63.5], ["Amendoim torrado", 606, 27.2, 12.5, 49.5],
  ["Pasta de amendoim", 588, 25.0, 20.0, 50.0], ["Amêndoas", 579, 21.2, 21.6, 49.9], ["Mel", 309, 0.4, 84.0, 0.0],
  ["Açúcar refinado", 387, 0.0, 99.5, 0.0], ["Café sem açúcar", 2, 0.1, 0.0, 0.0], ["Suco de laranja natural", 45, 0.7, 10.4, 0.2],
  ["Chocolate amargo 70%", 560, 8.0, 40.0, 40.0], ["Biscoito cream cracker", 432, 10.1, 68.7, 14.4],
];

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("Defina DATABASE_URL no .env");
const sql = neon(url);

const file = process.argv[2] ?? (existsSync("data/taco.csv") ? "data/taco.csv" : undefined);
let rows: F[] = STARTER;
let source: "taco" | "custom" = "custom";
if (file) {
  if (!existsSync(file)) throw new Error(`Arquivo não encontrado: ${file}`);
  const parsed = parseCsv(readFileSync(file, "utf8"));
  const n = (v: string) => parseFloat(String(v).replace(",", ".")) || 0;
  rows = parsed.slice(1).map((r) => [String(r[0]).trim(), n(String(r[1])), n(String(r[2])), n(String(r[3])), n(String(r[4]))] as F).filter((r) => r[0]);
  source = "taco";
}

let inserted = 0;
for (const [name, kcal, p, c, g] of rows) {
  const res = await sql`
    INSERT INTO foods (user_id, name, base_grams, kcal, protein, carbs, fat, source)
    SELECT NULL, ${name}, 100, ${kcal}, ${p}, ${c}, ${g}, ${source}::food_source
    WHERE NOT EXISTS (SELECT 1 FROM foods WHERE user_id IS NULL AND name = ${name})
    RETURNING id`;
  inserted += res.length;
}
console.log(`OK: ${inserted} novos alimentos (${rows.length - inserted} já existiam).`);
