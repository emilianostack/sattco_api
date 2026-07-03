import request from "supertest";
import { app } from "../../src/app";
import { setupTestDb, teardownTestDb } from "./setup";
import * as mailer from "../../src/utils/mailer";

beforeAll(setupTestDb, 60_000);
afterAll(teardownTestDb);

describe("POST /api/v1/auth/solicitar-codigo + /auth/verificar-codigo", () => {
  it("envia um código, valida e permite registrar em seguida", async () => {
    const enviarSpy = jest.spyOn(mailer, "enviarEmailOuFalhar").mockResolvedValue(undefined);
    let codigoEnviado = "";
    enviarSpy.mockImplementation(async (opts) => {
      codigoEnviado = opts.html.match(/(\d{6})/)![1];
    });

    const solicitar = await request(app)
      .post("/api/v1/auth/solicitar-codigo")
      .send({ email: "verificado@satcco.com" });
    expect(solicitar.status).toBe(200);
    expect(codigoEnviado).toMatch(/^\d{6}$/);

    const invalido = await request(app)
      .post("/api/v1/auth/verificar-codigo")
      .send({ email: "verificado@satcco.com", codigo: "000000" });
    expect(invalido.body.valido).toBe(false);

    const valido = await request(app)
      .post("/api/v1/auth/verificar-codigo")
      .send({ email: "verificado@satcco.com", codigo: codigoEnviado });
    expect(valido.body.valido).toBe(true);

    const registro = await request(app).post("/api/v1/auth/registro").send({
      nome: "Verificado",
      email: "verificado@satcco.com",
      senha: "senha123",
      tipo: "professor",
    });
    expect(registro.status).toBe(201);

    enviarSpy.mockRestore();
  });

  it("rejeita solicitar código para e-mail já cadastrado", async () => {
    const enviarSpy = jest.spyOn(mailer, "enviarEmailOuFalhar").mockResolvedValue(undefined);

    const res = await request(app)
      .post("/api/v1/auth/solicitar-codigo")
      .send({ email: "verificado@satcco.com" });

    expect(res.status).toBe(409);
    enviarSpy.mockRestore();
  });
});

describe("POST /api/v1/auth/registro", () => {
  it("cria um professor e retorna um JWT", async () => {
    const res = await request(app).post("/api/v1/auth/registro").send({
      nome: "Prof A",
      email: "prof-a@satcco.com",
      senha: "senha123",
      tipo: "professor",
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.usuario).toMatchObject({ nome: "Prof A", email: "prof-a@satcco.com", tipo: "professor" });
    expect(res.body.usuario.senha_hash).toBeUndefined();
  });

  it("rejeita e-mail duplicado", async () => {
    await request(app).post("/api/v1/auth/registro").send({
      nome: "Aluno A",
      email: "duplicado@satcco.com",
      senha: "senha123",
      tipo: "aluno",
    });

    const res = await request(app).post("/api/v1/auth/registro").send({
      nome: "Aluno B",
      email: "duplicado@satcco.com",
      senha: "outrasenha",
      tipo: "aluno",
    });

    expect(res.status).toBe(409);
  });

  it("rejeita dados inválidos", async () => {
    const res = await request(app).post("/api/v1/auth/registro").send({
      nome: "X",
      email: "não-é-email",
      senha: "123",
      tipo: "professor",
    });

    expect(res.status).toBe(400);
  });
});

describe("POST /api/v1/auth/login", () => {
  beforeAll(async () => {
    await request(app).post("/api/v1/auth/registro").send({
      nome: "Prof Login",
      email: "login@satcco.com",
      senha: "senha123",
      tipo: "professor",
    });
  });

  it("autentica com credenciais válidas", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "login@satcco.com", senha: "senha123" });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it("rejeita senha incorreta", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "login@satcco.com", senha: "senhaerrada" });

    expect(res.status).toBe(401);
  });
});

describe("GET /api/v1/auth/me", () => {
  it("retorna o usuário do token", async () => {
    const registro = await request(app).post("/api/v1/auth/registro").send({
      nome: "Prof Me",
      email: "me@satcco.com",
      senha: "senha123",
      tipo: "professor",
    });

    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${registro.body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.email).toBe("me@satcco.com");
  });

  it("rejeita requisição sem token", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
  });
});
