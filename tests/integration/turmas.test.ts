import request from "supertest";
import { app } from "../../src/app";
import { setupTestDb, teardownTestDb } from "./setup";

beforeAll(setupTestDb, 60_000);
afterAll(teardownTestDb);

const registrar = async (email: string, tipo: "professor" | "aluno", nome = "Usuário") => {
  const res = await request(app).post("/api/v1/auth/registro").send({
    nome,
    email,
    senha: "senha123",
    tipo,
  });
  return { token: res.body.token as string, id: res.body.usuario.id as string };
};

describe("GET /api/v1/usuarios/buscar", () => {
  it("encontra usuário existente por email", async () => {
    await registrar("buscar-alvo@satcco.com", "aluno", "Alvo");
    const { token } = await registrar("buscar-quem@satcco.com", "professor");

    const res = await request(app)
      .get("/api/v1/usuarios/buscar?email=buscar-alvo@satcco.com")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.nome).toBe("Alvo");
  });

  it("retorna 404 quando o email não existe", async () => {
    const { token } = await registrar("buscar-quem2@satcco.com", "professor");

    const res = await request(app)
      .get("/api/v1/usuarios/buscar?email=nao-existe@satcco.com")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});

describe("Alunos de uma turma", () => {
  it("convida, lista e ativa/desativa um aluno", async () => {
    const { token } = await registrar("turma-dono@satcco.com", "professor");

    const turma = await request(app)
      .post("/api/v1/turmas")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Turma X" });

    await request(app)
      .post(`/api/v1/turmas/${turma.body.id}/alunos`)
      .set("Authorization", `Bearer ${token}`)
      .send({ email: "aluno-convidado@satcco.com", nome: "Aluno Convidado" });

    const lista = await request(app)
      .get(`/api/v1/turmas/${turma.body.id}/alunos`)
      .set("Authorization", `Bearer ${token}`);

    expect(lista.status).toBe(200);
    expect(lista.body).toHaveLength(1);
    expect(lista.body[0].ativo).toBe(true);

    const toggle = await request(app)
      .patch(`/api/v1/turmas/${turma.body.id}/alunos/${lista.body[0].id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ativo: false });

    expect(toggle.status).toBe(200);
    expect(toggle.body.ativo).toBe(false);
  });

  it("vincula o aluno automaticamente quando ele se cadastra depois do convite", async () => {
    const { token } = await registrar("turma-dono2@satcco.com", "professor");
    const turma = await request(app)
      .post("/api/v1/turmas")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Turma Y" });

    await request(app)
      .post(`/api/v1/turmas/${turma.body.id}/alunos`)
      .set("Authorization", `Bearer ${token}`)
      .send({ email: "aluno-tardio@satcco.com" });

    const { id: alunoId } = await registrar("aluno-tardio@satcco.com", "aluno", "Aluno Tardio");

    const lista = await request(app)
      .get(`/api/v1/turmas/${turma.body.id}/alunos`)
      .set("Authorization", `Bearer ${token}`);

    expect(lista.body[0].aluno_id).toBe(alunoId);
  });
});

describe("Formulários de uma turma", () => {
  it("atribui, lista e remove um formulário da turma", async () => {
    const { token } = await registrar("turma-forms@satcco.com", "professor");

    const turma = await request(app)
      .post("/api/v1/turmas")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Turma Formulários" });

    const formulario = await request(app)
      .post("/api/v1/formularios")
      .set("Authorization", `Bearer ${token}`)
      .send({ titulo: "Form da Turma" });

    await request(app)
      .post(`/api/v1/turmas/${turma.body.id}/formularios`)
      .set("Authorization", `Bearer ${token}`)
      .send({ formularioId: formulario.body.id });

    const lista = await request(app)
      .get(`/api/v1/turmas/${turma.body.id}/formularios`)
      .set("Authorization", `Bearer ${token}`);

    expect(lista.status).toBe(200);
    expect(lista.body).toHaveLength(1);
    expect(lista.body[0].titulo).toBe("Form da Turma");

    const remocao = await request(app)
      .delete(`/api/v1/turmas/${turma.body.id}/formularios/${formulario.body.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(remocao.status).toBe(204);

    const listaVazia = await request(app)
      .get(`/api/v1/turmas/${turma.body.id}/formularios`)
      .set("Authorization", `Bearer ${token}`);

    expect(listaVazia.body).toHaveLength(0);
  });
});

describe("Professores convidados", () => {
  it("convida, lista e remove um professor convidado", async () => {
    const { token } = await registrar("turma-dono3@satcco.com", "professor");
    const convidado = await registrar("prof-convidado@satcco.com", "professor", "Prof Convidado");

    const turma = await request(app)
      .post("/api/v1/turmas")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Turma Z" });

    await request(app)
      .post(`/api/v1/turmas/${turma.body.id}/professores-convidados`)
      .set("Authorization", `Bearer ${token}`)
      .send({ professorId: convidado.id });

    const lista = await request(app)
      .get(`/api/v1/turmas/${turma.body.id}/professores-convidados`)
      .set("Authorization", `Bearer ${token}`);

    expect(lista.status).toBe(200);
    expect(lista.body).toHaveLength(1);
    expect(lista.body[0].email).toBe("prof-convidado@satcco.com");

    const convidadoVe = await request(app)
      .get("/api/v1/turmas/convidado")
      .set("Authorization", `Bearer ${convidado.token}`);

    expect(convidadoVe.status).toBe(200);
    expect(convidadoVe.body.map((t: { id: string }) => t.id)).toContain(turma.body.id);

    const remocao = await request(app)
      .delete(`/api/v1/turmas/${turma.body.id}/professores-convidados/${convidado.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(remocao.status).toBe(204);
  });
});
