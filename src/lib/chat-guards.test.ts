import { describe, expect, test } from "bun:test";
import { claimsChangeFirstPerson, isGarbledReply, validateEstimate } from "./chat-guards";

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
  test("ajustes da Aveia: comida real com nome ambíguo ou exceção", () => {
    expect(validateEstimate({ description: "macarrão parafuso", grams: 200, kcal: 300, protein: 10, carbs: 60, fat: 2 })).toBeNull();
    expect(validateEstimate({ description: "papel de arroz", grams: 20, kcal: 70, carbs: 16 })).toBeNull();
    expect(validateEstimate({ description: "risoto com tinta de lula", grams: 300, kcal: 420, protein: 14, carbs: 60, fat: 12 })).toBeNull();
    expect(validateEstimate({ description: "cerveja", grams: 330, kcal: 150, protein: 1, carbs: 13 })).toBeNull();
    expect(validateEstimate({ description: "pitada de sal", grams: 0.5, kcal: 0 })).toBeNull();
    expect(validateEstimate({ description: "cafezinho", grams: 50, kcal: 0 })).toBeNull();
    expect(validateEstimate({ description: "temperos", grams: 5, kcal: 0 })).toBeNull();
    expect(validateEstimate({ description: "xampu", grams: 5, kcal: 10 })).not.toBeNull();
    expect(validateEstimate({ description: "arroz", grams: 4000, kcal: 5000 })).not.toBeNull();
    expect(validateEstimate({ description: "cigarro", grams: 1, kcal: 5 })).toContain("Não ficou claro");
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
    expect(isGarbledReply("Você comeu:\n- Banana, 90 g, 80 kcal\n- Banana, 90 g, 80 kcal\nTotal: 160 kcal.")).toBe(false);
    expect(isGarbledReply("A vitamina B12 tem 2,4 μg por porção.")).toBe(false);
    expect(isGarbledReply("Resistência de 100 Ω no circuito.")).toBe(false);
    expect(isGarbledReply("Tudo bem ?")).toBe(false);
  });
});

describe("claimsChangeFirstPerson", () => {
  test("histórico da pessoa não é alegação", () => {
    expect(claimsChangeFirstPerson("Você registrou 2 bananas e 300 ml de água hoje.")).toBe(false);
    expect(claimsChangeFirstPerson("Foram registrados 2 ovos e o almoço está marcado no plano.")).toBe(false);
    expect(claimsChangeFirstPerson("Hoje você anotou café, almoço e jantar.")).toBe(false);
  });
  test("o que o próprio chat diz que fez ou fará é alegação", () => {
    expect(claimsChangeFirstPerson("Marquei seu almoço!")).toBe(true);
    expect(claimsChangeFirstPerson("Registrei a pera.")).toBe(true);
    expect(claimsChangeFirstPerson("Vou registrar isso agora.")).toBe(true);
    expect(claimsChangeFirstPerson("Corrigi o arroz e troquei o pão.")).toBe(true);
    expect(claimsChangeFirstPerson("Removi a banana.")).toBe(true);
  });
  test("negação não conta", () => {
    expect(claimsChangeFirstPerson("Não registrei nada ainda.")).toBe(false);
    expect(claimsChangeFirstPerson("Não consegui marcar o almoço.")).toBe(false);
  });
});
