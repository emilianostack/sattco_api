import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";

extendZodWithOpenApi(z);

export const itemRespostaSchema = z.object({
  perguntaId: z.string().uuid(),
  valor: z.string().min(1),
});

export const submeterRespostaSchema = z
  .object({
    // Submissão via QR: sessaoToken identifica o formulário e permite resposta anônima.
    // Submissão direta (sem QR, ex.: professor convidado respondendo pela lista "Minhas
    // Avaliações"): formularioId identifica o formulário e exige usuário autenticado.
    sessaoToken: z.string().min(1).optional(),
    formularioId: z.string().uuid().optional(),
    alunoNome: z.string().min(2).max(120).optional(),
    alunoEmail: z.string().email().optional(),
    respostas: z.array(itemRespostaSchema).min(1),
  })
  .refine((data) => data.sessaoToken || data.formularioId, {
    message: "informe sessaoToken ou formularioId",
    path: ["sessaoToken"],
  })
  .openapi("SubmeterResposta");

export const idParamSchema = z.object({
  id: z.string().uuid(),
});

export const minhaPorFormularioQuerySchema = z.object({
  formularioId: z.string().uuid(),
});

export type SubmeterRespostaInput = z.infer<typeof submeterRespostaSchema>;
