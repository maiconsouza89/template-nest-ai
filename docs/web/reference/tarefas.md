# Tarefas no web

Referência das três páginas de tarefas do web: o que cada uma mostra, os formulários, as Server Actions e o que aparece em cada resposta da API. As tarefas são sempre as da [organização ativa](organizacao-ativa.md). As rotas, os campos, os limites e os erros são os de [Tarefas](../../api/reference/tarefas.md), na API.

| Página | Caminho | Acesso | Server Actions |
|---|---|---|---|
| Lista | `/tasks` | exige sessão | nenhuma |
| Nova tarefa | `/tasks/new` | exige sessão | `createTaskAction` |
| Tarefa | `/tasks/<id>` | exige sessão | `updateTaskAction` e `deleteTaskAction` |

A [navegação principal](shell.md#navegação-principal) do menu lateral tem o link **Tarefas**, para `/tasks`, marcado em `/tasks` e nas páginas abaixo dele. As páginas de tarefas abrem dentro do [shell](shell.md).

O código fica na feature `apps/web/src/features/tasks/`, com um [fluxo](arquitetura.md#fluxos-de-uma-feature) por pasta. As páginas, em `apps/web/src/app/tasks/`, só compõem o que os fluxos exportam.

| Pasta | O fluxo | Ação |
|---|---|---|
| `list/` | A lista de `/tasks`, com o filtro, a paginação e o aviso da lista. | — |
| `create/` | O formulário de `/tasks/new` e a conferência da sessão e da organização ativa da página. | `createTaskAction` |
| `detail/` | A tarefa, o cabeçalho dela e o aviso da página. | — |
| `edit/` | O formulário de edição. | `updateTaskAction` |
| `delete/` | A seção **Excluir tarefa**, com a confirmação. | `deleteTaskAction` |

Na raiz da feature fica o que os fluxos dividem:

| Arquivo | O que tem |
|---|---|
| `task.ts` | Os tipos `Task` e `TaskStatus`, do schema da API; `TASK_STATUSES` e `statusLabel()`; `formatDateTime()`; `taskPath(id)`. |
| `task-fields.ts` | Os campos que os formulários de criar e de editar dividem: `TASK_FIELDS`, `TASK_OPTIONAL_FIELDS`, `TASK_LABELS`, `TASK_LIMITS` e `TASK_MESSAGES`; `toDueAt()` e `toLocalInput()`, a conversão do prazo. Sem Zod: o navegador importa o arquivo. |
| `task-problems.ts` | `TASK_PROBLEMS`, o tipo `TaskRefusedState` e `refusedState()`; veja [Mensagens dos erros da API](#mensagens-dos-erros-da-api). |
| `find-task.api.ts` | `findTask()`, o `GET` de uma tarefa, que a página e a edição usam. |
| `no-organization.tsx` | `NoOrganization`: "Você não é membro de nenhuma organização." e o link **Criar organização**, para [`/organizations/new`](organizacoes.md#criar-organização). |

- **Status.** `todo` aparece como "A fazer", `doing` como "Em andamento" e `done` como "Concluída".
- **Datas.** `formatDateTime()` mostra o dia e a hora no horário de Brasília (`America/Sao_Paulo`), como `dd/mm/aaaa hh:mm`.
- **Sem papel.** Todo membro vê e altera todas as tarefas da organização: as páginas não escondem nenhuma ação por [papel na organização](../../api/reference/tarefas.md#quem-pode-chamar).
- **A organização é sempre a ativa, e nunca um valor do formulário ou da URL.** Cada página e cada ação a lê com [`readActiveOrganization()`](organizacao-ativa.md#estados).
- **A feature não importa `organizations` nem `active-organization`.** O texto de quem não tem organização se repete em `no-organization.tsx`, de propósito: uma feature não importa outra.

## Sem organização ativa

As três páginas e as três ações começam pela sessão e pela organização ativa. O que cada [estado](organizacao-ativa.md#estados) dá:

| Estado | Lista e Tarefa | Nova tarefa | Ações |
|---|---|---|---|
| Sem cookie de sessão | Vai para o login, com `next` de volta para a página. | O mesmo. | O mesmo. |
| `signed-out`: a API recusou a sessão (401) | Vai para [`/session/end`](sessao.md#sessão-recusada), que apaga o cookie e leva ao login. | O mesmo. | `endRefusedSession()`: apaga o cookie e vai para o login. |
| `none`: a conta não é membro de nenhuma organização | O título da página, "Você não é membro de nenhuma organização." e o link **Criar organização**. | O mesmo texto e o mesmo link, acima do formulário, que continua na página. | Criar e salvar renderizam a página de novo e mostram "Algo deu errado. Tente de novo." no formulário; excluir vai para `/tasks`. |
| `choose`: várias organizações e nenhuma ativa | Só o título da página, atrás do [modal](organizacao-ativa.md#modal) do layout. | Só o formulário, atrás do modal. | Como em `none`. |
| `unavailable`: a API não respondeu | "Não foi possível carregar as tarefas. Tente de novo em instantes." na lista; "Não foi possível carregar a tarefa. Tente de novo em instantes." na tarefa. | "Não foi possível carregar a organização ativa. Tente de novo em instantes.", acima do formulário. | Como em `none`. |

## Lista

`/tasks` mostra as tarefas da organização ativa, 20 por página, em ordem de criação. O `TaskList`, de `list/task-list.tsx`, chama `GET /organizations/<id>/tasks` a cada requisição e entrega a página ao `TaskListView`, de `list/task-list-view.tsx`.

| Estado | O que aparece |
|---|---|
| Sempre que há lista | O título "Tarefas da `<organização>`", o link **Nova tarefa**, para [`/tasks/new`](#nova-tarefa), e o [filtro por status](#filtro-e-paginação). |
| Com tarefas | Uma linha por tarefa: o título, que é um link para `/tasks/<id>`, o status e, quando ela tem prazo, "Prazo: `<dd/mm/aaaa hh:mm>`". |
| Há mais páginas | O link **Próxima página**. |
| Nenhuma tarefa, sem filtro | "Nenhuma tarefa nesta organização." |
| Nenhuma tarefa com o status do filtro | "Nenhuma tarefa com o status `<status>`.", como "Nenhuma tarefa com o status Concluída." |
| Página vazia depois de um cursor | "Não há mais tarefas." e o link **Voltar à primeira página**, que mantém o filtro. Acontece quando as tarefas que vinham depois do cursor foram excluídas. |
| `?notice=task-deleted&title=<título>` ou `?notice=task-gone` | O [aviso da lista](#avisos), abaixo do título. |
| 403 `email_unverified` | O título "Tarefas" e o alerta "Confirme seu email para ver as tarefas.", com o link **Ir para a conta**. |
| A API não responde, ou recusa a lista por outro motivo | O título "Tarefas" e o alerta "Não foi possível carregar as tarefas. Tente de novo em instantes." |
| Sem sessão, ou 401 | Vai para o login, que volta à lista; veja [Filtro e paginação](#filtro-e-paginação). |

### Filtro e paginação

O filtro e a página ficam na URL, e os dois são links comuns. Quem os lê e os escreve é `list/task-list-query.ts`: `taskListQueryOf(searchParams)` e `taskListPath({ status, cursor })`.

| Parâmetro | O que é |
|---|---|
| `status` | `todo`, `doing` ou `done`: só as tarefas nesse status. Sem ele, ou com um valor que não é um status, todas. |
| `cursor` | O `nextCursor` da página anterior, o id da última tarefa dela; sem ele, a primeira página. Veja a [paginação por cursor](../../api/reference/banco-de-dados.md#paginação) da API. |

- **O filtro** é um `<nav>` com o rótulo "Filtrar por status" e os links **Todas**, **A fazer**, **Em andamento** e **Concluída**. O escolhido tem `aria-current="page"`. Cada link leva à primeira página do status.
- **Próxima página** mantém o filtro: `/tasks?status=todo&cursor=<id>`.
- **Um status que não existe não vai à API**, que o recusaria: a lista mostra todas as tarefas, com **Todas** como o escolhido.
- **Um parâmetro repetido na URL não vale** como status nem como cursor.
- **O login volta ao filtro, na primeira página.** O `next` leva o `status` e deixa o `cursor` de fora: ele é uma tarefa da organização ativa de agora, e o login pode terminar em outra.
- **Os links da página deixam o aviso de fora:** depois de um filtro ou de **Próxima página**, o alerta some.

## Nova tarefa

`/tasks/new` cria uma tarefa na organização ativa, por `POST /organizations/<id>/tasks`. A página tem o título "Nova tarefa", o link **Voltar às tarefas** e o formulário `create/create-task-form.tsx`, com o botão **Criar tarefa**.

| Campo | Controle e atributos | Mensagens |
|---|---|---|
| Título | `<input>`, obrigatório, até 200 caracteres | "Informe o título da tarefa", "Use um título de 1 a 200 caracteres", "Já existe uma tarefa com este título na organização" |
| Descrição | `<textarea>`, opcional, até 2000 caracteres | "Use uma descrição de até 2000 caracteres" |
| Status | `<select>` nativo com os três status; começa em "A fazer" | "Valor inválido." |
| Prazo | `<input type="datetime-local">`, opcional | "Informe um prazo válido" |

Os campos são os de `task-fields.ts`, os mesmos da [edição](#editar), com os componentes de [formulário](componentes.md#erros-de-formulário): `FormField`, `FormTextarea` e `FormSelect`.

A Server Action só recusa, sem chamar a API, o título vazio ou só de espaços e o prazo que não é uma data e hora. As outras regras são da API, e o 400 dela vira o erro de cada campo.

| Situação | Resultado |
|---|---|
| 201 | Vai para `/tasks/<id>?notice=task-created&title=<título>`, a página da tarefa nova, com o alerta "Tarefa `<título>` criada". O formulário não mostra o sucesso. |
| 400 `validation_error` | O erro em cada campo recusado. |
| 409 `task_title_taken` | O erro "Já existe uma tarefa com este título na organização", no campo Título. Os outros campos continuam preenchidos. |
| 403 `email_unverified` | O alerta "Confirme seu email para mudar as tarefas.", com o link **Ir para a conta**. |
| 429 `too_many_requests` | O alerta "Muitas tentativas. Aguarde um minuto e tente de novo." |
| Outra recusa, ou a API não responde | O alerta "Algo deu errado. Tente de novo." |
| Sem sessão, ou 401 | Vai para o login, com `next=/tasks/new`, e volta para a página depois do login. |

- **O título do alerta** é "Não foi possível criar a tarefa"; com erros de campo, "Corrija os campos para criar a tarefa".
- **O que vai à API:** o título e o status sempre; a descrição e o prazo só quando preenchidos. A tarefa nasce sem os que ficaram vazios.
- **O título do aviso é o que a API devolveu**, já sem os espaços das pontas.
- **O título é único na organização, e quem decide é a API:** o web não confere antes de enviar.
- **A sessão e a organização ativa são conferidas por um componente à parte**, o `CreateTaskGate`, de `create/create-task-gate.tsx`, dentro de um `<Suspense>`: com uma organização ativa, ele não mostra nada. O formulário fica fora do `<Suspense>`; veja [Sem JavaScript](#sem-javascript).

### Prazo

O `datetime-local` do navegador não tem fuso. O web lê e mostra o prazo como o relógio de Brasília (`America/Sao_Paulo`), qualquer que seja o fuso do servidor ou do navegador.

| Função, de `task-fields.ts` | O que faz |
|---|---|
| `toDueAt(local)` | O instante, em ISO 8601 UTC, do valor do campo: `2026-12-24T09:00` vira `2026-12-24T12:00:00.000Z`. `undefined` para o campo vazio, para o que não é data e hora e para um dia que o mês não tem. |
| `toLocalInput(iso)` | O valor do campo para um prazo da API: até os minutos, ou até os segundos quando o prazo os tem, para um salvamento não os perder. |

### Quebras de linha

Um formulário envia as quebras de linha de um `<textarea>` como `\r\n`. As ações de criar e de salvar as trocam por `\n` antes de enviar: o limite de 2000 caracteres, da API e do campo, conta cada quebra como um caractere.

## Tarefa

`/tasks/<id>` mostra uma tarefa da organização ativa, com o formulário de edição e a exclusão. O `TaskDetail`, de `detail/task-detail.tsx`, chama `GET /organizations/<id>/tasks/<id>` a cada requisição e entrega a tarefa às seções, que a página passa como uma função em `children`.

| Estado | O que aparece |
|---|---|
| A tarefa é da organização ativa | As seções abaixo. |
| 404, ou o 400 de um id que não é UUID | "Tarefa não encontrada", com "Ela não existe ou não é da organização ativa." e o link **Ver as tarefas**. A página é o `not-found.tsx` da rota, que o `notFound()` do Next serve. A tarefa de outra organização, inclusive de outra organização da própria conta, aparece assim: a página não diz qual dos dois casos é. |
| 403 `email_unverified` | O título "Tarefa" e o alerta "Confirme seu email para ver as tarefas.", com o link **Ir para a conta**. |
| A API não responde | O título "Tarefa" e "Não foi possível carregar a tarefa. Tente de novo em instantes." |
| Sem sessão, ou 401 | Vai para o login, com `next` de volta para a página. |

As seções, na ordem da página:

| Seção | Componente |
|---|---|
| Cabeçalho: o título da tarefa, "Criada em `<dd/mm/aaaa hh:mm>`" e o link **Voltar às tarefas** | `TaskHeader`, de `detail/` |
| Aviso da página, quando a URL tem `notice` | `TaskNotice`, de `detail/` |
| Formulário de edição | `EditTaskForm`, de `edit/` |
| Excluir tarefa | `DeleteTask`, de `delete/` |

### Editar

O formulário `edit/edit-task-form.tsx` chega com o que a tarefa tem em cada campo, o prazo no horário de Brasília, e o botão **Salvar tarefa**. Os campos são os de [Nova tarefa](#nova-tarefa); é nele que o status muda. A ação é a `updateTaskAction`, por `PATCH /organizations/<id>/tasks/<id>`.

A API não apaga uma descrição nem um prazo gravados: o `PATCH` recusa `null`. Por isso a ação trata o campo vazio assim:

| O campo chega vazio e a tarefa | O que a ação faz |
|---|---|
| não tem o valor gravado | Deixa o campo fora do `PATCH`. |
| tem o valor gravado | Não chama o `PATCH` e mostra o erro no campo: "A descrição gravada não pode ser apagada" ou "O prazo gravado não pode ser apagado". |

Para distinguir os dois casos, a ação lê a tarefa de novo, com `findTask()`, só quando a descrição ou o prazo chegam vazios.

| Situação | Resultado |
|---|---|
| 200 | O alerta "Tarefa salva", no formulário, com os campos como a API os gravou, e a página renderizada de novo (`refresh()`), com o título novo no cabeçalho. |
| 400 `validation_error` | O erro em cada campo recusado. |
| 409 `task_title_taken` | O erro "Já existe uma tarefa com este título na organização", no campo Título. A tarefa continua como estava. |
| 404 `task_not_found` | O alerta "A tarefa não existe mais." |
| 403 `email_unverified` | O alerta "Confirme seu email para mudar as tarefas.", com o link **Ir para a conta**. |
| 429 `too_many_requests` | O alerta "Muitas tentativas. Aguarde um minuto e tente de novo." |
| Outra recusa, ou a API não responde | O alerta "Algo deu errado. Tente de novo." |
| Sem sessão, ou 401 | Vai para o login, que volta à página da tarefa. |

- **O título do alerta** é "Não foi possível salvar a tarefa"; com erros de campo, "Corrija os campos para salvar a tarefa".
- **O que vai à API:** o título e o status sempre, mesmo sem mudança; a descrição e o prazo só quando preenchidos.
- **A Server Action recusa sem chamar a API** o título vazio ou só de espaços e o prazo que não é uma data e hora, como na criação.
- **O alerta "Tarefa salva" some** quando uma nova tentativa para no navegador com erros de campo.

### Excluir

A seção **Excluir tarefa** tem o link **Excluir tarefa**, para `?delete=1`. Com o parâmetro, a seção mostra a confirmação "Excluir a tarefa `<título>`?", com os botões **Excluir** e **Voltar**. O passo é o [`ConfirmCard`](componentes.md#confirmação), um estado da URL, sem diálogo, como nas [organizações](organizacoes.md#confirmação).

| Situação | Resultado |
|---|---|
| 204 | Vai para `/tasks?notice=task-deleted&title=<título>`, com o alerta "Tarefa `<título>` excluída". |
| 404 `task_not_found` | Vai para `/tasks?notice=task-gone`, com o alerta de erro "A tarefa não existe mais.": ela já tinha sido excluída, por outra aba, e a página dela só mostraria "não encontrada". |
| 404 `organization_not_found` | Vai para `/tasks`, sem aviso: a conta não é mais membro da organização ativa, e a lista mostra o estado de agora. |
| Outra recusa, ou a API não responde | Volta para `/tasks/<id>?notice=action-refused&problem=<código>`, com a mensagem do código, como erro. |
| Sem sessão, ou 401 | Vai para o login, que volta à página da tarefa. |

- **O texto da confirmação vem da API, e não da URL:** o título é o que a página acabou de ler. Um link forjado com `?delete=1` mostra o que de fato vai excluir.
- **Voltar é um link** para a página sem o parâmetro.
- **O link e a confirmação não rolam a página** (`scroll={false}`).

## Avisos

Uma ação que redireciona leva o nome do aviso na query string. Os nomes e os caminhos ficam em `apps/web/src/lib/navigation.ts`, no grupo `/tasks`, como em [Arquitetura](arquitetura.md#caminhos-com-aviso-ou-com-token). Na lista, quem os lê é o `taskListNoticeOf()`, de `list/task-list-notice.ts`; na página da tarefa, o `TaskNotice`, de `detail/task-notice.tsx`.

| Caminho | Aviso | Quem redireciona |
|---|---|---|
| `/tasks?notice=task-deleted&title=<título>` | "Tarefa `<título>` excluída" | `deleteTaskAction` |
| `/tasks?notice=task-gone` | "A tarefa não existe mais.", como erro | `deleteTaskAction` |
| `/tasks/<id>?notice=task-created&title=<título>` | "Tarefa `<título>` criada" | `createTaskAction` |
| `/tasks/<id>?notice=action-refused&problem=<código>` | A mensagem do código, como erro; sem o código, "Algo deu errado. Tente de novo." | `deleteTaskAction` |

- **O título do aviso vem da query string** e aparece só como texto: a tarefa excluída não existe mais, e a página não tem como pedi-la à API. Uma query forjada mostra um texto falso de sucesso e não tem outro efeito.
- **Só o código do problema vai na query.** O `detail` da API, em inglês, nunca chega à tela.
- **Salvar mostra o sucesso e os erros no próprio formulário**, sem redirecionar. Criar mostra os erros no formulário e o sucesso na página da tarefa nova.
- Um aviso de sucesso sem o título, ou um `notice` que a página não conhece, não mostra nada.

## Mensagens dos erros da API

As mensagens ficam em `TASK_PROBLEMS`, de `task-problems.ts`, para o `problemMessage()` de [Componentes](componentes.md#erros-de-formulário). Os códigos que todo formulário divide, como `too_many_requests`, continuam em `apps/web/src/lib/api/problems.ts`.

| Código | Mensagem |
|---|---|
| `task_title_taken` | "Já existe uma tarefa com este título na organização", no campo Título |
| `task_not_found` | "A tarefa não existe mais." |
| `email_unverified` | "Confirme seu email para mudar as tarefas.", com o link **Ir para a conta**, nas ações. Na lista e na página da tarefa, "Confirme seu email para ver as tarefas." |

Toda rota de tarefas, inclusive a lista, exige o email verificado.

`refusedState()` monta o estado de um formulário recusado: o título repetido no campo dele, os erros de campo de um `validation_error` ou o erro do formulário, com `unverified` quando o código é `email_unverified`. Os campos continuam com o que o usuário enviou.

## Sem JavaScript

A lista e a página de uma tarefa precisam de JavaScript: tudo o que mostram depende da API e chega por streaming, dentro de `<Suspense>`. Sem JavaScript, cada uma mostra "Para ver e gerir as tarefas, ligue o JavaScript do navegador.", num `<noscript>` fora do `<Suspense>`, como as [páginas de organizações](organizacoes.md#sem-javascript). O formulário de edição e a exclusão ficam dentro do `<Suspense>`: sem a tarefa, não têm sobre o que agir.

`/tasks/new` não depende de nada da API para mostrar o formulário: ele fica fora do `<Suspense>`, no HTML pré-renderizado, e a página não tem `<noscript>`. A Server Action confere a sessão e a organização ativa antes de chamar a API.

## Testes

| O quê | Onde |
|---|---|
| Os arquivos de dados, contra a [API falsa](testes.md#api-falsa) | `find-task.api.spec.ts`, `list/list-tasks.api.spec.ts`, `create/create-task.api.spec.ts`, `edit/update-task.api.spec.ts` e `delete/delete-task.api.spec.ts` |
| Os status, as datas e o caminho de uma tarefa | `task.spec.ts` |
| A conversão do prazo | `task-fields.spec.ts` |
| As mensagens e o estado de um formulário recusado | `task-problems.spec.ts` |
| O filtro e o cursor da URL, o aviso e a view da lista | `list/task-list-query.spec.ts`, `list/task-list-notice.spec.ts` e `list/task-list-view.spec.tsx` |
| O cabeçalho e o aviso da página da tarefa | `detail/task-header.spec.tsx` e `detail/task-notice.spec.tsx` |
| A Server Action de salvar, com o `redirect` e o cliente trocados por mocks | `edit/actions.spec.ts` |
| Os caminhos com aviso | `src/lib/navigation.spec.ts` |
| A lista no navegador: as tarefas, a lista vazia, a conta sem organização, o email não verificado e a ida ao login e a volta | `test/e2e/tasks-list.e2e-spec.ts` |
| O filtro, a página seguinte e a API fora do ar | `test/e2e/tasks-filter.e2e-spec.ts` |
| Criar: o sucesso com o aviso, só o título, o título de espaços, o título repetido, o email não verificado e a conta sem organização | `test/e2e/task-create.e2e-spec.ts` |
| A página da tarefa, a não encontrada e a edição, com o que não pode ser apagado | `test/e2e/task-edit.e2e-spec.ts` |
| Excluir, a tarefa que já não existe, os avisos da lista e a página sem JavaScript | `test/e2e/task-delete.e2e-spec.ts` |

Os controles da API falsa para as tarefas e os helpers `createTask()`, `deleteTaskBehind()` e `readTasks()` estão em [Testes](testes.md#api-falsa).
