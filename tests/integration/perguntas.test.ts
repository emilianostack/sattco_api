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

describe("POST /api/v1/perguntas", () => {
  it("cria pergunta de múltipla escolha com opções e opção correta", async () => {
    const token = await registrarProfessor("pergunta-mult@satcco.com");

    const res = await request(app)
      .post("/api/v1/perguntas")
      .set("Authorization", `Bearer ${token}`)
      .send({
        titulo: "Qual a capital do Brasil?",
        tipo: "multipla_escolha",
        opcoes: ["Rio de Janeiro", "Brasília", "São Paulo"],
        opcaoCorreta: 1,
      });

    expect(res.status).toBe(201);
    expect(res.body.opcoes).toEqual(["Rio de Janeiro", "Brasília", "São Paulo"]);
    expect(res.body.opcao_correta).toBe(1);
  });

  it("rejeita múltipla escolha com menos de 2 opções", async () => {
    const token = await registrarProfessor("pergunta-mult-invalida@satcco.com");

    const res = await request(app)
      .post("/api/v1/perguntas")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Pergunta quebrada", tipo: "multipla_escolha", opcoes: ["Só uma"] });

    expect(res.status).toBe(400);
  });

  it("cria pergunta verdadeiro_falso com resposta correta", async () => {
    const token = await registrarProfessor("pergunta-vf@satcco.com");

    const res = await request(app)
      .post("/api/v1/perguntas")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "O sol é uma estrela", tipo: "verdadeiro_falso", respostaCorreta: "verdadeiro" });

    expect(res.status).toBe(201);
    expect(res.body.resposta_correta).toBe("verdadeiro");
  });
});

describe("PATCH /api/v1/perguntas/:id", () => {
  it("limpa opcoes/opcao_correta ao enviá-los como null", async () => {
    const token = await registrarProfessor("pergunta-limpar@satcco.com");

    const criada = await request(app)
      .post("/api/v1/perguntas")
      .set("Authorization", `Bearer ${token}`)
      .send({
        titulo: "Escolha uma opção",
        tipo: "multipla_escolha",
        opcoes: ["A", "B"],
        opcaoCorreta: 0,
      });

    const res = await request(app)
      .patch(`/api/v1/perguntas/${criada.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tipo: "texto", opcoes: null, opcaoCorreta: null });

    expect(res.status).toBe(200);
    expect(res.body.tipo).toBe("texto");
    expect(res.body.opcoes).toBeNull();
    expect(res.body.opcao_correta).toBeNull();
  });
});

describe("Snapshot de perguntas em formulários", () => {
  it("editar a pergunta original não altera formulários já montados", async () => {
    const token = await registrarProfessor("snapshot@satcco.com");

    const pergunta = await request(app)
      .post("/api/v1/perguntas")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Título original", tipo: "escala" });

    const formulario = await request(app)
      .post("/api/v1/formularios")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Formulário com snapshot" });

    await request(app)
      .put(`/api/v1/formularios/${formulario.body.id}/perguntas`)
      .set("Authorization", `Bearer ${token}`)
      .send({ perguntas: [{ pergunta_id: pergunta.body.id, peso: 1, ordem: 0 }] });

    // Edita a pergunta original DEPOIS de associada ao formulário
    await request(app)
      .patch(`/api/v1/perguntas/${pergunta.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Título editado depois" });

    const detalhe = await request(app)
      .get(`/api/v1/formularios/${formulario.body.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(detalhe.body.perguntas[0].titulo).toBe("Título original");
  });
});
