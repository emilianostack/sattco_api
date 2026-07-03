import request from "supertest";
import { app } from "../../src/app";
import { setupTestDb, teardownTestDb } from "./setup";

beforeAll(setupTestDb, 60_000);
afterAll(teardownTestDb);

describe("GET /api/v1/alunos/me/turmas", () => {
  it("agrega turma, professor e formulários (respondido/nota) do aluno logado", async () => {
    const professor = await request(app).post("/api/v1/auth/registro").send({
      nome: "Professor Agregado",
      email: "professor-agregado@satcco.com",
      senha: "senha123",
      tipo: "professor",
    });
    const profToken = professor.body.token as string;

    const turma = await request(app)
      .post("/api/v1/turmas")
      .set("Authorization", `Bearer ${profToken}`)
      .send({ nome: "Turma Agregada" });

    const pergunta = await request(app)
      .post("/api/v1/perguntas")
      .set("Authorization", `Bearer ${profToken}`)
      .send({ titulo: "Nota", tipo: "escala" });

    const formulario = await request(app)
      .post("/api/v1/formularios")
      .set("Authorization", `Bearer ${profToken}`)
      .send({ titulo: "Form Agregado" });

    await request(app)
      .put(`/api/v1/formularios/${formulario.body.id}/perguntas`)
      .set("Authorization", `Bearer ${profToken}`)
      .send({ perguntas: [{ pergunta_id: pergunta.body.id, peso: 1, ordem: 0 }] });

    await request(app)
      .post(`/api/v1/turmas/${turma.body.id}/formularios`)
      .set("Authorization", `Bearer ${profToken}`)
      .send({ formularioId: formulario.body.id });

    const aluno = await request(app).post("/api/v1/auth/registro").send({
      nome: "Aluno Agregado",
      email: "aluno-agregado@satcco.com",
      senha: "senha123",
      tipo: "aluno",
    });
    const alunoToken = aluno.body.token as string;

    await request(app)
      .post(`/api/v1/turmas/${turma.body.id}/alunos`)
      .set("Authorization", `Bearer ${profToken}`)
      .send({ email: "aluno-agregado@satcco.com" });

    const antesDeResponder = await request(app)
      .get("/api/v1/alunos/me/turmas")
      .set("Authorization", `Bearer ${alunoToken}`);

    expect(antesDeResponder.status).toBe(200);
    expect(antesDeResponder.body).toHaveLength(1);
    expect(antesDeResponder.body[0].turma.nome).toBe("Turma Agregada");
    expect(antesDeResponder.body[0].professor.nome).toBe("Professor Agregado");
    expect(antesDeResponder.body[0].formularios).toHaveLength(1);
    expect(antesDeResponder.body[0].formularios[0].respondido).toBe(false);

    const sessao = await request(app)
      .post("/api/v1/sessoes-qrcode")
      .set("Authorization", `Bearer ${profToken}`)
      .send({ formularioId: formulario.body.id, turmaId: turma.body.id });

    await request(app)
      .post("/api/v1/respostas")
      .set("Authorization", `Bearer ${alunoToken}`)
      .send({
        sessaoToken: sessao.body.token,
        respostas: [{ perguntaId: pergunta.body.id, valor: "8" }],
      });

    const depoisDeResponder = await request(app)
      .get("/api/v1/alunos/me/turmas")
      .set("Authorization", `Bearer ${alunoToken}`);

    expect(depoisDeResponder.body[0].formularios[0].respondido).toBe(true);
    expect(depoisDeResponder.body[0].formularios[0].nota).toBe(8);
  });
});
