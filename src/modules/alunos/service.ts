import { alunosRepository } from "./repository";

export const alunosService = {
  async minhasTurmas(alunoId: string) {
    const turmas = await alunosRepository.listarTurmas(alunoId);
    const formularios = await alunosRepository.listarFormulariosDasTurmas(
      turmas.map((t) => t.turma_id),
      alunoId,
    );

    return turmas.map((turma) => ({
      turma: { id: turma.turma_id, nome: turma.turma_nome, ativo: turma.ativo },
      professor: { nome: turma.professor_nome },
      formularios: formularios
        .filter((f) => f.turma_id === turma.turma_id)
        .map((f) => ({
          id: f.formulario_id,
          titulo: f.titulo,
          respondido: f.resposta_id !== null,
          nota: f.nota !== null ? Number(f.nota) : null,
        })),
    }));
  },
};
