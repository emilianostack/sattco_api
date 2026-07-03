import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { alunosService } from "./service";

export const alunosController = {
  async minhasTurmas(req: Request, res: Response) {
    if (!req.usuario) throw new AppError(401, "token ausente");
    const turmas = await alunosService.minhasTurmas(req.usuario.sub);
    res.status(200).json(turmas);
  },
};
