import { FormularioPergunta } from "../modules/formularios/repository";

interface ItemSubmetido {
  perguntaId: string;
  valor: string;
}

/// Replica a fórmula usada em `_calcularNota()` no app Flutter:
/// - escala: soma (valor/10) * peso
/// - sim_nao / verdadeiro_falso: soma peso quando a resposta bate com resposta_correta
/// - multipla_escolha: soma peso quando o índice escolhido bate com opcao_correta
/// - texto: não entra na média
/// - perguntas com peso <= 0, ou sem resposta_correta/opcao_correta definida, são ignoradas
/// Retorna null quando nenhuma pergunta contribui para o cálculo (sem avaliação automática).
export const calcularNota = (
  perguntas: FormularioPergunta[],
  respostas: ItemSubmetido[],
): number | null => {
  const valorPorPergunta = new Map(respostas.map((r) => [r.perguntaId, r.valor]));

  let earned = 0;
  let maxPossible = 0;

  for (const p of perguntas) {
    const peso = Number(p.peso);
    if (!(peso > 0)) continue;

    const valor = valorPorPergunta.get(p.pergunta_id);
    if (valor === undefined) continue;

    switch (p.tipo) {
      case "escala": {
        const numerico = Number(valor);
        if (!Number.isNaN(numerico)) {
          earned += (numerico / 10) * peso;
          maxPossible += peso;
        }
        break;
      }

      case "sim_nao":
      case "verdadeiro_falso": {
        const correta = p.resposta_correta;
        if (correta && correta.trim() !== "") {
          if (valor === correta) earned += peso;
          maxPossible += peso;
        }
        break;
      }

      case "multipla_escolha": {
        const correta = p.opcao_correta;
        if (correta !== null && correta !== -1) {
          if (Number(valor) === correta) earned += peso;
          maxPossible += peso;
        }
        break;
      }

      case "texto":
      default:
        break;
    }
  }

  if (maxPossible === 0) return null;
  return Math.round((earned / maxPossible) * 10 * 10) / 10;
};
