import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";

extendZodWithOpenApi(z);

export const registroSchema = z
  .object({
    nome: z.string().min(2).max(120),
    email: z.string().email(),
    senha: z.string().min(6).max(72),
    tipo: z.enum(["professor", "aluno"]),
  })
  .openapi("Registro");

export const loginSchema = z
  .object({
    email: z.string().email(),
    senha: z.string().min(1),
  })
  .openapi("Login");

export const usuarioPublicoSchema = z
  .object({
    id: z.string().uuid(),
    nome: z.string(),
    email: z.string().email(),
    tipo: z.enum(["professor", "aluno"]),
    criado_em: z.string(),
  })
  .openapi("Usuario");

export const authResponseSchema = z
  .object({
    token: z.string(),
    usuario: usuarioPublicoSchema,
  })
  .openapi("AuthResponse");

export const solicitarCodigoSchema = z
  .object({
    email: z.string().email(),
  })
  .openapi("SolicitarCodigo");

export const verificarCodigoSchema = z
  .object({
    email: z.string().email(),
    codigo: z.string().length(6),
  })
  .openapi("VerificarCodigo");

export const verificarCodigoResponseSchema = z
  .object({
    valido: z.boolean(),
  })
  .openapi("VerificarCodigoResponse");

export type RegistroInput = z.infer<typeof registroSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SolicitarCodigoInput = z.infer<typeof solicitarCodigoSchema>;
export type VerificarCodigoInput = z.infer<typeof verificarCodigoSchema>;
