# Relatório de `03-web-lista`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `774cdeb2e0798a2878c0545a181566318e974312`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-08 | A tabela da lista | `apps/web/test/e2e/tasks-list.e2e-spec.ts` › "CA-08: the table shows the title, the status, the assignee, the due date and the author" | atendido | `evidence/CA-08.md` |
| CA-09 | Abas com a contagem | `apps/web/test/e2e/tasks-filter.e2e-spec.ts` › "CA-09: the tabs show the count of each status" | atendido | `evidence/CA-09.md` |
| CA-10 | Buscar na lista | `apps/web/test/e2e/tasks-filter.e2e-spec.ts` › "CA-10: the search finds the tasks by a part of the title" | atendido | `evidence/CA-10.md` |
| CA-11 | Busca sem resultado | `apps/web/test/e2e/tasks-filter.e2e-spec.ts` › "CA-11: a search that finds nothing tells it, and clears" | atendido | `evidence/CA-11.md` |
| CA-12 | Lista vazia de primeiro uso | `apps/web/test/e2e/tasks-list.e2e-spec.ts` › "CA-12: the first use, with no task, invites to create one" | atendido | `evidence/CA-12.md` |

Cada evidência tem quatro execuções: 1, o e2e por `-g 'CA-NN:'` (pega também e2e de outras specs com o mesmo ID); 2, o e2e só no arquivo da task; 3, o script `evidence/support/exercise.ts` contra o servidor standalone do build e a API falsa, fora do Playwright Test; 4, a captura da tela, comparada ao frame da `01-design`.

## Checks

Da raiz da worktree, no commit `774cdeb`, depois de apagar `apps/web/.next`, com as portas 3913/4913 livres:

| Check | Resultado |
|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm exec prettier --check .` (o `pnpm lint` sem cache) | saída 0 |
| `pnpm exec turbo run build --force` | saída 0 |
| `pnpm test` | saída 0 (API 121 testes em 14 arquivos; web 563 em 79) |
| `pnpm test:int` | saída 0 (API 77 testes em 9 arquivos) |
| `E2E_WEB_PORT=3913 E2E_FAKE_API_PORT=4913 pnpm test:e2e` | saída 0 (API 193 testes em 7 arquivos; web 269 testes Playwright) |

## Desvios do contrato ou do plano

- **Skeleton sem o botão Nova tarefa e com "Tarefas" no título**: o frame `tasks / loading / 1440` (`365:1500`) mostra "Tarefas da Acme" e **Nova tarefa**. O nome da organização não chega ao `fallback`, que é estático; o botão poderia estar lá. Não é cenário desta task.
- Nenhum desvio do `contract.md`: cada exemplo dele está nos unitários, e `GET /tasks/counts` é chamado como no contrato da `02-api`.

## Observações de convenção

1. A busca é um formulário dentro do `<Suspense>`. Cabe na exceção de `apps/web/AGENTS.md` (o formulário depende do `status` e do `sort` da URL), e a lista já precisa de JavaScript; a lista de exceções de `docs/web/reference/arquitetura.md` (Antipatterns) deve ganhar a lista de tarefas na `integrate`.
2. O rótulo "Buscar" do botão vem dos frames, mas não do `spec.md`, de `docs/web/reference/tarefas.md` nem dos textos novos da `01-design`.
3. O e2e do CA-08 não fixa o relógio em 20/12/2026; sem efeito aqui, mas a `05-web-lista-ordem` vai precisar disso no CA-15.
4. IDs de cenário repetidos entre specs: rode o e2e de um cenário com o arquivo junto do `-g`.
5. Os quatro componentes de `components/ui/` (`table`, `tabs`, `input-group`, `empty`) estão iguais ao registro do shadcn (`--dry-run --diff`: só formatação); nenhum entra na tabela "O que o template mudou".

## Pendências

- Para a `integrate`: `docs/web/reference/tarefas.md` (Lista, Filtro e paginação, Testes) ainda descreve a lista antiga (filtro em `<nav>` "Filtrar por status", "Nenhuma tarefa nesta organização.", "Nenhuma tarefa com o status …", ordem de criação); `componentes.md` (os quatro componentes novos), `testes.md` e a exceção de `arquitetura.md` da observação 1.
- Levar ao usuário: o Skeleton sem **Nova tarefa** (Desvios) e o texto "Buscar" (observação 2).

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- **Rodada 01** (`774cdeb`): atendido nos cinco cenários, sem achados.
