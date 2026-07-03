import { pool } from "../../db/pool";

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  senha_hash: string;
  tipo: "professor" | "aluno";
  criado_em: string;
}

export const usuariosRepository = {
  async criar(nome: string, email: string, senhaHash: string, tipo: "professor" | "aluno") {
    const { rows } = await pool.query<Usuario>(
      `INSERT INTO usuarios (nome, email, senha_hash, tipo)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [nome, email, senhaHash, tipo],
    );
    return rows[0];
  },

  async buscarPorEmail(email: string) {
    const { rows } = await pool.query<Usuario>(`SELECT * FROM usuarios WHERE email = $1`, [
      email,
    ]);
    return rows[0] ?? null;
  },

  async buscarPorId(id: string) {
    const { rows } = await pool.query<Usuario>(`SELECT * FROM usuarios WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },

  /// Vincula o aluno recém-registrado/logado a qualquer convite pendente
  /// (turma_alunos criado por email antes de haver conta) e limpa os convites processados.
  /// Idempotente: não faz nada se não houver convites para o email.
  async reconciliarConvites(email: string, alunoId: string) {
    const { rows: convites } = await pool.query<{ turma_id: string }>(
      `SELECT turma_id FROM convites WHERE email = $1`,
      [email],
    );
    if (convites.length === 0) return;

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      for (const convite of convites) {
        await client.query(
          `INSERT INTO turma_alunos (turma_id, email, aluno_id)
           VALUES ($1, $2, $3)
           ON CONFLICT (turma_id, email) DO UPDATE SET aluno_id = EXCLUDED.aluno_id`,
          [convite.turma_id, email, alunoId],
        );
      }
      await client.query(`DELETE FROM convites WHERE email = $1`, [email]);
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  },
};

export const paraUsuarioPublico = (usuario: Usuario) => ({
  id: usuario.id,
  nome: usuario.nome,
  email: usuario.email,
  tipo: usuario.tipo,
  criado_em: usuario.criado_em,
});
