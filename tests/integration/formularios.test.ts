import request from "supertest";
import { app } from "../../src/app";
import { setupTestDb, teardownTestDb } from "./setup";

beforeAll(setupTestDb, 60_000);
afterAll(teardownTestDb);

const registrarProfessor = async (email: string) => {
  const res = await request(app).post("/api/v1/auth/registro").send({
    nome: "Professor",
    email,
    senha: "senha123",
    tipo: "professor",
  });
  return res.body.token as string;
};

describe("POST /api/v1/formularios", () => {
  it("cria um formulário para o professor autenticado", async () => {
    const token = await registrarProfessor("form-a@satcco.com");

    const res = await request(app)
      .post("/api/v1/formularios")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Avaliação Bimestral" });

    expect(res.status).toBe(201);
    expect(res.body.titulo).toBe("Avaliação Bimestral");
    expect(res.body.total_perguntas).toBe(0);
  });

  it("rejeita criação sem autenticação", async () => {
    const res = await request(app).post("/api/v1/formularios").send({ titulo: "Sem token" });
    expect(res.status).toBe(401);
  });
});

describe("PUT /api/v1/formularios/:id/perguntas", () => {
  it("substitui as perguntas do formulário com peso e ordem", async () => {
    const token = await registrarProfessor("form-b@satcco.com");

    const pergunta1 = await request(app)
      .post("/api/v1/perguntas")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Clareza da explicação", tipo: "escala" });

    const pergunta2 = await request(app)
      .post("/api/v1/perguntas")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Domínio do conteúdo", tipo: "escala" });

    const formulario = await request(app)
      .post("/api/v1/formularios")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Avaliação Docente" });

    const res = await request(app)
      .put(`/api/v1/formularios/${formulario.body.id}/perguntas`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        perguntas: [
          { pergunta_id: pergunta1.body.id, peso: 2, ordem: 0 },
          { pergunta_id: pergunta2.body.id, peso: 1, ordem: 1 },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.total_perguntas).toBe(2);
    expect(res.body.perguntas).toHaveLength(2);
  });

  it("impede que outro professor altere o formulário", async () => {
    const donoToken = await registrarProfessor("form-c-dono@satcco.com");
    const outroToken = await registrarProfessor("form-c-outro@satcco.com");

    const formulario = await request(app)
      .post("/api/v1/formularios")
      .set("Authorization", `Bearer ${donoToken}`)
      .send({ titulo: "Formulário Privado" });

    const res = await request(app)
      .get(`/api/v1/formularios/${formulario.body.id}`)
      .set("Authorization", `Bearer ${outroToken}`);

    expect(res.status).toBe(403);
  });
});

describe("GET /api/v1/formularios/:id/responder", () => {
  const registrarAluno = async (email: string) => {
    const res = await request(app).post("/api/v1/auth/registro").send({
      nome: "Aluno",
      email,
      senha: "senha123",
      tipo: "aluno",
    });
    return res.body.token as string;
  };

  it("permite ao aluno matriculado numa turma com o formulário atribuído", async () => {
    const profToken = await registrarProfessor("form-responder-prof@satcco.com");

    const pergunta = await request(app)
      .post("/api/v1/perguntas")
      .set("Authorization", `Bearer ${profToken}`)
      .send({ titulo: "Nota", tipo: "escala" });

    const formulario = await request(app)
      .post("/api/v1/formularios")
      .set("Authorization", `Bearer ${profToken}`)
      .send({ titulo: "Avaliação Responder" });

    await request(app)
      .put(`/api/v1/formularios/${formulario.body.id}/perguntas`)
      .set("Authorization", `Bearer ${profToken}`)
      .send({ perguntas: [{ pergunta_id: pergunta.body.id, peso: 1, ordem: 0 }] });

    const turma = await request(app)
      .post("/api/v1/turmas")
      .set("Authorization", `Bearer ${profToken}`)
      .send({ nome: "Turma Responder" });

    await request(app)
      .post(`/api/v1/turmas/${turma.body.id}/formularios`)
      .set("Authorization", `Bearer ${profToken}`)
      .send({ formularioId: formulario.body.id });

    await request(app)
      .post(`/api/v1/turmas/${turma.body.id}/alunos`)
      .set("Authorization", `Bearer ${profToken}`)
      .send({ email: "aluno-responder@satcco.com" });

    const alunoToken = await registrarAluno("aluno-responder@satcco.com");

    const res = await request(app)
      .get(`/api/v1/formularios/${formulario.body.id}/responder`)
      .set("Authorization", `Bearer ${alunoToken}`);

    expect(res.status).toBe(200);
    expect(res.body.perguntas).toHaveLength(1);
  });

  it("bloqueia aluno sem vínculo com o formulário", async () => {
    const profToken = await registrarProfessor("form-responder-prof2@satcco.com");

    const formulario = await request(app)
      .post("/api/v1/formularios")
      .set("Authorization", `Bearer ${profToken}`)
      .send({ titulo: "Avaliação Sem Acesso" });

    const alunoToken = await registrarAluno("aluno-sem-acesso@satcco.com");

    const res = await request(app)
      .get(`/api/v1/formularios/${formulario.body.id}/responder`)
      .set("Authorization", `Bearer ${alunoToken}`);

    expect(res.status).toBe(403);
  });

  it("permite ao próprio professor dono (modo teste)", async () => {
    const profToken = await registrarProfessor("form-responder-prof3@satcco.com");

    const formulario = await request(app)
      .post("/api/v1/formularios")
      .set("Authorization", `Bearer ${profToken}`)
      .send({ titulo: "Avaliação Teste Dono" });

    const res = await request(app)
      .get(`/api/v1/formularios/${formulario.body.id}/responder`)
      .set("Authorization", `Bearer ${profToken}`);

    expect(res.status).toBe(200);
  });
});

describe("PATCH /api/v1/formularios/:id", () => {
  it("renomeia o formulário", async () => {
    const token = await registrarProfessor("form-rename@satcco.com");

    const formulario = await request(app)
      .post("/api/v1/formularios")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Título Antigo" });

    const res = await request(app)
      .patch(`/api/v1/formularios/${formulario.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Título Novo" });

    expect(res.status).toBe(200);
    expect(res.body.titulo).toBe("Título Novo");
  });
});

describe("DELETE /api/v1/formularios/:id", () => {
  it("remove formulário sem respostas", async () => {
    const token = await registrarProfessor("form-delete2@satcco.com");

    const formulario = await request(app)
      .post("/api/v1/formularios")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Form Vazio" });

    const res = await request(app)
      .delete(`/api/v1/formularios/${formulario.body.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(204);
  });

  it("bloqueia exclusão de formulário que já tem respostas", async () => {
    const token = await registrarProfessor("form-delete@satcco.com");

    const pergunta = await request(app)
      .post("/api/v1/perguntas")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Nota", tipo: "escala" });

    const formulario = await request(app)
      .post("/api/v1/formularios")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Form a Excluir" });

    await request(app)
      .put(`/api/v1/formularios/${formulario.body.id}/perguntas`)
      .set("Authorization", `Bearer ${token}`)
      .send({ perguntas: [{ pergunta_id: pergunta.body.id, peso: 1, ordem: 0 }] });

    const sessao = await request(app)
      .post("/api/v1/sessoes-qrcode")
      .set("Authorization", `Bearer ${token}`)
      .send({ formularioId: formulario.body.id });

    await request(app).post("/api/v1/respostas").send({
      sessaoToken: sessao.body.token,
      alunoNome: "Aluno",
      respostas: [{ perguntaId: pergunta.body.id, valor: "5" }],
    });

    const bloqueado = await request(app)
      .delete(`/api/v1/formularios/${formulario.body.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(bloqueado.status).toBe(409);
  });
});
