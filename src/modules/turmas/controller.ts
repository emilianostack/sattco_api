import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { turmasService } from "./service";

const usuarioId = (req: Request) => {
  if (!req.usuario) throw new AppError(401, "token ausente");
  return req.usuario.sub;
};

export const turmasController = {
  async criar(req: Request, res: Response) {
    const turma = await turmasService.criar(req.body, usuarioId(req));
    res.status(201).json(turma);
  },

  async listar(req: Request, res: Response) {
    const turmas = await turmasService.listar(usuarioId(req));
    res.status(200).json(turmas);
  },

  async detalhar(req: Request, res: Response) {
    const turma = await turmasService.detalhar(req.params.id, usuarioId(req));
    res.status(200).json(turma);
  },

  async atualizar(req: Request, res: Response) {
    const turma = await turmasService.atualizar(req.params.id, req.body, usuarioId(req));
    res.status(200).json(turma);
  },

  async remover(req: Request, res: Response) {
    await turmasService.remover(req.params.id, usuarioId(req));
    res.status(204).send();
  },

  async convidarAluno(req: Request, res: Response) {
    const turmaAluno = await turmasService.convidarAluno(req.params.id, req.body, usuarioId(req));
    res.status(201).json(turmaAluno);
  },

  async removerAluno(req: Request, res: Response) {
    await turmasService.removerAluno(req.params.id, req.params.turmaAlunoId, usuarioId(req));
    res.status(204).send();
  },

  async convidarProfessor(req: Request, res: Response) {
    await turmasService.convidarProfessor(req.params.id, req.body, usuarioId(req));
    res.status(201).json({ ok: true });
  },

  async atribuirFormulario(req: Request, res: Response) {
    await turmasService.atribuirFormulario(req.params.id, req.body.formularioId, usuarioId(req));
    res.status(201).json({ ok: true });
  },

  async listarAlunos(req: Request, res: Response) {
    const alunos = await turmasService.listarAlunos(req.params.id, usuarioId(req));
    res.status(200).json(alunos);
  },

  async atualizarAtivoAluno(req: Request, res: Response) {
    const aluno = await turmasService.atualizarAtivoAluno(
      req.params.id,
      req.params.turmaAlunoId,
      req.body.ativo,
      usuarioId(req),
    );
    res.status(200).json(aluno);
  },

  async listarProfessoresConvidados(req: Request, res: Response) {
    const professores = await turmasService.listarProfessoresConvidados(
      req.params.id,
      usuarioId(req),
    );
    res.status(200).json(professores);
  },

  async removerProfessorConvidado(req: Request, res: Response) {
    await turmasService.removerProfessorConvidado(
      req.params.id,
      req.params.professorId,
      usuarioId(req),
    );
    res.status(204).send();
  },

  async listarConvidado(req: Request, res: Response) {
    const turmas = await turmasService.listarConvidado(usuarioId(req));
    res.status(200).json(turmas);
  },

  async listarFormularios(req: Request, res: Response) {
    const formularios = await turmasService.listarFormularios(req.params.id, usuarioId(req));
    res.status(200).json(formularios);
  },

  async removerFormulario(req: Request, res: Response) {
    await turmasService.removerFormulario(req.params.id, req.params.formularioId, usuarioId(req));
    res.status(204).send();
  },
};
