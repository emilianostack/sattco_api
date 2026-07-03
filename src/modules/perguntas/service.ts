import { AppError } from "../../utils/AppError";
import { AtualizarPerguntaInput, CriarPerguntaInput } from "./schemas";
import { perguntasRepository } from "./repository";

const exigirDono = async (id: string, professorId: string) => {
  const pergunta = await perguntasRepository.buscarPorId(id);
  if (!pergunta) throw new AppError(404, "pergunta não encontrada");
  if (pergunta.professor_id !== professorId) {
    throw new AppError(403, "apenas o professor dono pode realizar esta ação");
  }
  return pergunta;
};

const validarCamposPorTipo = (tipo: string, opcoes: string[] | undefined) => {
  if (tipo === "multipla_escolha" && (!opcoes || opcoes.length < 2)) {
    throw new AppError(400, "múltipla escolha exige ao menos 2 opções");
  }
};

export const perguntasService = {
  async criar(input: CriarPerguntaInput, professorId: string) {
    validarCamposPorTipo(input.tipo, input.opcoes);
    return perguntasRepository.criar(
      professorId,
      input.titulo,
      input.tipo,
      input.opcoes,
      input.opcaoCorreta,
      input.respostaCorreta,
    );
  },

  async listar(professorId: string) {
    return perguntasRepository.listarPorProfessor(professorId);
  },

  async atualizar(id: string, input: AtualizarPerguntaInput, professorId: string) {
    const pergunta = await exigirDono(id, professorId);
    if (input.tipo === "multipla_escolha" || (!input.tipo && pergunta.tipo === "multipla_escolha")) {
      const opcoes = "opcoes" in input ? (input.opcoes ?? undefined) : (pergunta.opcoes ?? undefined);
      validarCamposPorTipo("multipla_escolha", opcoes);
    }
    return perguntasRepository.atualizar(id, input);
  },

  async remover(id: string, professorId: string) {
    await exigirDono(id, professorId);
    await perguntasRepository.remover(id);
  },
};
