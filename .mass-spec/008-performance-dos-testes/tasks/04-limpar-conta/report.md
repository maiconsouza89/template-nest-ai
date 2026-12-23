# Relatório de `04-limpar-conta`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `a9efbbe9f849803913ba4e5b7367d93d3fd6bd3f`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-15 | Limpar os e2e da conta | Nenhum com o ID, como o plano prevê (passo 5): a prova é a tabela `evidence/removed.md`, com as 39 quebras de `evidence/breaks/`, repetidas pelo verificador | atendido | `evidence/CA-15.md` |

## Checks

| Check | Resultado |
|---|---|
| `pnpm lint` | passou, também sem cache |
| `pnpm lint:docs` | passou |
| `pnpm build` | passou, sem cache |
| `pnpm test` | passou, sem cache: 223 na API e 1228 no web |
| `pnpm test:int` | passou: 108 |
| `pnpm test:e2e` | passou: 309 na API e 582 no web, em 16,6 min com 1 worker e outra suíte rodando na máquina |

| Medida | Antes | Depois |
|---|---|---|
| Testes e2e da conta | 70 | 44 |
| Tempo dos cinco arquivos, com 1 worker (medido pelo implementador, em `evidence/removed.md`) | 114,0 s | 81,8 s |

## Desvios do contrato ou do plano

Nenhum. A task não tem contrato.

## Observações de convenção

Em `reviews/round-01.md`: `setSystemRole()` e `endSessionBehind()`, de `apps/web/test/e2e/support.ts`, ficaram sem uso, e o `task.md` e o `plan.md` divergem sobre tirá-las.

## Pendências

- Decidir quem tira as duas funções sem uso de `support.ts` e os nomes delas da lista de `docs/web/reference/testes.md`.
- Do orquestrador (plano, passo 8): o pull request com a tabela de `evidence/removed.md` no corpo, e a mediana de 3 execuções do CI, comparada aos 5 min 23 s da `03-regra-e-varreduras`.

## Rodadas

Uma, sem correções.
