import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { optionalAuthenticate } from "../../middlewares/optionalAuthenticate";
import { validate } from "../../middlewares/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { respostasController } from "./controller";
import { idParamSchema, minhaPorFormularioQuerySchema, submeterRespostaSchema } from "./schemas";

export const respostasRouter = Router();

respostasRouter.post(
  "/",
  optionalAuthenticate,
  validate({ body: submeterRespostaSchema }),
  asyncHandler(respostasController.submeter),
);

// Precisam vir antes de "/:id" para não colidir com o parâmetro de rota.
respostasRouter.get(
  "/me",
  authenticate,
  validate({ query: minhaPorFormularioQuerySchema }),
  asyncHandler(respostasController.minhaPorFormulario),
);

respostasRouter.get("/minhas", authenticate, asyncHandler(respostasController.minhas));

respostasRouter.get(
  "/:id",
  authenticate,
  validate({ params: idParamSchema }),
  asyncHandler(respostasController.detalhar),
);
