import { describe, expect, test } from "bun:test";
import { isGarbledReply, validateEstimate } from "./chat-guards";

describe("validateEstimate", () => {
  test("barra o que não é alimento", () => {
    expect(validateEstimate({ description: "estanho de solda", grams: 3, kcal: 0 })).not.toBeNull();
    expect(validateEstimate({ description: "Sabão em pó", grams: 20, kcal: 50 })).not.toBeNull();
  });
  test("barra kcal zero em alimento comum, mas deixa água, café e zero", () => {
    expect(validateEstimate({ description: "pão", grams: 50, kcal: 0 })).not.toBeNull();
    expect(validateEstimate({ description: "Água", grams: 300, kcal: 0 })).toBeNull();
    expect(validateEstimate({ description: "café sem açúcar", grams: 100, kcal: 0 })).toBeNull();
    expect(validateEstimate({ description: "refrigerante zero", grams: 350, kcal: 0 })).toBeNull();
  });
  test("comida real continua registrando", () => {
    expect(validateEstimate({ description: "pizza de mussarela (2 fatias)", grams: 200, kcal: 560, protein: 24, carbs: 66, fat: 22 })).toBeNull();
    expect(validateEstimate({ description: "2 ovos mexidos", grams: 100, kcal: 180, protein: 12, carbs: 1, fat: 14 })).toBeNull();
    expect(validateEstimate({ description: "azeite", grams: 10, kcal: 88, fat: 10 })).toBeNull();
    expect(validateEstimate({ description: "hambúrguer", grams: 250, kcal: 600 })).toBeNull();
  });
  test("números impossíveis", () => {
    expect(validateEstimate({ description: "arroz", grams: 10, kcal: 900 })).not.toBeNull();
    expect(validateEstimate({ description: "arroz", grams: 10, kcal: 30, protein: 5, carbs: 20, fat: 5 })).not.toBeNull();
    expect(validateEstimate({ description: "arroz", grams: 100, kcal: 1000, protein: 2, carbs: 28, fat: 0 })).not.toBeNull();
  });
});

describe("isGarbledReply", () => {
  test("pega texto corrompido", () => {
    expect(isGarbledReply("Isso foge do meu assunto. Leswi ?")).toBe(true);
    expect(isGarbledReply("Posso ajudar com seu plano 你好")).toBe(true);
    expect(isGarbledReply("Não sei sobre isso. Não sei sobre isso.")).toBe(true);
    expect(isGarbledReply("ok ok ok ok ok")).toBe(true);
    expect(isGarbledReply("Resposta com � estranho")).toBe(true);
  });
  test("respostas normais passam", () => {
    expect(isGarbledReply("Registrei 2 ovos no café da manhã. 🥣")).toBe(false);
    expect(isGarbledReply("Quer que eu registre o almoço?")).toBe(false);
    expect(isGarbledReply("Hoje você comeu:\n- arroz\n- feijão\n- frango")).toBe(false);
    expect(isGarbledReply("Você tem 3 opções! Qual escolheu?")).toBe(false);
    expect(isGarbledReply("")).toBe(false);
  });
});
