import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { validate } from "../../middlewares/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { usuariosController } from "./controller";
import { buscarPorEmailQuerySchema } from "./schemas";

export const usuariosRouter = Router();

usuariosRouter.get(
  "/buscar",
  authenticate,
  validate({ query: buscarPorEmailQuerySchema }),
  asyncHandler(usuariosController.buscar),
);
