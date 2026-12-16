# Relatório de `09-web-convites`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `e56683a6b149ceebabced4ba053234671f6b9ee2`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-19 | Convidar pelo diálogo | `apps/web/test/e2e/organization-invitations.e2e-spec.ts` › "CA-19: invites from the dialog of the tab Members"; `invite/actions.spec.ts`, `organization-notice.spec.tsx`, `lib/navigation.spec.ts` | atendido | `evidence/CA-19.md` |
| CA-20 | O erro fica no diálogo | `organization-invitations.e2e-spec.ts` › "CA-20: the error stays in the dialog"; `invite/actions.spec.ts` e `invite/invite-answer.spec.ts` | atendido | `evidence/CA-20.md` |
| CA-23 | A tabela de convites e o reenvio | `organization-invitations.e2e-spec.ts` › "CA-23: the table of the invitations, and sending one again"; `invite/invitation-table.spec.tsx` e `invitation-cards.spec.tsx` (22/12/2026); `invite/actions.spec.ts` | atendido | `evidence/CA-23.md` |
| CA-24 | Cancelar um convite pelo diálogo | `organization-invitations.e2e-spec.ts` › "CA-24: cancels an invitation from the dialog"; `invite/actions.spec.ts` e `organization-invitations-view.spec.tsx` | atendido | `evidence/CA-24.md` |
| CA-35 | Acessibilidade da área da organização | `apps/web/test/e2e/organization-a11y.e2e-spec.ts` › "CA-35: the area of the organization has no violation", temas claro e escuro; e o describe "accessibility of the tab" de `organization-invitations.e2e-spec.ts` | atendido | `evidence/CA-35.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador no commit `e56683a`, da raiz, cada código de saída gravado à parte:

| Check | Resultado |
|---|---|
| `pnpm lint` (e sem cache: `turbo run lint check-types lint:arch --force` e `prettier --check .`) | 0 |
| `pnpm build` (depois de `rm -rf apps/web/.next` e `turbo run build --force`) | 0 |
| `pnpm test` (sem cache: `turbo run test --force`) | 0: api 135 testes, web 836 |
| `pnpm test:int` | 0: 88 testes |
| `pnpm test:e2e` | 0: api 222 testes; web 354 passaram, nenhum falhou nem foi pulado |

## Desvios do contrato ou do plano

Sem contrato. Do plano, um desvio que não muda comportamento: além do `DialogError`, o tipo e o estado inicial dos diálogos (`MemberActionState` e `INITIAL_MEMBER_ACTION_STATE`) também foram para `organization-dialog-error.tsx`, como `DialogActionState` e `INITIAL_DIALOG_STATE`. Com isso, `members/member-action-state.ts` saiu, e `members/actions.ts` e `members/actions.spec.ts` só trocaram os nomes. Nenhum dos três está em **Ações ⚠️ previstas**. O título do alerta de campos do diálogo é "Corrija os campos para convidar", o texto de hoje, como manda o plano; o frame `386:8420` diz "Corrija o campo para convidar".

## Observações de convenção

- `members/actions.ts`, `members/actions.spec.ts` e `members/member-action-state.ts` mudaram fora da lista de arquivos de **Ações ⚠️ previstas** (veja Desvios).
- O `organization-problems.ts` perdeu o campo `success`, que ninguém mais usa.
- O `invitation-list-items.tsx` usa `unstable_rethrow`, de `next/navigation` e ainda não usado no repositório, para separar o redirecionamento da ação de uma falha. O `MemberListItems` resolve o mesmo caso com `.catch(() => undefined)`.
- O commit `feat(web/organizations)` também leva arquivos do orquestrador em `.mass-spec/`.

## Pendências

Nenhuma.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada (01), aceita sem correção: `reviews/round-01.md`.
