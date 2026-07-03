import request from "supertest";
import { app } from "../../src/app";
import { setupTestDb, teardownTestDb } from "./setup";

beforeAll(setupTestDb, 60_000);
afterAll(teardownTestDb);

let contador = 0;

const montarFormularioCompleto = async () => {
  contador += 1;
  const registro = await request(app).post("/api/v1/auth/registro").send({
    nome: "Professor Respostas",
    email: `respostas-${contador}@satcco.com`,
    senha: "senha123",
    tipo: "professor",
  });
  const token = registro.body.token as string;

  const pergunta1 = await request(app)
    .post("/api/v1/perguntas")
    .set("Authorization", `Bearer ${token}`)
    .send({ titulo: "Nota geral", tipo: "escala" });

  const pergunta2 = await request(app)
    .post("/api/v1/perguntas")
    .set("Authorization", `Bearer ${token}`)
    .send({ titulo: "Pontualidade", tipo: "escala" });

  const formulario = await request(app)
    .post("/api/v1/formularios")
    .set("Authorization", `Bearer ${token}`)
    .send({ titulo: "Avaliação Final" });

  await request(app)
    .put(`/api/v1/formularios/${formulario.body.id}/perguntas`)
    .set("Authorization", `Bearer ${token}`)
    .send({
      perguntas: [
        { pergunta_id: pergunta1.body.id, peso: 3, ordem: 0 },
        { pergunta_id: pergunta2.body.id, peso: 1, ordem: 1 },
      ],
    });

  const sessao = await request(app)
    .post("/api/v1/sessoes-qrcode")
    .set("Authorization", `Bearer ${token}`)
    .send({ formularioId: formulario.body.id });

  return {
    token,
    formularioId: formulario.body.id as string,
    perguntaIds: [pergunta1.body.id as string, pergunta2.body.id as string],
    sessaoToken: sessao.body.token as string,
    sessaoId: sessao.body.id as string,
  };
};

describe("POST /api/v1/respostas", () => {
  it("aceita submissão anônima via token de sessão", async () => {
    const { formularioId, perguntaIds, sessaoToken } = await montarFormularioCompleto();

    const res = await request(app).post("/api/v1/respostas").send({
      sessaoToken,
      alunoNome: "Aluno Anônimo",
      respostas: [
        { perguntaId: perguntaIds[0], valor: "5" },
        { perguntaId: perguntaIds[1], valor: "1" },
      ],
    });

    expect(res.status).toBe(201);
    expect(res.body.aluno_nome).toBe("Aluno Anônimo");
  });

  it("rejeita pergunta que não pertence ao formulário", async () => {
    const { sessaoToken } = await montarFormularioCompleto();

    const res = await request(app).post("/api/v1/respostas").send({
      sessaoToken,
      alunoNome: "Aluno X",
      respostas: [{ perguntaId: "00000000-0000-0000-0000-000000000000", valor: "5" }],
    });

    expect(res.status).toBe(400);
  });

  it("aceita submissão direta por formularioId sem sessão, se autenticado", async () => {
    const { formularioId, perguntaIds } = await montarFormularioCompleto();
    const professorConvidado = await request(app).post("/api/v1/auth/registro").send({
      nome: "Professor Convidado",
      email: `prof-convidado-direto-${Date.now()}@satcco.com`,
      senha: "senha123",
      tipo: "professor",
    });

    const res = await request(app)
      .post("/api/v1/respostas")
      .set("Authorization", `Bearer ${professorConvidado.body.token}`)
      .send({
        formularioId,
        respostas: [
          { perguntaId: perguntaIds[0], valor: "8" },
          { perguntaId: perguntaIds[1], valor: "6" },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.is_professor).toBe(true);
  });

  it("rejeita submissão direta por formularioId sem autenticação", async () => {
    const { formularioId, perguntaIds } = await montarFormularioCompleto();

    const res = await request(app).post("/api/v1/respostas").send({
      formularioId,
      respostas: [{ perguntaId: perguntaIds[0], valor: "8" }],
    });

    expect(res.status).toBe(401);
  });

  it("rejeita sessão encerrada", async () => {
    const { token, sessaoId, sessaoToken, perguntaIds } = await montarFormularioCompleto();

    await request(app)
      .post(`/api/v1/sessoes-qrcode/${sessaoId}/encerrar`)
      .set("Authorization", `Bearer ${token}`);

    const res = await request(app).post("/api/v1/respostas").send({
      sessaoToken,
      alunoNome: "Aluno Tarde",
      respostas: [{ perguntaId: perguntaIds[0], valor: "3" }],
    });

    expect(res.status).toBe(404);
  });
});

describe("GET /api/v1/formularios/:id/respostas", () => {
  it("retorna o histórico com a nota calculada no submit", async () => {
    const { token, formularioId, perguntaIds, sessaoToken } = await montarFormularioCompleto();

    await request(app).post("/api/v1/respostas").send({
      sessaoToken,
      alunoNome: "Aluno Média",
      respostas: [
        { perguntaId: perguntaIds[0], valor: "4" },
        { perguntaId: perguntaIds[1], valor: "2" },
      ],
    });

    const res = await request(app)
      .get(`/api/v1/formularios/${formularioId}/respostas`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    // tipo escala, pesos 3 e 1: ((4/10)*3 + (2/10)*1) / 4 * 10 = 3.5
    expect(Number(res.body[0].nota)).toBe(3.5);
  });
});

describe("GET /api/v1/respostas/me", () => {
  it("retorna 404 quando o aluno ainda não respondeu", async () => {
    const { formularioId } = await montarFormularioCompleto();
    const alunoRegistro = await request(app).post("/api/v1/auth/registro").send({
      nome: "Aluno Me",
      email: `aluno-me-${Date.now()}@satcco.com`,
      senha: "senha123",
      tipo: "aluno",
    });

    const res = await request(app)
      .get(`/api/v1/respostas/me?formularioId=${formularioId}`)
      .set("Authorization", `Bearer ${alunoRegistro.body.token}`);

    expect(res.status).toBe(404);
  });

  it("retorna a resposta do aluno logado após submeter", async () => {
    const { formularioId, perguntaIds, sessaoToken } = await montarFormularioCompleto();
    const alunoRegistro = await request(app).post("/api/v1/auth/registro").send({
      nome: "Aluno Me 2",
      email: `aluno-me2-${Date.now()}@satcco.com`,
      senha: "senha123",
      tipo: "aluno",
    });
    const alunoToken = alunoRegistro.body.token as string;

    await request(app)
      .post("/api/v1/respostas")
      .set("Authorization", `Bearer ${alunoToken}`)
      .send({
        sessaoToken,
        respostas: [
          { perguntaId: perguntaIds[0], valor: "10" },
          { perguntaId: perguntaIds[1], valor: "10" },
        ],
      });

    const res = await request(app)
      .get(`/api/v1/respostas/me?formularioId=${formularioId}`)
      .set("Authorization", `Bearer ${alunoToken}`);

    expect(res.status).toBe(200);
    expect(Number(res.body.nota)).toBe(10);
    expect(res.body.itens).toHaveLength(2);
  });
});

describe("GET /api/v1/respostas/minhas", () => {
  it("lista todas as respostas do aluno logado", async () => {
    const { perguntaIds, sessaoToken } = await montarFormularioCompleto();
    const alunoRegistro = await request(app).post("/api/v1/auth/registro").send({
      nome: "Aluno Minhas",
      email: `aluno-minhas-${Date.now()}@satcco.com`,
      senha: "senha123",
      tipo: "aluno",
    });
    const alunoToken = alunoRegistro.body.token as string;

    await request(app)
      .post("/api/v1/respostas")
      .set("Authorization", `Bearer ${alunoToken}`)
      .send({
        sessaoToken,
        respostas: [
          { perguntaId: perguntaIds[0], valor: "5" },
          { perguntaId: perguntaIds[1], valor: "5" },
        ],
      });

    const res = await request(app)
      .get("/api/v1/respostas/minhas")
      .set("Authorization", `Bearer ${alunoToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});
