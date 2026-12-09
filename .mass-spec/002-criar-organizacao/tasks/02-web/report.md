# Relatório de `02-web`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `34ea794e6a4e4418d1b5b4bfb3b7c789ca21e3fc`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-06 | Link para criar na lista vazia | `apps/web/test/e2e/organization-create.e2e-spec.ts` › `CA-06: links to the creation from the empty list`; `list/organization-list-view.spec.tsx` | atendido | `evidence/CA-06-01.md`, `evidence/CA-06-02.md`, `evidence/CA-06-03.md` |
| CA-07 | Criar uma organização pelo web | `apps/web/test/e2e/organization-create.e2e-spec.ts` › `CA-07: creates an organization`; `create/actions.spec.ts`, `create/create-organization.api.spec.ts`, `detail/organization-notice.spec.tsx` | atendido | `evidence/CA-07-01.md`, `evidence/CA-07-02.md`, `evidence/CA-07-03.md` |
| CA-08 | Nome em branco no web | `apps/web/test/e2e/organization-create.e2e-spec.ts` › `CA-08: refuses a name of spaces`; `create/actions.spec.ts`, `create/create-organization.api.spec.ts` | atendido | `evidence/CA-08-01.md`, `evidence/CA-08-02.md`, `evidence/CA-08-03.md` |
| CA-09 | Email não verificado no web | `apps/web/test/e2e/organization-create.e2e-spec.ts` › `CA-09: asks for a verified email`; `create/actions.spec.ts`, `create/create-organization.api.spec.ts`, `organization-problems.spec.ts` | atendido | `evidence/CA-09-01.md`, `evidence/CA-09-02.md`, `evidence/CA-09-03.md` |
| CA-10 | Limite de criações no web | `apps/web/test/e2e/organization-create.e2e-spec.ts` › `CA-10: tells the limit of creations`; `create/actions.spec.ts`, `create/create-organization.api.spec.ts` | atendido | `evidence/CA-10-01.md`, `evidence/CA-10-02.md`, `evidence/CA-10-03.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Da raiz, no commit `34ea794`, duas vezes: como estão e com `TURBO_FORCE=true` (sem cache do Turborepo). Todos passam nas duas.

- `pnpm lint`: passa (oxlint, tsc, dependency-cruiser, Prettier).
- `pnpm build`: passa; `/organizations/new` sai como `◐`.
- `pnpm test`: passa (API 97, web 326).
- `pnpm test:int`: passa (61).
- `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e`: passa (API 172, web 172).

## Desvios do contrato ou do plano

- Contrato: nenhum desvio (a unidade não tem contrato; a chamada segue o de `01-api`).
- Plano: o fluxo `create` não importa rótulo, limite e mensagens de `../rename/rename-form-state`, como o plano mandava, porque isso violaria a regra `flow-not-to-flow` de `apps/web/.dependency-cruiser.cjs`. As constantes foram para `src/features/organizations/organization-name.ts` (`NAME_FIELDS`, `NAME_LABELS`, `NAME_LIMITS`, `NAME_MESSAGES`), com os mesmos valores, e o rename passou a usá-las, sem mudar comportamento. A spec e o plano citam `RENAME_MESSAGES`/`RENAME_LIMITS` e merecem o ajuste.

## Observações de convenção

- `AbortSignal.timeout(5_000)` numa criação, que não é idempotente: se a API gravar depois do timeout, o usuário vê o erro genérico e pode criar de novo. Igual ao rename e ao plano.
- O nome do aviso vai na query (`?notice=organization-created&name=...`): um link forjado mostra "Organização <qualquer texto> criada", só como texto, numa organização de que o usuário é membro. Mesmo padrão dos outros avisos.
- O e2e de CA-06 monta o Dado pelo cadastro simples da API falsa, que não cria organização; o caminho real (cadastro pelo convite e saída) foi exercitado por fora (`evidence/CA-06-02.md`).
- O e2e de CA-10 não roda o axe com o alerta do 429; o CA-09 o roda com o alerta do formulário, no mesmo componente.

## Pendências

- Documentação para a fase `integrate`: `docs/web/reference/arquitetura.md` (tabela de caminhos com aviso: `organizationCreatedPath()`), `docs/web/reference/organizacoes.md` (página `/organizations/new`, link da lista, aviso novo, `organization-name.ts`) e a entrada em `docs/CHANGELOG.md`.
- Ajustar spec e plano para os nomes `NAME_*` em `organization-name.ts` (ver Desvios).

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 01 (`34ea794`): os cinco cenários atendidos, sem achados (`reviews/round-01.md`). Nenhuma correção.
