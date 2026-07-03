import { pool } from "../../db/pool";

export interface SessaoQrcode {
  id: string;
  formulario_id: string;
  turma_id: string | null;
  token: string;
  status: "ativa" | "encerrada";
  criado_em: string;
}

export const sessoesQrcodeRepository = {
  async criar(formularioId: string, turmaId: string | null, token: string) {
    const { rows } = await pool.query<SessaoQrcode>(
      `INSERT INTO sessoes_qrcode (formulario_id, turma_id, token)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [formularioId, turmaId, token],
    );
    return rows[0];
  },

  async buscarPorToken(token: string) {
    const { rows } = await pool.query<SessaoQrcode>(
      `SELECT * FROM sessoes_qrcode WHERE token = $1`,
      [token],
    );
    return rows[0] ?? null;
  },

  async buscarPorId(id: string) {
    const { rows } = await pool.query<SessaoQrcode>(
      `SELECT * FROM sessoes_qrcode WHERE id = $1`,
      [id],
    );
    return rows[0] ?? null;
  },

  async encerrar(id: string) {
    const { rows } = await pool.query<SessaoQrcode>(
      `UPDATE sessoes_qrcode SET status = 'encerrada' WHERE id = $1 RETURNING *`,
      [id],
    );
    return rows[0] ?? null;
  },
};
