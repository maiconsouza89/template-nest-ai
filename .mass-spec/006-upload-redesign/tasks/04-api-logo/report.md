# Relatório de `04-api-logo`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `bbdeea5f0cc050f23f25f6c2fd8c6aa485f95573`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-12 | Limite de envios | `apps/api/test/organizations-logo.e2e-spec.ts` › "CA-12: the 11th upload of an account in a minute, the photo and the logo together, answers 429 with Retry-After" | atendido | `evidence/CA-12.md` |
| CA-19 | Enviar o logo como admin | `apps/api/test/organizations-logo.e2e-spec.ts` › "CA-19: an admin sends a logo, …" | atendido | `evidence/CA-19.md` |
| CA-20 | Logo largo cabe inteiro, com fundo transparente | `apps/api/test/organizations-logo.e2e-spec.ts` › "CA-20: a wide logo fits whole in 256×256, on a transparent background" | atendido | `evidence/CA-20.md` |
| CA-21 | Member não envia nem remove o logo | `apps/api/test/organizations-logo.e2e-spec.ts` › "CA-21: a member neither sends nor removes the logo: …" | atendido | `evidence/CA-21.md` |
| CA-22 | Quem não é membro recebe 404 | `apps/api/test/organizations-logo.e2e-spec.ts` › "CA-22: someone who is not a member gets 404 organization_not_found, …" | atendido | `evidence/CA-22.md` |
| CA-23 | Remover o logo | `apps/api/test/organizations-logo.e2e-spec.ts` › "CA-23: DELETE answers 204, takes the logo away and deletes its file; …" | atendido | `evidence/CA-23.md` |
| CA-25 | O logo aparece em toda organização | `apps/api/test/organizations-logo.e2e-spec.ts` › "CA-25: a member sees the same logoUrl in the list and in the organization" | atendido | `evidence/CA-25.md` |
| CA-26 | Excluir a conta apaga a foto | `apps/api/test/account-deletion.e2e-spec.ts` › "CA-26: deleting the account deletes the file of its photo and the one of the logo …"; `apps/api/src/account/account.service.spec.ts` › "CA-26: deletes the file of the photo of the row deleted …" | atendido | `evidence/CA-26.md` |
| CA-27 | Excluir a organização apaga o logo | `apps/api/test/organizations-logo.e2e-spec.ts` › "CA-27: deleting the organization deletes the file of its logo" | atendido | `evidence/CA-27.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `bbdeea5`, todos com saída 0:

- `pnpm generate`: nenhuma mudança em `apps/api/openapi.json` nem no `schema.d.ts` do web.
- `pnpm lint`: oxlint, tsc, dependency-cruiser e Prettier; repetido sem cache (`turbo run lint check-types lint:arch --force` e `prettier --check .`).
- `pnpm build --force`: API e web.
- `pnpm test --force`: API 223 testes, web 959.
- `pnpm test:int`: API 107 testes.
- `pnpm test:e2e`: API 309 testes (12 arquivos), web Playwright 425.
- Cada cenário rodado também isolado (`vitest -t CA-NN`) e ao vivo, contra a API compilada na porta 4100, com banco descartável e o bucket do Compose (`evidence/live/`).

## Desvios do contrato ou do plano

Nenhum. O `openapi.json` declara no `PUT .../logo` só 200, 503 e `default` (os demais erros caem no `default`), igual ao `PUT /users/me/photo`.

## Observações de convenção

- `setLogo` e `removeLogo` conferem a participação antes da transação e de novo com a linha travada; no `DELETE`, sem bucket antes da escrita, a primeira consulta é redundante.
- `OrganizationsRepository.setLogoKey` trava a linha com `for('no key update')` mesmo depois de `lockedMembership`; inofensivo e documentado no método.

## Pendências

Nenhuma da task. Do ambiente: o `apps/api/.env` do checkout principal não tem as variáveis `S3_*`, e o banco local (`app`) ainda não tem a coluna `logo_key` (falta `pnpm db:migrate`); a API local não sobe sem os dois.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

1 rodada, sem correções: `reviews/round-01.md`.
