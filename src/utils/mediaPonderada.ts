export interface ItemPonderado {
  valor: number;
  peso: number;
}

export const calcularMediaPonderada = (itens: ItemPonderado[]): number | null => {
  const pesoTotal = itens.reduce((soma, item) => soma + item.peso, 0);
  if (pesoTotal === 0) return null;

  const somaPonderada = itens.reduce((soma, item) => soma + item.valor * item.peso, 0);
  return Math.round((somaPonderada / pesoTotal) * 100) / 100;
};
