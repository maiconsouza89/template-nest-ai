# Relatório de `06-limpar-tarefas`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `75956c3f4f3fd27d4768cd46683ac5ec7163229b`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-18 | Limpar os e2e das tarefas | Nenhum com o ID, como o plano prevê: a prova é a tabela abaixo, com as 40 quebras repetidas pelo verificador e os 67 e2e que ficam | atendido | `evidence/CA-18.md` |
| CA-19 | Provar no Vitest as ações de criar e excluir tarefa | `create/actions.spec.ts`: "CA-19: createTaskAction"; `delete/actions.spec.ts`: "CA-19: deleteTaskAction" | atendido | `evidence/CA-19.md` |

## Checks

Rodados no commit avaliado, com o `.next` apagado antes.

| Check | Resultado |
|---|---|
| `pnpm lint` | passou, também sem cache |
| `pnpm lint:docs` | passou |
| `pnpm build` | passou, também sem cache |
| `pnpm test` | passou, também sem cache: 223 na API e 1255 no web |
| `pnpm test:int` | passou: 108 |
| `pnpm test:e2e` | passou: 309 na API e 582 no web, em 16,1 min com 1 worker e outras tasks rodando na máquina |

| Medida | Antes | Depois |
|---|---|---|
| E2e da área de tarefas (`playwright test --list`) | 93 | 67 |
| E2e do web | 608 | 582 |
| Tempo dos 8 arquivos da área, com 1 worker | não medido nesta verificação | 2,1 min |
| Quebras de `evidence/breaks/` repetidas numa cópia isolada do commit | | 40 de 40 derrubam a prova que fica |
| Quebras do verificador nos ramos de criar e de excluir, uma por vez (`evidence/support/action_branches.py`) | | 22 de 22 derrubam o `actions.spec.ts` |

## Testes retirados

Os caminhos dos testes do Vitest são relativos a `apps/web/src/features/tasks/`, salvo os que começam por `src/`. Os e2e ficam em `apps/web/test/e2e/`. A lista de testes que saíram, lida do git, é igual à da tabela.

| Teste retirado | Regra | Prova que fica | Quebra que a fez falhar |
|---|---|---|---|
| `task-create`: "CA-17: creates with the assignee and a day with no time" | O responsável escolhido vai pelo id, e um dia sem hora vale 23:59 de Brasília | `create/actions.spec.ts`, "CA-17: sends the assignee chosen, and a day with no time as 23:59 of Brasília" | Não enviar o `assigneeId` ([`01`](evidence/breaks/01.txt)); Trocar 23:59 por 00:00 ([`02`](evidence/breaks/02.txt)) |
| `task-create`: "CA-18: creates with a day and a time" | O dia com hora vale no relógio de Brasília | `create/actions.spec.ts`, "CA-18: sends a day and a time as the clock of Brasília" | Descartar a hora na ação ([`03`](evidence/breaks/03.txt)) |
| `task-create`: "creates a task with only the title" | Os campos vazios ficam fora do pedido | `create/actions.spec.ts`, "creates a task with only the title: the empty fields stay out" | Enviar a descrição vazia ([`04`](evidence/breaks/04.txt)) |
| `task-create`: "refuses a time with no day, without a call to the API" | Uma hora sem dia é recusada sem chamar a API, com o erro no Prazo e a hora mantida | `create/actions.spec.ts`, "refuses a time with no day, with no call"; `create/create-task-form.spec.tsx`, "shows the due date refused under the day, the time typed kept"; `form/due-field.spec.tsx`, "keeps the time typed through the reset of the form after a refusal" | Só validar quando há um dia ([`05`](evidence/breaks/05.txt)); Não passar o erro ao campo Prazo ([`06`](evidence/breaks/06.txt)); Ler a hora de novo do valor do servidor ([`36`](evidence/breaks/36.txt)) |
| `task-create`: "comes from the link of the list" | **Nova tarefa** leva a `/tasks/new`, e o breadcrumb volta à lista | `list/task-list-view.spec.tsx`, "shows the tasks in a table of five columns"; e2e `task-detail-layout.e2e-spec.ts`, "CA-75 on the computer, no link back: the breadcrumb is the way back" | Trocar o destino de **Nova tarefa** ([`07`](evidence/breaks/07.txt)); Trocar o destino de "Tarefas" no breadcrumb ([`37`](evidence/breaks/37.txt)) |
| `task-create`: "asks for a verified email to create" | O email não verificado pede a confirmação, com o link para a conta | `create/actions.spec.ts`, "asks for a verified email, with the link to the account"; `create/create-task-form.spec.tsx`, "asks for a verified email in the alert, with the link to the account" | A ação não diz que o email não foi verificado ([`09`](evidence/breaks/09.txt)); Tirar o link do alerta ([`08`](evidence/breaks/08.txt)) |
| `task-create`: "without a session, goes to the login and comes back" | Sem sessão, `/tasks/new` vai ao login com o `next` | `src/lib/session/route-access.spec.ts`, "keeps the query string of the closed route in next" | O proxy deixa passar `/tasks` e o que está abaixo ([`10`](evidence/breaks/10.txt)) |
| `task-create`: "shows the title of the notice only as text" | O título do aviso, que vem da URL, só aparece como texto | `detail/task-notice.spec.tsx`, "shows the title of the query only as text, in the toast" | O toast escreve a mensagem como HTML ([`11`](evidence/breaks/11.txt)) |
| `task-delete`: "asks for a verified email to delete" | A exclusão recusada volta à tarefa com o motivo, e a página pede a confirmação do email | `delete/actions.spec.ts`, "goes back to the task, telling why the API refused: the email not verified"; e2e `task-edit.e2e-spec.ts`, "asks an account not verified to confirm its email" | Mandar toda recusa para a lista ([`12`](evidence/breaks/12.txt)); A página não reconhece `email_unverified` ([`38`](evidence/breaks/38.txt)) |
| `task-delete`: "shows the title of the notice as text" | O título do aviso, que vem da URL, só aparece como texto | `detail/task-notice.spec.tsx`, "shows the title of the query only as text, in the toast" | O toast escreve a mensagem como HTML ([`11`](evidence/breaks/11.txt)) |
| `task-delete`: "the notice goes away on a chip" | Os links da lista não levam o aviso | `list/task-list-view.spec.tsx`, "CA-10 has a chip for each status, with its count, every task chosen without a status" | O caminho da lista leva o aviso ([`13`](evidence/breaks/13.txt)) |
| `task-edit`: "shows what the task does not have" | A leitura diz o que a tarefa não tem: descrição, responsável e prazo | `detail/task-summary.spec.tsx`, "CA-16: tells the task has no description"; `detail/task-summary.spec.tsx`, "shows what the task does not have" | Tirar "Sem descrição" ([`14`](evidence/breaks/14.txt)); Tirar "Sem responsável" ([`15`](evidence/breaks/15.txt)); Tirar o travessão do prazo ([`16`](evidence/breaks/16.txt)) |
| `task-edit`: "without a session, goes to the login and comes back" | Sem sessão, a página da tarefa vai ao login com o `next` | `src/lib/session/route-access.spec.ts`, "keeps the query string of the closed route in next" | O proxy deixa passar `/tasks` e o que está abaixo ([`10`](evidence/breaks/10.txt)) |
| `task-edit`: "CA-24: takes the assignee out" | "Sem responsável" tira o responsável | `edit/actions.spec.ts`, "CA-24: sends no assignee as null, which takes it out"; `form/assignee-select.spec.tsx`, "offers no assignee and each member, by the name or "Sem nome", with the email below it; starts with no assignee, sent empty"; `edit/edit-task-form.spec.tsx`, "sends no assignee, empty, when "Sem responsável" is chosen over the one of the task" | Não enviar o responsável vazio ([`17`](evidence/breaks/17.txt)); "Sem responsável" deixa de ser o valor vazio ([`18`](evidence/breaks/18.txt)); A lista não aceita a escolha do valor vazio ([`40`](evidence/breaks/40.txt)) |
| `task-edit`: "keeps the assignee when another field changes" | Salvar outro campo mantém o responsável | `edit/edit-task-form.spec.tsx`, "sends again what the task has, the assignee included, when another field changes" | O campo abre sem o responsável de agora ([`19`](evidence/breaks/19.txt)) |
| `task-edit`: "saves a task that has no description and no due date" | Uma tarefa sem descrição e sem prazo salva com os dois vazios | `edit/actions.spec.ts`, "saves a task that has no description and no due date, both left empty" | Recusar a descrição vazia sem olhar o que a tarefa tem ([`20`](evidence/breaks/20.txt)) |
| `task-edit`: "saves a new description and a new time" | A quebra de linha vale um caractere, e a hora nova vale no relógio de Brasília | `edit/actions.spec.ts`, "sends the line breaks of the description as one character"; `edit/actions.spec.ts`, "sends the due date of a day with a time, of Brasília" | Não trocar o `\r\n` ([`21`](evidence/breaks/21.txt)); Descartar a hora na ação ([`22`](evidence/breaks/22.txt)) |
| `task-edit`: "refuses an empty title, without a call to the API" | O título vazio é barrado no navegador, e o de espaços, na ação, sem chamar a API | `edit/edit-task-form.spec.tsx`, "stops an empty title in the browser, with the message under the field"; `edit/actions.spec.ts`, "refuses a title of spaces, with no call" | O navegador aceita um campo obrigatório vazio ([`24`](evidence/breaks/24.txt)); A ação aceita um título de espaços ([`23`](evidence/breaks/23.txt)) |
| `task-edit`: "refuses an assignee that left the organization, on its field" | O responsável que saiu da organização é recusado no campo dele | `edit/actions.spec.ts`, "tells an assignee that left the organization under its field"; `edit/edit-task-form.spec.tsx`, "shows the assignee refused under its field" | Tratar a recusa como erro do formulário ([`25`](evidence/breaks/25.txt)); Não passar o erro ao campo ([`26`](evidence/breaks/26.txt)) |
| `task-edit`: "tells the task no longer exists" | Salvar uma tarefa que não existe mais diz isso no alerta | `edit/actions.spec.ts`, "tells the task no longer exists, on reading it, for its empty fields; on changing it" | Tirar o texto de `task_not_found` ([`27`](evidence/breaks/27.txt)) |
| `tasks-filter`: "the search keeps the tab, and the tabs keep the search" | A busca mantém o status, e os chips mantêm a busca | `list/task-list-view.spec.tsx`, "chooses the chip of the status, and keeps the search and the order in the chips"; `list/task-list-view.spec.tsx`, "keeps the tab and the order in the search" | Os chips perdem a busca ([`28`](evidence/breaks/28.txt)); A busca perde o status ([`29`](evidence/breaks/29.txt)) |
| `tasks-filter`: "shows every task with a status that does not exist" | Um status que não existe mostra todas as tarefas | `list/task-list-query.spec.ts`, "drops a status that does not exist, empty or many times" | Aceitar qualquer status da URL ([`30`](evidence/breaks/30.txt)) |
| `tasks-filter`: ""Carregar mais" keeps the tab, the search and the order" | **Carregar mais** mantém o status, a busca e a ordem | `list/task-list-view.spec.tsx`, "asks for the tasks after the cursor in the tab, the search and the order, and puts them below"; `list/actions.spec.ts`, "gives back the page after the cursor, in the tab, the search and the order, and when it was read" | A lista não passa o filtro à ação ([`31`](evidence/breaks/31.txt)); A ação ignora o status e a busca ([`32`](evidence/breaks/32.txt)) |
| `tasks-filter`: "a cursor in the URL, of an old link, opens the first 20 tasks" | O cursor de um link antigo é ignorado | `list/task-list-query.spec.ts`, "drops the cursor of an old link: the first page" | Ler o cursor da URL ([`33`](evidence/breaks/33.txt)) |
| `tasks-layout`: "the assignee by the name only, the email in the tooltip" | O responsável só pelo nome, com o email no tooltip | `list/task-list-view.spec.tsx`, "CA-12 shows the assignee by the name only, and the author only by the avatar, named in its cell"; `src/components/identity/person.spec.tsx`, "shows only the name without `email`, the email still in the tooltip" | Mostrar o email na célula ([`34`](evidence/breaks/34.txt)); Tirar o email do tooltip ([`35`](evidence/breaks/35.txt)) |
| `tasks-list`: "with a session the API refused, goes to the login" | A sessão recusada pela API vai ao login, que volta à lista | e2e `tasks-filter.e2e-spec.ts`, "with a session the API refused, the login comes back to the tab, the search and the order" | A lista mostra um erro no lugar de ir ao login ([`39`](evidence/breaks/39.txt)) |

## Desvios do contrato ou do plano

Nenhum. O código de `apps/web/src/` que não é teste não mudou, nenhum teste do Vitest saiu ou perdeu asserção, e nenhum dos e2e retirados fazia uma leitura do axe.

## Observações de convenção

Em `reviews/round-01.md`: o título do aviso como texto, na lista, é provado pelo componente que ela divide com a página da tarefa; e os formulários mantêm mais de um erro no e2e, porque esses testes são donos de leituras do axe.

## Pendências

- O passo 9 do plano, do orquestrador: o pull request com a tabela no corpo e a mediana de 3 execuções do CI, comparada aos 5 min 23 s da `03-regra-e-varreduras`.

## Rodadas

Uma, sem correções.
