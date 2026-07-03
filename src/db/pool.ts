import { Pool } from "pg";
import { env } from "../config/env";

let real: Pool | undefined;

// A instância real do Pool também é criada de forma preguiçosa, pelo mesmo
// motivo do `env` lazy: nos testes de integração, o Pool não pode ser
// construído com a DATABASE_URL antes do Testcontainers subir o Postgres.
const getReal = (): Pool => {
  if (!real) real = new Pool({ connectionString: env.DATABASE_URL });
  return real;
};

export const pool = new Proxy({} as Pool, {
  get(_target, prop: string | symbol) {
    const client = getReal();
    const value = client[prop as keyof Pool];
    return typeof value === "function" ? value.bind(client) : value;
  },
});
