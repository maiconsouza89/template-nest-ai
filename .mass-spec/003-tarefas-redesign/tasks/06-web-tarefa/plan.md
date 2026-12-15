# Plano de 06-web-tarefa

## Desenho

Os frames estão no `report.md` da `01-design` (`.mass-spec/003-tarefas-redesign/tasks/01-design/report.md`, tabelas de Telas no computador e no celular). Esta task segue os oito `task / … / 1440` (`368:3537`, `368:3668`, `368:3794`, `368:3915`, `368:4048`, `368:4196`, `368:4350`, `368:4523`) e os três `task / … / 390` (`369:1236`, `369:1312`, `369:1405`). Leia cada um pelo MCP do Figma (`get_design_context` e `get_screenshot`, fileKey `8SjHWJkycDnfMhSkUfLpI2`) antes de escrever a tela que ele mostra.

**Componente shadcn** (`apps/web/src/components/ui/`, pelo CLI, de `apps/web/`): `alert-dialog`. Se o CLI quiser mexer no `package.json`, pare e devolva.

**Raiz da feature** (`apps/web/src/features/tasks/`)

- `task-status-badge.tsx` e `task-due.tsx` (novos): com o conteúdo exato do `breakdown.md`, Pontos de conflito, "Peças da raiz da onda 3". A `05-web-lista-ordem` cria os mesmos dois arquivos e os testes deles; esta task não escreve teste para eles.
- `task-page.ts` (novo): `taskEditPath(id)`, o caminho `/tasks/<id>?edit=1`, e `isEditing(query)`, verdadeiro só com `edit=1`.
- `task-fields.ts` e `task-problems.ts`: sai o que a `04-web-criar` marcou para sair aqui (`TaskValues`, `toLocalInput`, o `toDueAt` de um argumento), e `TaskRefusedState` passa a ter `TaskFormValues` como padrão.

**`apps/web/src/lib/navigation.ts`**, no fim do grupo `/tasks`: `TASK_SAVED_NOTICE` (`task-saved`) e `taskSavedPath(taskId)`.

**A página** (`apps/web/src/app/(app)/tasks/[taskId]/page.tsx`) compõe, dentro do `TaskDetail` de hoje:

- o cabeçalho, com **Editar** e **Excluir** como ações;
- o aviso (`TaskNotice`);
- a leitura (`TaskSummary`) ou o formulário (`EditTask`), conforme `?edit=1`.

Cada peça lê o `searchParams` que precisa, como `TaskNotice` faz hoje.

**Fluxo `detail/`**

- `task-header.tsx`: como nos frames, **Voltar às tarefas** acima do título, e as ações ao lado dele, recebidas por uma prop (`actions`). No modo de edição, só o link e o título. "Criada em" sai do cabeçalho e vai para a leitura.
- `edit-task-link.tsx` (novo): o link **Editar**, para `taskEditPath(id)`, com a aparência do frame.
- `task-summary.tsx` (novo): a leitura do frame `368:3537`, uma lista de termos (`<dl>`), sem campo de formulário. Separe a view síncrona, que recebe a tarefa e o `now`, do componente que lê o `searchParams` e cria o `now` (`new Date()`).
  - Status: `TaskStatusBadge`.
  - Responsável: `TaskPerson`, com "Sem responsável".
  - Prazo: `TaskDue`, que marca o vencido e mostra "—" sem prazo.
  - Autor: `TaskPerson`, com "Conta excluída".
  - Criada em: `formatDateTime()`.
  - Descrição: o texto, com as quebras de linha; "—" sem descrição, como no frame `368:3794`.
- `task-notice.tsx`: ganha o aviso `task-saved`, "Tarefa salva".

**Fluxo `edit/`**

- `edit-task.tsx` (novo, assíncrono): só no modo de edição. Lê os membros com `listAssignableMembers()` (`form/`), com o cliente de `getAuthenticatedApi()` e a organização de `readActiveOrganization()`. Um 401 leva a `endSessionPath`. Qualquer outra recusa dá o formulário sem a lista de membros.
- `edit-task-form.tsx`: os campos da criação (`create/create-task-form.tsx` é a referência): Título, Descrição, `StatusSelect`, `AssigneeSelect` e `DueField` (`dueDate` e `dueTime`).
  - O responsável de agora entra nas opções mesmo que não esteja na lista de membros (lista recusada, ou mais de 100 membros), para salvar não o tirar sem querer.
  - Botões **Salvar** e **Cancelar**, como no frame `368:4048`; **Cancelar** é um link para `taskPath(id)`.
  - Sai o alerta de sucesso dentro do formulário.
- `actions.ts`: `updateTaskAction` lê `TaskFormValues`.
  - O prazo vem de `toDueAt(dueDate, dueTime)`; uma hora sem dia é "Informe um prazo válido", como na criação.
  - Manda sempre `assigneeId`: o id escolhido, ou `null` para "Sem responsável".
  - A regra de hoje continua: a descrição e o prazo gravados não se apagam (`TASK_MESSAGES.description.missing` e `TASK_MESSAGES.dueAt.missing`). O dia vazio numa tarefa com prazo é recusado; a hora vazia com o dia preenchido é o prazo às 23:59.
  - No sucesso, `redirect(taskSavedPath(taskId))`, no lugar do `refresh()` com o alerta.
- `edit-form-state.ts`: sem `success` nem `SAVED`; `valuesOf(task)` devolve `TaskFormValues`, com `toDueInputs()`.

**Fluxo `delete/`**

- `delete-task.tsx` (`'use client'`): o botão **Excluir** do cabeçalho abre o `AlertDialog` do frame `368:4350`.
  - Título "Excluir a tarefa <título>?", com o título que veio da API.
  - Descrição "Não dá para desfazer.".
  - **Cancelar** fecha o diálogo.
  - **Excluir** envia o formulário da `deleteTaskAction`, com `taskId` e `title` escondidos; enquanto envia, fica desabilitado, com o `Spinner`.
- `actions.ts` não muda: os destinos e os avisos são os de hoje.
- `?delete=1` deixa de existir: a página o ignora e abre em leitura. O `ConfirmCard` (`src/components/confirm/`) continua, porque as organizações o usam.

**Testes de apoio**

- `apps/web/test/e2e/support.ts`: helpers novos, só no fim do arquivo.
- `apps/web/test/fake-api.ts`: nenhuma rota muda. Um controle novo só se um cenário não fechar sem ele; nesse caso, no fim da lista de controles, com uma linha no comentário do topo.

**Fica para a `integrate`:** `docs/web/reference/tarefas.md` (a página da tarefa, a edição, a exclusão, os avisos), `arquitetura.md` (as peças novas da raiz), `componentes.md` (`alert-dialog` e o que mudar nele à mão) e `testes.md`. Liste no retorno o que mudou de comportamento.

## Passos

1. **Aceitação, em `apps/web/test/e2e/`**, um teste por cenário, com o ID no nome, rodando com `E2E_WEB_PORT=3916 E2E_FAKE_API_PORT=4916`. Os testes de hoje de `task-edit` e `task-delete` trazem IDs da spec `001-tasks` (`CA-27` a `CA-34`), que colidem com os desta spec: ao mexer em cada um, tire o ID antigo do nome.
   - `task-edit.e2e-spec.ts`
     - `CA-21`: com a tarefa do cenário (prazo `2026-12-24T12:00:00.000Z`), a página mostra o título, "Em andamento", `bia@example.com`, "24/12/2026 09:00", "Até sexta" e `ana@example.com`, nenhum campo de formulário (nenhum `textbox` nem `combobox` no `main`), e **Editar** e **Excluir**. Falha porque a página abre no formulário.
     - `CA-22`: clicar em **Editar**, escolher "Concluída" e `bia@example.com`, **Salvar**; a URL volta a `/tasks/<id>` com o aviso "Tarefa salva", em leitura, com "Concluída" e `bia@example.com`. Falha porque não há **Editar**.
     - `CA-23`: em `/tasks/<id>?edit=1`, mudar o título e clicar em **Cancelar**; a URL é `/tasks/<id>`, em leitura, e a API falsa ainda tem "Escrever o relatório". Falha porque não há **Cancelar**.
     - `CA-24`: com a Bia de responsável, editar, escolher "Sem responsável" e salvar; a página mostra "Sem responsável", e a tarefa na API falsa (`readTasks()`) tem `assignee: null`. Falha porque o formulário não tem o campo.
   - `task-delete.e2e-spec.ts`
     - `CA-25`: clicar em **Excluir**, e no diálogo de alerta "Excluir a tarefa Escrever o relatório?" clicar em **Excluir**; a URL vai a `/tasks` com "Tarefa Escrever o relatório excluída". Registre cada navegação da página desde o começo e afirme que nenhuma teve `delete=1`. Falha porque não há diálogo.
   - `tasks-a11y.e2e-spec.ts` (novo)
     - `CA-26`: o axe (`violationsOf`), nos temas Claro e Escuro (`storeTheme`), na lista a 1440px e a 390px, em `/tasks/new` com o seletor de data aberto e em `/tasks/<id>` com o diálogo de exclusão aberto; nenhuma violação. Nesta worktree, a lista a 390px ainda é a tabela: a lista do celular chega no merge da `05`, e a regressão do merge roda este teste de novo.
2. **Os e2e que já existem nos dois arquivos** passam a afirmar a página nova:
   - a leitura no lugar do formulário aberto;
   - salvar pelo **Editar**, com o aviso "Tarefa salva";
   - a recusa do título repetido e do campo apagado, no modo de edição;
   - cancelar no diálogo no lugar de "going back changes nothing";
   - um teste novo: `?delete=1` abre a página em leitura, sem diálogo;
   - um teste novo: o prazo vencido na página, com um prazo de ontem (o e2e não controla o relógio do servidor).
3. **Unitários:**
   - `task-page.spec.ts` (novo): `taskEditPath` e `isEditing`.
   - `task-fields.spec.ts` e `task-problems.spec.ts`: saem os casos do que saiu.
   - `detail/task-summary.spec.tsx` (novo): a view com a tarefa do `CA-21`; sem responsável, sem prazo e sem descrição; o autor com a conta excluída; o vencido com `now` fixo.
   - `detail/task-header.spec.tsx`: o link acima do título, as ações, e sem "Criada em".
   - `detail/task-notice.spec.tsx`: o aviso `task-saved`.
   - `edit/actions.spec.ts`: o que vai à API (`assigneeId` com um id e com `null`; o prazo com e sem hora), o redirecionamento ao salvar, a hora sem dia, e as duas recusas de campo apagado.
   - `edit/edit-form-state.spec.ts` (se não existir, novo): `valuesOf` com o prazo às 23:59 (hora vazia) e com hora.
4. **Implementação, na ordem:** `alert-dialog` pelo CLI, com `pnpm format`; as peças da raiz e `navigation.ts`; `detail/`; `edit/`; `delete/`; a `page.tsx`; por fim, a limpeza de `task-fields.ts` e `task-problems.ts`. Antes de escrever, consulte o Context7 sobre o `AlertDialog` do Base UI (o foco ao abrir e ao fechar, e um formulário dentro dele). Ao fim: os passos 1 a 3 passam.
5. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com as portas 3916 e 4916 nos e2e do web.

## Convenções

- As portas dos e2e desta task são 3916 e 4916 (`breakdown.md`, Recursos isolados).
- As duas peças da raiz não mudam em relação ao `breakdown.md`, Pontos de conflito, "Peças da raiz da onda 3". Uma mudança necessária volta ao orquestrador.
- `detail/`, `edit/` e `delete/` não se importam entre si nem importam `list/` ou `create/`; os campos vêm de `form/`, e o resto que dois fluxos dividem fica na raiz (`docs/web/reference/arquitetura.md`, Fluxos de uma feature).
- O diálogo, aberto, passa no axe; se o conteúdo dele abrir fora de todo landmark e o axe reclamar, ele recebe `container`, como o `DropdownMenuContent` (`docs/web/reference/componentes.md`, shadcn/ui).
- Uma mudança num arquivo de `components/ui/` que a CLI gerou leva um comentário com o porquê e entra na lista do retorno (`docs/web/reference/componentes.md`, O que o template mudou).
- "Não dá para desfazer." é o texto aprovado do `report.md` da `01-design`, Observações de convenção, item 2. Os demais textos são os do `spec.md`, Premissas, Página da tarefa, e de `docs/web/reference/tarefas.md`. Um texto do frame que não esteja em nenhuma dessas fontes volta ao orquestrador.
- Ao rodar um cenário sozinho, passe o arquivo junto do `-g`: os IDs se repetem entre specs (`.mass-spec/context.md`, Descoberta, `plan` da onda 2).

## Ações ⚠️ previstas

- **Salvar manda sempre `assigneeId`**, com `null` para "Sem responsável", mesmo quando a tarefa já não tinha responsável.
- **O responsável de agora continua entre as opções** quando a lista de membros não o traz; com a lista recusada, o formulário abre só com "Sem responsável" e ele.
- **O botão do formulário passa de "Salvar tarefa" a "Salvar"**, e o título de seção "Excluir tarefa" some, como nos frames.
- **"Criada em" sai do cabeçalho** e vai para a lista da leitura.
- **`?delete=1` é ignorado**, sem redirecionar: a página abre em leitura.
- **Mudança fora das áreas do `breakdown.md`:** `task-fields.ts` e `task-problems.ts` (a limpeza que o plano da `04` deixou para esta task) e os três arquivos novos da raiz da feature.
