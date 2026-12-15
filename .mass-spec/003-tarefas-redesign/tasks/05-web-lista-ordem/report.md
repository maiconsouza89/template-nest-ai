# Relatório de `05-web-lista-ordem`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `fc2cec8129db3e5a9bd5b5c196c6902d58fde22c`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-13 | Ordenar a lista por prazo | `apps/web/test/e2e/tasks-filter.e2e-spec.ts` › "CA-13: the order by the nearest due date"; `list/task-sort.spec.tsx` | atendido | `evidence/CA-13.md` |
| CA-14 | Carregar mais | `apps/web/test/e2e/tasks-filter.e2e-spec.ts` › "CA-14: \"Carregar mais\" adds the next tasks below, without the cursor in the URL"; `list/task-pages.spec.ts`, `list/actions.spec.ts` | atendido | `evidence/CA-14.md` |
| CA-15 | Prazo vencido | `apps/web/test/e2e/tasks-list.e2e-spec.ts` › "CA-15: a past due date of a task not done shows \"Vencido\""; `list/task-list-view.spec.tsx` › "CA-15: …" (datas literais); `task-due.spec.tsx` | atendido | `evidence/CA-15.md` |
| CA-16 | A lista no celular | `apps/web/test/e2e/tasks-list.e2e-spec.ts` › "CA-16: on a phone, the list shows each task in an item, without a table"; `list/task-list-view.spec.tsx` › "shows each task in two lines on the phone…" | atendido | `evidence/CA-16.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree da task, no commit `fc2cec8`, cada código de saída gravado à parte:

| Check | Resultado |
|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm exec prettier --check .` | 0 (6/6 tasks, nenhuma do cache) |
| `pnpm lint` | 0 |
| `rm -rf apps/web/.next && pnpm exec turbo run build --force`; `pnpm build` | 0; 0 |
| `pnpm test` | 0 (api 121, web 627 testes) |
| `pnpm test:int` | 0 (api 77 testes) |
| `E2E_WEB_PORT=3915 E2E_FAKE_API_PORT=4915 pnpm test:e2e` | 0 (api 193, web 282 testes) |

Os cenários também foram exercitados fora da suíte, contra o build de produção (standalone) e a API falsa nas portas 3915/4915, por um script Playwright do verificador, com capturas anexadas a cada `evidence/CA-NN.md`.

## Desvios do contrato ou do plano

- `loadMoreTasksAction(filter, cursor, organizationId)`: o plano previa dois argumentos. O `organizationId` do navegador só é comparado à organização ativa; se diferir, a ação faz `redirect` para a lista. A API é sempre chamada com a organização ativa.
- Nenhum desvio do contrato: a task não expõe contrato, e as duas peças da raiz são iguais ao `breakdown.md`.

## Observações de convenção

- `list/actions.spec.ts` testa a Server Action no Vitest, contra a letra de `docs/web/reference/testes.md` (Server Actions só no e2e); o repositório já tem cinco `actions.spec.ts` com o mesmo padrão.
- O CA-13, como escrito, cria as tarefas numa ordem em que "Mais recentes" já coincide com "Prazo mais próximo"; o e2e segue o cenário à letra e ainda afirma `sort=due` e o nome do botão. O verificador conferiu a ordenação fora do teste com uma ordem de criação que separa as duas.

## Pendências

- Na `integrate`: `docs/web/reference/tarefas.md` (ordenação, Carregar mais, Vencido, lista do celular, o fim do cursor na URL, a ação com a organização da lista), `arquitetura.md` (as duas peças da raiz), `testes.md` (o teste unitário da Server Action) e `docs/CHANGELOG.md`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

1 rodada: aceita na primeira verificação, sem correção.
