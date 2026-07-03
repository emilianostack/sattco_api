import { AppError } from "../../utils/AppError";
import { AtualizarFormularioInput, CriarFormularioInput, SubstituirPerguntasInput } from "./schemas";
import { formulariosRepository } from "./repository";

const buscarOuFalhar = async (id: string) => {
  const formulario = await formulariosRepository.buscarPorId(id);
  if (!formulario) throw new AppError(404, "formulário não encontrado");
  return formulario;
};

const exigirDono = async (id: string, professorId: string) => {
  const formulario = await buscarOuFalhar(id);
  if (formulario.professor_id !== professorId) {
    throw new AppError(403, "apenas o professor dono pode realizar esta ação");
  }
  return formulario;
};

export const formulariosService = {
  async criar(input: CriarFormularioInput, professorId: string) {
    return formulariosRepository.criar(professorId, input.titulo);
  },

  async listar(professorId: string) {
    return formulariosRepository.listarPorProfessor(professorId);
  },

  async detalhar(id: string, professorId: string) {
    const formulario = await exigirDono(id, professorId);
    const perguntas = await formulariosRepository.listarPerguntas(id);
    return { ...formulario, perguntas };
  },

  /// Versão para quem vai responder (aluno matriculado, professor convidado
  /// ou o próprio dono testando) — não exige ser o dono, só ter acesso.
  async detalharParaResponder(id: string, usuarioId: string) {
    const formulario = await buscarOuFalhar(id);
    const podeAcessar = await formulariosRepository.usuarioPodeResponder(id, usuarioId);
    if (!podeAcessar) {
      throw new AppError(403, "você não tem acesso a este formulário");
    }
    const perguntas = await formulariosRepository.listarPerguntas(id);
    return { ...formulario, perguntas };
  },

  async atualizar(id: string, input: AtualizarFormularioInput, professorId: string) {
    await exigirDono(id, professorId);
    return formulariosRepository.atualizarTitulo(id, input.titulo);
  },

  async substituirPerguntas(id: string, input: SubstituirPerguntasInput, professorId: string) {
    await exigirDono(id, professorId);
    await formulariosRepository.substituirPerguntas(id, input);
    return formulariosService.detalhar(id, professorId);
  },

  async listarRespostas(id: string, professorId: string) {
    await exigirDono(id, professorId);
    return formulariosRepository.listarRespostas(id);
  },

  async remover(id: string, professorId: string) {
    await exigirDono(id, professorId);
    const temRespostas = await formulariosRepository.temRespostas(id);
    if (temRespostas) {
      throw new AppError(409, "formulário já possui respostas e não pode ser removido");
    }
    await formulariosRepository.remover(id);
  },
};
