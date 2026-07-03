import { pool } from "../../db/pool";

export interface Turma {
  id: string;
  nome: string;
  professor_id: string;
  criado_em: string;
}

export interface TurmaAluno {
  id: string;
  turma_id: string;
  aluno_id: string | null;
  email: string;
  nome: string | null;
  ativo: boolean;
  convidado_em: string;
}

export const turmasRepository = {
  async criar(nome: string, professorId: string) {
    const { rows } = await pool.query<Turma>(
      `INSERT INTO turmas (nome, professor_id) VALUES ($1, $2) RETURNING *`,
      [nome, professorId],
    );
    return rows[0];
  },

  async listarPorProfessor(professorId: string) {
    const { rows } = await pool.query<Turma>(
      `SELECT * FROM turmas WHERE professor_id = $1 ORDER BY criado_em DESC`,
      [professorId],
    );
    return rows;
  },

  async buscarPorId(id: string) {
    const { rows } = await pool.query<Turma>(`SELECT * FROM turmas WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },

  async atualizarNome(id: string, nome: string) {
    const { rows } = await pool.query<Turma>(
      `UPDATE turmas SET nome = $2 WHERE id = $1 RETURNING *`,
      [id, nome],
    );
    return rows[0] ?? null;
  },

  async remover(id: string) {
    await pool.query(`DELETE FROM turmas WHERE id = $1`, [id]);
  },

  async ehProfessorConvidado(turmaId: string, professorId: string) {
    const { rows } = await pool.query(
      `SELECT 1 FROM turma_professores_convidados WHERE turma_id = $1 AND professor_id = $2`,
      [turmaId, professorId],
    );
    return rows.length > 0;
  },

  async convidarProfessor(turmaId: string, professorId: string) {
    await pool.query(
      `INSERT INTO turma_professores_convidados (turma_id, professor_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [turmaId, professorId],
    );
  },

  async convidarAluno(turmaId: string, email: string, nome: string | null, alunoId: string | null) {
    const { rows } = await pool.query<TurmaAluno>(
      `INSERT INTO turma_alunos (turma_id, email, nome, aluno_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (turma_id, email) DO UPDATE SET nome = EXCLUDED.nome
       RETURNING *`,
      [turmaId, email, nome, alunoId],
    );
    await pool.query(
      `INSERT INTO convites (email, turma_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [email, turmaId],
    );
    return rows[0];
  },

  /// Remove pela chave própria da linha (turma_alunos.id) — funciona tanto para
  /// convites já aceitos quanto para convites ainda pendentes (aluno_id nulo).
  async removerAluno(turmaId: string, turmaAlunoId: string) {
    await pool.query(`DELETE FROM turma_alunos WHERE turma_id = $1 AND id = $2`, [
      turmaId,
      turmaAlunoId,
    ]);
  },

  async atribuirFormulario(turmaId: string, formularioId: string) {
    await pool.query(
      `INSERT INTO turma_formularios (turma_id, formulario_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [turmaId, formularioId],
    );
  },

  async listarAlunos(turmaId: string) {
    const { rows } = await pool.query<TurmaAluno>(
      `SELECT * FROM turma_alunos WHERE turma_id = $1 ORDER BY convidado_em`,
      [turmaId],
    );
    return rows;
  },

  async buscarAlunoPorId(turmaId: string, turmaAlunoId: string) {
    const { rows } = await pool.query<TurmaAluno>(
      `SELECT * FROM turma_alunos WHERE turma_id = $1 AND id = $2`,
      [turmaId, turmaAlunoId],
    );
    return rows[0] ?? null;
  },

  async atualizarAtivoAluno(turmaAlunoId: string, ativo: boolean) {
    const { rows } = await pool.query<TurmaAluno>(
      `UPDATE turma_alunos SET ativo = $2 WHERE id = $1 RETURNING *`,
      [turmaAlunoId, ativo],
    );
    return rows[0] ?? null;
  },

  async listarProfessoresConvidados(turmaId: string) {
    const { rows } = await pool.query<{ id: string; nome: string; email: string }>(
      `SELECT u.id, u.nome, u.email
       FROM turma_professores_convidados tpc
       JOIN usuarios u ON u.id = tpc.professor_id
       WHERE tpc.turma_id = $1`,
      [turmaId],
    );
    return rows;
  },

  async removerProfessorConvidado(turmaId: string, professorId: string) {
    await pool.query(
      `DELETE FROM turma_professores_convidados WHERE turma_id = $1 AND professor_id = $2`,
      [turmaId, professorId],
    );
  },

  async listarConvidadoPara(professorId: string) {
    const { rows } = await pool.query<Turma>(
      `SELECT t.* FROM turmas t
       JOIN turma_professores_convidados tpc ON tpc.turma_id = t.id
       WHERE tpc.professor_id = $1
       ORDER BY t.criado_em DESC`,
      [professorId],
    );
    return rows;
  },

  async listarFormularios(turmaId: string) {
    const { rows } = await pool.query(
      `SELECT f.id, f.titulo, f.total_perguntas, f.criado_em, tf.atribuido_em
       FROM turma_formularios tf
       JOIN formularios f ON f.id = tf.formulario_id
       WHERE tf.turma_id = $1
       ORDER BY tf.atribuido_em`,
      [turmaId],
    );
    return rows;
  },

  async removerFormulario(turmaId: string, formularioId: string) {
    await pool.query(`DELETE FROM turma_formularios WHERE turma_id = $1 AND formulario_id = $2`, [
      turmaId,
      formularioId,
    ]);
  },
};
