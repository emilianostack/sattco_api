-- ============================================================
-- PERGUNTAS: tipos reais usados pelo app (escala, multipla_escolha,
-- sim_nao, verdadeiro_falso, texto) + campos de configuração por tipo
-- ============================================================
ALTER TABLE perguntas ADD COLUMN opcoes JSONB;
ALTER TABLE perguntas ADD COLUMN opcao_correta INT;
ALTER TABLE perguntas ADD COLUMN resposta_correta TEXT;


-- ============================================================
-- FORMULARIO_PERGUNTAS: snapshot congelado no momento em que a
-- pergunta é associada ao formulário. Editar a pergunta original
-- depois NÃO deve alterar formulários já montados.
-- ============================================================
ALTER TABLE formulario_perguntas ADD COLUMN titulo_snapshot TEXT NOT NULL DEFAULT '';
ALTER TABLE formulario_perguntas ADD COLUMN tipo_snapshot TEXT NOT NULL DEFAULT '';
ALTER TABLE formulario_perguntas ADD COLUMN opcoes_snapshot JSONB;
ALTER TABLE formulario_perguntas ADD COLUMN opcao_correta_snapshot INT;
ALTER TABLE formulario_perguntas ADD COLUMN resposta_correta_snapshot TEXT;
