import cors from "cors";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { errorHandler } from "./middlewares/errorHandler";
import { alunosRouter } from "./modules/alunos/routes";
import { authRouter } from "./modules/auth/routes";
import { formulariosRouter } from "./modules/formularios/routes";
import { perguntasRouter } from "./modules/perguntas/routes";
import { respostasRouter } from "./modules/respostas/routes";
import { sessoesQrcodeRouter } from "./modules/sessoesQrcode/routes";
import { turmasRouter } from "./modules/turmas/routes";
import { usuariosRouter } from "./modules/usuarios/routes";
import { openApiDocument } from "./openapi/document";

export const app = express();

// Respostas da API nunca devem ser cacheadas por proxies/NSURLCache do
// cliente — sem isso, um GET repetido logo após um POST/PATCH pode devolver
// dados desatualizados no iOS, mesmo já tendo sido persistidos no servidor.
app.set("etag", false);
app.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.use(cors());
app.use(express.json());

// prettier-ignore
app.use((req, _res, next) => { console.log(`[req] ${req.method} ${req.originalUrl}`); next(); });

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.get("/openapi.json", (_req, res) => res.json(openApiDocument));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/turmas", turmasRouter);
app.use("/api/v1/perguntas", perguntasRouter);
app.use("/api/v1/formularios", formulariosRouter);
app.use("/api/v1/sessoes-qrcode", sessoesQrcodeRouter);
app.use("/api/v1/respostas", respostasRouter);
app.use("/api/v1/usuarios", usuariosRouter);
app.use("/api/v1/alunos", alunosRouter);

app.use(errorHandler);
