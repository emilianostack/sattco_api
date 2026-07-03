import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { requireRole } from "../../middlewares/authorize";
import { validate } from "../../middlewares/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { sessoesQrcodeController } from "./controller";
import { abrirSessaoSchema, idParamSchema, tokenParamSchema } from "./schemas";

export const sessoesQrcodeRouter = Router();

sessoesQrcodeRouter.post(
  "/",
  authenticate,
  requireRole("professor"),
  validate({ body: abrirSessaoSchema }),
  asyncHandler(sessoesQrcodeController.abrir),
);

sessoesQrcodeRouter.get(
  "/:token",
  validate({ params: tokenParamSchema }),
  asyncHandler(sessoesQrcodeController.consultarPorToken),
);

sessoesQrcodeRouter.post(
  "/:id/encerrar",
  authenticate,
  requireRole("professor"),
  validate({ params: idParamSchema }),
  asyncHandler(sessoesQrcodeController.encerrar),
);
