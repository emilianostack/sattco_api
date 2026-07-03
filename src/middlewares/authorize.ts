import { RequestHandler } from "express";

export const requireRole = (...tipos: Array<"professor" | "aluno">): RequestHandler => {
  return (req, res, next) => {
    if (!req.usuario || !tipos.includes(req.usuario.tipo)) {
      res.status(403).json({ error: "acesso negado" });
      return;
    }
    next();
  };
};
