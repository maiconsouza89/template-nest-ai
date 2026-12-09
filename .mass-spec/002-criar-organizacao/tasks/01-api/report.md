# Relatório de `01-api`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `9898973753b44acc025ddd430d321c9692dac949`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-01 | Criar uma organização pela API | `apps/api/test/organizations.e2e-spec.ts` › `CA-01: answers 201 with the organization, its name trimmed, and the caller as its owner`; `organizations.service.int-spec.ts` › `create` | atendido | `evidence/CA-01-01.md`, `evidence/CA-01-02.md`, `evidence/CA-01-03.md`, `evidence/CA-01-04.md` |
| CA-02 | Quem saiu da única organização cria outra | `apps/api/test/organizations.e2e-spec.ts` › `CA-02: answers 201 to someone who left their only organization, now the owner of the new one` | atendido | `evidence/CA-02-01.md`, `evidence/CA-02-02.md` |
| CA-03 | Recusar nome inválido | `apps/api/test/organizations.e2e-spec.ts` › `CA-03: answers 400 for a blank name, and saves no organization` (e o de mais de 100 caracteres) | atendido | `evidence/CA-03-01.md`, `evidence/CA-03-02.md` |
| CA-04 | Exigir email verificado | `apps/api/test/organizations.e2e-spec.ts` › `CA-04: answers 403 to a user whose email is not verified, and saves no organization` | atendido | `evidence/CA-04-01.md`, `evidence/CA-04-02.md` |
| CA-05 | Limite de criações | `apps/api/test/http-pipeline.e2e-spec.ts` › `CA-05: answers 429 to the 11th organization a user creates in 10 minutes` e `gives POST /organizations a limit of 10 requests in 600 seconds` | atendido | `evidence/CA-05-01.md`, `evidence/CA-05-02.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador da raiz, no commit `9898973`, com `--force` no Turborepo (sem cache):

| Check | Resultado |
|---|---|
| `pnpm lint` | passa (oxlint, tsc, regras de arquitetura dos dois apps, Prettier) |
| `pnpm build` | passa |
| `pnpm test` | passa: API 97, web 312 |
| `pnpm test:int` | passa: 61 |
| `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` | passa: API 172, web 166 |
| `pnpm generate` | sem diferença em `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts` |

## Desvios do contrato ou do plano

Nenhum. O contrato foi conferido nos testes e por fora deles, contra a API compilada (`evidence/http/`): 201 com `OrganizationResponse` e `role: "owner"`, 400 `validation_error` em `name`, 403 `email_unverified`, 429 `too_many_requests` com `Retry-After: 600`, 401 sem sessão. `createWithOwner` passou a chamar o `create` novo, como o plano permitia, sem mudar o cadastro.

## Observações de convenção

- O commit usa o escopo `organizations`, como manda o `CONTRIBUTING.md` (pasta de `apps/api/src/`, prefixo só no web); a convenção da unidade, `api/organizations`, diverge da regra escrita e vale corrigir na spec.
- O teste de CA-02 monta o Dado com uma conta que aceita o convite, não com o cadastro a partir dele; o estado é o mesmo e o caminho literal foi exercitado por fora (`evidence/CA-02-02.md`).
- O teste de CA-05 não afirma o `Retry-After`; o header foi conferido por fora (`evidence/CA-05-02.md`).

## Pendências

- Documentação em `docs/api/` (rota nova em `docs/api/reference/organizacoes.md`) e entrada no `docs/CHANGELOG.md`: o plano as deixa para a fase `integrate`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada (01), aceita sem correções: `reviews/round-01.md`.
