import { pool } from "../../db/pool";

export interface Resposta {
  id: string;
  sessao_id: string | null;
  formulario_id: string;
  aluno_id: string | null;
  aluno_nome: string;
  aluno_email: string | null;
  nota: string | null;
  is_professor: boolean;
  respondido_em: string;
}

export interface RespostaItem {
  id: string;
  resposta_id: string;
  pergunta_id: string;
  valor: string | null;
}

export const respostasRepository = {
  async criar(
    sessaoId: string | null,
    formularioId: string,
    alunoId: string | null,
    alunoNome: string,
    alunoEmail: string | null,
    isProfessor: boolean,
    itens: Array<{ perguntaId: string; valor: string }>,
    nota: number | null,
  ) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query<Resposta>(
        `INSERT INTO respostas (sessao_id, formulario_id, aluno_id, aluno_nome, aluno_email, is_professor, nota)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [sessaoId, formularioId, alunoId, alunoNome, alunoEmail, isProfessor, nota],
      );
      const resposta = rows[0];

      for (const item of itens) {
        await client.query(
          `INSERT INTO resposta_itens (resposta_id, pergunta_id, valor) VALUES ($1, $2, $3)`,
          [resposta.id, item.perguntaId, item.valor],
        );
      }

      await client.query("COMMIT");
      return resposta;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  },

  async buscarPorId(id: string) {
    const { rows } = await pool.query<Resposta>(`SELECT * FROM respostas WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },

  async buscarPorFormularioEAluno(formularioId: string, alunoId: string) {
    const { rows } = await pool.query<Resposta>(
      `SELECT * FROM respostas WHERE formulario_id = $1 AND aluno_id = $2`,
      [formularioId, alunoId],
    );
    return rows[0] ?? null;
  },

  async listarPorAluno(alunoId: string) {
    const { rows } = await pool.query<Resposta>(
      `SELECT * FROM respostas WHERE aluno_id = $1 ORDER BY respondido_em DESC`,
      [alunoId],
    );
    return rows;
  },

  async listarItens(respostaId: string) {
    const { rows } = await pool.query<RespostaItem>(
      `SELECT * FROM resposta_itens WHERE resposta_id = $1`,
      [respostaId],
    );
    return rows;
  },
};
