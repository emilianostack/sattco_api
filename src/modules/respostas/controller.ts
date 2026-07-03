import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { respostasService } from "./service";

const usuarioId = (req: Request) => {
  if (!req.usuario) throw new AppError(401, "token ausente");
  return req.usuario.sub;
};

export const respostasController = {
  async submeter(req: Request, res: Response) {
    const resposta = await respostasService.submeter(req.body, req.usuario);
    res.status(201).json(resposta);
  },

  async detalhar(req: Request, res: Response) {
    if (!req.usuario) throw new AppError(401, "token ausente");
    const resposta = await respostasService.detalhar(req.params.id, req.usuario);
    res.status(200).json(resposta);
  },

  async minhaPorFormulario(req: Request, res: Response) {
    const formularioId = req.query.formularioId as string;
    const resposta = await respostasService.minhaPorFormulario(formularioId, usuarioId(req));
    res.status(200).json(resposta);
  },

  async minhas(req: Request, res: Response) {
    const respostas = await respostasService.minhas(usuarioId(req));
    res.status(200).json(respostas);
  },
};
