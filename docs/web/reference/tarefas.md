# Tarefas no web

Referência das três páginas de tarefas do web: o que cada uma mostra, os formulários, as Server Actions e o que aparece em cada resposta da API. As tarefas são sempre as da [organização ativa](organizacao-ativa.md). As rotas, os campos, os limites e os erros são os de [Tarefas](../../api/reference/tarefas.md), na API.

| Página | Caminho | Acesso | Server Actions |
|---|---|---|---|
| Lista | `/tasks` | exige sessão | `loadMoreTasksAction` |
| Nova tarefa | `/tasks/new` | exige sessão | `createTaskAction` |
| Tarefa | `/tasks/<id>`, e `/tasks/<id>?edit=1` com o formulário | exige sessão | `updateTaskAction` e `deleteTaskAction` |

A [navegação principal](shell.md#navegação-principal) do menu lateral tem o link **Tarefas**, para `/tasks`, marcado em `/tasks` e nas páginas abaixo dele. As páginas de tarefas abrem dentro do [shell](shell.md), cada uma com a [barra da página](#barra-da-página). As três precisam de [JavaScript](#sem-javascript). O visual segue os frames do fluxo de tarefas do arquivo Figma `andaime-ai`, nas páginas "Telas no computador" (1440) e "Telas no celular" (390); os tokens estão em [Tema](tema.md#tokens-e-o-figma).

O código fica na feature `apps/web/src/features/tasks/`, com um [fluxo](arquitetura.md#fluxos-de-uma-feature) por pasta. As páginas, em `apps/web/src/app/(app)/tasks/`, só compõem o que os fluxos exportam.

| Pasta | O fluxo | Ação |
|---|---|---|
| `list/` | A lista de `/tasks`: os chips de status, a busca, a ordenação, a tabela, a lista do celular, **Nova tarefa**, o primeiro uso, **Carregar mais**, o Skeleton e o aviso da lista. | `loadMoreTasksAction` |
| `create/` | O formulário de `/tasks/new` e a conferência da sessão e da organização ativa da página. | `createTaskAction` |
| `detail/` | A tarefa em leitura, em duas colunas, o título dela, o link **Editar** e as ações da barra, o conteúdo da página e o aviso. | — |
| `edit/` | O formulário de edição, em `?edit=1`. | `updateTaskAction` |
| `delete/` | O botão **Excluir** e o diálogo que confirma. | `deleteTaskAction` |
| `search/` | A busca de tarefas da paleta de comandos; veja [Busca da paleta](#busca-da-paleta). | `searchTasksAction` |

A pasta `form/` não é um fluxo: tem os campos que os formulários de criar e de editar dividem, e faz parte da raiz da feature. Os fluxos podem importá-la, e ela não importa nenhum fluxo; veja a [exceção da regra `flow-not-to-flow`](arquitetura.md#regras-do-dependency-cruiser).

| Arquivo de `form/` | O que tem |
|---|---|
| `status-select.tsx` | `StatusSelect`: o campo Status, com os três status, sobre o [`FieldSelect`](componentes.md#erros-de-formulário), de `components/form/`. |
| `assignee-select.tsx` | `AssigneeSelect`: o campo Responsável, com "Sem responsável" e um membro por opção, pelo nome, com o email embaixo, também sobre o `FieldSelect`. |
| `due-field.tsx` | `DueField`: o campo Prazo, com o dia num calendário e a Hora ao lado; veja [Prazo](#prazo). |
| `list-assignable-members.api.ts` | `listAssignableMembers()`: os membros que o campo Responsável oferece; veja [Responsável](#responsável). |

Na raiz da feature fica o resto do que os fluxos dividem:

| Arquivo | O que tem |
|---|---|
| `task.ts` | Os tipos `Task` e `TaskStatus`, do schema da API; `TASK_STATUSES` e `statusLabel()`; `formatDateTime()`, `formatDate()`, `formatDue()` e `isOverdue()`; `taskPath(id)`. |
| `task-page.ts` | `taskEditPath(id)`, o caminho da tarefa com o formulário; `isEditing(query)`, que diz se a query pede o formulário; e `taskCrumbs(label?)`, o breadcrumb das páginas; veja [Barra da página](#barra-da-página). |
| `task-fields.ts` | Os campos que os formulários de criar e de editar dividem: `TASK_FIELDS`, `TASK_OPTIONAL_FIELDS`, `TASK_LABELS`, `TASK_LIMITS`, `TASK_MESSAGES` e o tipo `TaskFormValues`; `toDueAt()` e `toDueInputs()`, a conversão do prazo. Sem Zod: o navegador importa o arquivo. |
| `task-problems.ts` | `TASK_PROBLEMS`, o tipo `TaskRefusedState` e `refusedState()`; veja [Mensagens dos erros da API](#mensagens-dos-erros-da-api). |
| `task-status-badge.tsx` | `TaskStatusBadge`: o status num `Badge`, igual na lista e na página da tarefa. |
| `task-due.tsx` | `TaskDue`: o prazo, com "Vencido" quando passou; veja [Prazo vencido](#prazo-vencido). |
| `find-task.api.ts` | `findTask()`, o `GET` de uma tarefa, que a página e a edição usam. |
| `no-organization.tsx` | `NoOrganization`: "Você não é membro de nenhuma organização." e o link **Criar organização**, para [`/organizations/new`](organizacoes.md#criar-organização). |

- **Status.** `todo` aparece como "A fazer", `doing` como "Em andamento" e `done` como "Concluída". O `TaskStatusBadge` usa a variante `outline`, `secondary` e `default` do `Badge`, nessa ordem.
- **Datas.** `formatDateTime()` mostra o dia e a hora no horário de Brasília (`America/Sao_Paulo`), como `dd/mm/aaaa hh:mm`: é o formato de "Criada em". `formatDate()` mostra só o dia, `dd/mm/aaaa`, também no horário de Brasília: é o da linha "Criada por" da [leitura](#leitura). O prazo usa `formatDue()`; veja [Prazo](#prazo).
- **Sem papel.** Todo membro vê e altera todas as tarefas da organização: as páginas não escondem nenhuma ação por [papel na organização](../../api/reference/tarefas.md#quem-pode-chamar), nem por ser o autor ou o responsável.
- **A organização é sempre a ativa, e nunca um valor do formulário ou da URL.** Cada página e cada ação a lê com [`readActiveOrganization()`](organizacao-ativa.md#estados).
- **A feature não importa `organizations` nem `active-organization`.** O texto de quem não tem organização se repete em `no-organization.tsx`, e a leitura dos membros, em `form/list-assignable-members.api.ts`, de propósito: uma feature não importa outra.

## Barra da página

Cada página de tarefas começa pelo `PageBar`, de `src/components/layout/page-bar.tsx`, a [barra das páginas](shell.md#barra-da-página) do shell. No computador, ela fica no alto do painel, com o botão que recolhe o menu lateral, o breadcrumb e, à direita, as ações da página. No celular, onde a barra do layout tem o botão do menu e o breadcrumb não aparece, fica só a linha das ações, no alto do conteúdo; em `/tasks/new` e na página da tarefa, o link **Voltar às tarefas** vem antes delas. Abaixo da barra, o conteúdo vem no `PageBody`, de `page-body.tsx`, centrado no painel e com a largura do tipo da página: `list` e `detail` até 1240px (`max-w-310`), `form` até 760px.

| Página | Breadcrumb | Ações | Largura |
|---|---|---|---|
| Lista | "Tarefas" | **Nova tarefa**, no computador; no celular, ele [flutua](#lista). No primeiro uso, nenhuma. | `list` |
| Nova tarefa | **Tarefas**, o link para `/tasks`, / "Nova tarefa" | Nenhuma. | `form` |
| Tarefa, em leitura | **Tarefas** / o título da tarefa | **Editar** e **Excluir**, com 44px de altura no celular. | `detail` |
| Tarefa, em `?edit=1` | **Tarefas** / o título da tarefa | Nenhuma: o formulário tem as dele. | `form` |
| Tarefa carregando, não encontrada ou que não pôde ser mostrada | "Tarefas" | Nenhuma. | `detail` |

- **O breadcrumb sai de `taskCrumbs(label?)`**, de `task-page.ts`: sem `label`, só "Tarefas", como a página atual, sem link; com ele, **Tarefas**, o link para a lista, e o `label`, a página atual. É o caminho de volta à lista no computador: lá, as páginas não têm outro link para ela.
- **No celular, as páginas abaixo da lista voltam a ela pelo link Voltar às tarefas**, porque o breadcrumb fica escondido abaixo de 768px (`md`): `/tasks/new` e a página da tarefa, também em `?edit=1`. Quem o mostra é o `PageBar`, pelo `back` do primeiro item de `taskCrumbs()`; veja [Shell](shell.md#link-de-voltar-no-celular). Fica no alto do conteúdo, antes das ações, com a seta e 44px de altura.
- **Um título longo corta só o último item** do breadcrumb, com reticências; "Tarefas" nunca é cortado.

## Sem organização ativa

As três páginas e as quatro ações das páginas começam pela sessão e pela organização ativa; a [busca da paleta](#busca-da-paleta) tem regras próprias. O que cada [estado](organizacao-ativa.md#estados) dá:

| Estado | Lista e Tarefa | Nova tarefa | Ações |
|---|---|---|---|
| Sem cookie de sessão | Vai para o login, com `next` de volta para a página. | O mesmo. | O mesmo. |
| `signed-out`: a API recusou a sessão (401) | Vai para [`/session/end`](sessao.md#sessão-recusada), que apaga o cookie e leva ao login. | O mesmo. | `endRefusedSession()`: apaga o cookie e vai para o login. |
| `none`: a conta não é membro de nenhuma organização | O título da página, "Você não é membro de nenhuma organização." e o link **Criar organização**. | O mesmo texto e o mesmo link, sem o formulário. | Criar e salvar renderizam a página de novo e mostram "Algo deu errado. Tente de novo." no formulário; excluir e **Carregar mais** vão para `/tasks`. |
| `choose`: várias organizações e nenhuma ativa | Só o título da página, atrás do [modal](organizacao-ativa.md#modal) do layout. | O formulário, só com "Sem responsável" no campo Responsável, atrás do modal. | Como em `none`. |
| `unavailable`: a API não respondeu | "Não foi possível carregar as tarefas. Tente de novo em instantes." na lista; "Não foi possível carregar a tarefa. Tente de novo em instantes." na tarefa. | "Não foi possível carregar a organização ativa. Tente de novo em instantes.", sem o formulário. | Como em `none`; **Carregar mais** mantém a lista e mostra o [alerta](#carregar-mais). |

## Lista

`/tasks` mostra as tarefas da organização ativa, 20 de cada vez, da criação mais nova para a mais antiga por padrão. O `TaskList`, de `list/task-list.tsx`, faz duas chamadas a cada requisição, ao mesmo tempo: `GET /organizations/<id>/tasks`, a primeira página, e `GET /organizations/<id>/tasks/counts`, as contagens. Entrega as duas ao `TaskListView`, de `list/task-list-view.tsx`, com o instante em que a página foi montada.

De cima para baixo, quando há lista:

| Parte | O que é |
|---|---|
| Barra da página | O breadcrumb "Tarefas" e, no computador, **Nova tarefa**, o link, com cara de botão, para [`/tasks/new`](#nova-tarefa); veja [Barra da página](#barra-da-página). |
| Título | "Tarefas da `<organização>`". |
| Aviso | O [aviso da lista](#avisos), quando a URL tem `notice`. |
| Chips, busca e ordenação | O `TaskToolbar`, de `list/task-list-view.tsx`: os chips **Todas**, **A fazer**, **Em andamento** e **Concluída**, cada um com a contagem num selo, o campo "Buscar tarefas", com o botão **Buscar**, e o menu da ordenação; veja [Chips de status](#chips-de-status), [Busca](#busca) e [Ordenação](#ordenação). A partir de 768px, ficam numa linha, a ordenação à direita, e quebram linha quando não cabem; abaixo disso, um embaixo do outro. |
| Tarefas | Uma tabela a partir de 768px e uma lista abaixo disso; veja [Tabela e lista do celular](#tabela-e-lista-do-celular). |
| **Carregar mais** | Enquanto há mais tarefas; veja [Carregar mais](#carregar-mais). |

- **No celular, Nova tarefa flutua no canto inferior direito** da janela, a 16px das bordas, com 48px de altura e a sombra do que flutua: é o `NewTaskLink` com `floating`, de `list/task-list-view.tsx`. A barra não tem a linha das ações (`phoneActions={false}`), e a lista deixa um espaço no fim, para a última tarefa e **Carregar mais** saírem de baixo do botão.
- **Os controles da lista têm 44px de altura no celular** e 36px no computador: o campo da busca, **Buscar**, a ordenação, **Carregar mais** pelo `CONTROL_HEIGHT`, de `list/task-list-look.ts`, e os botões do primeiro uso pelo `EmptyContent`. Os chips têm 44px no celular e 32px no computador; cada item da lista do celular, ao menos 44px.

Os estados da página:

| Estado | O que aparece |
|---|---|
| Carregando | O `TaskListSkeleton`, de `list/task-list-skeleton.tsx`, o `fallback` do `<Suspense>`: a barra da página, com **Nova tarefa** no computador; o título "Tarefas", sem o nome da organização, que chega com a lista; os chips sem contagem, a busca, a ordenação e seis linhas da tabela em `Skeleton`, o autor num círculo, tudo inerte (`inert`); e "Carregando…" para leitores de tela (`role="status"`). No celular, sem **Nova tarefa**, que só flutua na lista. |
| Com tarefas | As partes acima. |
| Nenhuma tarefa na organização: sem status, sem busca e sem resultado | O primeiro uso: só o título e "Nenhuma tarefa ainda", com "Crie a primeira tarefa da organização. Todos os membros veem e alteram as tarefas." e o botão **Criar a primeira tarefa**, para `/tasks/new`. Para quem pode convidar, o `owner` e o `admin` (`canInvite()`, de `src/lib/organization-roles.ts`), também **Convidar o time**, que leva à [aba Membros](organizacoes.md#aba-membros) da organização ativa. Os chips, a busca, a ordenação e a tabela não aparecem, nem o **Nova tarefa** da barra ou o que flutua no celular. |
| Nenhuma tarefa no status ou na busca | Os chips, a busca e a ordenação, e "Nenhuma tarefa encontrada". Com busca, também "Nenhuma tarefa tem “`<busca>`” no título." e o botão **Limpar busca**, que leva à lista sem a busca, no mesmo status e na mesma ordenação. |
| A contagem não veio | A lista inteira, com os chips sem os números. |
| `?notice=task-deleted&title=<título>` ou `?notice=task-gone` | O [aviso da lista](#avisos): o primeiro num toast, o segundo num alerta abaixo do título. |
| 403 `email_unverified` | O título "Tarefas" e o alerta "Confirme seu email para ver as tarefas.", com o link **Ir para a conta**. |
| A API não responde, ou recusa a lista por outro motivo | O título "Tarefas" e o alerta "Não foi possível carregar as tarefas. Tente de novo em instantes." |
| Sem sessão, ou 401 em qualquer das duas chamadas | Vai para o login, que volta à lista; veja [O que fica na URL](#o-que-fica-na-url). |

Os componentes são o `Table`, o `InputGroup`, o `Empty`, o `DropdownMenu`, o `Badge`, o `Avatar`, o `Tooltip` e o `Skeleton` do [shadcn/ui](componentes.md#shadcnui), e o `StatusChips`, de `src/components/navigation/status-chips.tsx`.

### O que fica na URL

O status, a busca e a ordenação ficam na URL; a posição na lista, não. Quem lê e escreve os parâmetros é `list/task-list-query.ts`: `taskListQueryOf(searchParams)` devolve `{ status?, q?, sort }`, e `taskListPath({ status, q, sort })` monta o caminho.

| Parâmetro | O que é |
|---|---|
| `status` | `todo`, `doing` ou `done`: o chip escolhido. Sem ele, ou com um valor que não é um status, **Todas**. |
| `q` | A busca: uma parte do título. Os espaços das pontas saem, e o texto é cortado nos 200 caracteres que a API aceita. Vazia, não há busca. |
| `sort` | `newest`, `oldest` ou `due`. Sem ele, ou com um valor desconhecido, `newest`. O `taskListPath()` deixa o padrão fora da URL. |

- **Um valor que a API recusaria não vai à API:** a lista o trata como ausente, em vez de mostrar um erro.
- **Um parâmetro repetido na URL não vale** como status, busca nem ordenação.
- **O cursor não fica na URL.** Um link da lista abre sempre as 20 primeiras tarefas: quem o compartilha manda o status, a busca e a ordenação, e não a posição. Recarregar a página volta às 20 primeiras.
- **Um `?cursor=` de um link antigo é ignorado:** a página abre as 20 primeiras.
- **O login volta ao status, à busca e à ordenação.** O `next` é o `taskListPath()` da URL.
- **Os links da página deixam o aviso de fora:** depois de um chip, de uma busca ou de uma ordenação, o alerta de erro some. O aviso de sucesso sai da URL logo que o toast aparece; veja [Avisos](#avisos).

### Chips de status

Os chips são o `StatusChips`, de `src/components/navigation/status-chips.tsx`, montado pelo `TaskStatusChips`, de `list/task-list-view.tsx`: uma navegação com o nome "Status das tarefas", em que cada chip é um link. O escolhido vem preenchido, com `aria-current="page"`.

- Cada chip leva à lista do status dele, e mantém a busca e a ordenação.
- A contagem fica num selo dentro do chip, e o nome do link é o rótulo e a contagem, como "Todas 12". Ela vem de [`GET /tasks/counts`](../../api/reference/tarefas.md#get-taskscounts), por `countTasks()`, de `list/count-tasks.api.ts`. Respeita a busca e ignora o status: com `?q=relat`, os chips mostram quantas tarefas com "relat" há em cada status.
- A contagem e a lista são duas leituras. Outra pessoa pode criar ou excluir uma tarefa entre elas, e os números discordam da lista até a próxima leitura.
- **No celular, os chips ficam numa linha que rola para o lado**, sem barra de rolagem, com a borda direita esmaecida enquanto um chip fica escondido à direita; no fim da linha, a borda volta ao normal. A partir de 768px (`md`), os chips quebram linha quando não cabem.

### Busca

A busca é um formulário `GET` para `/tasks` (o `Form` do `next/form`, com `role="search"`), em `list/task-search.tsx`: um campo com o texto de exemplo e o nome acessível "Buscar tarefas" e o botão **Buscar**.

- Vale ao enviar, por Enter ou pelo botão, e não a cada tecla.
- Mantém o status e a ordenação, em campos escondidos, e começa com a busca da URL.
- Procura só no título, sem diferença entre maiúsculas e minúsculas; acentos contam. A regra é a da [API](../../api/reference/tarefas.md#busca).
- O campo aceita até 200 caracteres (`maxLength`). Ocupa a largura do celular e tem 260px no computador.

### Ordenação

A ordenação é um menu, em `list/task-sort.tsx`: um botão com a opção escolhida e o nome acessível "Ordenação: `<opção>`", como "Ordenação: Mais recentes", que abre as três opções, a escolhida marcada.

| Opção | `sort` | Ordem |
|---|---|---|
| **Mais recentes** | `newest`, o padrão | Da criação mais nova para a mais antiga. |
| **Mais antigas** | `oldest` | Da criação mais antiga para a mais nova. |
| **Prazo mais próximo** | `due` | Do prazo mais próximo ao mais distante; as sem prazo no fim. As vencidas vêm primeiro: um prazo que já passou é o menor de todos. |

- Escolher outra opção navega para a lista nessa ordenação, da primeira página, e mantém o status e a busca.
- O menu abre dentro da página, e não no `<body>`, pela prop `container` do [`DropdownMenuContent`](componentes.md#o-que-o-template-mudou).

### Tabela e lista do celular

O `TaskListItems`, de `list/task-list-items.tsx`, renderiza as duas formas, e o CSS mostra uma delas: a tabela a partir de 768px (`md`), a lista abaixo disso.

| Forma | Arquivo | O que mostra de cada tarefa |
|---|---|---|
| Tabela | `list/task-table.tsx` | As colunas **Título** (o link para `/tasks/<id>`), **Status** (o badge), **Responsável**, **Prazo** e **Autor**; veja [Pessoas](#pessoas). Um título longo é cortado com reticências. As colunas têm larguras fixas, de 160px (Status), 220px (Responsável e Prazo) e 88px (Autor), e o Título fica com o resto; as linhas têm 48px. A tabela tem ao menos 808px: num painel mais estreito, ela rola para o lado dentro da caixa dela. |
| Lista do celular | `list/task-cards.tsx` | Um item por tarefa: o título inteiro, em quantas linhas precisar; embaixo, o status, o prazo, quando a tarefa tem um, e o avatar do responsável, à direita. O autor não aparece. |

- **A linha inteira da tabela abre a tarefa.** O título é o único link da linha, e o `::after` dele cobre a linha toda (`TASK_LINK`, de `list/task-list-look.ts`, sobre o `STRETCHED_LINK` de `src/components/navigation/stretched-link.ts`): um clique em qualquer ponto dela abre a tarefa, também sem JavaScript e numa aba nova, e o anel do foco contorna a linha. Os gatilhos dos tooltips do Responsável e do avatar do Autor ficam acima do link (`ABOVE_TASK_LINK`), para o ponteiro e o foco do teclado abrirem o tooltip. O clique neles, e no avatar do Responsável, também abre a tarefa: a linha passa ao link o clique que ele não recebeu, com as teclas apertadas (`passToRowLink`, de `list/task-table.tsx`). Ficam de fora o clique num controle da própria linha, o clique dentro de um tooltip aberto e o que termina uma seleção de texto, como a do nome. Esse repasse precisa de JavaScript, como a lista inteira.
- **No celular, o item inteiro abre a tarefa**, do mesmo jeito, inclusive tocando o avatar do responsável, que deixa o toque passar para o link (`pointer-events: none`).

### Pessoas

O responsável e o autor aparecem pelo [`Person`](componentes.md#pessoas-e-organizações), de `src/components/identity/person.tsx`, a mesma peça dos membros e dos convites de uma organização: o avatar, com a foto da conta ou as duas letras, o nome em cima e o email embaixo, menor. Uma conta sem nome mostra "Sem nome" em cinza no lugar dele.

| Onde | Responsável | Autor |
|---|---|---|
| Tabela | O `Person` só com o nome (`email={false}`); o nome e o email ficam no tooltip. | Só o avatar, o `TaskAuthor`, de `list/task-author.tsx`. |
| Lista do celular | Só o avatar, com "Responsável: `<nome>`" para leitores de tela; sem responsável, nada na tela e "Sem responsável" para leitores de tela. | Não aparece. |
| [Página da tarefa](#leitura) | O `Person`, com o nome e o email. | O `Person`, com o nome e o email. |

- Um nome ou um email que não cabe é cortado com reticências, e os dois aparecem inteiros num tooltip, ao passar o mouse ou ao focar as linhas pelo teclado: elas são texto, e não um botão, com `tabIndex={0}`, para o Tab chegar a elas. O tooltip abre dentro do `<main>` da página, pela prop `container` do [`TooltipContent`](componentes.md#o-que-o-template-mudou).
- O avatar do `Person` é decorativo (`aria-hidden`), e a foto tem o texto alternativo vazio: repete o nome ou o email, que é o que um leitor de tela lê. O campo Responsável mostra só o texto, sem a foto.
- **O avatar do autor, na tabela, é uma imagem com o nome da conta** (`role="img"`), no Tab, e o tooltip dele mostra o nome e o email, como o do `Person`. A célula tem o nome "Autor: `<nome>`" (`authorLabel()`).
- Uma tarefa sem responsável mostra "Sem responsável". Uma cujo autor teve a conta excluída mostra "Conta excluída", o padrão do `Person` sem pessoa; na tabela, o avatar dela é um círculo tracejado com uma pessoa dentro, com "Conta excluída" no tooltip e "Autor: Conta excluída" na célula.

### Prazo vencido

Uma tarefa está vencida quando o prazo já passou e ela não está Concluída; é o `isOverdue()`, de `task.ts`. O `TaskDue` mostra o prazo vencido em vermelho, com o texto "Vencido" ao lado, na tabela, na lista do celular e na [página da tarefa](#tarefa).

- O "agora" é o instante em que o servidor leu a página, e não o relógio do navegador.
- Cada página trazida por **Carregar mais** usa o "agora" da própria leitura: uma tarefa que venceu entre duas leituras aparece como estava quando a página dela foi lida.
- Um prazo igual ao "agora" ainda não venceu.
- Um prazo sem hora é às 23:59 do dia: "vence hoje" só é vencido depois das 23:59 de hoje, no horário de Brasília.
- Sem prazo, a tabela e a página da tarefa mostram um travessão; a lista do celular não mostra nada no lugar.

### Carregar mais

Abaixo das tarefas, o botão **Carregar mais** acrescenta as 20 seguintes embaixo das que já estão na tela. Ele chama a Server Action `loadMoreTasksAction(filter, cursor, organizationId)`, de `list/actions.ts`, com o status, a busca e a ordenação da lista, o `nextCursor` da última página lida e o `id` da organização da lista.

| Situação | Resultado |
|---|---|
| A API devolve a página | As tarefas entram abaixo das que já estão na tela. Sem `nextCursor`, o botão some. |
| A API não responde, recusa a página ou a ação não chega ao servidor | A lista fica como está, e o alerta "Não foi possível carregar as tarefas. Tente de novo em instantes." aparece acima do botão, que continua lá. A tentativa seguinte que der certo tira o alerta. |
| A organização ativa não é mais a da lista, ou não há organização ativa | A ação redireciona para a lista, que é lida de novo, no mesmo status, na mesma busca e na mesma ordenação. |
| Sem sessão, ou 401 | Vai para o login, que volta à lista. |

- **A organização é a ativa, e não a que o navegador mandou.** O `organizationId` só é comparado ao da organização ativa: se outra aba trocou de organização, a lista não mistura tarefas das duas. A API é sempre chamada com a organização ativa.
- **Os argumentos vêm do navegador e são lidos como a URL:** a ação passa o `filter` pelo `taskListQueryOf()`, e um cursor que não é um texto não chama a API.
- **Nenhuma tarefa se repete na tela.** O `appendPage()`, de `list/task-pages.ts`, deixa de fora da página nova a tarefa que já está na tela, como uma que mudou de posição entre duas leituras.
- **O cursor fica no estado do componente**, e não na URL. É o texto opaco que a [API](../../api/reference/tarefas.md#cursor) devolveu.
- **Uma leitura nova da primeira página descarta as páginas acrescentadas:** trocar de status, buscar, ordenar ou recarregar começa de novo das 20 primeiras.
- O botão fica centrado abaixo das tarefas. Enquanto a página não chega, ele fica desabilitado, com o `Spinner`.

## Nova tarefa

`/tasks/new` cria uma tarefa na organização ativa, por `POST /organizations/<id>/tasks`. A página tem a barra, com o breadcrumb **Tarefas** / "Nova tarefa", que volta à lista (no celular, o link **Voltar às tarefas**), e, na largura de um formulário, o título "Nova tarefa" e o formulário `create/create-task-form.tsx`, com o botão **Criar tarefa**. Chegam a ela o **Nova tarefa** da lista, **Criar a primeira tarefa**, do primeiro uso, e o atalho C da [paleta de comandos](shell.md#paleta-de-comandos). A etapa "Primeira tarefa" dos [primeiros passos](primeiros-passos.md) também cria uma tarefa, pela feature `onboarding`, sem passar por esta página. No celular, cada campo e o botão têm 44px de altura; no computador, 32px.

| Campo | Controle | Mensagens |
|---|---|---|
| Título | `<input>`, obrigatório, até 200 caracteres | "Informe o título da tarefa", "Use um título de 1 a 200 caracteres", "Já existe uma tarefa com este título na organização" |
| Descrição | `<textarea>`, opcional, até 2000 caracteres | "Use uma descrição de até 2000 caracteres" |
| Status | `StatusSelect`, com os três status; começa em "A fazer" | "Valor inválido." |
| Responsável | `AssigneeSelect`; começa em "Sem responsável" | "Escolha um membro da organização" |
| Prazo | `DueField`: o dia, num calendário, e a Hora, opcionais | "Informe um prazo válido" |

Título e Descrição usam o `FormField` e o `FormTextarea` dos [formulários](componentes.md#erros-de-formulário); Status, Responsável e Prazo, os campos de `form/`, os mesmos da [edição](#editar). Os campos de `form/` não conferem nada no navegador: o erro deles vem da Server Action ou da API.

A Server Action só recusa, sem chamar a API, o título vazio ou só de espaços e o prazo que não é uma data, inclusive a hora sem o dia. As outras regras são da API, e o 400 dela vira o erro de cada campo.

| Situação | Resultado |
|---|---|
| 201 | Vai para `/tasks/<id>?notice=task-created&title=<título>`, a página da tarefa nova, com o toast "Tarefa `<título>` criada"; veja [Avisos](#avisos). O formulário não mostra o sucesso. |
| 400 `validation_error` | O erro em cada campo recusado. |
| 409 `task_title_taken` | O erro "Já existe uma tarefa com este título na organização", no campo Título. Os outros campos continuam preenchidos. |
| 422 `assignee_not_member` | O erro "Escolha um membro da organização", no campo Responsável: a conta escolhida saiu da organização depois de a página carregar. |
| 403 `email_unverified` | O alerta "Confirme seu email para mudar as tarefas.", com o link **Ir para a conta**. |
| 429 `too_many_requests` | O alerta "Muitas tentativas. Aguarde um minuto e tente de novo." |
| Outra recusa, ou a API não responde | O alerta "Algo deu errado. Tente de novo." |
| Sem sessão, ou 401 | Vai para o login, com `next=/tasks/new`, e volta para a página depois do login. |

- **O título do alerta** é "Não foi possível criar a tarefa"; com erros de campo, "Corrija os campos para criar a tarefa".
- **O que vai à API:** o título e o status sempre; a descrição, o responsável (`assigneeId`) e o prazo (`dueAt`) só quando preenchidos. A tarefa nasce sem os que ficaram vazios.
- **O título do aviso é o que a API devolveu**, já sem os espaços das pontas.
- **O título é único na organização, e quem decide é a API:** o web não confere antes de enviar.
- **O formulário fica dentro do `<Suspense>`.** O `CreateTaskGate`, de `create/create-task-gate.tsx`, confere a sessão e a organização ativa, lê os membros e só então renderiza o formulário. O `fallback` é vazio: a barra e o título já estão na página.

### Responsável

O campo Responsável lista "Sem responsável" e os membros da organização ativa, na ordem alfabética dos emails. Cada opção mostra o nome, ou "Sem nome", e o email embaixo, menor; no campo fechado, o nome e o email da escolha ficam na mesma linha, para duas contas sem nome não ficarem iguais. As opções saem do `personOption()`, de [`identity/`](componentes.md#pessoas-e-organizações). Quem os lê é `listAssignableMembers()`, por `GET /organizations/<id>/members?limit=100`.

- **São os 100 primeiros membros.** Uma organização com mais membros não oferece os outros: é um limite do exemplo, sem busca de membros nem filtro.
- **Sem a lista de membros, o formulário continua:** quando a API a recusa ou não responde, o campo só tem "Sem responsável", e a tarefa pode ser criada sem responsável. Um 401 vai para o login.
- **"Sem responsável" é uma escolha, e não um texto de exemplo:** o formulário a envia como vazio.
- **A lista abre dentro do campo**, e não no `<body>`, pela prop `container` do [`SelectContent`](componentes.md#o-que-o-template-mudou).
- `listAssignableMembers()` devolve `{ ok: true, members }` ou a recusa da API, com o `status` e o `problem`; sem resposta, só `{ ok: false }`.

### Prazo

O prazo se escolhe em dois controles, do `DueField`:

| Controle | O que é | O que o formulário envia |
|---|---|---|
| Prazo | Um botão com "Escolha uma data", ou o dia escolhido em `dd/mm/aaaa`, que abre um `Popover` com o `Calendar`, em pt-BR. O popover é um diálogo com o nome "Escolha uma data". Escolher um dia fecha o calendário; clicar no dia escolhido o tira. | `dueDate`, como `aaaa-mm-dd`, num campo escondido; vazio sem dia. |
| Hora | Um `<input type="time">`, opcional e vazio por padrão, com a descrição "Opcional. Sem hora, o prazo vence às 23:59." | `dueTime`, como `hh:mm`; vazio sem hora. |

- **Sem hora, o prazo é às 23:59 do dia escolhido, no horário de Brasília**, e não à meia-noite: o dia inteiro ainda é do prazo.
- **Um prazo às 23:59 de Brasília aparece só com a data** (`dd/mm/aaaa`), e a Hora volta vazia ao editar. Qualquer outra hora aparece com a data e a hora (`dd/mm/aaaa hh:mm`). É o `formatDue()`, de `task.ts`.
- **A hora sem o dia não é um prazo:** a Server Action responde "Informe um prazo válido", sem chamar a API.
- **O relógio é o de Brasília** (`America/Sao_Paulo`), qualquer que seja o fuso do servidor ou do navegador: os controles não têm fuso.
- **O calendário abre dentro do campo**, e não no `<body>`, pela prop `container` do [`PopoverContent`](componentes.md#o-que-o-template-mudou).
- O dia e a hora ficam no estado do componente: depois de uma recusa, o que foi escolhido continua nos controles.

| Função, de `task-fields.ts` | O que faz |
|---|---|
| `toDueAt(date, time)` | O instante, em ISO 8601 UTC, do dia e da hora: `2026-12-24` e `09:00` viram `2026-12-24T12:00:00.000Z`; `2026-12-24` sem hora, `2026-12-25T02:59:00.000Z`. `undefined` sem dia, mesmo com hora, para o que não é uma data e para um dia que o mês não tem. |
| `toDueInputs(iso)` | O dia e a hora dos controles para um prazo da API: a hora vazia às 23:59, e com os segundos quando o prazo os tem, para um salvamento não os perder. Os dois vazios para o que não é uma data. |

O `Calendar` usa o `react-day-picker`, e o `DueField`, o `date-fns`, para formatar e ler o dia; os dois são dependências do web.

### Quebras de linha

Um formulário envia as quebras de linha de um `<textarea>` como `\r\n`. As ações de criar e de salvar as trocam por `\n` antes de enviar: o limite de 2000 caracteres, da API e do campo, conta cada quebra como um caractere.

## Tarefa

`/tasks/<id>` mostra uma tarefa da organização ativa, em leitura. O `TaskDetail`, de `detail/task-detail.tsx`, chama `GET /organizations/<id>/tasks/<id>` a cada requisição e entrega a tarefa às seções, que a página passa como uma função em `children`.

| Estado | O que aparece |
|---|---|
| Carregando | O `fallback` do `<Suspense>`: a barra, com o breadcrumb "Tarefas", e "Carregando…". |
| A tarefa é da organização ativa | As seções abaixo. |
| 404, ou o 400 de um id que não é UUID | "Tarefa não encontrada", com "Ela não existe ou não é da organização ativa." e o link **Ver as tarefas**. A página é o `not-found.tsx` da rota, que o `notFound()` do Next serve. A tarefa de outra organização, inclusive de outra organização da própria conta, aparece assim: a página não diz qual dos dois casos é. |
| 403 `email_unverified` | O título "Tarefa" e o alerta "Confirme seu email para ver as tarefas.", com o link **Ir para a conta**. |
| A API não responde | O título "Tarefa" e "Não foi possível carregar a tarefa. Tente de novo em instantes." |
| Sem sessão, ou 401 | Vai para o login, com `next` de volta para a página. |

Sem a tarefa, a página é o `TaskPagePlaceholder`, de `detail/task-page-frame.tsx`: a barra, com o breadcrumb "Tarefas", e o conteúdo na largura de um detalhe.

A página tem dois modos, e a URL diz qual: sem `edit=1`, a leitura; com ele, o [formulário](#editar). Cada seção lê da query o que precisa. O conteúdo vem no `TaskPageBody`, de `detail/task-page-frame.tsx`: na largura de um detalhe, até 1240px, em leitura, e na de um formulário, até 760px, em `?edit=1`.

| Seção | Componente | Em leitura | Em `?edit=1` |
|---|---|---|---|
| Barra da página: o breadcrumb **Tarefas** / `<título>` e as ações | `PageBar`, com `TaskActions`, `EditTaskLink` e `DeleteTask`, de `detail/` e `delete/` | Com os botões **Editar** e **Excluir**; no celular, antes deles, **Voltar às tarefas**. | Sem as ações: o formulário tem as dele. No celular, **Voltar às tarefas**. |
| Aviso da página, quando a URL tem `notice` | `TaskNotice`, de `detail/` | Aparece. | Aparece. |
| A tarefa | `TaskSummary`, de `detail/` | As duas colunas da [leitura](#leitura). | Só o título, o `TaskHeader`, acima do formulário. |
| Formulário de edição | `EditTask`, de `edit/` | Não aparece. | Aparece. |

### Leitura

O `TaskSummaryView`, de `detail/task-summary.tsx`, mostra a tarefa em duas colunas, sem campo de formulário. À esquerda:

- O título, o `TaskHeader`, de `detail/task-header.tsx`: um `<h1>` que quebra linha quando é longo.
- A linha "Criada por `<nome>` em `<dd/mm/aaaa>`", em cinza: o nome do autor, "uma conta sem nome" para um autor sem nome ou "uma conta excluída", e o dia da criação no horário de Brasília (`formatDate()`). Nunca o email: o painel o mostra.
- A descrição, com as quebras de linha como foram digitadas, ou "Sem descrição", em cinza.

À direita, um painel de 320px com as propriedades numa lista de descrição (`<dl>`), cada termo acima do que a tarefa tem dele:

| Termo | O que mostra |
|---|---|
| Status | O `TaskStatusBadge`. |
| Responsável | O [`Person`](#pessoas), com o nome e o email, ou "Sem responsável". |
| Prazo | O [`TaskDue`](#prazo-vencido), com "Vencido" quando passou, ou um travessão. |
| Autor | O `Person`, com o nome e o email, ou "Conta excluída". |
| Criada em | `dd/mm/aaaa hh:mm`, no horário de Brasília. |

- **Numa janela de menos de 900px**, o painel vai para baixo da descrição, e as duas colunas ficam uma embaixo da outra.
- **Editar** é um link, com cara de botão, para `/tasks/<id>?edit=1`, o `taskEditPath()`.
- **Só `edit=1` abre o formulário.** Qualquer outro valor, ou o parâmetro repetido, mostra a leitura; é o `isEditing()`, de `task-page.ts`.
- **Editar e Excluir ficam na barra da página**, à direita do breadcrumb; no celular, na linha das ações, no alto do conteúdo, abaixo do link **Voltar às tarefas** e acima do título, com 44px de altura.
- **O caminho de volta à lista é o breadcrumb** no computador, e o link **Voltar às tarefas** no celular.

### Editar

`/tasks/<id>?edit=1` mostra o formulário `edit/edit-task-form.tsx`, com o que a tarefa tem em cada campo, o botão **Salvar** e o link **Cancelar**. Os campos são os de [Nova tarefa](#nova-tarefa), com os mesmos componentes de `form/`. A ação é a `updateTaskAction`, por `PATCH /organizations/<id>/tasks/<id>`.

- **Cancelar** é um link para `/tasks/<id>`: volta à leitura sem mudar nada.
- **No celular, cada campo e cada botão tem 44px de altura,** como em `/tasks/new`: o `Field` dá a altura aos campos, e o `FormActions` aos botões; no computador, 32px nos campos e 36px nos botões.
- **O responsável atual fica entre as opções**, mesmo quando a lista de membros não o traz, por ter sido recusada ou por ele estar além dos 100 primeiros: sem isso, salvar outro campo tiraria o responsável sem ninguém pedir.
- **Sem a lista de membros, o formulário continua**, com "Sem responsável" e o responsável atual.
- **O prazo chega no horário de Brasília**, com a Hora vazia quando é às 23:59.

A API não apaga uma descrição nem um prazo gravados: o `PATCH` recusa `null` nesses campos. Por isso a ação trata o campo vazio assim:

| O campo chega vazio e a tarefa | O que a ação faz |
|---|---|
| não tem o valor gravado | Deixa o campo fora do `PATCH`. |
| tem o valor gravado | Não chama o `PATCH` e mostra o erro no campo: "A descrição gravada não pode ser apagada" ou "O prazo gravado não pode ser apagado". |

Para distinguir os dois casos, a ação lê a tarefa de novo, com `findTask()`, só quando a descrição ou o prazo chegam vazios. O responsável é o único campo que o formulário tira: "Sem responsável" vai como `assigneeId: null`.

| Situação | Resultado |
|---|---|
| 200 | Vai para `/tasks/<id>?notice=task-saved`, a tarefa em leitura, com o toast "Tarefa salva" e os valores novos. |
| 400 `validation_error` | O erro em cada campo recusado. |
| 409 `task_title_taken` | O erro "Já existe uma tarefa com este título na organização", no campo Título. A tarefa continua como estava. |
| 422 `assignee_not_member` | O erro "Escolha um membro da organização", no campo Responsável. |
| 404 `task_not_found` | O alerta "A tarefa não existe mais." |
| 403 `email_unverified` | O alerta "Confirme seu email para mudar as tarefas.", com o link **Ir para a conta**. |
| 429 `too_many_requests` | O alerta "Muitas tentativas. Aguarde um minuto e tente de novo." |
| Outra recusa, ou a API não responde | O alerta "Algo deu errado. Tente de novo." |
| Sem sessão, ou 401 | Vai para o login, que volta à página da tarefa. |

- **O título do alerta** é "Não foi possível salvar a tarefa"; com erros de campo, "Corrija os campos para salvar a tarefa".
- **O que vai à API:** o título, o status e o `assigneeId` sempre, mesmo sem mudança, o último com o `id` da conta ou `null`; a descrição e o prazo só quando preenchidos.
- **A Server Action recusa sem chamar a API** o título vazio ou só de espaços e o prazo que não é uma data, como na criação.
- **Os erros aparecem no formulário**, que continua em `?edit=1`, com o que foi enviado; só o sucesso muda de página.

### Excluir

O botão **Excluir**, da barra da página, abre um diálogo de alerta na própria página, o [`AlertDialog`](componentes.md#confirmação) do shadcn/ui, em `delete/delete-task.tsx`: o título "Excluir a tarefa `<título>`?", a descrição "Não dá para desfazer." e os botões **Cancelar** e **Excluir**. O **Excluir** do diálogo envia o formulário da `deleteTaskAction`.

| Situação | Resultado |
|---|---|
| 204 | Vai para `/tasks?notice=task-deleted&title=<título>`, com o toast "Tarefa `<título>` excluída". |
| 404 `task_not_found` | Vai para `/tasks?notice=task-gone`, com o alerta de erro "A tarefa não existe mais.": ela já tinha sido excluída, por outra aba, e a página dela só mostraria "não encontrada". |
| 404 `organization_not_found` | Vai para `/tasks`, sem aviso: a conta não é mais membro da organização ativa, e a lista mostra o estado de agora. |
| Outra recusa, ou a API não responde | Volta para `/tasks/<id>?notice=action-refused&problem=<código>`, com a mensagem do código num alerta de erro. |
| Sem sessão, ou 401 | Vai para o login, que volta à página da tarefa. |

- **O diálogo é um estado da página, e não da URL.** `?delete=1`, da versão anterior, é ignorado: a página abre em leitura, sem diálogo.
- **O título do diálogo vem da API:** é o da tarefa que a página acabou de ler.
- **Cancelar** fecha o diálogo sem mudar nada.
- **Enquanto a exclusão é enviada**, o **Excluir** do diálogo fica desabilitado, com o `Spinner`. O diálogo fecha quando a ação termina: uma recusa volta para a mesma página, e o diálogo aberto esconderia o alerta com o motivo.

## Busca da paleta

A [paleta de comandos](shell.md#paleta-de-comandos) busca as tarefas da organização ativa pela Server Action `searchTasksAction(q, from)`, de `search/actions.ts`, que o layout de `(app)` passa à paleta. Ela chama `searchTasks()`, de `search/search-tasks.api.ts`: `GET /organizations/<id>/tasks?q=<texto>&limit=5`, a mesma [busca](#busca) da lista, só no título, as mais novas primeiro, com 5 segundos para a API responder. Devolve `{ ok: true, items }`, até 5 tarefas, cada uma com o `id`, o `title` e o `statusLabel`, o status como as páginas o mostram; ou `{ ok: false }`, quando não pôde buscar.

| Situação | Resultado |
|---|---|
| Texto vazio, só de espaços, ou que não é um texto | `{ ok: true, items: [] }`, sem chamar a API. |
| A conta não é membro de nenhuma organização (`none`) ou não escolheu uma (`choose`) | `{ ok: true, items: [] }`, sem buscar. |
| A API devolve as tarefas | `{ ok: true, items }`. |
| A API não responde em 5 segundos ou recusa a busca, ou a organização ativa não pôde ser lida (`unavailable`) | `{ ok: false }`. |
| Sem sessão | Vai para o login, que volta a `from`. |
| 401, na leitura da organização ativa ou na busca | `endRefusedSession()`: apaga o cookie e vai para o login, que volta a `from`. |

- **Os dois argumentos vêm do navegador.** `q` é lido como texto: os espaços das pontas saem, e ele é cortado nos 200 caracteres que a API aceita. `from`, a página de onde a paleta busca, só vale como um caminho do web (`safeNext()`); outro valor vira o caminho padrão.
- **A organização é sempre a ativa**, lida com `readActiveOrganization()`: o navegador não manda organização.
- O que a paleta mostra com o resultado, inclusive quando a busca falha, fica em [Buscar tarefas](shell.md#buscar-tarefas), na paleta.

## Avisos

Uma ação que redireciona leva o nome do aviso na query string. Os nomes e os caminhos ficam em `apps/web/src/lib/navigation.ts`, nos grupos `/tasks` e `/tasks/[taskId]`, como em [Arquitetura](arquitetura.md#caminhos-com-aviso-ou-com-token). Na lista, quem os lê é o `taskListNoticeOf()`, de `list/task-list-notice.ts`; na página da tarefa, o `TaskNotice`, de `detail/task-notice.tsx`.

| Caminho | Aviso | Como aparece | Quem redireciona |
|---|---|---|---|
| `/tasks?notice=task-deleted&title=<título>` | "Tarefa `<título>` excluída" | Toast | `deleteTaskAction` |
| `/tasks?notice=task-gone` | "A tarefa não existe mais." | Alerta de erro, abaixo do título | `deleteTaskAction` |
| `/tasks/<id>?notice=task-created&title=<título>` | "Tarefa `<título>` criada" | Toast | `createTaskAction` |
| `/tasks/<id>?notice=task-saved` | "Tarefa salva" | Toast | `updateTaskAction` |
| `/tasks/<id>?notice=action-refused&problem=<código>` | A mensagem do código; sem o código, "Algo deu errado. Tente de novo." | Alerta de erro | `deleteTaskAction` |

- **Um aviso de sucesso aparece num [toast](componentes.md#toast)**, o `NoticeToast`, de `src/components/feedback/notice-toast.tsx`, que o `NoticeToaster` do layout de `(app)` mostra: no canto inferior direito, por 5 segundos; no celular, mais alto, acima do **Nova tarefa** que flutua.
- **Depois de mostrado, o aviso sai da URL:** o `notice` e o `title` saem, e o resto da query fica. Recarregar a página não mostra o toast de novo.
- **Sem JavaScript, o aviso de sucesso fica na página**, num alerta dentro de `<noscript>`.
- **Um aviso que não é de sucesso continua um alerta na página**, como `task-gone` e a recusa de uma ação, `action-refused`, e não sai da URL sozinho.
- **O título do aviso vem da query string** e aparece só como texto: a tarefa excluída não existe mais, e a página não tem como pedi-la à API. Uma query forjada mostra um texto falso de sucesso e não tem outro efeito.
- **Só o código do problema vai na query.** O `detail` da API, em inglês, nunca chega à tela.
- **Criar e salvar mostram os erros no formulário e o sucesso na página da tarefa**, em leitura.
- Um aviso de sucesso que precisa do título e veio sem ele, ou um `notice` que a página não conhece, não mostra nada.

## Mensagens dos erros da API

As mensagens ficam em `TASK_PROBLEMS`, de `task-problems.ts`, para o `problemMessage()` de [Componentes](componentes.md#erros-de-formulário). Os códigos que todo formulário divide, como `too_many_requests`, continuam em `apps/web/src/lib/api/problems.ts`.

| Código | Mensagem |
|---|---|
| `task_title_taken` | "Já existe uma tarefa com este título na organização", no campo Título |
| `assignee_not_member` | "Escolha um membro da organização", no campo Responsável |
| `task_not_found` | "A tarefa não existe mais." |
| `email_unverified` | "Confirme seu email para mudar as tarefas.", com o link **Ir para a conta**, nas ações. Na lista e na página da tarefa, "Confirme seu email para ver as tarefas." |

Toda rota de tarefas, inclusive a lista, exige o email verificado.

`refusedState()` monta o estado de um formulário recusado: o título repetido e o responsável que não é membro no campo de cada um, os erros de campo de um `validation_error` ou o erro do formulário, com `unverified` quando o código é `email_unverified`. Os campos continuam com o que o usuário enviou.

## Sem JavaScript

As três páginas precisam de JavaScript: o que mostram depende da API e chega por streaming, dentro de `<Suspense>`, e os campos Status, Responsável e Prazo e o diálogo de exclusão são componentes do navegador. Sem JavaScript, cada página mostra um texto num `<noscript>`, fora do `<Suspense>`, como as [páginas de organizações](organizacoes.md#sem-javascript):

| Página | Texto |
|---|---|
| `/tasks` e `/tasks/<id>` | "Para ver e gerir as tarefas, ligue o JavaScript do navegador." |
| `/tasks/new` | "Para criar uma tarefa, ligue o JavaScript do navegador." |

O formulário de `/tasks/new` é uma das [exceções](arquitetura.md#antipatterns) à regra de manter o formulário fora do `<Suspense>`: ele depende dos membros que a API devolve.

## Testes

| O quê | Onde |
|---|---|
| Os arquivos de dados, contra a [API falsa](testes.md#api-falsa) | `find-task.api.spec.ts`, `list/list-tasks.api.spec.ts`, `list/count-tasks.api.spec.ts`, `form/list-assignable-members.api.spec.ts`, `create/create-task.api.spec.ts`, `edit/update-task.api.spec.ts`, `delete/delete-task.api.spec.ts` e `search/search-tasks.api.spec.ts` |
| Os status, as datas, o dia de um instante, o prazo com e sem hora, o vencido e o caminho de uma tarefa | `task.spec.ts` |
| A conversão do prazo | `task-fields.spec.ts` |
| O caminho da edição e a query que pede o formulário | `task-page.spec.ts` |
| As mensagens e o estado de um formulário recusado | `task-problems.spec.ts` |
| As peças da raiz | `task-status-badge.spec.tsx` e `task-due.spec.tsx` |
| A pessoa, com o tooltip | `src/components/identity/person.spec.tsx` |
| Os campos de `form/` | `form/status-select.spec.tsx`, `form/assignee-select.spec.tsx` e `form/due-field.spec.tsx` |
| O status, a busca e a ordenação da URL, as páginas juntadas, o aviso, a view (a barra, **Nova tarefa** na barra e flutuando, os chips, a tabela, a lista do celular, o primeiro uso e o aviso num toast ou num alerta) e o menu de ordenação da lista | `list/task-list-query.spec.ts`, `list/task-pages.spec.ts`, `list/task-list-notice.spec.ts`, `list/task-list-view.spec.tsx` e `list/task-sort.spec.tsx` |
| Os chips, com a contagem num selo e a borda esmaecida | `src/components/navigation/status-chips.spec.tsx` |
| O título, as duas colunas da leitura e o aviso da página da tarefa | `detail/task-header.spec.tsx`, `detail/task-summary.spec.tsx` e `detail/task-notice.spec.tsx` |
| O que o formulário de edição mostra de uma tarefa | `edit/edit-form-state.spec.ts` |
| Os dois formulários, com a Server Action trocada por um mock: o erro do prazo e a hora mantida, o email não verificado com o link para a conta, o que a edição envia, a escolha de "Sem responsável" no lugar de quem a tarefa tinha, o título vazio barrado no navegador e o erro do responsável | `create/create-task-form.spec.tsx` e `edit/edit-task-form.spec.tsx` |
| As Server Actions de criar, de salvar, de excluir, de **Carregar mais** e da busca da paleta, com o `redirect` e a sessão trocados por mocks, contra a API falsa; veja [Testes](testes.md#server-actions) | `create/actions.spec.ts`, `edit/actions.spec.ts`, `delete/actions.spec.ts`, `list/actions.spec.ts` e `search/actions.spec.ts` |
| Os caminhos com aviso | `src/lib/navigation.spec.ts` |
| A lista no navegador: a tabela, o vencido, o vencido com hora sem sair do lugar a 1440px e a 390px e na página da tarefa, a lista do celular, o primeiro uso, a conta sem organização, o email não verificado e a ida ao login e a volta | `test/e2e/tasks-list.e2e-spec.ts` |
| Os chips com a contagem, a busca, a busca sem resultado, a ordenação, o menu de ordenação aberto sem mexer na página, os chips sem barra de rolagem, **Carregar mais**, a API fora do ar e a sessão recusada, que volta à lista filtrada depois do login | `test/e2e/tasks-filter.e2e-spec.ts` |
| O layout da lista: a largura e o título longo, os chips, a linha inteira que abre a tarefa, o autor pelo avatar e a conta excluída; no celular, o item inteiro que abre a tarefa, **Nova tarefa** flutuando e os chips que rolam com a borda esmaecida; o primeiro uso, com e sem **Convidar o time**; e o nome longo da organização no breadcrumb | `test/e2e/tasks-layout.e2e-spec.ts` |
| A página da tarefa em duas colunas, "Sem descrição" e o painel embaixo da descrição numa janela estreita; a borda de **Editar** e de **Cancelar** no tema Claro; o link **Voltar às tarefas** no celular | `test/e2e/task-detail-layout.e2e-spec.ts` |
| Os avisos: o toast no canto inferior direito, que tira o aviso da URL, some em 5 segundos e não volta ao recarregar; o alerta sem JavaScript; o aviso de erro na página; o toast sem animação, o que cobre o foco e o que fica acima de **Nova tarefa** no celular; e o axe com o toast | `test/e2e/toasts.e2e-spec.ts` |
| Os controles de 44px no celular: os da lista, os campos e os botões dos formulários de criar e de editar, e os dos diálogos | `test/e2e/mobile-targets.e2e-spec.ts` |
| A varredura do celular: todo controle de toda página do shell, nos menus, diálogos e estados, com 44px | `test/e2e/mobile-sweep.e2e-spec.ts`; veja [Shell](shell.md#celular) |
| A busca de tarefas da paleta: só as tarefas com o texto, até cinco, e nenhuma sem organização | `test/e2e/command-palette.e2e-spec.ts` |
| Criar: com todos os campos, as opções do responsável, o título de espaços, o título repetido, o responsável que saiu, o axe com as listas abertas, a conta sem organização e a página sem JavaScript | `test/e2e/task-create.e2e-spec.ts` |
| A tarefa em leitura, com **Editar** e **Excluir**, a vencida, a não encontrada, o email não verificado e a API fora do ar; a edição, o cancelar, o título repetido, o que não pode ser apagado e o email não verificado ao salvar | `test/e2e/task-edit.e2e-spec.ts` |
| Excluir pelo diálogo, cancelar, o `?delete=1` ignorado, a tarefa que já não existe e a página sem JavaScript | `test/e2e/task-delete.e2e-spec.ts` |
| O axe nas três páginas, nos temas Claro e Escuro: a lista a 1440px e a 390px, a criação com o calendário aberto e a tarefa com o diálogo de exclusão aberto; e o botão **Nova tarefa** sob o ponteiro, com as cores do hover | `test/e2e/tasks-a11y.e2e-spec.ts` |

Os controles da API falsa para as tarefas e os helpers `createTask()`, `deleteTaskBehind()`, `readTasks()`, `chooseOption()`, `openDueCalendar()` e `openDeleteDialog()` estão em [Testes](testes.md#api-falsa).
