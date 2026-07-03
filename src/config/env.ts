import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL é obrigatório"),
  JWT_SECRET: z.string().min(1, "JWT_SECRET é obrigatório"),
  SMTP_EMAIL: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
});

type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

// Parse é adiado para o primeiro acesso: nos testes de integração, o
// DATABASE_URL só existe depois que o Testcontainers sobe o Postgres,
// o que acontece depois que `app.ts` já foi importado.
const resolve = (): Env => {
  if (!cached) cached = envSchema.parse(process.env);
  return cached;
};

export const env: Env = new Proxy({} as Env, {
  get(_target, prop: string | symbol) {
    return resolve()[prop as keyof Env];
  },
});
