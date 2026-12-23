# Relatório de `01-shards`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `be603ebb3b2ad42254b52b5c2df0d19a08f0bc9d`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-01 | Dividir o e2e do web em quatro partes sem perder teste | Execução 51194796707 (PR #106, 3 tentativas): jobs `Test (e2e web 1/4)` a `(e2e web 4/4)`; e `playwright test --list` por parte | atendido | `evidence/CA-01.md` |
| CA-02 | Rodar o e2e da API num job próprio | Execução 51194796707: passos e log de `Test (e2e api)` e dos quatro jobs do web | atendido | `evidence/CA-02.md` |
| CA-03 | Reprovar o pull request quando uma parte falha | Execução 51194884626 (PR #107): `zz-ca-03-temporary.e2e-spec.ts`, que falha sempre | atendido | `evidence/CA-03.md` |
| CA-04 | Rodar só o e2e do app afetado | Execução 51194889537 (PR #108): só `apps/api/src/main.ts` muda | atendido | `evidence/CA-04.md` |
| CA-05 | Terminar o CI em até 6 minutos | Execução 51194796707: duração das tentativas 1, 2 e 3 | atendido | `evidence/CA-05.md` |

## Checks

Rodados pelo verificador na worktree da task, no commit `be603ebb`, com `TURBO_FORCE=true` (nada veio do cache):

| Check | Resultado |
|---|---|
| `pnpm lint` | passou |
| `pnpm lint:docs` | passou |
| `pnpm build` | passou |
| `pnpm test` | passou: API 223, web 1211 |
| `pnpm test:int` | passou: 108 |
| `pnpm test:e2e` | passou: API 309, web 604 |
| `actionlint .github/workflows/ci.yml` | só os avisos `SC2086` e `SC2016` que já existiam |

### Tempo do CI

Duração em segundos. O ponto de partida é a execução 51068848887, na `main` (`c0b55626`), com um job só para os e2e dos dois apps.

| Job | Antes | Tentativa 1 | Tentativa 2 | Tentativa 3 |
|---|---|---|---|---|
| `Test (e2e)` | 760 | — | — | — |
| `Test (e2e api)` | — | 63 | 53 | 68 |
| `Test (e2e web 1/4)` | — | 250 | 222 | 267 |
| `Test (e2e web 2/4)` | — | 266 | 289 | 294 |
| `Test (e2e web 3/4)` | — | 207 | 212 | 230 |
| `Test (e2e web 4/4)` | — | 248 | 244 | 256 |
| `Lint and build` | 72 | 81 | 73 | 71 |
| `Test (unit)` | 58 | 66 | 61 | 68 |
| `Test (int)` | 51 | 42 | 48 | 42 |
| **Workflow inteiro** | **788** | **300** | **321** | **327** |

Mediana: 321 s (5 min 21 s). A meta é 6 min, e a estimativa do `spec.md` era de cerca de 5,9 min.

<!-- Cada check rodado e o resultado. -->

## Desvios do contrato ou do plano

- Contrato: nenhum.
- O pull request da entrega saiu da branch da task, como o plano pede, e não da branch da spec, como diz o `breakdown.md` (Plano de integração). Decidido na Q-01-003.

## Observações de convenção

- Num pull request que não afeta o web, cada parte ainda instala o navegador (de 12 a 30 s) antes de não rodar nada. O plano prevê isso.
- A parte 2/4 é a mais lenta nas três tentativas e define a duração do CI. É o primeiro lugar a olhar para a meta de 5 min do CA-22.

## Pendências

- Fechar sem merge os pull requests temporários #107 e #108 e apagar as branches `temp/008-ca-03-failing-shard` e `temp/008-ca-04-api-only`. A leitura do verificador terminou.
- O implementador apontou, no retorno da rodada, que as áreas da `03-regra-e-varreduras` não cobrem todos os specs que usam o axe. Não foi conferido aqui: fica para o plano da onda 3.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, sem correção.
