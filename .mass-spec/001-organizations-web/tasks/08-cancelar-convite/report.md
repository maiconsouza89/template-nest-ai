# Relatório de `08-cancelar-convite`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `6bb8481a505c231f9309b7ac77b2693d7e7bd8f8`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-26 | Cancelar um convite | `apps/web/test/e2e/organization-invitations.e2e-spec.ts` › `CA-26: cancels an invitation`; os testes vizinhos "going back keeps the invitation" e "tells the invitation was already cancelled"; `invite/cancel-invitation.api.spec.ts`; `detail/organization-notice.spec.tsx` | atendido | `evidence/CA-26-01.md`, `evidence/CA-26-02.md`, `evidence/CA-26-03.md`, `evidence/CA-26-04.md`, `evidence/CA-26-05.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados na worktree, no commit `6bb8481`:

- `pnpm lint`: ok.
- `pnpm build`: ok.
- `pnpm test`: ok (web 266, api 97).
- `pnpm test:int`: ok (59).
- `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e`: ok (api 164, web 150). Antes dele rodou `pnpm turbo run build --filter web --force`, por Q-018.
- `pnpm generate`: o `git status` fica limpo depois dele.

## Desvios do contrato ou do plano

Nenhum. Fora das áreas do `breakdown.json`, a unidade muda `navigation.ts`, `organization-notice.tsx`, `organization-problems.ts`, `page.tsx` e `organization-invitations-view.tsx`; todos estão previstos no plano e em Q-019. O `aria-label` "Convites" vai no `<ul>`, e o seletor `invitationRows` dos testes de `05-convidar` passa a contar só a lista. Os testes afirmam o mesmo que antes e passam.

## Observações de convenção

- O e2e exercita só a proprietária (ana). O caminho de `admin` fica coberto por `canManageInvitations` e pela API falsa, sem teste de tela próprio. O cenário não o pede.
- A leitura dos dois cursores se repete em `CancelInvitationAction`. O helper único fica para `09-acoes-por-papel` (Q-019, item 3).
- Documentação e `docs/CHANGELOG.md` ficam para a fase `integrate`, como define o `breakdown.md`.

## Pendências

Nenhuma desta unidade. Para o merge: `navigation.ts`, `organization-notice.tsx`, `page.tsx` e `fake-api.ts` também mudam em `06-papeis` e `07-sair`, e ficam as linhas de todas.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, sem correção.
