import { AppError } from "../../utils/AppError";
import { JwtPayload } from "../../utils/jwt";
import { calcularNota } from "../../utils/calcularNota";
import { formulariosRepository } from "../formularios/repository";
import { sessoesQrcodeRepository } from "../sessoesQrcode/repository";
import { usuariosRepository } from "../usuarios/repository";
import { SubmeterRespostaInput } from "./schemas";
import { respostasRepository } from "./repository";

export const respostasService = {
  async submeter(input: SubmeterRespostaInput, usuarioLogado: JwtPayload | undefined) {
    let sessaoId: string | null = null;
    let formularioId: string;

    if (input.sessaoToken) {
      const sessao = await sessoesQrcodeRepository.buscarPorToken(input.sessaoToken);
      if (!sessao || sessao.status !== "ativa") {
        throw new AppError(404, "sessão inválida ou encerrada");
      }
      sessaoId = sessao.id;
      formularioId = sessao.formulario_id;
    } else {
      // Submissão direta (sem QR) — usada por professores convidados respondendo
      // pela lista "Minhas Avaliações". Exige usuário autenticado.
      if (!usuarioLogado) {
        throw new AppError(401, "autenticação obrigatória para submissão sem sessão");
      }
      formularioId = input.formularioId!;
    }

    const formulario = await formulariosRepository.buscarPorId(formularioId);
    if (!formulario) throw new AppError(404, "formulário não encontrado");

    const perguntasDoFormulario = await formulariosRepository.listarPerguntas(formulario.id);
    const idsValidos = new Set(perguntasDoFormulario.map((p) => p.pergunta_id));
    for (const item of input.respostas) {
      if (!idsValidos.has(item.perguntaId)) {
        throw new AppError(400, `pergunta ${item.perguntaId} não pertence a este formulário`);
      }
    }

    let alunoId: string | null = null;
    let alunoNome: string;
    let alunoEmail: string | null = null;
    let isProfessor = false;

    if (usuarioLogado) {
      const usuario = await usuariosRepository.buscarPorId(usuarioLogado.sub);
      if (!usuario) throw new AppError(404, "usuário não encontrado");
      alunoId = usuario.id;
      alunoNome = usuario.nome;
      alunoEmail = usuario.email;
      isProfessor = usuario.tipo === "professor";
    } else {
      if (!input.alunoNome) {
        throw new AppError(400, "alunoNome é obrigatório para submissão anônima");
      }
      alunoNome = input.alunoNome;
      alunoEmail = input.alunoEmail ?? null;
    }

    const nota = calcularNota(perguntasDoFormulario, input.respostas);

    return respostasRepository.criar(
      sessaoId,
      formulario.id,
      alunoId,
      alunoNome,
      alunoEmail,
      isProfessor,
      input.respostas,
      nota,
    );
  },

  async detalhar(id: string, usuarioLogado: JwtPayload) {
    const resposta = await respostasRepository.buscarPorId(id);
    if (!resposta) throw new AppError(404, "resposta não encontrada");

    if (usuarioLogado.tipo === "professor") {
      const formulario = await formulariosRepository.buscarPorId(resposta.formulario_id);
      if (!formulario || formulario.professor_id !== usuarioLogado.sub) {
        throw new AppError(403, "acesso negado a esta resposta");
      }
    } else if (resposta.aluno_id !== usuarioLogado.sub) {
      throw new AppError(403, "acesso negado a esta resposta");
    }

    const itens = await respostasRepository.listarItens(id);
    return { ...resposta, itens };
  },

  async minhaPorFormulario(formularioId: string, usuarioId: string) {
    const resposta = await respostasRepository.buscarPorFormularioEAluno(formularioId, usuarioId);
    if (!resposta) throw new AppError(404, "resposta não encontrada");
    const itens = await respostasRepository.listarItens(resposta.id);
    return { ...resposta, itens };
  },

  async minhas(usuarioId: string) {
    return respostasRepository.listarPorAluno(usuarioId);
  },
};
