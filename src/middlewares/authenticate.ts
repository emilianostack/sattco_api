import { RequestHandler } from "express";
import { verifyToken } from "../utils/jwt";

export const authenticate: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "token ausente" });
    return;
  }
  try {
    req.usuario = verifyToken(header.slice(7));
    next();
  } catch {
    res.status(401).json({ error: "token inválido" });
  }
};
