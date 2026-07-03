import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import {
  authResponseSchema,
  loginSchema,
  registroSchema,
  solicitarCodigoSchema,
  usuarioPublicoSchema,
  verificarCodigoResponseSchema,
  verificarCodigoSchema,
} from "../modules/auth/schemas";
import {
  atualizarFormularioSchema,
  criarFormularioSchema,
  formularioSchema,
  substituirPerguntasSchema,
} from "../modules/formularios/schemas";
import {
  atualizarPerguntaSchema,
  criarPerguntaSchema,
  perguntaSchema,
} from "../modules/perguntas/schemas";
import { submeterRespostaSchema } from "../modules/respostas/schemas";
import { abrirSessaoSchema, sessaoSchema } from "../modules/sessoesQrcode/schemas";
import {
  atribuirFormularioSchema,
  atualizarAtivoAlunoSchema,
  atualizarTurmaSchema,
  convidarAlunoSchema,
  convidarProfessorSchema,
  criarTurmaSchema,
  turmaSchema,
} from "../modules/turmas/schemas";

export const registry = new OpenAPIRegistry();

const bearerAuth = registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

const jsonBody = (schema: z.ZodTypeAny) => ({
  content: { "application/json": { schema } },
});

const erroSchema = z.object({ error: z.string() }).openapi("Erro");

// ---------------- auth ----------------
registry.registerPath({
  method: "post",
  path: "/auth/solicitar-codigo",
  tags: ["auth"],
  summary: "Gera e envia por e-mail um código de 6 dígitos para confirmar o cadastro",
  request: { body: jsonBody(solicitarCodigoSchema) },
  responses: {
    200: { description: "Código enviado" },
    409: { description: "E-mail já cadastrado", content: { "application/json": { schema: erroSchema } } },
    502: { description: "Falha ao enviar e-mail", content: { "application/json": { schema: erroSchema } } },
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/verificar-codigo",
  tags: ["auth"],
  summary: "Verifica o código de 6 dígitos enviado por e-mail",
  request: { body: jsonBody(verificarCodigoSchema) },
  responses: {
    200: {
      description: "Resultado da verificação",
      content: { "application/json": { schema: verificarCodigoResponseSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/registro",
  tags: ["auth"],
  summary: "Cria usuário (professor ou aluno) e retorna JWT",
  request: { body: jsonBody(registroSchema) },
  responses: {
    201: { description: "Criado", content: { "application/json": { schema: authResponseSchema } } },
    409: { description: "E-mail já cadastrado", content: { "application/json": { schema: erroSchema } } },
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/login",
  tags: ["auth"],
  summary: "Autentica por email+senha e retorna JWT",
  request: { body: jsonBody(loginSchema) },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: authResponseSchema } } },
    401: { description: "Credenciais inválidas", content: { "application/json": { schema: erroSchema } } },
  },
});

registry.registerPath({
  method: "get",
  path: "/auth/me",
  tags: ["auth"],
  summary: "Retorna o usuário do token",
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: { description: "OK", content: { "application/json": { schema: usuarioPublicoSchema } } },
    401: { description: "Não autenticado", content: { "application/json": { schema: erroSchema } } },
  },
});

// ---------------- turmas ----------------
registry.registerPath({
  method: "get",
  path: "/turmas",
  tags: ["turmas"],
  summary: "Lista turmas do professor logado",
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: { description: "OK", content: { "application/json": { schema: z.array(turmaSchema) } } },
  },
});

registry.registerPath({
  method: "post",
  path: "/turmas",
  tags: ["turmas"],
  summary: "Cria turma",
  security: [{ [bearerAuth.name]: [] }],
  request: { body: jsonBody(criarTurmaSchema) },
  responses: {
    201: { description: "Criada", content: { "application/json": { schema: turmaSchema } } },
  },
});

registry.registerPath({
  method: "get",
  path: "/turmas/{id}",
  tags: ["turmas"],
  summary: "Detalhe da turma (professor dono ou convidado)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: turmaSchema } } },
  },
});

registry.registerPath({
  method: "patch",
  path: "/turmas/{id}",
  tags: ["turmas"],
  summary: "Atualiza nome da turma (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }), body: jsonBody(atualizarTurmaSchema) },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: turmaSchema } } },
  },
});

registry.registerPath({
  method: "delete",
  path: "/turmas/{id}",
  tags: ["turmas"],
  summary: "Remove turma (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: { 204: { description: "Removida" } },
});

registry.registerPath({
  method: "post",
  path: "/turmas/{id}/alunos",
  tags: ["turmas"],
  summary: "Convida aluno por email (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }), body: jsonBody(convidarAlunoSchema) },
  responses: { 201: { description: "Convidado" } },
});

registry.registerPath({
  method: "delete",
  path: "/turmas/{id}/alunos/{turmaAlunoId}",
  tags: ["turmas"],
  summary: "Remove aluno da turma, aceito ou pendente (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid(), turmaAlunoId: z.string().uuid() }) },
  responses: { 204: { description: "Removido" } },
});

registry.registerPath({
  method: "post",
  path: "/turmas/{id}/professores-convidados",
  tags: ["turmas"],
  summary: "Convida outro professor (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }), body: jsonBody(convidarProfessorSchema) },
  responses: { 201: { description: "Convidado" } },
});

registry.registerPath({
  method: "get",
  path: "/turmas/convidado",
  tags: ["turmas"],
  summary: "Lista turmas onde o professor logado foi convidado (não é dono)",
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: { description: "OK", content: { "application/json": { schema: z.array(turmaSchema) } } },
  },
});

registry.registerPath({
  method: "get",
  path: "/turmas/{id}/alunos",
  tags: ["turmas"],
  summary: "Lista alunos da turma (dono ou professor convidado)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: { 200: { description: "OK" } },
});

registry.registerPath({
  method: "patch",
  path: "/turmas/{id}/alunos/{turmaAlunoId}",
  tags: ["turmas"],
  summary: "Ativa/desativa um aluno da turma (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: {
    params: z.object({ id: z.string().uuid(), turmaAlunoId: z.string().uuid() }),
    body: jsonBody(atualizarAtivoAlunoSchema),
  },
  responses: { 200: { description: "OK" } },
});

registry.registerPath({
  method: "get",
  path: "/turmas/{id}/professores-convidados",
  tags: ["turmas"],
  summary: "Lista professores convidados da turma (dono ou convidado)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: { 200: { description: "OK" } },
});

registry.registerPath({
  method: "delete",
  path: "/turmas/{id}/professores-convidados/{professorId}",
  tags: ["turmas"],
  summary: "Remove professor convidado da turma (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid(), professorId: z.string().uuid() }) },
  responses: { 204: { description: "Removido" } },
});

registry.registerPath({
  method: "get",
  path: "/turmas/{id}/formularios",
  tags: ["turmas"],
  summary: "Lista formulários atribuídos à turma (dono ou convidado)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: { 200: { description: "OK" } },
});

registry.registerPath({
  method: "post",
  path: "/turmas/{id}/formularios",
  tags: ["turmas"],
  summary: "Atribui formulário à turma (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }), body: jsonBody(atribuirFormularioSchema) },
  responses: { 201: { description: "Atribuído" } },
});

registry.registerPath({
  method: "delete",
  path: "/turmas/{id}/formularios/{formularioId}",
  tags: ["turmas"],
  summary: "Remove formulário da turma (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid(), formularioId: z.string().uuid() }) },
  responses: { 204: { description: "Removido" } },
});

// ---------------- perguntas ----------------
registry.registerPath({
  method: "get",
  path: "/perguntas",
  tags: ["perguntas"],
  summary: "Lista banco de perguntas do professor",
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: { description: "OK", content: { "application/json": { schema: z.array(perguntaSchema) } } },
  },
});

registry.registerPath({
  method: "post",
  path: "/perguntas",
  tags: ["perguntas"],
  summary: "Cria pergunta",
  security: [{ [bearerAuth.name]: [] }],
  request: { body: jsonBody(criarPerguntaSchema) },
  responses: {
    201: { description: "Criada", content: { "application/json": { schema: perguntaSchema } } },
  },
});

registry.registerPath({
  method: "patch",
  path: "/perguntas/{id}",
  tags: ["perguntas"],
  summary: "Atualiza pergunta (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }), body: jsonBody(atualizarPerguntaSchema) },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: perguntaSchema } } },
  },
});

registry.registerPath({
  method: "delete",
  path: "/perguntas/{id}",
  tags: ["perguntas"],
  summary: "Remove pergunta (professor dono; falha se em uso)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    204: { description: "Removida" },
    409: { description: "Pergunta em uso", content: { "application/json": { schema: erroSchema } } },
  },
});

// ---------------- formularios ----------------
registry.registerPath({
  method: "get",
  path: "/formularios",
  tags: ["formularios"],
  summary: "Lista formulários do professor",
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: { description: "OK", content: { "application/json": { schema: z.array(formularioSchema) } } },
  },
});

registry.registerPath({
  method: "post",
  path: "/formularios",
  tags: ["formularios"],
  summary: "Cria formulário",
  security: [{ [bearerAuth.name]: [] }],
  request: { body: jsonBody(criarFormularioSchema) },
  responses: {
    201: { description: "Criado", content: { "application/json": { schema: formularioSchema } } },
  },
});

registry.registerPath({
  method: "get",
  path: "/formularios/{id}",
  tags: ["formularios"],
  summary: "Detalhe com perguntas associadas (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: formularioSchema } } },
  },
});

registry.registerPath({
  method: "get",
  path: "/formularios/{id}/responder",
  tags: ["formularios"],
  summary:
    "Detalhe com perguntas para quem vai responder: aluno matriculado, professor convidado ou o dono",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: formularioSchema } } },
    403: { description: "Sem acesso a este formulário", content: { "application/json": { schema: erroSchema } } },
  },
});

registry.registerPath({
  method: "patch",
  path: "/formularios/{id}",
  tags: ["formularios"],
  summary: "Renomeia o formulário (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }), body: jsonBody(atualizarFormularioSchema) },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: formularioSchema } } },
  },
});

registry.registerPath({
  method: "put",
  path: "/formularios/{id}/perguntas",
  tags: ["formularios"],
  summary: "Substitui o conjunto de perguntas do formulário (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }), body: jsonBody(substituirPerguntasSchema) },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: formularioSchema } } },
  },
});

registry.registerPath({
  method: "delete",
  path: "/formularios/{id}",
  tags: ["formularios"],
  summary: "Remove formulário (professor dono; falha se já houver respostas)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    204: { description: "Removido" },
    409: { description: "Já possui respostas", content: { "application/json": { schema: erroSchema } } },
  },
});

registry.registerPath({
  method: "get",
  path: "/formularios/{id}/respostas",
  tags: ["formularios"],
  summary: "Histórico de respostas com média ponderada (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: { 200: { description: "OK" } },
});

// ---------------- sessões QR code ----------------
registry.registerPath({
  method: "post",
  path: "/sessoes-qrcode",
  tags: ["sessoes-qrcode"],
  summary: "Abre sessão e gera token para o QR (professor dono do formulário)",
  security: [{ [bearerAuth.name]: [] }],
  request: { body: jsonBody(abrirSessaoSchema) },
  responses: {
    201: { description: "Criada", content: { "application/json": { schema: sessaoSchema } } },
  },
});

registry.registerPath({
  method: "get",
  path: "/sessoes-qrcode/{token}",
  tags: ["sessoes-qrcode"],
  summary: "Consulta formulário pela sessão ativa (público, usado ao ler o QR)",
  request: { params: z.object({ token: z.string() }) },
  responses: { 200: { description: "OK" } },
});

registry.registerPath({
  method: "post",
  path: "/sessoes-qrcode/{id}/encerrar",
  tags: ["sessoes-qrcode"],
  summary: "Encerra sessão (professor dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: sessaoSchema } } },
  },
});

// ---------------- respostas ----------------
registry.registerPath({
  method: "post",
  path: "/respostas",
  tags: ["respostas"],
  summary: "Submete respostas de um formulário (aluno autenticado ou anônimo via sessão)",
  security: [{ [bearerAuth.name]: [] }, {}],
  request: { body: jsonBody(submeterRespostaSchema) },
  responses: { 201: { description: "Criada" } },
});

registry.registerPath({
  method: "get",
  path: "/respostas/me",
  tags: ["respostas"],
  summary: "Resposta do usuário logado para um formulário (existe? já respondeu?)",
  security: [{ [bearerAuth.name]: [] }],
  request: { query: z.object({ formularioId: z.string().uuid() }) },
  responses: {
    200: { description: "OK" },
    404: { description: "Ainda não respondeu", content: { "application/json": { schema: erroSchema } } },
  },
});

registry.registerPath({
  method: "get",
  path: "/respostas/minhas",
  tags: ["respostas"],
  summary: "Lista todas as respostas do usuário logado",
  security: [{ [bearerAuth.name]: [] }],
  responses: { 200: { description: "OK" } },
});

registry.registerPath({
  method: "get",
  path: "/respostas/{id}",
  tags: ["respostas"],
  summary: "Detalhe de uma resposta (professor dono ou aluno dono)",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: { 200: { description: "OK" } },
});

// ---------------- usuarios ----------------
registry.registerPath({
  method: "get",
  path: "/usuarios/buscar",
  tags: ["usuarios"],
  summary: "Busca usuário por email (usado no fluxo de convite)",
  security: [{ [bearerAuth.name]: [] }],
  request: { query: z.object({ email: z.string().email() }) },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: usuarioPublicoSchema } } },
    404: { description: "Não encontrado", content: { "application/json": { schema: erroSchema } } },
  },
});

// ---------------- alunos ----------------
registry.registerPath({
  method: "get",
  path: "/alunos/me/turmas",
  tags: ["alunos"],
  summary: "Turmas do aluno logado, com professor e formulários (respondido/nota)",
  security: [{ [bearerAuth.name]: [] }],
  responses: { 200: { description: "OK" } },
});
