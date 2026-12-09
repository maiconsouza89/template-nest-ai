# Relatório da spec `002-criar-organizacao`

<!-- Rígido: a matriz (uma linha por cenário, com o ID) e os títulos "## O que revisar" e "## Lições". Gerado por `report`; quem preenche é o verificador, com os cenários rodados de novo na integração. -->

## Cenários

| Cenário | Título | Task | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|---|
| CA-01 | Criar uma organização pela API | `01-api` | `apps/api/test/organizations.e2e-spec.ts` › CA-01; `organizations.service.int-spec.ts` › create | Atendido: 201 `Globex`/`owner`, listada; por fora, na API compilada; `pnpm generate` sem diferença | `evidence/CA-01-01.md`, `evidence/CA-01-02.md`, `evidence/CA-01-03.md`, `evidence/CA-01-04.md` |
| CA-02 | Quem saiu da única organização cria outra | `01-api` | `apps/api/test/organizations.e2e-spec.ts` › CA-02 | Atendido: convite, saída, lista vazia, 201 `owner`, lista só com a Initech; por fora, igual | `evidence/CA-02-01.md`, `evidence/CA-02-02.md` |
| CA-03 | Recusar nome inválido | `01-api` | `apps/api/test/organizations.e2e-spec.ts` › CA-03 | Atendido: 400 `validation_error` em `name`, contagem do banco igual | `evidence/CA-03-01.md`, `evidence/CA-03-02.md` |
| CA-04 | Exigir email verificado | `01-api` | `apps/api/test/organizations.e2e-spec.ts` › CA-04 | Atendido: 403 `email_unverified`, contagem do banco igual | `evidence/CA-04-01.md`, `evidence/CA-04-02.md` |
| CA-05 | Limite de criações | `01-api` | `apps/api/test/http-pipeline.e2e-spec.ts` › CA-05 e a tabela de limites | Atendido: a 11ª recebe 429 `too_many_requests`, `Retry-After: 600`; outra conta ainda cria | `evidence/CA-05-01.md`, `evidence/CA-05-02.md` |
| CA-06 | Link para criar na lista vazia | `02-web` | `apps/web/test/e2e/organization-create.e2e-spec.ts` › CA-06; `organization-list-view.spec.tsx` | Atendido: texto da lista vazia e link para `/organizations/new`; por fora, com conta real sem organização | `evidence/CA-06-01.md`, `evidence/CA-06-02.md` |
| CA-07 | Criar uma organização pelo web | `02-web` | `organization-create.e2e-spec.ts` › CA-07 (com axe); `create/actions.spec.ts`; `organization-notice.spec.tsx` | Atendido: `/organizations/<id>` com "Organização Globex criada". `CA-07-02` falhou pelo limite de login gasto pelos scripts do verificador; `CA-07-03` passou | `evidence/CA-07-01.md`, `evidence/CA-07-02.md`, `evidence/CA-07-03.md` |
| CA-08 | Nome em branco no web | `02-web` | `organization-create.e2e-spec.ts` › CA-08 (com axe); `create/actions.spec.ts` | Atendido: erro no campo Nome, com e sem JavaScript, URL igual, nada gravado. `CA-08-02` falhou pelo limite de login gasto pelos scripts do verificador; `CA-08-03` passou | `evidence/CA-08-01.md`, `evidence/CA-08-02.md`, `evidence/CA-08-03.md` |
| CA-09 | Email não verificado no web | `02-web` | `organization-create.e2e-spec.ts` › CA-09 (com axe); `create/actions.spec.ts` | Atendido: alerta com o link "Ir para a conta" (`/account`), URL igual | `evidence/CA-09-01.md`, `evidence/CA-09-02.md` |
| CA-10 | Limite de criações no web | `02-web` | `organization-create.e2e-spec.ts` › CA-10; `create/actions.spec.ts` | Atendido: texto comum do 429; por fora, com o 429 real da API, a Globex não é criada | `evidence/CA-10-01.md`, `evidence/CA-10-02.md` |

## O que revisar

<!-- Caminhos críticos tocados (auth, dados, segurança), com o arquivo, para o usuário revisar o diff onde importa. -->

Caminhos críticos tocados:

- **Dados (transação)**: `apps/api/src/organizations/organizations.service.ts`. O `create` novo grava a organização e o vínculo `owner` num `@Transactional()`, e o `createWithOwner` do cadastro passou a chamá-lo, na transação já aberta. Confira que o cadastro continua tudo ou nada (`organizations.service.int-spec.ts` cobre os dois).
- **Autorização e limite**: `apps/api/src/organizations/organizations.controller.ts`, `@Post()` com `@Authenticate({ verifiedEmail: true })` e `@Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })`. É a única rota de organizações sem `@Can`/policy por habilidade: só exige o email verificado. Confira também que `@Post()` não captura `invitations/accept` nem `invitations/preview`.
- **Schema compartilhado**: `apps/api/src/organizations/organizations.schemas.ts`. `organizationNameSchema` passou a valer para a criação e para o rename (as regras não mudaram).
- **Web, sessão e chamada à API**: `apps/web/src/features/organizations/create/actions.ts` (401, com `endRefusedSession`; sem cliente, vai ao login) e `create-organization.api.ts` (`server-only`, `AbortSignal.timeout(5_000)` num POST não idempotente: veja as observações da rodada).
- **Texto vindo da URL**: `apps/web/src/lib/navigation.ts` e `detail/organization-notice.tsx`. O nome da organização criada vai na query do aviso e é mostrado só como texto.
- **Refatoração fora do previsto**: `apps/web/src/features/organizations/organization-name.ts`. As constantes `RENAME_*` viraram `NAME_*`, na raiz da feature, por causa da regra `flow-not-to-flow`; o rename passou a importá-las. A spec ainda cita `RENAME_MESSAGES` e `RENAME_LIMITS`.

Decisões do orquestrador:

Nenhuma decisão do orquestrador.

Desvios aceitos:

Nenhum desvio aceito.

## Lições

<!-- O que gerou bloqueio, rodada extra ou mudança de cenário, e o que fazer diferente. Marque as que valem para o repositório inteiro: sobem ao context.md no gate final. -->

_Nenhum bloqueio, rodada extra ou mudança de cenário no log._

- O limite de login da API (10 por minuto por IP) derruba scripts de evidência que fazem vários logins seguidos contra a API real, como os cinco cenários do web rodados em sequência. Espace os cenários, ou reaproveite a sessão entre eles. Vale para o repositório inteiro.
- As decisões transversais da spec citavam constantes de um fluxo (`RENAME_*`) para outro fluxo usar, o que a regra `flow-not-to-flow` do web proíbe. Ao planejar no web, quando dois fluxos compartilham algo, a spec já deve mandar pôr isso na raiz da feature. Vale para o repositório inteiro.
- Para subir a API compilada fora do `pnpm`, use `node --env-file=.env dist/main`. Carregar o `apps/api/.env` com `source` quebra, porque o `MAIL_FROM` tem `<...>` sem aspas.
