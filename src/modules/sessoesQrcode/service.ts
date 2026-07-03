import { randomBytes } from "node:crypto";
import { AppError } from "../../utils/AppError";
import { formulariosRepository } from "../formularios/repository";
import { AbrirSessaoInput } from "./schemas";
import { sessoesQrcodeRepository } from "./repository";

const gerarToken = () => randomBytes(24).toString("base64url");

export const sessoesQrcodeService = {
  async abrir(input: AbrirSessaoInput, professorId: string) {
    const formulario = await formulariosRepository.buscarPorId(input.formularioId);
    if (!formulario || formulario.professor_id !== professorId) {
      throw new AppError(404, "formulário não encontrado");
    }

    return sessoesQrcodeRepository.criar(input.formularioId, input.turmaId ?? null, gerarToken());
  },

  async consultarPorToken(token: string) {
    const sessao = await sessoesQrcodeRepository.buscarPorToken(token);
    if (!sessao || sessao.status !== "ativa") {
      throw new AppError(404, "sessão inválida ou encerrada");
    }

    const formulario = await formulariosRepository.buscarPorId(sessao.formulario_id);
    if (!formulario) throw new AppError(404, "formulário não encontrado");

    const perguntas = await formulariosRepository.listarPerguntas(formulario.id);
    return { sessao, formulario, perguntas };
  },

  async encerrar(id: string, professorId: string) {
    const sessao = await sessoesQrcodeRepository.buscarPorId(id);
    if (!sessao) throw new AppError(404, "sessão não encontrada");

    const formulario = await formulariosRepository.buscarPorId(sessao.formulario_id);
    if (!formulario || formulario.professor_id !== professorId) {
      throw new AppError(403, "apenas o professor dono pode realizar esta ação");
    }

    return sessoesQrcodeRepository.encerrar(id);
  },
};
