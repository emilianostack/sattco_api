import { z } from "zod";

export const buscarPorEmailQuerySchema = z.object({
  email: z.string().email(),
});
