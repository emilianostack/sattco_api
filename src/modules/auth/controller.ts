import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { authService } from "./service";

export const authController = {
  async solicitarCodigo(req: Request, res: Response) {
    await authService.solicitarCodigo(req.body);
    res.status(200).json({ ok: true });
  },

  async verificarCodigo(req: Request, res: Response) {
    const resultado = await authService.verificarCodigo(req.body);
    res.status(200).json(resultado);
  },

  async registro(req: Request, res: Response) {
    const resultado = await authService.registrar(req.body);
    res.status(201).json(resultado);
  },

  async login(req: Request, res: Response) {
    const resultado = await authService.login(req.body);
    res.status(200).json(resultado);
  },

  async me(req: Request, res: Response) {
    if (!req.usuario) throw new AppError(401, "token ausente");
    const usuario = await authService.me(req.usuario.sub);
    res.status(200).json(usuario);
  },
};
