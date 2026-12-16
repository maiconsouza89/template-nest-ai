# Relatório de `07-web-membros`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `e6aeaa1cbb57915489f82de93a393e434a304e52`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-15 | A tabela de membros | `apps/web/test/e2e/organization-members.e2e-spec.ts` › "CA-15: the table of the members" | atendido | `evidence/CA-15.md` |
| CA-16 | Mudar o papel pelo diálogo | `apps/web/test/e2e/organization-members.e2e-spec.ts` › "CA-16: changes the role through the dialog" | atendido | `evidence/CA-16.md` |
| CA-17 | Remover pelo diálogo | `apps/web/test/e2e/organization-members.e2e-spec.ts` › "CA-17: removes through the dialog" | atendido | `evidence/CA-17.md` |
| CA-18 | O que um admin pode na tabela | `apps/web/test/e2e/organization-roles.e2e-spec.ts` › "CA-18: what an admin may in the table" | atendido | `evidence/CA-18.md` |
| CA-21 | Buscar membros na aba | `apps/web/test/e2e/organization-members.e2e-spec.ts` › "CA-21: searches the members of the tab" | atendido | `evidence/CA-21.md` |
| CA-22 | Carregar mais membros | `apps/web/test/e2e/organization-members.e2e-spec.ts` › "CA-22: "Carregar mais" adds the next members, without the cursor in the URL" | atendido | `evidence/CA-22.md` |
| CA-34 | Membros no celular | `apps/web/test/e2e/organization-members.e2e-spec.ts` › "CA-34: the members on a phone" | atendido | `evidence/CA-34.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador, da raiz da worktree, no commit `e6aeaa1`; todos saíram com 0:

- `pnpm lint`: oxlint, tsc, dependency-cruiser e prettier;
- `pnpm build`;
- `pnpm test`: web, 104 arquivos e 747 testes; API, 135 testes;
- `pnpm test:int`: API, 88 testes;
- `E2E_WEB_PORT=3917 E2E_FAKE_API_PORT=4917 pnpm test:e2e`: web, 316 testes (Playwright); API, 222 testes.

## Desvios do contrato ou do plano

Nenhum. O contrato foi cumprido: o `Person` está em `src/components/identity/`, o `MembersToolbar({ search, actions })` tem o lugar das ações para a `09-web-convites`, e os avisos `member-removed` e `role-changed` vão para a aba Membros. As ações ⚠️ do diff estão todas em **Ações ⚠️ previstas** do plano. A tela capturada fora dos testes bate com os frames `385:8531`, `385:10945` e `387:12365`.

## Observações de convenção

- Três arquivos do fluxo `members/` não aparecem na tabela do plano: `member-person.tsx`, `dialog-error.tsx` e `member-action-state.ts`. Ficam dentro do fluxo e não mudam o desenho.
- O teste "an admin invites only as a member" deixou de conferir que o admin não tem **Mudar papel**; o CA-18 confere isso agora, no menu.
- O antigo CA-14 conferia que o botão **Convidar** sumia depois de se rebaixar. O teste novo não confere, porque o botão só volta à aba Membros na `09-web-convites`.

## Pendências

- A `09-web-convites` preenche o `toolbarActions` do `OrganizationMembers` com o botão **Convidar** e tira o `organization-cursors.ts`, que o `invite/` ainda usa.
- A documentação (`docs/web/reference/organizacoes.md`, `componentes.md`) e o `CHANGELOG` ficam para a fase `integrate`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada (`reviews/round-01.md`): os sete cenários foram atendidos na primeira verificação, sem correção.
