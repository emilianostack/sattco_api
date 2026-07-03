import crypto from "node:crypto";
import { AppError } from "../../utils/AppError";
import { compararSenha, hashSenha } from "../../utils/hash";
import { signToken } from "../../utils/jwt";
import { enviarEmailOuFalhar } from "../../utils/mailer";
import { paraUsuarioPublico, usuariosRepository } from "../usuarios/repository";
import { codigosVerificacaoRepository } from "./codigosRepository";
import { LoginInput, RegistroInput, SolicitarCodigoInput, VerificarCodigoInput } from "./schemas";

const VALIDADE_CODIGO_MS = 10 * 60 * 1000;

const gerarCodigo = () => crypto.randomInt(100000, 1000000).toString();

const emailCodigoHtml = (codigo: string) => `
  <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
    <h2 style="color: #1565C0;">SATCCO App</h2>
    <p>Use o código abaixo para confirmar o seu cadastro:</p>
    <div style="
      display: inline-block;
      font-size: 36px;
      font-weight: bold;
      letter-spacing: 10px;
      color: #1565C0;
      background: #E3F2FD;
      padding: 16px 32px;
      border-radius: 8px;
      margin: 16px 0;
    ">${codigo}</div>
    <p style="color: #666;">Este código é válido por <strong>10 minutos</strong>.</p>
    <p style="color: #666; font-size: 12px;">
      Se não solicitaste este cadastro, ignora este e-mail.
    </p>
  </div>
`;

export const authService = {
  async solicitarCodigo(input: SolicitarCodigoInput) {
    const email = input.email.toLowerCase();
    const existente = await usuariosRepository.buscarPorEmail(email);
    if (existente) {
      throw new AppError(409, "e-mail já cadastrado");
    }

    const codigo = gerarCodigo();
    await codigosVerificacaoRepository.salvar(email, codigo, new Date(Date.now() + VALIDADE_CODIGO_MS));

    try {
      await enviarEmailOuFalhar({
        to: email,
        subject: "Código de verificação — SATCCO App",
        html: emailCodigoHtml(codigo),
      });
    } catch (err) {
      await codigosVerificacaoRepository.remover(email);
      throw new AppError(502, "não foi possível enviar o e-mail de verificação");
    }
  },

  async verificarCodigo(input: VerificarCodigoInput) {
    const email = input.email.toLowerCase();
    const valido = await codigosVerificacaoRepository.verificar(email, input.codigo);
    if (valido) {
      await codigosVerificacaoRepository.remover(email);
    }
    return { valido };
  },

  async registrar(input: RegistroInput) {
    const existente = await usuariosRepository.buscarPorEmail(input.email);
    if (existente) {
      throw new AppError(409, "e-mail já cadastrado");
    }

    const senhaHash = await hashSenha(input.senha);
    const usuario = await usuariosRepository.criar(input.nome, input.email, senhaHash, input.tipo);

    if (usuario.tipo === "aluno") {
      await usuariosRepository.reconciliarConvites(usuario.email, usuario.id);
    }

    const token = signToken({ sub: usuario.id, tipo: usuario.tipo });
    return { token, usuario: paraUsuarioPublico(usuario) };
  },

  async login(input: LoginInput) {
    const usuario = await usuariosRepository.buscarPorEmail(input.email);
    if (!usuario) {
      throw new AppError(401, "credenciais inválidas");
    }

    const senhaValida = await compararSenha(input.senha, usuario.senha_hash);
    if (!senhaValida) {
      throw new AppError(401, "credenciais inválidas");
    }

    if (usuario.tipo === "aluno") {
      await usuariosRepository.reconciliarConvites(usuario.email, usuario.id);
    }

    const token = signToken({ sub: usuario.id, tipo: usuario.tipo });
    return { token, usuario: paraUsuarioPublico(usuario) };
  },

  async me(usuarioId: string) {
    const usuario = await usuariosRepository.buscarPorId(usuarioId);
    if (!usuario) {
      throw new AppError(404, "usuário não encontrado");
    }
    return paraUsuarioPublico(usuario);
  },
};
