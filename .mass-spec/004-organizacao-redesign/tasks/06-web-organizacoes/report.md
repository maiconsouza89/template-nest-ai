# Relatório de `06-web-organizacoes`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `4301a5bb46822a2bc90ee218285cc59f4a84d15a`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-30 | A lista de organizações | `apps/web/test/e2e/organizations-list.e2e-spec.ts`, "CA-30: the table shows the role, the members and the active organization"; unitário `organization-table.spec.tsx` | atendido | `evidence/CA-30.md` |
| CA-31 | Sem nenhuma organização | `apps/web/test/e2e/organizations-list.e2e-spec.ts`, "CA-31: without any organization, invites to create one"; `organization-create.e2e-spec.ts`, "CA-06"; unitário `organization-list-view.spec.tsx` | atendido | `evidence/CA-31.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador, da raiz da worktree, com `E2E_WEB_PORT=3916` e `E2E_FAKE_API_PORT=4916`:

- `pnpm lint`: saída 0.
- `pnpm build`: saída 0.
- `pnpm test`: saída 0.
- `pnpm test:int`: saída 0.
- `pnpm test:e2e`: saída 0 (API: 222 testes; web: 304).

## Desvios do contrato ou do plano

Nenhum do contrato. Em relação ao plano:

- há dois arquivos a mais em `list/`: `organization-name.tsx` e `organization-list-items.spec.tsx`;
- o e2e de falha de carga passou a usar a API fora do ar no lugar de um `?cursor=` inválido, porque a página não lê mais o cursor.

## Observações de convenção

- `active-organization-changes.e2e-spec.ts` foi tocado fora da lista de e2e da task no `breakdown.md`. A mudança é só o seletor do botão "Criar", forçada pela spec.
- O título do Empty aparece menor que no frame `385:4709`.
- O breadcrumb do shell diz "Organização" e o frame, "Organizações". O breadcrumb não é desta task.
- Detalhes em `reviews/round-01.md`.

## Pendências

Nenhuma da task. Os frames de celular, carregando, erro, aviso e criação não foram comparados com o Figma na verificação; esses estados estão cobertos pelos e2e.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, aceita sem correções.
