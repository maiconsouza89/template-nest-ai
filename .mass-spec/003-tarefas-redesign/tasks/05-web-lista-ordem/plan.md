# Plano de 05-web-lista-ordem

## Desenho

Os frames estão no `report.md` da `01-design` (`.mass-spec/003-tarefas-redesign/tasks/01-design/report.md`, tabelas de Telas no computador e no celular). Esta task segue `tasks / 1440` (`363:1080`), `tasks / sort-menu / 1440` (`365:2315`), `tasks / loading-more / 1440` (`365:3342`), `tasks / loading / 1440` (`365:1500`) e `tasks / 390` (`368:5303`). Leia cada um pelo MCP do Figma (`get_design_context` e `get_screenshot`, fileKey `8SjHWJkycDnfMhSkUfLpI2`) antes de escrever a tela que ele mostra.

**Raiz da feature** (`apps/web/src/features/tasks/`)

- `task-status-badge.tsx` e `task-due.tsx` (novos): com o conteúdo exato do `breakdown.md`, Pontos de conflito, "Peças da raiz da onda 3". A `06-web-tarefa` cria os mesmos dois arquivos; os testes deles são desta task. O mapa `STATUS_BADGES` de `list/task-list-view.tsx` sai.

**Fluxo `list/`**

- `task-list-query.ts`: o cursor sai da URL.
  - `TaskListQuery` passa a `{ status?, q?, sort }`, e `TaskListFilter` vira o mesmo tipo (fique com um nome só).
  - `taskListQueryOf()` não lê mais `cursor`, e `taskListPath()` não o escreve. Um `?cursor=` numa URL antiga é ignorado: a página abre as 20 primeiras.
- `list-tasks.api.ts`: `listTasks(api, organizationId, query, cursor?)`, com o cursor fora do `query` da URL.
- `task-sort.tsx` (novo, `'use client'`): o controle de ordenação do frame `365:2315`.
  - Um `DropdownMenu` com `DropdownMenuRadioGroup` e as opções **Mais recentes** (`newest`), **Mais antigas** (`oldest`) e **Prazo mais próximo** (`due`).
  - O botão mostra a opção de agora; o nome acessível dele é "Ordenação: <opção>".
  - Escolher uma opção navega para `taskListPath({ status, q, sort })`.
  - O `DropdownMenuContent` recebe `container`.
  - Fica ao lado da busca no computador e abaixo dela no celular, como nos frames.
- `actions.ts` (novo, `'use server'`): `loadMoreTasksAction({ status, q, sort }, cursor)`.
  - Valida os argumentos como a URL: passa `status`, `q` e `sort` por `taskListQueryOf()`; o cursor tem de ser um texto não vazio.
  - Sessão e organização como nas outras ações de tarefas (`create/actions.ts`): sem sessão, `redirect(loginPath(...))`; 401, `endRefusedSession(...)`, com o caminho da lista (`taskListPath(filtro)`); sem organização ativa, `redirect` para o mesmo caminho, que mostra o porquê.
  - Chama `listTasks()` e devolve `{ ok: true, items, nextCursor, now }`, com `now` o instante da leitura (ISO), ou `{ ok: false }` em qualquer outra recusa.
- `task-pages.ts` (novo): `appendPage(shown, page)`, função pura que junta as tarefas de uma página às que já estão na tela, sem repetir um `id`.
- `task-list-items.tsx` (novo, `'use client'`): as tarefas na tela e o **Carregar mais**.
  - Recebe a primeira página (`items`, `nextCursor`), o `now` dela e o filtro.
  - Guarda as páginas acrescentadas, cada uma com o `now` da sua leitura. Quando a primeira página muda (outra aba, busca ou ordenação, ou a página lida de novo), descarta as acrescentadas.
  - Mostra as tarefas duas vezes, e o CSS escolhe uma: a tabela do computador (`TaskTable`) a partir de `md`, e a lista do celular abaixo disso (`TaskCards`, um `<ul>`). Confira o corte com os frames de 1440 e 390.
  - **Carregar mais** aparece enquanto houver `nextCursor`. Ao clicar, chama a ação numa transição (`useTransition`); enquanto espera, fica desabilitado, com o `Spinner`, como no frame `365:3342`.
  - Se a ação devolve `{ ok: false }`, as tarefas na tela ficam, o botão continua e um `Alert` destrutivo mostra "Não foi possível carregar as tarefas. Tente de novo em instantes.", o texto que a lista já usa.
- `task-list-view.tsx`:
  - `TaskTable` ganha `now` e usa `TaskStatusBadge` e `TaskDue`.
  - `TaskCards` (novo, pode ficar em arquivo próprio): cada tarefa num `<li>` de duas linhas, como no frame `368:5303`: o link do título e o `TaskStatusBadge` na primeira; o `TaskPerson` do responsável ("Sem responsável" sem ele) e o `TaskDue` na segunda.
  - `TaskListView` recebe `now`, mostra o `TaskSort` e passa as tarefas ao `TaskListItems`.
  - Saem o link **Próxima página**, "Não há mais tarefas." e **Voltar à primeira página**.
  - As abas rolam na horizontal quando não cabem na largura (390px), para "Concluída" ficar alcançável.
- `task-list.tsx`: cria o `now` (`new Date()`, depois do `await connection()`) e o passa à view. O caminho de volta do login é `taskListPath(query)`.
- `task-search.tsx`: sem mudança de comportamento; só o tipo do filtro.
- `task-list-skeleton.tsx`: ganha o link **Nova tarefa** e o controle de ordenação, como no frame `365:1500`. O título continua "Tarefas": o nome da organização não existe no `fallback`.

**Componentes shadcn:** nenhum novo é esperado (`dropdown-menu` e `spinner` já existem). Se o CLI for necessário, ele não pode mexer no `package.json`; se quiser, pare e devolva.

**O "agora" nos testes.** O prazo vencido compara com o relógio do servidor, que o e2e não controla (`page.clock` só muda o do navegador). Por isso:

- O e2e do `CA-15` cria os prazos em relação ao dia de hoje: "Atrasada" (A fazer) e "Feita" (Concluída) com o prazo de ontem, às 23:59 de Brasília.
- As datas literais do cenário (20/12/2026 e 19/12/2026) ficam no teste da view, que recebe `now`.

**Fica para a `integrate`:** `docs/web/reference/tarefas.md` (ordenação, Carregar mais, Vencido, lista do celular, o fim do cursor na URL), `arquitetura.md` (as duas peças novas da raiz) e `testes.md`. Liste no retorno o que mudou de comportamento.

## Passos

1. **Aceitação, em `apps/web/test/e2e/`**, um teste por cenário, com o ID no nome, rodando com `E2E_WEB_PORT=3915 E2E_FAKE_API_PORT=4915`.
   - `tasks-filter.e2e-spec.ts`
     - `CA-13`: com as três tarefas do cenário, criadas nessa ordem (prazos em 05/01 e 10/01 de 2027), abrir `/tasks`, abrir a ordenação e escolher "Prazo mais próximo"; as linhas ficam na ordem "Prazo em 05/01", "Prazo em 10/01", "Sem prazo", e a URL tem `sort=due`. Rode o axe com o menu aberto. Falha porque não há o controle.
     - `CA-14`: com 25 tarefas, clicar em **Carregar mais**; a lista tem as 25, com 25 títulos diferentes, o botão some e a URL não tem `cursor`. Falha porque não há o botão.
   - `tasks-list.e2e-spec.ts`
     - `CA-15`: com as duas tarefas, de prazos relativos a hoje (veja Desenho), a linha de "Atrasada" tem "Vencido" e a de "Feita" não. Falha porque a linha não marca o vencido.
     - `CA-16`: a 390px, com a tarefa do cenário, nenhuma tabela visível, e um item de lista com o link "Escrever o relatório", o status, `bia@example.com` e o prazo. Rode o axe. Falha porque a página mostra a tabela.

   Ao fim: os quatro falham pelos motivos acima.
2. **Os e2e que já existem nos dois arquivos:**
   - "the next page keeps the tab, the search and the order" passa a afirmar que **Carregar mais** mantém a aba, a busca e a ordenação.
   - O da volta do login deixa de falar da primeira página.
   - Um teste novo: uma URL com `?cursor=` abre as 20 primeiras.
3. **Unitários:**
   - `task-status-badge.spec.tsx` e `task-due.spec.tsx` (novos): o rótulo de cada status; o prazo sem "Vencido", com "Vencido" (A fazer e Em andamento), sem ele em Concluída, o prazo igual ao `now` e "—" sem prazo.
   - `list/task-list-query.spec.ts`: o `cursor` da URL é ignorado; `taskListPath` sem ele.
   - `list/list-tasks.api.spec.ts`: o cursor como argumento à parte.
   - `list/task-pages.spec.ts` (novo): `appendPage` junta, e não repete um `id`.
   - `list/task-list-view.spec.tsx`: as datas do `CA-15` com `now` em 20/12/2026; a lista do celular com as duas linhas de cada item; o controle de ordenação com a opção de agora; nenhum dos três estados do cursor.
   - `list/task-sort.spec.tsx` (novo): as três opções e a marcada.
4. **Implementação, na ordem:** as duas peças da raiz; `task-list-query.ts` e `list-tasks.api.ts`; `task-pages.ts` e `actions.ts`; `task-sort.tsx`, `TaskCards` e `task-list-items.tsx`; `task-list-view.tsx`, `task-list-skeleton.tsx` e `task-list.tsx`. Antes de escrever, leia na documentação empacotada do Next a chamada de uma Server Action a partir de um evento (`node_modules/next/dist/docs/`, Server Functions e `useTransition`) e consulte o Context7 sobre o `Menu.RadioGroup` do Base UI. Ao fim: os passos 1 a 3 passam.
5. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com as portas 3915 e 4915 nos e2e do web.

## Convenções

- As portas dos e2e desta task são 3915 e 4915 (`breakdown.md`, Recursos isolados).
- As duas peças da raiz não mudam em relação ao `breakdown.md`, Pontos de conflito, "Peças da raiz da onda 3". Uma mudança necessária volta ao orquestrador.
- `list/` não importa `create/`, `detail/`, `edit/` nem `delete/` (`docs/web/reference/arquitetura.md`, Fluxos de uma feature).
- A Server Action nova é fechada como as outras (`apps/web/AGENTS.md`, Regras do app) e não confia nos argumentos que o navegador manda.
- Os rótulos da ordenação são os do `spec.md`, Premissas, Lista no web; "Vencido" e **Carregar mais** também. Um texto do frame que não esteja no `spec.md`, em `docs/web/reference/tarefas.md` nem neste plano volta ao orquestrador.
- Ao rodar um cenário sozinho, passe o arquivo junto do `-g`: os IDs se repetem entre specs (`.mass-spec/context.md`, Descoberta, `plan` da onda 2).

## Ações ⚠️ previstas

- **Cada página do Carregar mais usa o "agora" da sua própria leitura** para marcar o vencido, e não o da primeira página.
- **Carregar mais que falha** mantém as tarefas na tela e mostra o alerta "Não foi possível carregar as tarefas. Tente de novo em instantes."; o `spec.md` não descreve esse caso.
- **As abas rolam na horizontal no celular**; no frame `tasks / 390`, "Concluída" sai cortada.
- **O nome acessível do botão de ordenação é "Ordenação: <opção>"**, texto novo; o frame só mostra a opção.
- **O Skeleton ganha o link Nova tarefa e o controle de ordenação**, como no frame de carregamento.
- **O e2e do `CA-15` usa prazos relativos a hoje**, e as datas do cenário ficam no teste da view.
- **Mudança fora das áreas do `breakdown.md`:** os dois arquivos novos da raiz da feature (`task-status-badge.tsx` e `task-due.tsx`) e os testes deles.
