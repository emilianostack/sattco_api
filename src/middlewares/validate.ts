import { RequestHandler } from "express";
import { ZodTypeAny } from "zod";

type ValidateTargets = {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
};

export const validate = (targets: ValidateTargets): RequestHandler => {
  return (req, res, next) => {
    if (targets.body) {
      const result = targets.body.safeParse(req.body);
      if (!result.success) {
        res.status(400).json({ error: "dados inválidos", detalhes: result.error.flatten() });
        return;
      }
      req.body = result.data;
    }
    if (targets.params) {
      const result = targets.params.safeParse(req.params);
      if (!result.success) {
        res.status(400).json({ error: "parâmetros inválidos", detalhes: result.error.flatten() });
        return;
      }
      req.params = result.data;
    }
    if (targets.query) {
      const result = targets.query.safeParse(req.query);
      if (!result.success) {
        res.status(400).json({ error: "query inválida", detalhes: result.error.flatten() });
        return;
      }
      req.query = result.data;
    }
    next();
  };
};
