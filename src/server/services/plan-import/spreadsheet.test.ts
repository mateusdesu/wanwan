import { describe, expect, test } from "bun:test";
import { parseOption, parseRows } from "./spreadsheet";

describe("parseOption", () => {
  test("entende variações de número", () => {
    expect(parseOption("Opção 2")).toBe(2);
    expect(parseOption("opcao3")).toBe(3);
    expect(parseOption("1")).toBe(1);
    expect(parseOption(2)).toBe(2);
  });
  test("base/sempre vira null; texto estranho vira undefined", () => {
    expect(parseOption("Base")).toBeNull();
    expect(parseOption("-")).toBeNull();
    expect(parseOption("qualquer coisa")).toBeUndefined();
    expect(parseOption("0")).toBeUndefined();
  });
});

describe("parseRows com coluna de opção", () => {
  const rows = [
    ["Refeição", "Opção", "Alimento", "Quantidade", "Unidade"],
    ["Almoço", "", "Salada", 1, "prato"],
    ["", "Opção 1", "Arroz", 2, "colher"],
    ["", "", "Frango", 1, "filé"],
    ["", "Opção 3", "Macarrão", 3, "colher"],
    ["Jantar", "", "Sopa", 1, "prato"],
  ];
  const plan = parseRows(rows)!;
  test("itens sem opção são da base, vazio herda a opção anterior", () => {
    const [almoco, jantar] = plan.meals;
    expect(almoco.items.map((i) => i.option)).toEqual([undefined, 1, 1, 3]);
    expect(jantar.items[0].option).toBeUndefined(); // herança não atravessa refeições
  });
  test("sem coluna de opção, nada muda", () => {
    const p = parseRows([["Refeição", "Alimento"], ["Café", "Pão"]])!;
    expect(p.meals[0].items[0].option).toBeUndefined();
  });
  test("opção não entendida avisa e vira base", () => {
    const p = parseRows([["Refeição", "Opção", "Alimento"], ["Café", "talvez", "Pão"]])!;
    expect(p.meals[0].items[0].option).toBeUndefined();
    expect(p.warnings.some((w) => w.includes("talvez"))).toBe(true);
  });
});
