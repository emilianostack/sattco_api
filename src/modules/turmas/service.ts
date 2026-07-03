import { AppError } from "../../utils/AppError";
import { enviarEmail } from "../../utils/mailer";
import { formulariosRepository } from "../formularios/repository";
import { usuariosRepository } from "../usuarios/repository";
import {
  AtualizarTurmaInput,
  ConvidarAlunoInput,
  ConvidarProfessorInput,
  CriarTurmaInput,
} from "./schemas";
import { turmasRepository } from "./repository";

const buscarTurmaOuFalhar = async (id: string) => {
  const turma = await turmasRepository.buscarPorId(id);
  if (!turma) throw new AppError(404, "turma não encontrada");
  return turma;
};

const exigirDono = async (id: string, professorId: string) => {
  const turma = await buscarTurmaOuFalhar(id);
  if (turma.professor_id !== professorId) {
    throw new AppError(403, "apenas o professor dono pode realizar esta ação");
  }
  return turma;
};

const exigirAcesso = async (id: string, usuarioId: string) => {
  const turma = await buscarTurmaOuFalhar(id);
  if (turma.professor_id === usuarioId) return turma;
  const convidado = await turmasRepository.ehProfessorConvidado(id, usuarioId);
  if (!convidado) throw new AppError(403, "acesso negado a esta turma");
  return turma;
};

export const turmasService = {
  async criar(input: CriarTurmaInput, professorId: string) {
    return turmasRepository.criar(input.nome, professorId);
  },

  async listar(professorId: string) {
    return turmasRepository.listarPorProfessor(professorId);
  },

  async detalhar(id: string, usuarioId: string) {
    const turma = await buscarTurmaOuFalhar(id);
    if (turma.professor_id === usuarioId) return turma;

    const convidado = await turmasRepository.ehProfessorConvidado(id, usuarioId);
    if (!convidado) throw new AppError(403, "acesso negado a esta turma");
    return turma;
  },

  async atualizar(id: string, input: AtualizarTurmaInput, professorId: string) {
    await exigirDono(id, professorId);
    return turmasRepository.atualizarNome(id, input.nome);
  },

  async remover(id: string, professorId: string) {
    await exigirDono(id, professorId);
    await turmasRepository.remover(id);
  },

  async convidarAluno(id: string, input: ConvidarAlunoInput, professorId: string) {
    const turma = await exigirDono(id, professorId);
    const usuarioExistente = await usuariosRepository.buscarPorEmail(input.email);
    const turmaAluno = await turmasRepository.convidarAluno(
      id,
      input.email,
      input.nome ?? usuarioExistente?.nome ?? null,
      usuarioExistente?.tipo === "aluno" ? usuarioExistente.id : null,
    );
    void enviarEmail({
      to: input.email,
      subject: `Convite para a turma "${turma.nome}"`,
      html: `Você foi convidado para participar da turma <strong>${turma.nome}</strong> no SATCCO.`,
    });
    return turmaAluno;
  },

  async removerAluno(id: string, turmaAlunoId: string, professorId: string) {
    await exigirDono(id, professorId);
    await turmasRepository.removerAluno(id, turmaAlunoId);
  },

  async convidarProfessor(id: string, input: ConvidarProfessorInput, professorId: string) {
    const turma = await exigirDono(id, professorId);
    const professor = await usuariosRepository.buscarPorId(input.professorId);
    if (!professor || professor.tipo !== "professor") {
      throw new AppError(404, "professor não encontrado");
    }
    await turmasRepository.convidarProfessor(id, input.professorId);
    void enviarEmail({
      to: professor.email,
      subject: `Convite para avaliar a turma "${turma.nome}"`,
      html: `Você foi convidado para avaliar a turma <strong>${turma.nome}</strong> no SATCCO.`,
    });
  },

  async atribuirFormulario(id: string, formularioId: string, professorId: string) {
    await exigirDono(id, professorId);
    const formulario = await formulariosRepository.buscarPorId(formularioId);
    if (!formulario || formulario.professor_id !== professorId) {
      throw new AppError(404, "formulário não encontrado");
    }
    await turmasRepository.atribuirFormulario(id, formularioId);
  },

  async listarAlunos(id: string, usuarioId: string) {
    await exigirAcesso(id, usuarioId);
    return turmasRepository.listarAlunos(id);
  },

  async atualizarAtivoAluno(id: string, turmaAlunoId: string, ativo: boolean, professorId: string) {
    await exigirDono(id, professorId);
    const aluno = await turmasRepository.buscarAlunoPorId(id, turmaAlunoId);
    if (!aluno) throw new AppError(404, "aluno não encontrado nesta turma");
    return turmasRepository.atualizarAtivoAluno(turmaAlunoId, ativo);
  },

  async listarProfessoresConvidados(id: string, usuarioId: string) {
    await exigirAcesso(id, usuarioId);
    return turmasRepository.listarProfessoresConvidados(id);
  },

  async removerProfessorConvidado(id: string, professorId: string, donoId: string) {
    await exigirDono(id, donoId);
    await turmasRepository.removerProfessorConvidado(id, professorId);
  },

  async listarConvidado(professorId: string) {
    return turmasRepository.listarConvidadoPara(professorId);
  },

  async listarFormularios(id: string, usuarioId: string) {
    await exigirAcesso(id, usuarioId);
    return turmasRepository.listarFormularios(id);
  },

  async removerFormulario(id: string, formularioId: string, professorId: string) {
    await exigirDono(id, professorId);
    await turmasRepository.removerFormulario(id, formularioId);
  },
};
