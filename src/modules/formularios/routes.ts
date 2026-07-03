import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { requireRole } from "../../middlewares/authorize";
import { validate } from "../../middlewares/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { formulariosController } from "./controller";
import {
  atualizarFormularioSchema,
  criarFormularioSchema,
  idParamSchema,
  substituirPerguntasSchema,
} from "./schemas";

export const formulariosRouter = Router();

formulariosRouter.use(authenticate);

// Precisa vir antes de "/:id" para não colidir com o parâmetro de rota.
// Acessível a qualquer usuário autenticado (aluno matriculado, professor
// convidado ou o dono) — a autorização real é feita dentro do service.
formulariosRouter.get(
  "/:id/responder",
  validate({ params: idParamSchema }),
  asyncHandler(formulariosController.detalharParaResponder),
);

formulariosRouter.get("/", requireRole("professor"), asyncHandler(formulariosController.listar));
formulariosRouter.post(
  "/",
  requireRole("professor"),
  validate({ body: criarFormularioSchema }),
  asyncHandler(formulariosController.criar),
);
formulariosRouter.get(
  "/:id",
  requireRole("professor"),
  validate({ params: idParamSchema }),
  asyncHandler(formulariosController.detalhar),
);
formulariosRouter.patch(
  "/:id",
  requireRole("professor"),
  validate({ params: idParamSchema, body: atualizarFormularioSchema }),
  asyncHandler(formulariosController.atualizar),
);
formulariosRouter.put(
  "/:id/perguntas",
  requireRole("professor"),
  validate({ params: idParamSchema, body: substituirPerguntasSchema }),
  asyncHandler(formulariosController.substituirPerguntas),
);
formulariosRouter.get(
  "/:id/respostas",
  requireRole("professor"),
  validate({ params: idParamSchema }),
  asyncHandler(formulariosController.listarRespostas),
);
formulariosRouter.delete(
  "/:id",
  requireRole("professor"),
  validate({ params: idParamSchema }),
  asyncHandler(formulariosController.remover),
);
