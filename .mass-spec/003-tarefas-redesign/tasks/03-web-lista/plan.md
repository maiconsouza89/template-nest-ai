# Plano de 03-web-lista

## Desenho

Os frames são os da seção "Tarefas · lista, nova tarefa e página da tarefa", com os node ids no `report.md` da `01-design` (`.mass-spec/003-tarefas-redesign/tasks/01-design/report.md`, tabela de Telas no computador). Esta task segue `tasks / 1440` (`363:1080`), `tasks / loading / 1440` (`365:1500`), `tasks / empty / 1440` (`365:1856`), `tasks / search / 1440` (`365:1949`) e `tasks / search-empty / 1440` (`365:2171`). Leia cada um pelo MCP do Figma (`get_design_context` e `get_screenshot`, fileKey `8SjHWJkycDnfMhSkUfLpI2`) antes de escrever a tela que ele mostra.

**Componentes shadcn** (`apps/web/src/components/ui/`, pelo CLI, de `apps/web/`): `table`, `tabs`, `input-group` e `empty`. Nenhum traz dependência nova no estilo `base-nova`; se o CLI quiser mexer no `package.json`, pare e devolva.

**Raiz da feature** (`apps/web/src/features/tasks/`)

- `task.ts`: ganha `formatDue(iso)` e `isOverdue(task, now)`, como no `contract.md`. `formatDue` devolve só a data quando o relógio de Brasília marca 23:59, e `formatDateTime()` no resto. `isOverdue` compara `dueAt` com `now` e exige status diferente de `done`. `formatDateTime()`, `statusLabel()` e `taskPath()` não mudam.
- `task-person.tsx` (novo): `TaskPerson`, view síncrona. Com `person`, o `Avatar` com a inicial maiúscula do email e o email ao lado, cortado com reticências (`truncate`) e inteiro num `Tooltip`; o `TooltipContent` recebe `container`, um elemento dentro do `main`. Sem `person`, o texto de `empty`, sem avatar.

**Fluxo `list/`**

- `task-list-query.ts`: `TaskListQuery` passa a `{ status?, q?, sort, cursor? }`, como no `contract.md`.
  - `q`: o valor único da URL, sem os espaços das pontas; vazio é `undefined`; acima de 200 caracteres, só os 200 primeiros, porque a API recusaria o resto.
  - `sort`: `newest`, `oldest` ou `due`; ausente, repetido ou desconhecido é `newest`.
  - `taskListPath()` escreve `status`, `q`, `sort` e `cursor`, nessa ordem, e deixa `sort` fora quando é `newest`.
- `list-tasks.api.ts`: `listTasks(api, organizationId, { status, q, sort, cursor })`. Sai o `sort: 'oldest'` fixo que a `02-api` deixou; `q` e `sort` vão como vieram da URL.
- `count-tasks.api.ts` (novo): `countTasks(api, organizationId, { q })`, o `GET /organizations/{organizationId}/tasks/counts`, devolvendo `ApiAnswer<TaskCounts>`, com `TaskCounts` tirado do `schema.d.ts`.
- `task-list.tsx`: chama `listTasks` e `countTasks` juntas (`Promise.all`).
  - Um 401 em qualquer uma leva a `endSessionPath`.
  - A lista recusada continua dando os estados de hoje (`email_unverified`, indisponível).
  - A contagem recusada, com a lista respondida, não derruba a página: as abas aparecem sem o número, como no frame de carregamento.
  - O caminho de volta do login leva `status`, `q` e `sort`, e continua sem o `cursor`.
- `task-list-view.tsx`: reescrita sobre os frames.
  - Cabeçalho: o título de hoje e o link **Nova tarefa**.
  - `TaskTabs`: o `Tabs` do shadcn com as quatro abas, cada `TabsTrigger` renderizado como `Link` para `taskListPath({ status, q, sort })` (sem `cursor`), com o rótulo e a contagem ("A fazer 2"). A aba escolhida é a do `status` da URL.
  - `TaskSearch` (`list/task-search.tsx`): um formulário `GET` para `/tasks` (o `Form` de `next/form`), com o `InputGroup`, o campo `q` (`type="search"`, `maxLength` 200, texto de exemplo e nome acessível "Buscar tarefas", valor inicial o `q` da URL), o botão de buscar e campos escondidos com o `status` e o `sort` de agora, quando existem. Vale ao enviar, sem nada a cada tecla.
  - `TaskTable`: a `Table` com as colunas Título, Status, Responsável, Prazo e Autor. O título é o link para `taskPath(id)`; o status é um `Badge` (`outline` em A fazer, `secondary` em Em andamento, `default` em Concluída); Responsável e Autor são `TaskPerson`, com `empty` "Sem responsável" e "Conta excluída"; o prazo é `<time dateTime>` com `formatDue()`, e "—" sem prazo.
  - Vazios: de primeiro uso (sem `status`, sem `q`, sem `cursor` e sem tarefas), o `Empty` "Nenhuma tarefa ainda", com o botão **Nova tarefa**, sem o botão do cabeçalho, as abas, a busca e a tabela, como no frame. Com `status` ou `q` e sem tarefas, "Nenhuma tarefa encontrada"; com `q`, também a descrição do frame, com o termo buscado, e **Limpar busca**, um link para `taskListPath({ status, sort })`.
  - Paginação: o link **Próxima página** de hoje, com `status`, `q`, `sort` e o `nextCursor`. A página vazia depois de um cursor ("Não há mais tarefas.", **Voltar à primeira página**) continua até a `05-web-lista-ordem`.
- `task-list-skeleton.tsx` (novo): o estado carregando do frame `365:1500`, com o título, as abas sem contagem e as linhas em `Skeleton`. É o `fallback` do `<Suspense>` de `apps/web/src/app/(app)/tasks/page.tsx`, no lugar do "Carregando…".

**O que fica para a `05-web-lista-ordem`:** o controle de ordenação, **Carregar mais**, a lista do celular e o "Vencido" na linha. Nesta task a tabela vale em qualquer largura, e a coluna Prazo não marca o vencido; `isOverdue()` só é criada e testada.

**Testes de apoio**

- `apps/web/test/e2e/support.ts`: `CreateTaskOptions` ganha `assignee?: string`, o email de um membro, que o `POST /__tasks` da API falsa já aceita. Helpers novos, só no fim do arquivo.
- `apps/web/test/fake-api.ts`: nenhuma rota muda. Um controle novo só se um cenário não fechar sem ele; nesse caso, no fim da lista de controles, com uma linha no comentário do topo.

**Fica para a `integrate`:** `docs/web/reference/tarefas.md` (Lista, Filtro e paginação, a tabela da raiz e Testes), `componentes.md` (os quatro componentes novos) e `testes.md`. Liste no retorno o que mudou de comportamento.

## Passos

1. **Aceitação, em `apps/web/test/e2e/`**, um teste por cenário, com o ID no nome. Os testes de hoje desses dois arquivos trazem IDs da spec `001-tasks` (`CA-13` a `CA-22`), que colidem com os desta spec: ao mexer em cada um, tire o ID antigo do nome.
   - `tasks-list.e2e-spec.ts`
     - `CA-08`: com a tarefa do cenário (responsável Bia, prazo `2026-12-25T02:59:00.000Z`), a 1440px, a tabela tem os cinco cabeçalhos, e a linha tem o link do título, "A fazer", o avatar "B" com `bia@example.com`, "24/12/2026" e `ana@example.com`. Falha porque não há tabela.
     - `CA-12`: sem tarefas, "Nenhuma tarefa ainda" e o link **Nova tarefa** para `/tasks/new`, sem tabela. Falha no texto.
   - `tasks-filter.e2e-spec.ts`
     - `CA-09`: 2 A fazer, 1 Em andamento e 1 Concluída; as abas mostram "Todas 4", "A fazer 2", "Em andamento 1" e "Concluída 1"; ao escolher "A fazer", a lista tem só as 2 e a URL tem `status=todo`. Falha porque não há contagem.
     - `CA-10`: digitar "relat" e Enter; a lista tem as duas tarefas, a URL tem `q=relat`, e as abas mostram "Todas 2", "A fazer 1", "Em andamento 0" e "Concluída 1". Falha porque não há busca.
     - `CA-11`: buscar "relatório" com só "Pagar contas"; "Nenhuma tarefa encontrada" e **Limpar busca**, que leva a `/tasks` com a tarefa na lista. Falha porque não há busca.

   Ao fim: os cinco falham pelos motivos acima, com `E2E_WEB_PORT=3913 E2E_FAKE_API_PORT=4913`.
2. **Os e2e que já existem nos dois arquivos** passam a afirmar a página nova: a ordem padrão é `newest`; o filtro são as abas; a página seguinte mantém `status`, `q` e `sort`; o login volta com `status`, `q` e `sort`. Acrescente o axe (`violationsOf`) na lista com tarefas e na lista vazia de primeiro uso.
3. **Unitários:**
   - `task.spec.ts`: `formatDue` e `isOverdue`, com os exemplos do `contract.md`, mais o prazo igual ao `now` (não vencido) e Em andamento vencido.
   - `task-person.spec.tsx`: a inicial, o email e os dois textos de `empty`.
   - `list/task-list-query.spec.ts`: `q` (espaços, vazio, repetido, 201 caracteres), `sort` (ausente, desconhecido, os três valores) e `taskListPath` com os exemplos do `contract.md`.
   - `list/list-tasks.api.spec.ts`: `q` e `sort` chegam à API falsa; a ordem padrão.
   - `list/count-tasks.api.spec.ts` (novo), contra a API falsa: a contagem, com `q`, o 401, o 403 `email_unverified` e a API fora do ar.
   - `list/task-list-view.spec.tsx`: reescrito para a tabela, as abas com e sem contagem, a busca com o valor da URL, os três vazios e **Próxima página** com `q` e `sort`.
4. **Implementação, na ordem:** os quatro componentes pelo CLI, com `pnpm format`; `task.ts` e `task-person.tsx`; `task-list-query.ts`; `list-tasks.api.ts` e `count-tasks.api.ts`; `task-list-view.tsx`, `task-search.tsx` e `task-list-skeleton.tsx`; `task-list.tsx` e a `page.tsx`. Antes de escrever, leia na documentação empacotada do Next o `Form` (`node_modules/next/dist/docs/app/api-reference/components/form.md`) e consulte o Context7 sobre o `Tabs` do Base UI com abas que são links. Ao fim: os passos 1 a 3 passam.
5. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com as portas 3913 e 4913 nos e2e do web.

## Convenções

- As portas dos e2e desta task são 3913 e 4913 (`breakdown.md`, Recursos isolados).
- Os textos novos, sem fonte no repositório, são os do `report.md` da `01-design`, Observações de convenção, item 2, aprovados no gate da onda 2: a descrição do vazio de primeiro uso, a da busca sem resultado (com o termo buscado no lugar de "viagem") e "—" para a tarefa sem prazo. Os demais são os de `docs/web/reference/tarefas.md` e do `spec.md`, Premissas, Lista no web. Um texto do frame que não esteja em nenhuma dessas fontes volta ao orquestrador.
- Uma mudança num arquivo de `components/ui/` que a CLI gerou (texto em pt-BR, a prop `container`) leva um comentário com o porquê e entra na lista do retorno, para a tabela "O que o template mudou" (`docs/web/reference/componentes.md`, O que o template mudou).
- A tabela usa a `Table` do shadcn com cinco colunas. No Figma ela foi montada com `TableHead` e `TableCell` avulsos (`report.md` da `01-design`, Desvios), o que não muda nada no código.
- `list/` não importa `create/`, `detail/`, `edit/` nem `delete/`; o que a `05` e a `06` usam fica na raiz da feature (`docs/web/reference/arquitetura.md`, Fluxos de uma feature).

## Ações ⚠️ previstas

- **A ordem padrão da lista passa de criação crescente para `newest`**, a mais nova primeiro (`spec.md`, Premissas, Lista na API). Os e2e de hoje que afirmam a ordem mudam junto.
- **A contagem recusada não derruba a lista:** as abas aparecem sem o número. É comportamento novo, que o `spec.md` não descreve.
- **Um `q` com mais de 200 caracteres na URL é cortado em 200** antes de ir à API, em vez de dar a página de indisponível.
