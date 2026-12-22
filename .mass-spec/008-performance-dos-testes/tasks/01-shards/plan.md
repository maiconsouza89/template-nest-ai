# Plano de 01-shards

## Desenho

O job `test` de `.github/workflows/ci.yml` já é uma matriz com uma entrada por camada. A entrada `e2e` sai e dá lugar a cinco, e o resto do workflow fica como está.

| `layer` | `task` | `args` (campo novo) |
|---|---|---|
| `unit` | `test` | — |
| `int` | `test:int` | — |
| `e2e api` | `test:e2e` | `--filter=api` |
| `e2e web 1/4` a `e2e web 4/4` | `test:e2e` | `--filter=web -- --shard=1/4` a `--filter=web -- --shard=4/4` |

- O passo final vira `pnpm turbo run ${{ matrix.task }} $AFFECTED ${{ matrix.args }}`. `$AFFECTED` vem antes: o que está depois de `--` vai para o Playwright.
- O passo do navegador roda só com `startsWith(matrix.layer, 'e2e web')`.
- `CI passed` não muda: `needs.test.result` já cobre todas as entradas da matriz, e `fail-fast: false` já deixa as outras terminarem.
- `apps/web/playwright.config.ts` não muda: já usa 1 worker, e o Playwright recebe a parte pela linha de comando.

**Conferido ao planejar**, no Turborepo 2.11.14:
- O `--shard` depois de `--` só chega à task `test:e2e`. O `--dry` o mostra também no `web#build`, mas numa execução real o script de build não o recebe. O efeito é só no hash do build, que no CI nunca vem do cache.
- `playwright test --list` dá 604 testes em 55 arquivos. Por parte: 156, 154, 151 e 143, que somam 604.
- Com `--affected --filter=web` e só a API mudada, nenhuma task roda, e o job passa.

**Quem faz o quê:** o implementador muda os arquivos, roda os checks e commita na branch da task. O orquestrador faz os pushes, abre e fecha os pull requests e repete as execuções. O verificador lê as execuções.

## Passos

Os cenários são do CI: a prova de cada um é uma execução lida, e não um teste com o ID no nome.

1. **Ponto de partida.** Registrar no relatório os nomes e as durações dos jobs da execução 51068848887: um job `Test (e2e)`, de 12 min 40 s, com os e2e dos dois apps. Ao fim: está escrito o que CA-01, CA-02 e CA-05 ainda não cumprem.
2. **`.github/workflows/ci.yml`.** A matriz, o passo do navegador e o passo final do Desenho. Os comentários, em inglês, dizem por que há quatro partes, que `$AFFECTED` vem antes de `--` e que mudar o número de partes exige trocar o total em todas. Ao fim: `actionlint` não aponta nada além dos avisos `SC2086` e `SC2016` que já existiam.
3. **Conferência local dos comandos.** Rodar `pnpm exec turbo run test:e2e --filter=api` e as quatro partes do web, uma de cada vez, com o comando da matriz. Ao fim: a soma dos testes executados (`passed` mais `flaky`) é o total de `playwright test --list`.
4. **Documentação**, com `/documentation-writer`:
   - `docs/reference/entrega.md`: na tabela de Jobs, `Test (e2e)` vira `Test (e2e api)` e `Test (e2e web 1/4)` a `(e2e web 4/4)`; o texto do navegador passa a valer só para as partes do web; entram como rodar uma parte na própria máquina e o que mudar para ter outro número de partes. Em "Só o que foi afetado", uma linha: com só a API mudada, as partes do web começam, não rodam teste nenhum e passam.
   - `docs/web/reference/testes.md`, seção No CI: as quatro partes, a divisão por arquivo e o 1 worker em cada.
   - `docs/glossario.md`: o termo **Shard**, entre **Sessão recusada** e **Shell**.
   - `docs/CHANGELOG.md`: a entrada da entrega, no alto de Não lançado.

   Ao fim: `pnpm lint:docs` passa, e uma busca por `Test (e2e)` fora do changelog não acha nada em `docs/`.
5. **Passos de qualidade e checks**, os do `context.md`. Ao fim: todos passam, e o commit está na branch da task.
6. **Pull request da entrega** (orquestrador). Push da branch da task e pull request em rascunho para a `main`. Ele muda o workflow, então tudo roda, nos dois apps. Ao fim: os logs provam CA-01 (os quatro jobs, 1 worker em cada, soma igual ao total) e CA-02 (o job da API sem o passo do navegador, e nenhum teste da API nas partes do web).
7. **CA-05** (orquestrador). Repetir a execução até ter 3 do mesmo commit, uma por vez, e ler a duração de cada tentativa com `gh run view --attempt`. Ao fim: o relatório traz as três medidas, a mediana e o tempo de cada parte. Mediana acima de 6 min: a task para, e os números vão ao usuário.
8. **CA-03 e CA-04** (orquestrador). Dois pull requests temporários em rascunho, com o título começando por `[temporary]`, que saem da branch da task e têm ela como destino:
   - CA-03: um teste e2e do web que falha sempre. Ao fim: só a parte dele falha, as outras três terminam, e `CI passed` falha.
   - CA-04: um comentário num arquivo de `apps/api/src/`. Ao fim: os e2e da API rodam, os logs das partes do web não têm teste nenhum, e `CI passed` passa.

   Depois da leitura do verificador, os dois são fechados sem merge, e as branches, apagadas.

## Convenções

- Uma camada nova do CI fica no job `test`, e um job novo entraria no `needs` de `CI passed` (`docs/reference/entrega.md`, Jobs; comentário de `ci-passed` em `.github/workflows/ci.yml`).
- Os navegadores do Playwright não ficam em cache (`docs/reference/entrega.md`, Jobs).
- Documentação e changelog são desta task, e não da fase `integrate` (`breakdown.md`, Plano de integração).

## Ações ⚠️ previstas

- Push da branch da task e abertura do pull request da entrega, em rascunho, no repositório público.
- Os dois pull requests temporários do passo 8, já aprovados no breakdown (Q-015), e a exclusão das branches deles.
- Repetir a execução do CI no mesmo commit, para o CA-05.
