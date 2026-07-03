import { pool } from "../../db/pool";

export interface TurmaDoAluno {
  turma_id: string;
  turma_nome: string;
  ativo: boolean;
  professor_nome: string;
}

export interface FormularioDaTurma {
  turma_id: string;
  formulario_id: string;
  titulo: string;
  resposta_id: string | null;
  nota: string | null;
}

export const alunosRepository = {
  async listarTurmas(alunoId: string) {
    const { rows } = await pool.query<TurmaDoAluno>(
      `SELECT t.id AS turma_id, t.nome AS turma_nome, ta.ativo, p.nome AS professor_nome
       FROM turma_alunos ta
       JOIN turmas t ON t.id = ta.turma_id
       JOIN usuarios p ON p.id = t.professor_id
       WHERE ta.aluno_id = $1
       ORDER BY t.criado_em DESC`,
      [alunoId],
    );
    return rows;
  },

  async listarFormulariosDasTurmas(turmaIds: string[], alunoId: string) {
    if (turmaIds.length === 0) return [];
    const { rows } = await pool.query<FormularioDaTurma>(
      `SELECT tf.turma_id, f.id AS formulario_id, f.titulo, r.id AS resposta_id, r.nota
       FROM turma_formularios tf
       JOIN formularios f ON f.id = tf.formulario_id
       LEFT JOIN respostas r ON r.formulario_id = f.id AND r.aluno_id = $2
       WHERE tf.turma_id = ANY($1::uuid[])
       ORDER BY tf.atribuido_em`,
      [turmaIds, alunoId],
    );
    return rows;
  },
};
