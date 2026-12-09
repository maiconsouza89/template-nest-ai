# Relatório de `02-detalhe`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `d49815a0280d9e90397f304a27fde37b7819f02e`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-05 | Ver uma organização | `apps/web/test/e2e/organization-detail.e2e-spec.ts` › "CA-05: shows the organization and the role"; `find-organization.api.spec.ts` | atendido | `evidence/CA-05-01.md`, `evidence/CA-05-02.md`, `evidence/CA-05-03.md` |
| CA-06 | Organização não encontrada | `apps/web/test/e2e/organization-detail.e2e-spec.ts` › "CA-06: does not tell whether the organization exists" (axe incluso); `find-organization.api.spec.ts` (404, 400) | atendido | `evidence/CA-06-01.md`, `evidence/CA-06-02.md`, `evidence/CA-06-03.md` |
| CA-07 | Listar os membros | `apps/web/test/e2e/organization-detail.e2e-spec.ts` › "CA-07: lists the members" (axe incluso); `member-row.spec.tsx`, `organization-members-view.spec.tsx` | atendido | `evidence/CA-07-01.md`, `evidence/CA-07-02.md`, `evidence/CA-07-03.md` |
| CA-08 | Paginar os membros | `apps/web/test/e2e/organization-detail.e2e-spec.ts` › "CA-08: pages the members"; `list-members.api.spec.ts`, `organization-members-view.spec.tsx` | atendido | `evidence/CA-08-01.md`, `evidence/CA-08-02.md`, `evidence/CA-08-03.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador, da raiz da worktree, no commit `d49815a`:

| Check | Resultado |
|---|---|
| `pnpm lint` | 0. Também sem cache: `turbo run lint check-types lint:arch --force` e `prettier --check .`, ambos 0 |
| `pnpm build` | 0 |
| `pnpm test` | 0. Também sem cache: `pnpm --filter web test`, 178 testes passando |
| `pnpm test:int` | 0 (59 testes) |
| `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` | 0 (API 164 testes, web 125 testes) |
| `pnpm generate` | 0, sem nenhum arquivo mudado |

## Desvios do contrato ou do plano

- `OrganizationDetail` recebe `children` como função da organização, e as seções entram no `page.tsx` (Q-02-001, aceita).
- A página não chama `getCurrentUser()`: a checagem é a própria chamada, com `getAuthenticatedApi()` e o redirect no 401 (Q-02-002, aceita).
- No estado de erro (a API não responde), a página tem o `h1` "Organização".

## Observações de convenção

- `breakdown.json` entrou no commit reformatado pelo Prettier, sem mudar o conteúdo.
- `MemberRow` recebe `viewer` e não o usa ainda. O contrato pede o parâmetro para as tasks 04 e 06.
- O `fake-api.ts` desta task é a versão mínima; no merge, vale a de `01-lista`.

## Pendências

- Na fase `integrate`, a documentação e o changelog que o briefing adiou:
  - `docs/web/`: a página de detalhe, `organization-abilities.ts` e as rotas novas da API falsa (`POST /__organizations`, `GET /api/v1/organizations/:id/members`).
  - `docs/web/reference/testes.md`: os helpers `createOrganization` e `membersOf`, de `support.ts`.
  - A entrada em `docs/CHANGELOG.md`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 01 (`d49815a`): os quatro cenários atendidos, sem correção. Veredito em `reviews/round-01.md`.
