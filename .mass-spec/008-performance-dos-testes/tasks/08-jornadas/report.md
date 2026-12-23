# Relatório de `08-jornadas`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `ea7e079f7c20b3a514705085327dae57e76a9bac`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-23 | Cadastrar e confirmar o email na pilha real | `apps/web/test/journey/sign-up.journey-spec.ts` | atendido | `evidence/CA-23.md` |
| CA-24 | Convidar e aceitar o convite na pilha real | `apps/web/test/journey/invitation.journey-spec.ts` | atendido | `evidence/CA-24.md` |
| CA-25 | Criar e concluir uma tarefa na pilha real | `apps/web/test/journey/task.journey-spec.ts` | atendido | `evidence/CA-25.md` |
| CA-26 | Rodar as jornadas sem tocar o ambiente de desenvolvimento | Sem teste com o ID: `evidence/support/verify-ca26.sh`, que compara o ambiente de desenvolvimento antes e depois | atendido | `evidence/CA-26.md` |
| CA-27 | Exigir as jornadas no CI dentro da meta | Sem teste: 4 tentativas do CI do pull request #115 e a escolha das tasks do Turborepo com só a API mudada | atendido | `evidence/CA-27.md` |

## Checks

Rodados pelo verificador, sem cache do Turborepo. Todos passaram.

| Check | Resultado |
|---|---|
| `pnpm lint` | passou |
| `pnpm lint:docs` | passou |
| `pnpm build` | passou |
| `pnpm test` | API 223, web 1416 |
| `pnpm test:int` | 108 |
| `pnpm test:e2e` | API 309, web 459 |
| `pnpm test:journey` | 3 |

## Desvios do contrato ou do plano

Do contrato, nenhum. Do plano, um, sem efeito nos cenários: o passo 3 pedia o CA-23 como primeiro teste, para achar o banco sem contas. Em vez disso, cada jornada apaga as contas e os emails da pilha das jornadas antes de começar, e a ordem não importa.

## Observações de convenção

Em `reviews/round-01.md`. Nenhuma reprova.

## Pendências

- CA-27 na borda: mediana de 4 min 40 s sem a tentativa que travou na instalação do navegador, de 4 min 52 s com as quatro e de 5 min 05 s com as três primeiras. Quem define o tempo é a parte 2/4 do e2e do web. O usuário aceitou a meta na borda na Q-07-003.
- O passo "Install the browser of Playwright" travou por 15 min 34 s numa das tentativas. Um prazo próprio no passo fica para outra entrega.
- O pull request #115 está em rascunho, empilhado sobre a branch da `07-limpar-autenticacao`. O merge é do usuário.

## Rodadas

Uma, sem correção.
