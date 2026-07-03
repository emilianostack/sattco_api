import { pool } from "../../db/pool";
import { AppError } from "../../utils/AppError";
import { SubstituirPerguntasInput } from "./schemas";

export interface Formulario {
  id: string;
  titulo: string;
  professor_id: string;
  total_perguntas: number;
  criado_em: string;
}

export interface FormularioPergunta {
  pergunta_id: string;
  titulo: string;
  tipo: string;
  peso: string;
  ordem: number;
  opcoes: string[] | null;
  opcao_correta: number | null;
  resposta_correta: string | null;
}

export const formulariosRepository = {
  async criar(professorId: string, titulo: string) {
    const { rows } = await pool.query<Formulario>(
      `INSERT INTO formularios (professor_id, titulo) VALUES ($1, $2) RETURNING *`,
      [professorId, titulo],
    );
    return rows[0];
  },

  async listarPorProfessor(professorId: string) {
    const { rows } = await pool.query<Formulario>(
      `SELECT * FROM formularios WHERE professor_id = $1 ORDER BY criado_em DESC`,
      [professorId],
    );
    return rows;
  },

  async buscarPorId(id: string) {
    const { rows } = await pool.query<Formulario>(`SELECT * FROM formularios WHERE id = $1`, [
      id,
    ]);
    return rows[0] ?? null;
  },

  /// Lê o snapshot congelado em formulario_perguntas (não a tabela `perguntas` viva) —
  /// editar a pergunta original depois de associada não altera formulários já montados.
  async listarPerguntas(formularioId: string) {
    const { rows } = await pool.query<FormularioPergunta>(
      `SELECT
         fp.pergunta_id,
         fp.titulo_snapshot AS titulo,
         fp.tipo_snapshot AS tipo,
         fp.peso,
         fp.ordem,
         fp.opcoes_snapshot AS opcoes,
         fp.opcao_correta_snapshot AS opcao_correta,
         fp.resposta_correta_snapshot AS resposta_correta
       FROM formulario_perguntas fp
       WHERE fp.formulario_id = $1
       ORDER BY fp.ordem`,
      [formularioId],
    );
    return rows;
  },

  /// Substitui o conjunto de perguntas do formulário, congelando (snapshot) o
  /// título/tipo/opções da pergunta tal como estão em `perguntas` neste momento.
  async substituirPerguntas(formularioId: string, input: SubstituirPerguntasInput) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(`DELETE FROM formulario_perguntas WHERE formulario_id = $1`, [
        formularioId,
      ]);
      for (const item of input.perguntas) {
        const { rows: perguntaRows } = await client.query(
          `SELECT titulo, tipo, opcoes, opcao_correta, resposta_correta FROM perguntas WHERE id = $1`,
          [item.pergunta_id],
        );
        const pergunta = perguntaRows[0];
        if (!pergunta) {
          throw new AppError(404, `pergunta ${item.pergunta_id} não encontrada`);
        }
        await client.query(
          `INSERT INTO formulario_perguntas
             (formulario_id, pergunta_id, peso, ordem,
              titulo_snapshot, tipo_snapshot, opcoes_snapshot, opcao_correta_snapshot, resposta_correta_snapshot)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            formularioId,
            item.pergunta_id,
            item.peso,
            item.ordem,
            pergunta.titulo,
            pergunta.tipo,
            pergunta.opcoes ? JSON.stringify(pergunta.opcoes) : null,
            pergunta.opcao_correta,
            pergunta.resposta_correta,
          ],
        );
      }
      await client.query(`UPDATE formularios SET total_perguntas = $2 WHERE id = $1`, [
        formularioId,
        input.perguntas.length,
      ]);
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  },

  async atualizarTitulo(id: string, titulo: string) {
    const { rows } = await pool.query<Formulario>(
      `UPDATE formularios SET titulo = $2 WHERE id = $1 RETURNING *`,
      [id, titulo],
    );
    return rows[0] ?? null;
  },

  async remover(id: string) {
    await pool.query(`DELETE FROM formularios WHERE id = $1`, [id]);
  },

  async temRespostas(formularioId: string) {
    const { rows } = await pool.query(`SELECT 1 FROM respostas WHERE formulario_id = $1 LIMIT 1`, [
      formularioId,
    ]);
    return rows.length > 0;
  },

  /// True se o usuário pode ver este formulário para respondê-lo: o professor
  /// dono, um aluno matriculado (ativo) numa turma onde o formulário foi
  /// atribuído, ou um professor convidado nessa mesma turma.
  async usuarioPodeResponder(formularioId: string, usuarioId: string) {
    const { rows } = await pool.query(
      `SELECT 1 FROM formularios f
       WHERE f.id = $1 AND (
         f.professor_id = $2
         OR EXISTS (
           SELECT 1 FROM turma_formularios tf
           JOIN turma_alunos ta ON ta.turma_id = tf.turma_id
           WHERE tf.formulario_id = f.id AND ta.aluno_id = $2 AND ta.ativo = true
         )
         OR EXISTS (
           SELECT 1 FROM turma_formularios tf
           JOIN turma_professores_convidados tpc ON tpc.turma_id = tf.turma_id
           WHERE tf.formulario_id = f.id AND tpc.professor_id = $2
         )
       )
       LIMIT 1`,
      [formularioId, usuarioId],
    );
    return rows.length > 0;
  },

  async listarRespostas(formularioId: string) {
    const { rows } = await pool.query(
      `SELECT id AS resposta_id, formulario_id, aluno_id, aluno_nome, aluno_email, nota, is_professor, respondido_em
       FROM respostas
       WHERE formulario_id = $1
       ORDER BY respondido_em DESC`,
      [formularioId],
    );
    return rows;
  },
};
