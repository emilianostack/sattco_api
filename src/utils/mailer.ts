import nodemailer from "nodemailer";
import { env } from "../config/env";

let transporter: ReturnType<typeof nodemailer.createTransport> | null | undefined;

const getTransporter = () => {
  if (transporter !== undefined) return transporter;

  // Em teste, nunca envia e-mail de verdade — mesmo que SMTP_EMAIL/SMTP_PASSWORD
  // estejam definidas no ambiente (ex.: shell do dev, futuro secret de CI).
  // Testes que precisam simular um envio bem-sucedido usam jest.spyOn no módulo.
  transporter =
    env.NODE_ENV !== "test" && env.SMTP_EMAIL && env.SMTP_PASSWORD
      ? nodemailer.createTransport({
          service: "gmail",
          auth: { user: env.SMTP_EMAIL, pass: env.SMTP_PASSWORD },
        })
      : null;
  return transporter;
};

/// Envio "fire-and-forget": nunca lança — falha de SMTP não deve derrubar a
/// requisição HTTP que disparou o e-mail (ex.: convite de aluno/professor).
export const enviarEmail = async (opts: { to: string; subject: string; html: string }) => {
  const client = getTransporter();
  if (!client) {
    console.warn(`[mailer] SMTP não configurado, e-mail para ${opts.to} não enviado`);
    return;
  }
  try {
    await client.sendMail({ from: env.SMTP_EMAIL, to: opts.to, subject: opts.subject, html: opts.html });
  } catch (err) {
    console.error("[mailer] falha ao enviar e-mail", err);
  }
};

/// Variante síncrona (lança em caso de falha) para fluxos onde o usuário
/// precisa saber se o e-mail realmente foi enviado, ex.: código de
/// verificação de cadastro — sem o código, o usuário fica bloqueado.
export const enviarEmailOuFalhar = async (opts: { to: string; subject: string; html: string }) => {
  const client = getTransporter();
  if (!client) {
    throw new Error("SMTP não configurado");
  }
  await client.sendMail({ from: env.SMTP_EMAIL, to: opts.to, subject: opts.subject, html: opts.html });
};
