import { calcularMediaPonderada } from "../../src/utils/mediaPonderada";

describe("calcularMediaPonderada", () => {
  it("calcula a média ponderada de itens com pesos diferentes", () => {
    const media = calcularMediaPonderada([
      { valor: 10, peso: 2 },
      { valor: 5, peso: 1 },
    ]);
    expect(media).toBe(8.33);
  });

  it("retorna a média simples quando todos os pesos são iguais", () => {
    const media = calcularMediaPonderada([
      { valor: 4, peso: 1 },
      { valor: 8, peso: 1 },
    ]);
    expect(media).toBe(6);
  });

  it("retorna null quando a lista está vazia", () => {
    expect(calcularMediaPonderada([])).toBeNull();
  });

  it("retorna null quando a soma dos pesos é zero", () => {
    expect(calcularMediaPonderada([{ valor: 5, peso: 0 }])).toBeNull();
  });

  it("arredonda o resultado para duas casas decimais", () => {
    const media = calcularMediaPonderada([
      { valor: 1, peso: 3 },
      { valor: 2, peso: 3 },
      { valor: 3, peso: 1 },
    ]);
    expect(media).toBe(1.71);
  });
});
