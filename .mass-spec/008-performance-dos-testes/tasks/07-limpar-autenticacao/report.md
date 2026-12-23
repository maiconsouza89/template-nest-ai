# Relatório de `07-limpar-autenticacao`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `331fd730ae8ae2e10ec97629b6f5ddab0fbc21ed`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-20 | Limpar os e2e da autenticação | Sem teste com o ID: a tabela de `evidence/removed.md`, com as quebras de `evidence/breaks/` | atendido | `evidence/CA-20.md` |
| CA-21 | Provar no Vitest as ações de autenticação e dos primeiros passos | Os seis `actions.spec.ts` de `features/auth/` e `features/onboarding/steps/`, com `CA-21` no `describe` | atendido | `evidence/CA-21.md` |
| CA-22 | Terminar o CI em até 5 minutos | Sem teste: 3 execuções do CI do pull request #114 | parcial | `evidence/CA-22.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Preenchido pelo orquestrador a partir de `reviews/round-02.md`, que é a fonte. Todos passaram no commit `331fd730`, sem cache do Turborepo: `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test` (API 223, web 1416), `pnpm test:int` (108) e `pnpm test:e2e` (API 309, web 459).

## Desvios do contrato ou do plano

## Observações de convenção

## Pendências

- CA-22 parcial, aceito pelo usuário na Q-07-003: mediana do CI de 4 min 55 s no commit `81d9eb8d` e de 5 min 15 s no `331fd730` (Q-07-001 e Q-07-002). A parte 2/4 do e2e do web define o tempo.
- Os mocks de cookies, headers e redirect se repetem nos seis `actions.spec.ts`; um apoio comum ficaria em `apps/web/test/`, fora desta task.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Duas. A rodada 1 foi reprovada: uma regra de um e2e retirado ficou sem prova (o nome mantido no cadastro a convite depois de uma recusa) e três recusas da API não tinham teste em `onboarding/steps/actions.spec.ts`. A rodada 2 acrescentou esses testes no Vitest, sem mudar código de produção.
