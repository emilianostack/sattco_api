import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";

extendZodWithOpenApi(z);

export const tipoPerguntaSchema = z.enum([
  "escala",
  "multipla_escolha",
  "sim_nao",
  "verdadeiro_falso",
  "texto",
]);

const camposPorTipo = {
  opcoes: z.array(z.string().min(1)).optional(),
  opcaoCorreta: z.number().int().min(0).optional(),
  respostaCorreta: z.string().optional(),
};

export const criarPerguntaSchema = z
  .object({
    titulo: z.string().min(3).max(300),
    tipo: tipoPerguntaSchema,
    ...camposPorTipo,
  })
  .openapi("CriarPergunta");

export const atualizarPerguntaSchema = z
  .object({
    titulo: z.string().min(3).max(300).optional(),
    tipo: tipoPerguntaSchema.optional(),
    opcoes: z.array(z.string().min(1)).nullable().optional(),
    opcaoCorreta: z.number().int().min(0).nullable().optional(),
    respostaCorreta: z.string().nullable().optional(),
  })
  .openapi("AtualizarPergunta");

export const perguntaSchema = z
  .object({
    id: z.string().uuid(),
    professor_id: z.string().uuid(),
    titulo: z.string(),
    tipo: tipoPerguntaSchema,
    opcoes: z.array(z.string()).nullable(),
    opcao_correta: z.number().int().nullable(),
    resposta_correta: z.string().nullable(),
    criado_em: z.string(),
  })
  .openapi("Pergunta");

export const idParamSchema = z.object({
  id: z.string().uuid(),
});

export type CriarPerguntaInput = z.infer<typeof criarPerguntaSchema>;
export type AtualizarPerguntaInput = z.infer<typeof atualizarPerguntaSchema>;
