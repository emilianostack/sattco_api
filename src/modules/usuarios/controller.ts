import { Request, Response } from "express";
import { usuariosService } from "./service";

export const usuariosController = {
  async buscar(req: Request, res: Response) {
    const usuario = await usuariosService.buscarPorEmail(req.query.email as string);
    res.status(200).json(usuario);
  },
};
