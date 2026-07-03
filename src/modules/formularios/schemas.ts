import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";

extendZodWithOpenApi(z);

export const criarFormularioSchema = z
  .object({
    titulo: z.string().min(3).max(120),
  })
  .openapi("CriarFormulario");

export const atualizarFormularioSchema = z
  .object({
    titulo: z.string().min(3).max(120),
  })
  .openapi("AtualizarFormulario");

export const formularioSchema = z
  .object({
    id: z.string().uuid(),
    titulo: z.string(),
    professor_id: z.string().uuid(),
    total_perguntas: z.number().int(),
    criado_em: z.string(),
  })
  .openapi("Formulario");

export const perguntaDoFormularioSchema = z
  .object({
    pergunta_id: z.string().uuid(),
    // peso 0 é válido: a pergunta fica associada mas é ignorada no cálculo da nota.
    peso: z.number().nonnegative(),
    ordem: z.number().int().nonnegative(),
  })
  .openapi("PerguntaDoFormulario");

export const substituirPerguntasSchema = z
  .object({
    perguntas: z.array(perguntaDoFormularioSchema).min(1),
  })
  .openapi("SubstituirPerguntas");

export const idParamSchema = z.object({
  id: z.string().uuid(),
});

export type CriarFormularioInput = z.infer<typeof criarFormularioSchema>;
export type AtualizarFormularioInput = z.infer<typeof atualizarFormularioSchema>;
export type SubstituirPerguntasInput = z.infer<typeof substituirPerguntasSchema>;
