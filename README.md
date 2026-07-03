# SATCCO API

API própria em Node.js + TypeScript + Express + PostgreSQL para o SATCCO, com autenticação JWT
feita à mão (sem Supabase). É o backend consumido pelo app Flutter [`satcco_app`](../satcco_app),
substituindo o Firebase (Auth + Firestore) usado originalmente.

## Stack

- Node.js 20 + TypeScript + Express
- PostgreSQL 16 (puro, via `pg`)
- JWT (`jsonwebtoken`) + `bcrypt`
- Zod + `@asteasolutions/zod-to-openapi` (validação e OpenAPI a partir do mesmo schema)
- `swagger-ui-express` (`/docs`)
- Jest + Supertest + Testcontainers
- Docker + Docker Compose

## Subindo o ambiente

```bash
cp .env.example .env
# edite POSTGRES_PASSWORD e JWT_SECRET em .env
docker compose up -d
```

Isso sobe três serviços:

- `db` — Postgres 16, aplica automaticamente `db/migrations/*.sql` na primeira subida (volume vazio)
- `api` — API Node.js em `http://localhost:3000`
- `adminer` — UI de administração do Postgres em `http://localhost:8080`

Depois de subir:

- Documentação interativa: `http://localhost:3000/docs`
- Documento OpenAPI bruto: `http://localhost:3000/openapi.json`
- Health check: `http://localhost:3000/health`

### Reaplicando migrações em um banco já existente

`db/migrations` só roda automaticamente na primeira subida do volume `db_data`. Para bancos já
existentes, aplique manualmente os arquivos `NNN_*.sql` novos com `psql` (ou adote uma ferramenta
de migração como `node-pg-migrate`).

## Passo a passo: testando a API na prática

Com `docker compose up -d` rodando (ver seção acima), dois jeitos de testar:

- **Swagger UI** (`http://localhost:3000/docs`): clique em `POST /auth/registro` → "Try it out",
  preencha o corpo e execute. Copie o `token` da resposta, clique no botão **Authorize** (canto
  superior direito) e cole `Bearer <token>` — as próximas chamadas já saem autenticadas.
- **curl**, seguindo o roteiro abaixo (fluxo completo: professor monta uma avaliação, aluno
  responde, professor vê o resultado).

> O fluxo real do app Flutter chama `POST /auth/solicitar-codigo` → `POST /auth/verificar-codigo`
> antes do registro (envia um código de 6 dígitos por e-mail via SMTP). O backend **não** exige
> isso para aceitar o registro — para testar localmente sem configurar `SMTP_EMAIL`/`SMTP_PASSWORD`,
> pule direto para o passo 1.

**1. Registrar um professor e guardar o token**

```bash
curl -s -X POST http://localhost:3000/api/v1/auth/registro \
  -H "Content-Type: application/json" \
  -d '{"nome":"Prof Teste","email":"prof@teste.com","senha":"senha123","tipo":"professor"}'
```

```bash
TOKEN="cole_aqui_o_token_da_resposta"
```

**2. Criar uma turma**

```bash
curl -s -X POST http://localhost:3000/api/v1/turmas \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"nome":"Turma A"}'
```

Guarde o `id` da turma retornado (`TURMA_ID`).

**3. Criar perguntas** (tipos válidos: `escala`, `multipla_escolha`, `sim_nao`,
`verdadeiro_falso`, `texto`)

```bash
curl -s -X POST http://localhost:3000/api/v1/perguntas \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"titulo":"Clareza da explicação","tipo":"escala"}'
```

Guarde o `id` de cada pergunta criada (`PERGUNTA_ID`).

**4. Criar um formulário e associar as perguntas (com peso e ordem)**

```bash
curl -s -X POST http://localhost:3000/api/v1/formularios \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"titulo":"Avaliação Bimestral"}'
# guarde o "id" retornado como FORMULARIO_ID

curl -s -X PUT http://localhost:3000/api/v1/formularios/$FORMULARIO_ID/perguntas \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"perguntas":[{"pergunta_id":"'"$PERGUNTA_ID"'","peso":1,"ordem":0}]}'
```

**5. Atribuir o formulário à turma e convidar um aluno**

```bash
curl -s -X POST http://localhost:3000/api/v1/turmas/$TURMA_ID/formularios \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"formularioId":"'"$FORMULARIO_ID"'"}'

curl -s -X POST http://localhost:3000/api/v1/turmas/$TURMA_ID/alunos \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"email":"aluno@teste.com"}'
```

**6. Abrir uma sessão de QR code para o formulário**

```bash
curl -s -X POST http://localhost:3000/api/v1/sessoes-qrcode \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"formularioId":"'"$FORMULARIO_ID"'"}'
# guarde o "token" retornado como SESSAO_TOKEN — é o que vira o conteúdo do QR
```

**7. Responder o formulário** (anônimo via `sessaoToken`, sem precisar de login — é assim que o
app funciona quando o aluno escaneia o QR)

```bash
curl -s -X POST http://localhost:3000/api/v1/respostas \
  -H "Content-Type: application/json" \
  -d '{"sessaoToken":"'"$SESSAO_TOKEN"'","alunoNome":"Aluno Teste","respostas":[{"perguntaId":"'"$PERGUNTA_ID"'","valor":"5"}]}'
```

**8. Conferir o resultado como professor**

```bash
curl -s http://localhost:3000/api/v1/formularios/$FORMULARIO_ID/respostas \
  -H "Authorization: Bearer $TOKEN"
```

A nota já vem calculada pelo servidor (`utils/calcularNota.ts`) — não precisa recalcular no
cliente.

## Desenvolvimento local (sem Docker na API)

```bash
npm install
cp .env.example .env  # aponte DATABASE_URL para um Postgres local ou o do docker compose
npm run dev
```

## Testes

```bash
npm run test:unit          # funções puras, sem Docker
npm run test:integration   # sobe Postgres real via Testcontainers (requer Docker)
npm test                   # roda tudo
```

Os testes de integração usam `@testcontainers/postgresql` para subir um Postgres isolado por
arquivo de teste, aplicam `db/migrations/001_init.sql` e testam os endpoints fim a fim com
Supertest — sem mockar o banco.

## Autenticação

Todas as rotas exigem `Authorization: Bearer <jwt>`, exceto:

- `POST /api/v1/auth/solicitar-codigo`
- `POST /api/v1/auth/verificar-codigo`
- `POST /api/v1/auth/registro`
- `POST /api/v1/auth/login`
- `GET /api/v1/sessoes-qrcode/:token` (consulta pública ao ler o QR)
- `POST /api/v1/respostas` (aceita token opcional: aluno autenticado ou submissão anônima via
  `sessaoToken` + `alunoNome`)

Autorização por tipo de usuário (`professor`/`aluno`) e por posse do recurso (`professor_id`,
`aluno_id`) é feita em camada de aplicação (middlewares + serviços), não via RLS do Postgres —
a API é a única porta de entrada ao banco.

## Endpoints

Prefixo base: `/api/v1`.

| Método | Rota | Quem pode | Descrição |
|---|---|---|---|
| POST | `/auth/solicitar-codigo` | público | Gera e envia por e-mail um código de 6 dígitos para confirmar o cadastro |
| POST | `/auth/verificar-codigo` | público | Verifica o código de 6 dígitos |
| POST | `/auth/registro` | público | Cria usuário (`professor` ou `aluno`), retorna JWT |
| POST | `/auth/login` | público | Autentica por email+senha, retorna JWT |
| GET | `/auth/me` | autenticado | Retorna o usuário do token |
| GET | `/usuarios/buscar?email=` | autenticado | Busca usuário por e-mail (fluxo de convite) |
| GET | `/turmas` | professor | Lista turmas do professor logado |
| POST | `/turmas` | professor | Cria turma |
| GET | `/turmas/convidado` | professor | Lista turmas onde o professor logado foi convidado |
| GET | `/turmas/:id` | professor dono | Detalhe da turma |
| PATCH | `/turmas/:id` | professor dono | Atualiza nome |
| DELETE | `/turmas/:id` | professor dono | Remove turma |
| GET | `/turmas/:id/alunos` | professor dono | Lista alunos (matriculados e convites pendentes) |
| POST | `/turmas/:id/alunos` | professor dono | Convida aluno por email |
| PATCH | `/turmas/:id/alunos/:turmaAlunoId` | professor dono | Ativa/desativa aluno na turma |
| DELETE | `/turmas/:id/alunos/:turmaAlunoId` | professor dono | Remove aluno (ou convite pendente) da turma |
| GET | `/turmas/:id/professores-convidados` | professor dono | Lista professores convidados |
| POST | `/turmas/:id/professores-convidados` | professor dono | Convida outro professor |
| DELETE | `/turmas/:id/professores-convidados/:professorId` | professor dono | Remove professor convidado |
| GET | `/turmas/:id/formularios` | professor dono | Lista formulários atribuídos à turma |
| POST | `/turmas/:id/formularios` | professor dono | Atribui formulário à turma |
| DELETE | `/turmas/:id/formularios/:formularioId` | professor dono | Remove atribuição de formulário |
| GET | `/perguntas` | professor | Lista banco de perguntas do professor |
| POST | `/perguntas` | professor | Cria pergunta |
| PATCH | `/perguntas/:id` | professor dono | Atualiza pergunta |
| DELETE | `/perguntas/:id` | professor dono | Remove pergunta (falha se em uso) |
| GET | `/formularios` | professor | Lista formulários do professor |
| POST | `/formularios` | professor | Cria formulário |
| GET | `/formularios/:id/responder` | qualquer autenticado com acesso | Detalhe com perguntas para quem vai responder: aluno matriculado, professor convidado ou o dono |
| GET | `/formularios/:id` | professor dono | Detalhe com perguntas associadas |
| PATCH | `/formularios/:id` | professor dono | Renomeia o formulário |
| PUT | `/formularios/:id/perguntas` | professor dono | Substitui o conjunto de perguntas (congela snapshot) |
| GET | `/formularios/:id/respostas` | professor dono | Histórico de respostas |
| DELETE | `/formularios/:id` | professor dono | Remove formulário (falha se já tem respostas) |
| POST | `/sessoes-qrcode` | professor dono do formulário | Abre sessão, gera token para o QR |
| GET | `/sessoes-qrcode/:token` | público | Consulta formulário + perguntas pela sessão ativa |
| POST | `/sessoes-qrcode/:id/encerrar` | professor dono | Encerra sessão |
| POST | `/respostas` | aluno autenticado ou anônimo via sessão | Submete respostas de um formulário; nota é calculada no servidor |
| GET | `/respostas/me?formularioId=` | autenticado | Resposta do usuário logado para um formulário (404 se não respondeu) |
| GET | `/respostas/minhas` | autenticado | Todas as respostas do usuário logado |
| GET | `/respostas/:id` | professor dono ou aluno dono | Detalhe de uma resposta, com itens |
| GET | `/alunos/me/turmas` | aluno | Turmas do aluno + formulários com status de resposta (endpoint agregado) |

## Variáveis de ambiente

Ver `.env.example`:

- `POSTGRES_PASSWORD` — senha do usuário `satcco` no Postgres (usada pelo `docker-compose.yml`)
- `DATABASE_URL` — connection string completa usada pela API
- `JWT_SECRET` — segredo usado para assinar os tokens (gere com `openssl rand -base64 32`)
- `PORT` — porta HTTP da API (padrão `3000`)
- `SMTP_EMAIL` / `SMTP_PASSWORD` — conta Gmail (com senha de app, requer verificação em duas
  etapas) usada para enviar e-mails de convite (aluno/professor) e o código de verificação de
  cadastro. Opcional em dev: sem elas, os envios apenas geram um aviso no log (`enviarEmail`) —
  exceto `solicitar-codigo`, que falha com 502 se o SMTP não estiver configurado, já que o
  cadastro depende do código chegar por e-mail.

## Estrutura do projeto

```
satcco_api/
├── docker-compose.yml
├── Dockerfile
├── db/migrations/          # schema versionado em SQL puro
├── src/
│   ├── index.ts            # bootstrap
│   ├── app.ts               # monta o Express app (rotas, /docs)
│   ├── config/env.ts        # variáveis de ambiente (zod, lazy)
│   ├── db/pool.ts           # pool `pg` (lazy)
│   ├── middlewares/         # authenticate, authorize, validate, errorHandler
│   ├── modules/              # auth, usuarios, turmas, perguntas, formularios, alunos,
│   │                         # sessoesQrcode, respostas — cada um com
│   │                         # routes/controller/service/repository/schemas
│   ├── openapi/              # registry + geração do documento OpenAPI 3.1
│   └── utils/                 # jwt, hash, mailer, calcularNota, AppError, asyncHandler
└── tests/
    ├── unit/
    └── integration/          # Testcontainers + Supertest
```

## Consumida pelo app Flutter

O app Flutter [`satcco_app`](../satcco_app) já roda 100% contra esta API (sem Firebase). Pontos
que existem especificamente para atender o app:

- **Snapshot de perguntas** (`formulario_perguntas.*_snapshot`): ao montar um formulário
  (`PUT /formularios/:id/perguntas`), o título/tipo/opções de cada pergunta são congelados
  naquele momento — editar a pergunta original depois não altera formulários já montados.
- **`GET /formularios/:id/responder`**: existe separado de `GET /formularios/:id` (que exige ser
  o professor dono) porque alunos e professores convidados também precisam ler o formulário para
  respondê-lo, sem ganhar acesso aos endpoints de gestão do professor dono.
- **`Cache-Control: no-store`** em todas as respostas (`app.ts`): evita que o `NSURLCache` do iOS
  sirva uma resposta em cache para um GET repetido logo após um POST/PATCH/DELETE do app.
- **Nota calculada no servidor** (`utils/calcularNota.ts`): o app não recalcula nota localmente
  (exceto no "Modo Teste", que nunca persiste), garantindo que o valor exibido bate com o
  histórico e o PDF de relatório.
