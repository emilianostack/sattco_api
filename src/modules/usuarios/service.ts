import { AppError } from "../../utils/AppError";
import { paraUsuarioPublico, usuariosRepository } from "./repository";

export const usuariosService = {
  async buscarPorEmail(email: string) {
    const usuario = await usuariosRepository.buscarPorEmail(email);
    if (!usuario) throw new AppError(404, "usuário não encontrado");
    return paraUsuarioPublico(usuario);
  },
};
