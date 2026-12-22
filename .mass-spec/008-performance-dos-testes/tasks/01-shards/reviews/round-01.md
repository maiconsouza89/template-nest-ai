# Rodada 01 de 01-shards

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido

## Achados

Nenhum.

O que sustenta o veredito, além de `evidence/`:

- **CA-01:** nas 3 tentativas da execução 51194796707 (PR #106, `be603ebb`), as quatro partes passam com 1 worker: 156 + 154 + 151 + 143 = 604, o total do `playwright test --list`. As listas das quatro partes, juntas, são iguais à da suíte. Nenhum teste `flaky`.
- **CA-02:** `Test (e2e api)` roda 309 testes com o passo do navegador pulado; os quatro jobs do web têm só o `web` no escopo.
- **CA-03:** execução 51194884626 (PR #107): falham só `Test (e2e web 4/4)`, pelo teste temporário, e `CI passed`. As outras três partes terminam com 156, 154 e 151 testes.
- **CA-04:** execução 51194889537 (PR #108, só `apps/api/src/main.ts`): 309 testes da API; nas partes do web, "No tasks were executed"; `CI passed` passa.
- **CA-05:** 300 s, 321 s e 327 s no mesmo commit; mediana de 321 s (5 min 21 s). Os jobs começam de 5 a 22 s depois de criados, sem fila.
- **Contrato:** os sete nomes de job e `CI passed` são os do contrato, e `CI passed` é a única verificação exigida na regra da branch.
- **Limites:** o diff não toca teste, `src/`, `turbo.json` nem o `playwright.config.ts`. As ações ⚠️ feitas são as previstas no plano.
- **Checks**, com `TURBO_FORCE=true`, sem nada do cache: `pnpm lint`, `pnpm build`, `pnpm test` (API 223, web 1211), `pnpm test:int` (108) e `pnpm test:e2e` (API 309, web 604) passam. `pnpm lint:docs` também. O `actionlint` só aponta os `SC2086` e o `SC2016` que já existiam.

## Observações de convenção

- As primeiras execuções de cada arquivo de `evidence/`, com saída 2, são erro de sintaxe do comando do verificador no `/bin/sh`, e não falha do cenário. A execução seguinte repete o mesmo comando com `bash`.
- Num pull request que não afeta o web, cada parte ainda instala o navegador (de 12 a 30 s) antes de não rodar nada. O plano prevê isso, e nenhum cenário pede o contrário.
- A parte 2/4 é a mais lenta nas três tentativas (266, 289 e 294 s) e define a duração do CI. É o primeiro lugar a olhar para a meta de 5 min do CA-22.
- Os pull requests #107 e #108 continuam abertos. A leitura deles terminou: podem ser fechados sem merge, e as branches, apagadas.
