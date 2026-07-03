import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { perguntasService } from "./service";

const usuarioId = (req: Request) => {
  if (!req.usuario) throw new AppError(401, "token ausente");
  return req.usuario.sub;
};

export const perguntasController = {
  async criar(req: Request, res: Response) {
    const pergunta = await perguntasService.criar(req.body, usuarioId(req));
    res.status(201).json(pergunta);
  },

  async listar(req: Request, res: Response) {
    const perguntas = await perguntasService.listar(usuarioId(req));
    res.status(200).json(perguntas);
  },

  async atualizar(req: Request, res: Response) {
    const pergunta = await perguntasService.atualizar(req.params.id, req.body, usuarioId(req));
    res.status(200).json(pergunta);
  },

  async remover(req: Request, res: Response) {
    await perguntasService.remover(req.params.id, usuarioId(req));
    res.status(204).send();
  },
};
