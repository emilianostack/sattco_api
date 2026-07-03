import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { requireRole } from "../../middlewares/authorize";
import { asyncHandler } from "../../utils/asyncHandler";
import { alunosController } from "./controller";

export const alunosRouter = Router();

alunosRouter.use(authenticate, requireRole("aluno"));

alunosRouter.get("/me/turmas", asyncHandler(alunosController.minhasTurmas));
