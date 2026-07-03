import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";

extendZodWithOpenApi(z);

export const abrirSessaoSchema = z
  .object({
    formularioId: z.string().uuid(),
    turmaId: z.string().uuid().optional(),
  })
  .openapi("AbrirSessao");

export const sessaoSchema = z
  .object({
    id: z.string().uuid(),
    formulario_id: z.string().uuid(),
    turma_id: z.string().uuid().nullable(),
    token: z.string(),
    status: z.enum(["ativa", "encerrada"]),
    criado_em: z.string(),
  })
  .openapi("Sessao");

export const idParamSchema = z.object({
  id: z.string().uuid(),
});

export const tokenParamSchema = z.object({
  token: z.string().min(1),
});

export type AbrirSessaoInput = z.infer<typeof abrirSessaoSchema>;
