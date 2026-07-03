import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { validate } from "../../middlewares/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { authController } from "./controller";
import { loginSchema, registroSchema, solicitarCodigoSchema, verificarCodigoSchema } from "./schemas";

export const authRouter = Router();

authRouter.post(
  "/solicitar-codigo",
  validate({ body: solicitarCodigoSchema }),
  asyncHandler(authController.solicitarCodigo),
);
authRouter.post(
  "/verificar-codigo",
  validate({ body: verificarCodigoSchema }),
  asyncHandler(authController.verificarCodigo),
);
authRouter.post("/registro", validate({ body: registroSchema }), asyncHandler(authController.registro));
authRouter.post("/login", validate({ body: loginSchema }), asyncHandler(authController.login));
authRouter.get("/me", authenticate, asyncHandler(authController.me));
