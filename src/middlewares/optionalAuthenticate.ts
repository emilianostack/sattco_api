import { RequestHandler } from "express";
import { verifyToken } from "../utils/jwt";

export const optionalAuthenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    try {
      req.usuario = verifyToken(header.slice(7));
    } catch {
      // token inválido é ignorado: a submissão segue como anônima
    }
  }
  next();
};
