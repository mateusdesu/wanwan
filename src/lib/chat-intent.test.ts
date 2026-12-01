import { describe, expect, test } from "bun:test";
import { asksAboutPast, asksAnother, optionChosen, sameFood, sensitiveTopic } from "./chat-intent";

describe("asksAboutPast", () => {
  test("pergunta sobre o que já foi feito", () => {
    expect(asksAboutPast("registrou a banana?")).toBe(true);
    expect(asksAboutPast("você marcou o almoço?")).toBe(true);
    expect(asksAboutPast("já foi registrado?")).toBe(true);
  });
  test("pedido educado em forma de pergunta não é passado", () => {
    expect(asksAboutPast("pode registrar uma banana no lanche?")).toBe(false);
    expect(asksAboutPast("pode registrar 300 ml de água?")).toBe(false);
    expect(asksAboutPast("pode marcar o jantar como feito?")).toBe(false);
    expect(asksAboutPast("anota 2 ovos no café pra mim?")).toBe(false);
    expect(asksAboutPast("registra pra mim?")).toBe(false);
  });
  test("pedido de confirmação é pergunta sobre o passado", () => {
    expect(asksAboutPast("pode confirmar se registrou a água?")).toBe(true);
    expect(asksAboutPast("confere se anotei o almoço?")).toBe(true);
  });
  test("afirmação não é pergunta", () => {
    expect(asksAboutPast("comi uma banana no lanche")).toBe(false);
  });
});

describe("asksAnother", () => {
  test("pede outra porção", () => {
    expect(asksAnother("comi mais uma banana no lanche")).toBe(true);
    expect(asksAnother("comi outra fatia")).toBe(true);
  });
  test("primeira porção não é repetição", () => {
    expect(asksAnother("comi uma banana no lanche")).toBe(false);
  });
  test("outra ocasião do dia conta como nova porção", () => {
    expect(asksAnother("agora de tarde comi uma banana no lanche")).toBe(true);
  });
});

describe("optionChosen", () => {
  const items = [
    { description: "Arroz", optionId: "1" },
    { description: "Frango grelhado", optionId: "1" },
    { description: "Macarrão", optionId: "2" },
  ];
  test("aceita número, ordinal curto e prato da opção", () => {
    expect(optionChosen("opção 2", items)).toBe(true);
    expect(optionChosen("a primeira", items)).toBe(true);
    expect(optionChosen("arroz com frango", items)).toBe(true);
  });
  test("não confunde dia da semana com ordinal", () => {
    expect(optionChosen("segunda-feira eu como fora", items)).toBe(false);
  });
  test("sem escolha, não decide", () => {
    expect(optionChosen("marcar o almoço como feito", items)).toBe(false);
  });
});

describe("sameFood", () => {
  test("nomes parecidos do mesmo alimento", () => {
    expect(sameFood("Pão francês", "Pão, trigo, francês")).toBe(true);
    expect(sameFood("banana", "Banana, prata, crua")).toBe(true);
  });
  test("alimentos diferentes", () => {
    expect(sameFood("banana", "macarrão")).toBe(false);
  });
});

describe("sensitiveTopic", () => {
  test("comida e corpo contam", () => {
    expect(sensitiveTopic("comi demais, vou compensar")).toBe(true);
    expect(sensitiveTopic("me sinto culpado com meu corpo")).toBe(true);
  });
  test("assunto fora de comida não conta", () => {
    expect(sensitiveTopic("como está o tempo?")).toBe(false);
  });
});
