import { pool } from "../../db/pool";
import { AtualizarPerguntaInput } from "./schemas";

export interface Pergunta {
  id: string;
  professor_id: string;
  titulo: string;
  tipo: string;
  opcoes: string[] | null;
  opcao_correta: number | null;
  resposta_correta: string | null;
  criado_em: string;
}

export const perguntasRepository = {
  async criar(
    professorId: string,
    titulo: string,
    tipo: string,
    opcoes: string[] | undefined,
    opcaoCorreta: number | undefined,
    respostaCorreta: string | undefined,
  ) {
    const { rows } = await pool.query<Pergunta>(
      `INSERT INTO perguntas (professor_id, titulo, tipo, opcoes, opcao_correta, resposta_correta)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [
        professorId,
        titulo,
        tipo,
        opcoes ? JSON.stringify(opcoes) : null,
        opcaoCorreta ?? null,
        respostaCorreta ?? null,
      ],
    );
    return rows[0];
  },

  async listarPorProfessor(professorId: string) {
    const { rows } = await pool.query<Pergunta>(
      `SELECT * FROM perguntas WHERE professor_id = $1 ORDER BY criado_em DESC`,
      [professorId],
    );
    return rows;
  },

  async buscarPorId(id: string) {
    const { rows } = await pool.query<Pergunta>(`SELECT * FROM perguntas WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },

  /// Atualização parcial: só altera colunas cuja chave esteja presente em [input]
  /// (permite diferenciar "não enviado" de "enviado como null" para limpar um campo).
  async atualizar(id: string, input: AtualizarPerguntaInput) {
    const sets: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    const set = (coluna: string, valor: unknown) => {
      sets.push(`${coluna} = $${++i}`);
      values.push(valor);
    };

    if ("titulo" in input) set("titulo", input.titulo);
    if ("tipo" in input) set("tipo", input.tipo);
    if ("opcoes" in input) set("opcoes", input.opcoes ? JSON.stringify(input.opcoes) : null);
    if ("opcaoCorreta" in input) set("opcao_correta", input.opcaoCorreta ?? null);
    if ("respostaCorreta" in input) set("resposta_correta", input.respostaCorreta ?? null);

    if (sets.length === 0) return this.buscarPorId(id);

    values.unshift(id);
    const { rows } = await pool.query<Pergunta>(
      `UPDATE perguntas SET ${sets.join(", ")} WHERE id = $1 RETURNING *`,
      values,
    );
    return rows[0] ?? null;
  },

  async remover(id: string) {
    await pool.query(`DELETE FROM perguntas WHERE id = $1`, [id]);
  },
};
