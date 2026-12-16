# Relatório de `03-api-senha`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `6528d16fb9358c0a9a293a5ef47d870de84833f0`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-06 | Trocar a senha encerra as outras sessões | `apps/api/test/account-password.e2e-spec.ts`, "CA-06: answers 204, keeps the session of the request under a new cookie and ends the others" | atendido | `evidence/CA-06.md` |
| CA-07 | O email da senha alterada | `apps/api/test/account-password.e2e-spec.ts`, "CA-07: mails the account that its password was changed, the mail of the reset" | atendido | `evidence/CA-07.md` |
| CA-08 | A senha atual errada | `apps/api/test/account-password.e2e-spec.ts`, "CA-08: answers 422 invalid_password for a wrong current password, and changes nothing" | atendido | `evidence/CA-08.md` |
| CA-09 | O limite de tentativas de senha | `apps/api/test/account-password.e2e-spec.ts`, "CA-09: answers 429 with Retry-After to the 11th call of an account in a minute, whatever its IP" (app com o `ThrottlerGuard` de verdade) | atendido | `evidence/CA-09.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree da task, no commit `6528d16`, com o cache do Turborepo ignorado em lint, build e test e com as portas 3923 e 4923:

| Check | Resultado |
|---|---|
| `pnpm lint` | saída 0 (oxlint, tsc, dependency-cruiser e Prettier) |
| `pnpm build` | saída 0 |
| `pnpm test` | saída 0: 141 testes na API, 836 no web |
| `pnpm test:int` | saída 0: 91 testes |
| `pnpm test:e2e` | saída 0: 233 testes na API, 354 no web |
| `pnpm generate` | sem mudança no `openapi.json` nem no `schema.d.ts` |

Os quatro cenários também foram exercitados por fora do teste, contra a API do build com um PostgreSQL novo e o Mailpit (`evidence/support/exercise-real-api.sh`; execução 2 de cada `evidence/CA-NN.md`).

## Desvios do contrato ou do plano

- **Contrato:** nenhum desvio. O 422 da API real tem todos os campos do exemplo.
- **Plano:**
  - A senha é gravada por `UsersService.replacePasswordHash`, uma escrita condicional sobre o hash conferido, e não por `setPasswordHash`. Duas trocas simultâneas não passam as duas, e o `int-spec` cobre isso.
  - O aviso "senha alterada" sai antes da rotação da sessão, e não depois do `revokeAll`.
  - O `AccountModule` importa só o `AuthModule`.
  - O `newPasswordSchema` mudou para `auth.mapper.ts`.

## Observações de convenção

- **O `newPasswordSchema` está no `auth.mapper.ts`.** É um arquivo público, mas a convenção põe no mapper o schema da resposta, e este é de entrada. Não reprova. Na `integrate`, vale avaliar onde ele deve morar.
- **O `InvalidPasswordError` está em `auth/auth.errors.ts`, como o plano decidiu.** Lá a `05-api-exclusao` o reaproveita sem depender de `account`.

## Pendências

Ficam para a fase `integrate`, como o plano previu:

- o `invalid_password` no Catálogo;
- o limite de 10 por minuto por usuário em `docs/api/reference/pipeline-http.md`, Limites;
- a troca de senha em `docs/api/reference/autenticacao.md`;
- o documento da feature `account` em `docs/api/reference/`;
- a entrada no `docs/CHANGELOG.md`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, sem correção: a rodada 01 aceitou o commit `6528d16` (`reviews/round-01.md`).
