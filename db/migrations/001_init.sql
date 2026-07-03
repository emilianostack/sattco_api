-- ============================================================
-- EXTENSÕES
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";


-- ============================================================
-- USUARIOS
-- ============================================================
CREATE TABLE usuarios (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  nome        TEXT        NOT NULL,
  email       TEXT UNIQUE NOT NULL,
  senha_hash  TEXT        NOT NULL,
  tipo        TEXT        NOT NULL CHECK (tipo IN ('professor', 'aluno')),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_usuarios_email ON usuarios (email);


-- ============================================================
-- TURMAS
-- ============================================================
CREATE TABLE turmas (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  nome          TEXT        NOT NULL,
  professor_id  UUID        NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (professor_id, nome)
);

CREATE INDEX idx_turmas_professor ON turmas (professor_id);


-- Professores convidados para avaliar em turmas de outros professores
CREATE TABLE turma_professores_convidados (
  turma_id      UUID NOT NULL REFERENCES turmas(id)   ON DELETE CASCADE,
  professor_id  UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  PRIMARY KEY (turma_id, professor_id)
);


-- Alunos matriculados em uma turma
-- aluno_id é NULL enquanto o convite ainda não foi aceito (conta não criada)
CREATE TABLE turma_alunos (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  turma_id     UUID        NOT NULL REFERENCES turmas(id)  ON DELETE CASCADE,
  aluno_id     UUID        REFERENCES usuarios(id)          ON DELETE SET NULL,
  email        TEXT        NOT NULL,
  nome         TEXT,
  ativo        BOOLEAN     NOT NULL DEFAULT true,
  convidado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (turma_id, email)
);

CREATE INDEX idx_turma_alunos_aluno ON turma_alunos (aluno_id);


-- ============================================================
-- PERGUNTAS (banco de questões do professor)
-- tipos conhecidos: 'escala_5', 'escala_10', 'texto'
-- ============================================================
CREATE TABLE perguntas (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id UUID        NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  titulo       TEXT        NOT NULL,
  tipo         TEXT        NOT NULL,
  criado_em    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_perguntas_professor ON perguntas (professor_id);


-- ============================================================
-- FORMULARIOS
-- ============================================================
CREATE TABLE formularios (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo          TEXT        NOT NULL,
  professor_id    UUID        NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  total_perguntas INT         NOT NULL DEFAULT 0,
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (professor_id, titulo)
);

CREATE INDEX idx_formularios_professor ON formularios (professor_id);


-- Perguntas que compõem um formulário (com peso e ordem)
CREATE TABLE formulario_perguntas (
  id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  formulario_id UUID         NOT NULL REFERENCES formularios(id) ON DELETE CASCADE,
  pergunta_id   UUID         NOT NULL REFERENCES perguntas(id)   ON DELETE RESTRICT,
  peso          NUMERIC(5,2) NOT NULL DEFAULT 1.0,
  ordem         INT          NOT NULL,
  UNIQUE (formulario_id, pergunta_id),
  UNIQUE (formulario_id, ordem)
);


-- Formulários atribuídos a uma turma
CREATE TABLE turma_formularios (
  turma_id      UUID        NOT NULL REFERENCES turmas(id)      ON DELETE CASCADE,
  formulario_id UUID        NOT NULL REFERENCES formularios(id) ON DELETE CASCADE,
  atribuido_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (turma_id, formulario_id)
);


-- ============================================================
-- SESSOES QR CODE
-- ============================================================
CREATE TABLE sessoes_qrcode (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  formulario_id UUID        NOT NULL REFERENCES formularios(id) ON DELETE CASCADE,
  turma_id      UUID        REFERENCES turmas(id)               ON DELETE SET NULL,
  token         TEXT        UNIQUE NOT NULL,
  status        TEXT        NOT NULL DEFAULT 'ativa'
                            CHECK (status IN ('ativa', 'encerrada')),
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sessoes_formulario ON sessoes_qrcode (formulario_id);
CREATE INDEX idx_sessoes_token      ON sessoes_qrcode (token);


-- ============================================================
-- RESPOSTAS
-- Uma linha por submissão (aluno × formulário).
-- ============================================================
CREATE TABLE respostas (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  sessao_id     UUID        REFERENCES sessoes_qrcode(id) ON DELETE SET NULL,
  formulario_id UUID        NOT NULL REFERENCES formularios(id) ON DELETE CASCADE,
  aluno_id      UUID        REFERENCES usuarios(id)             ON DELETE SET NULL,
  aluno_nome    TEXT        NOT NULL,
  aluno_email   TEXT,
  nota          NUMERIC(5,2),
  is_professor  BOOLEAN     NOT NULL DEFAULT false,
  respondido_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (formulario_id, aluno_id)
);

CREATE INDEX idx_respostas_formulario ON respostas (formulario_id);
CREATE INDEX idx_respostas_aluno      ON respostas (aluno_id);


-- Valores individuais por pergunta dentro de uma resposta
CREATE TABLE resposta_itens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resposta_id UUID NOT NULL REFERENCES respostas(id) ON DELETE CASCADE,
  pergunta_id UUID NOT NULL REFERENCES perguntas(id) ON DELETE RESTRICT,
  valor       TEXT,
  UNIQUE (resposta_id, pergunta_id)
);

CREATE INDEX idx_resposta_itens_resposta ON resposta_itens (resposta_id);


-- ============================================================
-- CONVITES PENDENTES
-- ============================================================
CREATE TABLE convites (
  id        UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  email     TEXT        NOT NULL,
  turma_id  UUID        NOT NULL REFERENCES turmas(id) ON DELETE CASCADE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (email, turma_id)
);

CREATE INDEX idx_convites_email ON convites (email);


-- ============================================================
-- CODIGOS DE VERIFICACAO (cadastro / reset de senha, expiram em 10 min)
-- ============================================================
CREATE TABLE codigos_verificacao (
  email     TEXT        PRIMARY KEY,
  codigo    TEXT        NOT NULL,
  expira_em TIMESTAMPTZ NOT NULL
);


-- ============================================================
-- VIEW: média ponderada por resposta
-- ============================================================
CREATE VIEW vw_medias AS
SELECT
  r.id              AS resposta_id,
  r.formulario_id,
  r.aluno_id,
  r.aluno_nome,
  r.aluno_email,
  r.respondido_em,
  ROUND(
    SUM(ri.valor::numeric * fp.peso) / NULLIF(SUM(fp.peso), 0),
    2
  ) AS media_ponderada
FROM respostas r
JOIN resposta_itens ri        ON ri.resposta_id  = r.id
JOIN formulario_perguntas fp  ON fp.pergunta_id  = ri.pergunta_id
                             AND fp.formulario_id = r.formulario_id
GROUP BY r.id, r.formulario_id, r.aluno_id, r.aluno_nome, r.aluno_email, r.respondido_em;
