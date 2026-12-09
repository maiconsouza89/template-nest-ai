# Relatório de `07-sair`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `d196de05461a8f92575c737cccf818eb76cc0941`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-19 | Sair da organização | `apps/web/test/e2e/organization-leave.e2e-spec.ts` ("CA-19: leaves the organization"); unidade: `leave-organization.api.spec.ts`, `leave-organization.spec.tsx`, `list/left-notice.spec.ts`, `lib/navigation.spec.ts` | atendido | `evidence/CA-19-01.md`, `evidence/CA-19-02.md`, `evidence/CA-19-03.md`, `evidence/CA-19-04.md` |
| CA-20 | Recusar a saída do último proprietário | `apps/web/test/e2e/organization-leave.e2e-spec.ts` ("CA-20: the last owner cannot leave"); unidade: `leave-organization.api.spec.ts` (409 `last_owner`) | atendido | `evidence/CA-20-01.md`, `evidence/CA-20-02.md`, `evidence/CA-20-03.md`, `evidence/CA-20-04.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `d196de0`:

- `pnpm lint`: passa (também com `turbo run lint check-types lint:arch --force`).
- `pnpm build`: passa (também com `--force`).
- `pnpm test`: passa (web 43 arquivos e 272 testes, API 11 arquivos e 97 testes, também com `--force`).
- `pnpm test:int`: passa (9 arquivos). A primeira vez falhou por "Failed to connect to Reaper" do Testcontainers, um problema do ambiente; passou na segunda, sem mudar nada.
- `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e`: passa (API 164, web 150), com o build do web refeito antes com `--force` (Q-018).
- `pnpm generate`: não muda nada.

## Desvios do contrato ou do plano

- Sair de novo de uma organização da qual a conta já saiu (404 `organization_not_found`, por exemplo por outra aba) leva à lista com "Você saiu da <nome>", não à página da organização. O contrato não define o destino do 404; esse caminho não tem teste.

## Observações de convenção

- A API falsa não revoga os convites enviados por quem sai, e a API real revoga (`revokeInvitationsSentBy`). Nenhum cenário desta task depende disso.
- `leave-organization.tsx` lê os cursores da página por conta própria. O helper único fica para a 09 (Q-019).

## Pendências

- Documentação em `docs/web/` e a entrada do `docs/CHANGELOG.md`: na fase `integrate`, como o plano prevê.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada (01), aceita sem correção.
