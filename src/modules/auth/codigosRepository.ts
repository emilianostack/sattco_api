import { pool } from "../../db/pool";

export const codigosVerificacaoRepository = {
  async salvar(email: string, codigo: string, expiraEm: Date) {
    await pool.query(
      `INSERT INTO codigos_verificacao (email, codigo, expira_em)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET codigo = EXCLUDED.codigo, expira_em = EXCLUDED.expira_em`,
      [email, codigo, expiraEm],
    );
  },

  async verificar(email: string, codigo: string) {
    const { rows } = await pool.query<{ codigo: string; expira_em: string }>(
      `SELECT codigo, expira_em FROM codigos_verificacao WHERE email = $1`,
      [email],
    );
    const row = rows[0];
    if (!row) return false;
    if (new Date(row.expira_em).getTime() < Date.now()) return false;
    return row.codigo === codigo;
  },

  async remover(email: string) {
    await pool.query(`DELETE FROM codigos_verificacao WHERE email = $1`, [email]);
  },
};
