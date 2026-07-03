import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { sessoesQrcodeService } from "./service";

const usuarioId = (req: Request) => {
  if (!req.usuario) throw new AppError(401, "token ausente");
  return req.usuario.sub;
};

export const sessoesQrcodeController = {
  async abrir(req: Request, res: Response) {
    const sessao = await sessoesQrcodeService.abrir(req.body, usuarioId(req));
    res.status(201).json(sessao);
  },

  async consultarPorToken(req: Request, res: Response) {
    const resultado = await sessoesQrcodeService.consultarPorToken(req.params.token);
    res.status(200).json(resultado);
  },

  async encerrar(req: Request, res: Response) {
    const sessao = await sessoesQrcodeService.encerrar(req.params.id, usuarioId(req));
    res.status(200).json(sessao);
  },
};
