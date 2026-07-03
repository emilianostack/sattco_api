import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { requireRole } from "../../middlewares/authorize";
import { validate } from "../../middlewares/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { perguntasController } from "./controller";
import { atualizarPerguntaSchema, criarPerguntaSchema, idParamSchema } from "./schemas";

export const perguntasRouter = Router();

perguntasRouter.use(authenticate, requireRole("professor"));

perguntasRouter.get("/", asyncHandler(perguntasController.listar));
perguntasRouter.post("/", validate({ body: criarPerguntaSchema }), asyncHandler(perguntasController.criar));
perguntasRouter.patch(
  "/:id",
  validate({ params: idParamSchema, body: atualizarPerguntaSchema }),
  asyncHandler(perguntasController.atualizar),
);
perguntasRouter.delete(
  "/:id",
  validate({ params: idParamSchema }),
  asyncHandler(perguntasController.remover),
);
