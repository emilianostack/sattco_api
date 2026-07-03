import { ErrorRequestHandler } from "express";
import { AppError } from "../utils/AppError";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  // Postgres: violação de unique / foreign key / etc.
  if (typeof err === "object" && err !== null && "code" in err) {
    const pgErr = err as { code: string; message: string };
    if (pgErr.code === "23505") {
      res.status(409).json({ error: "recurso já existe" });
      return;
    }
    if (pgErr.code === "23503") {
      res.status(409).json({ error: "recurso está em uso ou referência inválida" });
      return;
    }
  }

  console.error(err);
  res.status(500).json({ error: "erro interno do servidor" });
};
