import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";

extendZodWithOpenApi(z);

export const criarTurmaSchema = z
  .object({
    nome: z.string().min(2).max(120),
  })
  .openapi("CriarTurma");

export const atualizarTurmaSchema = z
  .object({
    nome: z.string().min(2).max(120),
  })
  .openapi("AtualizarTurma");

export const convidarAlunoSchema = z
  .object({
    email: z.string().email(),
    nome: z.string().min(2).max(120).optional(),
  })
  .openapi("ConvidarAluno");

export const convidarProfessorSchema = z
  .object({
    professorId: z.string().uuid(),
  })
  .openapi("ConvidarProfessor");

export const idParamSchema = z.object({
  id: z.string().uuid(),
});

export const turmaAlunoRowParamSchema = z.object({
  id: z.string().uuid(),
  turmaAlunoId: z.string().uuid(),
});

export const turmaProfessorParamSchema = z.object({
  id: z.string().uuid(),
  professorId: z.string().uuid(),
});

export const turmaFormularioParamSchema = z.object({
  id: z.string().uuid(),
  formularioId: z.string().uuid(),
});

export const atualizarAtivoAlunoSchema = z
  .object({
    ativo: z.boolean(),
  })
  .openapi("AtualizarAtivoAluno");

export const turmaSchema = z
  .object({
    id: z.string().uuid(),
    nome: z.string(),
    professor_id: z.string().uuid(),
    criado_em: z.string(),
  })
  .openapi("Turma");

export const atribuirFormularioSchema = z
  .object({
    formularioId: z.string().uuid(),
  })
  .openapi("AtribuirFormulario");

export type CriarTurmaInput = z.infer<typeof criarTurmaSchema>;
export type AtualizarTurmaInput = z.infer<typeof atualizarTurmaSchema>;
export type ConvidarAlunoInput = z.infer<typeof convidarAlunoSchema>;
export type ConvidarProfessorInput = z.infer<typeof convidarProfessorSchema>;
