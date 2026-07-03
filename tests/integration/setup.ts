import path from "node:path";
import { PostgreSqlContainer, StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { Client } from "pg";
import fs from "node:fs";

let container: StartedPostgreSqlContainer;

export const setupTestDb = async () => {
  container = await new PostgreSqlContainer("postgres:16-alpine").start();

  process.env.DATABASE_URL = container.getConnectionUri();
  process.env.JWT_SECRET = "segredo-de-teste";
  process.env.NODE_ENV = "test";

  const client = new Client({ connectionString: container.getConnectionUri() });
  await client.connect();
  const migrationsDir = path.join(__dirname, "../../db/migrations");
  const arquivos = fs.readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
  for (const arquivo of arquivos) {
    const migration = fs.readFileSync(path.join(migrationsDir, arquivo), "utf-8");
    await client.query(migration);
  }
  await client.end();

  return container;
};

export const teardownTestDb = async () => {
  const { pool } = await import("../../src/db/pool");
  await pool.end();
  await container.stop();
};
