# Rodada 01 de 03-web-lista

## Veredito

- CA-08: atendido
- CA-09: atendido
- CA-10: atendido
- CA-11: atendido
- CA-12: atendido

## Achados

Nenhum. O que foi conferido, no commit `774cdeb`:

- **Testes dos cenários** (item 1): um e2e por cenário com o Dado / Quando / Então completos. `tasks-list.e2e-spec.ts` › CA-08 (1440px, os cinco cabeçalhos em ordem, link para `/tasks/<id>`, "A fazer", avatar "B" + `bia@example.com`, "24/12/2026", `ana@example.com`, axe, tooltip com o email) e CA-12 ("Nenhuma tarefa ainda", um só **Nova tarefa** para `/tasks/new`, sem tabela, abas nem busca, axe, clique leva a `/tasks/new`). `tasks-filter.e2e-spec.ts` › CA-09 (as quatro abas com a contagem, clique em "A fazer", URL `?status=todo`, só as duas), CA-10 (fill + Enter, URL `?q=relat`, as duas tarefas, abas "Todas 2 / A fazer 1 / Em andamento 0 / Concluída 1") e CA-11 ("Nenhuma tarefa encontrada", **Limpar busca** leva a `/tasks` com "Pagar contas"). Nenhum enfraquecido.
- **Testes passando** (item 2): cada um rodado sozinho, no arquivo dele, com as portas 3913/4913 (`evidence/CA-NN.md`, execução 2); a execução 1 de cada arquivo usou só `-g`, que pegou também e2e de outras specs com o mesmo ID, todos passando.
- **Por fora do teste** (item 3): servidor standalone do build contra a API falsa, dirigido pelo script `evidence/support/exercise.ts` (execução 3 de cada cenário, saída 0) e capturas (execução 4), comparadas aos frames `tasks / 1440`, `search`, `search-empty` e `empty`.
- **Contrato** (item 4): `formatDue`, `isOverdue`, `TaskPerson`, `taskListQueryOf` e `taskListPath` com cada exemplo do `contract.md` em `task.spec.ts`, `task-person.spec.tsx` e `list/task-list-query.spec.ts`; `countTasks` chama `GET /organizations/{id}/tasks/counts` com `q`, testado contra a API falsa (contagem, `q`, 401, 403, fora do ar).
- **Limites** (item 5): os testes que existiam continuam, renomeados sem os IDs da `001-tasks` e reescritos para as abas e a tabela, sem afirmar menos; `task-delete.e2e-spec.ts` só troca o link do filtro pela aba e cria uma segunda tarefa para não cair no primeiro uso. As três ações ⚠️ (ordem `newest`, contagem recusada sem derrubar a lista, `q` cortado em 200) estão no plano. Sem dependência nova (`package.json` e lockfile intactos); `fake-api.ts` sem mudança; os quatro componentes de `components/ui/` iguais ao registro (`shadcn add <c> --dry-run --diff`: só formatação).
- **Convenções** (item 6): `list/` não importa outro fluxo; `*.api.ts` com `server-only` e `ApiAnswer`; textos novos do `report.md` da `01-design`; portas 3913/4913.
- **Checks** (item 7), da raiz da worktree, depois de apagar `apps/web/.next`: `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm exec prettier --check .` (saída 0), `pnpm exec turbo run build --force` (0), `pnpm test` (0; API 121, web 563), `pnpm test:int` (0; 77), `E2E_WEB_PORT=3913 E2E_FAKE_API_PORT=4913 pnpm test:e2e` (0; API 193, web 269).

## Observações de convenção

1. **A busca é um formulário dentro do `<Suspense>`** (`TaskSearch`, renderizado por `TaskListView`). `apps/web/AGENTS.md` (Regras do app) põe o formulário fora do `<Suspense>`, salvo quando ele não funciona sem o valor da URL; a busca depende do `status` e do `sort` da URL, e a lista inteira já precisa de JavaScript (o `<noscript>` da página), por isso não reprova. Na `integrate`, a lista de exceções de `docs/web/reference/arquitetura.md` (Antipatterns, "Um formulário dentro de `<Suspense>`") deve ganhar a lista de tarefas.
2. **O Skeleton difere do frame `tasks / loading / 1440`** (`365:1500`): o frame mostra "Tarefas da Acme" e o botão **Nova tarefa**; o `TaskListSkeleton` mostra "Tarefas" e nenhum botão. O nome da organização não existe no `fallback`, que é estático, mas o botão poderia estar lá. Não é cenário desta task; vale levar ao orquestrador como diferença de frame (`spec.md`, Limites).
3. **O rótulo "Buscar" do botão** vem dos frames, mas não do `spec.md`, de `docs/web/reference/tarefas.md` nem da lista de textos novos da `01-design`. Pela convenção de textos do plano, um texto assim volta ao orquestrador; confirmar no gate ou na `integrate`.
4. **CA-08 diz "em 20/12/2026"**; o e2e não fixa o relógio. Não muda nada nesta task (a coluna Prazo ainda não marca o vencido), mas a `05-web-lista-ordem` vai precisar do relógio fixo no CA-15.
5. **IDs repetidos entre specs**: `-g 'CA-08:'` e os demais pegam também e2e da `002`; quem rodar um cenário deve passar o arquivo junto, como na execução 2 das evidências.
6. Para a `integrate` (o plano já prevê): `docs/web/reference/tarefas.md` ainda descreve a lista antiga (filtro em `nav`, "Nenhuma tarefa nesta organização.", "Nenhuma tarefa com o status …", ordem de criação crescente).
