# Relatório de `03-renomear`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `a842cb6a235d91b32d98a71e3f7e6db85fc49ff2`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-09 | Renomear a organização | `apps/web/test/e2e/organization-rename.e2e-spec.ts`, "CA-09: renames the organization"; `rename-organization.api.spec.ts` (200) | atendido | `evidence/CA-09-01.md`, `evidence/CA-09-02.md` |
| CA-10 | Recusar nome vazio | `apps/web/test/e2e/organization-rename.e2e-spec.ts`, "CA-10: refuses an empty name" e "a name of spaces is refused by the server"; `rename-organization.api.spec.ts` (400) | atendido | `evidence/CA-10-01.md`, `evidence/CA-10-02.md` |
| CA-27 | Exigir email verificado | `apps/web/test/e2e/organization-rename.e2e-spec.ts`, "CA-27: asks for a verified email"; `rename-organization.api.spec.ts` (403 `email_unverified`); `organization-problems.spec.ts` (`unverified: true`) | atendido | `evidence/CA-27-01.md`, `evidence/CA-27-02.md`, `evidence/CA-27-03.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `a842cb6`:

| Check | Resultado |
|---|---|
| `pnpm lint` | saída 0 (oxlint, eslint, tsc, dependency-cruiser e Prettier sem erro) |
| `pnpm build` | saída 0 |
| `pnpm test` | saída 0: web 32 arquivos, 204 testes; API 11 arquivos, 97 testes |
| `pnpm test:int` | saída 0: 9 arquivos |
| `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` | saída 0: API 164 testes; web 135 testes |
| `pnpm generate` (Limites) | saída 0, sem diff |

## Desvios do contrato ou do plano

Nenhum do contrato. Do plano, relatados pelo implementador e aceitos: `refusedState(problem, values, messages?, fields?)` chama `refusedMessages` por dentro, em vez de receber as mensagens já prontas; `OrganizationActionError`, em `organization-action-error.tsx` na raiz da feature, monta o título, o erro e o link "Ir para a conta" para o `FormAlert`; a seção tem o título "Nome da organização"; `field` passou a ser exportado de `test/e2e/support.ts`; a regra do nome da organização na API falsa virou `isOrganizationName`, dividida com o cadastro.

## Observações de convenção

- `renameOrganizationAction` só chama `refresh()` no sucesso: depois de um 403 `forbidden`, a página não recarrega antes do alerta, como pede a decisão transversal "Depois de um erro de estado". Não é cenário desta task (CA-28 é da `09-acoes-por-papel`).
- A Server Action confere o nome vazio à mão (`name.trim() === ''`), sem Zod; o plano previa isso e a regra (só a forma no web) é a mesma.
- `OrganizationActionError` não tem teste de unidade; o link dele está coberto pelo e2e de CA-27.

## Pendências

- `09-acoes-por-papel`: recarregar a página depois do `forbidden` também na renomeação.
- Fase `integrate`: a rota `PATCH /api/v1/organizations/:organizationId` na tabela da API falsa de `docs/web/reference/testes.md`, e `OrganizationActionState` / `organization-problems.ts` na referência do web.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, aceita sem correção.
