import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { requireRole } from "../../middlewares/authorize";
import { validate } from "../../middlewares/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { turmasController } from "./controller";
import {
  atribuirFormularioSchema,
  atualizarAtivoAlunoSchema,
  atualizarTurmaSchema,
  convidarAlunoSchema,
  convidarProfessorSchema,
  criarTurmaSchema,
  idParamSchema,
  turmaAlunoRowParamSchema,
  turmaFormularioParamSchema,
  turmaProfessorParamSchema,
} from "./schemas";

export const turmasRouter = Router();

turmasRouter.use(authenticate);

turmasRouter.get("/", requireRole("professor"), asyncHandler(turmasController.listar));
turmasRouter.post(
  "/",
  requireRole("professor"),
  validate({ body: criarTurmaSchema }),
  asyncHandler(turmasController.criar),
);

// Precisa vir antes de "/:id" para não colidir com o parâmetro de rota.
turmasRouter.get(
  "/convidado",
  requireRole("professor"),
  asyncHandler(turmasController.listarConvidado),
);

turmasRouter.get(
  "/:id",
  requireRole("professor"),
  validate({ params: idParamSchema }),
  asyncHandler(turmasController.detalhar),
);
turmasRouter.patch(
  "/:id",
  requireRole("professor"),
  validate({ params: idParamSchema, body: atualizarTurmaSchema }),
  asyncHandler(turmasController.atualizar),
);
turmasRouter.delete(
  "/:id",
  requireRole("professor"),
  validate({ params: idParamSchema }),
  asyncHandler(turmasController.remover),
);
turmasRouter.get(
  "/:id/alunos",
  requireRole("professor"),
  validate({ params: idParamSchema }),
  asyncHandler(turmasController.listarAlunos),
);
turmasRouter.post(
  "/:id/alunos",
  requireRole("professor"),
  validate({ params: idParamSchema, body: convidarAlunoSchema }),
  asyncHandler(turmasController.convidarAluno),
);
turmasRouter.patch(
  "/:id/alunos/:turmaAlunoId",
  requireRole("professor"),
  validate({ params: turmaAlunoRowParamSchema, body: atualizarAtivoAlunoSchema }),
  asyncHandler(turmasController.atualizarAtivoAluno),
);
turmasRouter.delete(
  "/:id/alunos/:turmaAlunoId",
  requireRole("professor"),
  validate({ params: turmaAlunoRowParamSchema }),
  asyncHandler(turmasController.removerAluno),
);
turmasRouter.get(
  "/:id/professores-convidados",
  requireRole("professor"),
  validate({ params: idParamSchema }),
  asyncHandler(turmasController.listarProfessoresConvidados),
);
turmasRouter.post(
  "/:id/professores-convidados",
  requireRole("professor"),
  validate({ params: idParamSchema, body: convidarProfessorSchema }),
  asyncHandler(turmasController.convidarProfessor),
);
turmasRouter.delete(
  "/:id/professores-convidados/:professorId",
  requireRole("professor"),
  validate({ params: turmaProfessorParamSchema }),
  asyncHandler(turmasController.removerProfessorConvidado),
);
turmasRouter.get(
  "/:id/formularios",
  requireRole("professor"),
  validate({ params: idParamSchema }),
  asyncHandler(turmasController.listarFormularios),
);
turmasRouter.post(
  "/:id/formularios",
  requireRole("professor"),
  validate({ params: idParamSchema, body: atribuirFormularioSchema }),
  asyncHandler(turmasController.atribuirFormulario),
);
turmasRouter.delete(
  "/:id/formularios/:formularioId",
  requireRole("professor"),
  validate({ params: turmaFormularioParamSchema }),
  asyncHandler(turmasController.removerFormulario),
);
