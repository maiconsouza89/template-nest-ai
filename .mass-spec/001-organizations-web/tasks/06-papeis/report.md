# Relatório de `06-papeis`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `b932135097b28b830f89d2e1339ae73a242e63b8`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-13 | Mudar o papel de um membro | `apps/web/test/e2e/organization-members.e2e-spec.ts` › "CA-13: changes the role of a member"; `change-role.api.spec.ts` (200); `organization-notice.spec.tsx` (role-changed) | atendido | `evidence/CA-13-01.md`, `evidence/CA-13-02.md`, `evidence/CA-13-03.md`, `evidence/CA-13-04.md`, `evidence/CA-13-05.md` |
| CA-14 | Deixar de ser proprietário com confirmação | `apps/web/test/e2e/organization-members.e2e-spec.ts` › "CA-14: stops being an owner after confirming"; `step-down.spec.ts` | atendido | `evidence/CA-14-01.md`, `evidence/CA-14-02.md`, `evidence/CA-14-03.md`, `evidence/CA-14-04.md`, `evidence/CA-14-05.md` |
| CA-15 | Recusar o rebaixamento do último proprietário | `apps/web/test/e2e/organization-members.e2e-spec.ts` › "CA-15: the last owner cannot step down"; `change-role.api.spec.ts` (409 `last_owner`) | atendido | `evidence/CA-15-01.md`, `evidence/CA-15-02.md`, `evidence/CA-15-03.md`, `evidence/CA-15-04.md`, `evidence/CA-15-05.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `b932135`:

| Check | Resultado |
|---|---|
| `pnpm lint` | passa (oxlint, tsc, regras de arquitetura, Prettier); refeito com `--force` em `lint check-types lint:arch`, passa |
| `pnpm build` | passa; refeito com `--force`, passa |
| `pnpm test` | passa; com `--force`: web 274, API 97 |
| `pnpm test:int` | passa |
| `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` | passa: API 164, web 151 (depois do build forçado) |
| `pnpm generate` | sem diferença nos arquivos (a API não muda) |

## Desvios do contrato ou do plano

Sem contrato. Do plano, dois acréscimos do implementador, dentro do fluxo: a regra de quando abrir a confirmação foi para `change-role/step-down.ts` (`stepDownRoleOf`), com teste unitário próprio, e `ORGANIZATION_ROLES` passou a ser exportada de `organization.ts` para o `select`. Documentação e changelog ficaram para a fase de integração, como manda o briefing de implementação.

## Observações de convenção

- `ChangeRoleAction` lê `/users/me` sem `await connection()` próprio (regra de `apps/web/AGENTS.md`); não reprova porque só renderiza dentro de `OrganizationMembers`, que já chamou `connection()` em `<Suspense>`, e lê cookies antes. Mesmo padrão de `RemoveMemberAction`.
- Com `?remove=<id>` aberto na linha de outro membro, a confirmação de remoção e o `select` de papel aparecem juntos.
- A API falsa não revoga os convites enviados pelo membro rebaixado, como a API real faz; nenhum cenário depende disso.

## Pendências

- Para `09-acoes-por-papel`: decidir se as ações de linha (`RemoveMemberAction`, `ChangeRoleAction`) chamam `connection()` por coerência com a regra escrita, e o layout da linha com duas ações abertas.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada (`reviews/round-01.md`), aceita sem correções. As evidências `-02` têm saída 1 por erro do script do verificador (módulo `playwright` não resolvido), não do código; o mesmo percurso foi refeito como `-03`, com saída 0.
