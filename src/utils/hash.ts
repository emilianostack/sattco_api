import bcrypt from "bcrypt";

const SALT_ROUNDS = 12;

export const hashSenha = (senha: string) => bcrypt.hash(senha, SALT_ROUNDS);

export const compararSenha = (senha: string, hash: string) => bcrypt.compare(senha, hash);
