import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { formulariosService } from "./service";

const usuarioId = (req: Request) => {
  if (!req.usuario) throw new AppError(401, "token ausente");
  return req.usuario.sub;
};

export const formulariosController = {
  async criar(req: Request, res: Response) {
    const formulario = await formulariosService.criar(req.body, usuarioId(req));
    res.status(201).json(formulario);
  },

  async listar(req: Request, res: Response) {
    const formularios = await formulariosService.listar(usuarioId(req));
    res.status(200).json(formularios);
  },

  async detalhar(req: Request, res: Response) {
    const formulario = await formulariosService.detalhar(req.params.id, usuarioId(req));
    res.status(200).json(formulario);
  },

  async detalharParaResponder(req: Request, res: Response) {
    const formulario = await formulariosService.detalharParaResponder(req.params.id, usuarioId(req));
    res.status(200).json(formulario);
  },

  async atualizar(req: Request, res: Response) {
    const formulario = await formulariosService.atualizar(req.params.id, req.body, usuarioId(req));
    res.status(200).json(formulario);
  },

  async substituirPerguntas(req: Request, res: Response) {
    const formulario = await formulariosService.substituirPerguntas(
      req.params.id,
      req.body,
      usuarioId(req),
    );
    res.status(200).json(formulario);
  },

  async listarRespostas(req: Request, res: Response) {
    const respostas = await formulariosService.listarRespostas(req.params.id, usuarioId(req));
    res.status(200).json(respostas);
  },

  async remover(req: Request, res: Response) {
    await formulariosService.remover(req.params.id, usuarioId(req));
    res.status(204).send();
  },
};
