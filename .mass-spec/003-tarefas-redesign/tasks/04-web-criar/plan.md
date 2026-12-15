# Plano de 04-web-criar

## Desenho

Os frames são os da seção "Tarefas · lista, nova tarefa e página da tarefa", com os node ids no `report.md` da `01-design` (`.mass-spec/003-tarefas-redesign/tasks/01-design/report.md`). Esta task segue `new-task / 1440` (`367:2737`), `assignee-open` (`367:2883`), `date-picker-open` (`367:3069`), `invalid` (`367:3435`), `submitting` (`367:3586`), `failed` (`367:3730`) e `no-javascript` (`367:3876`), e os componentes da seção `DatePicker` (`360:1205`). Leia cada um pelo MCP do Figma (`get_design_context` e `get_screenshot`, fileKey `8SjHWJkycDnfMhSkUfLpI2`) antes de escrever o que ele mostra.

**Componentes shadcn** (`apps/web/src/components/ui/`, pelo CLI, de `apps/web/`): `select`, `popover` e `calendar`. O `calendar` traz `react-day-picker` e `date-fns` para o `apps/web/package.json`; são as únicas dependências novas. O `SelectContent` e o `PopoverContent` abrem num portal: se o axe acusar conteúdo fora de landmark, ganham a prop `container`, como o `DropdownMenuContent`.

**Raiz da feature** (`apps/web/src/features/tasks/`)

- `task-fields.ts`
  - `TASK_FIELDS` passa a `['title', 'description', 'status', 'assigneeId', 'dueAt']`; `assigneeId` entra em `TASK_OPTIONAL_FIELDS`; `TASK_LABELS.assigneeId` é "Responsável"; `TASK_MESSAGES.assigneeId` tem `missing` e `invalid` "Escolha um membro da organização".
  - `TaskFormValues = { title, description, status, assigneeId, dueDate, dueTime }`, tudo texto: o que o formulário novo envia. O prazo é um campo só para o erro e o rótulo (`dueAt`), com dois controles.
  - `toDueAt(date, time)` e `toDueInputs(iso)`, como no `contract.md`. Sem hora, 23:59 de Brasília; uma hora sem data, ou um dia que o mês não tem, é `undefined`. `toDueInputs` devolve a hora vazia quando o relógio de Brasília marca 23:59.
  - **Até a `06-web-tarefa`**, o formulário de edição continua com o `datetime-local`: `TaskValues` vira `Record<Exclude<TaskField, 'assigneeId'>, string>`, `toLocalInput()` fica, e `toDueAt(local)` com um argumento só continua lendo o valor do `datetime-local`. Marque os três com um comentário que diz que saem na `06`. Nenhum arquivo de `edit/` muda.
- `task-problems.ts`: `TASK_PROBLEMS.assignee_not_member` é "Escolha um membro da organização". `refusedState()` passa a ser genérica nos valores (`TaskRefusedState<Values = TaskValues>`) e põe o 422 `assignee_not_member` em `fieldErrors.assigneeId`, como faz com o título repetido.

**`form/`** (novo, na raiz da feature; a `06` importa daqui)

- `status-select.tsx`, `assignee-select.tsx` e `due-field.tsx`: os três campos do `contract.md`, componentes de cliente, cada um sobre o `FieldFrame`, com o rótulo de `TASK_LABELS`. Além das props do contrato, aceitam `id`, opcional, para o link do alerta do topo.
  - `StatusSelect` e `AssigneeSelect`: o `Select` do shadcn com `name`, que envia o valor no formulário. `AssigneeSelect` tem "Sem responsável" (valor `""`) e um item por membro, pelo email.
  - `DueField`: o botão do frame (`DatePickerTrigger`, com "Escolha uma data" ou a data em `dd/mm/aaaa`), o `Popover` com o `Calendar` em pt-BR, um campo escondido `dateName` com `aaaa-mm-dd`, e ao lado um `<input type="time">` `timeName` com o rótulo "Hora" e a descrição do frame. Escolher um dia fecha o popover. O valor inicial vem de `toDueInputs(defaultValue)`.
- `list-assignable-members.api.ts`: `listAssignableMembers(client, organizationId)`, como no `contract.md`: `GET /organizations/{organizationId}/members` com `limit: 100`, cada membro como `{ id: userId, email }`, em ordem de email.

**Fluxo `create/`**

- `create-task-gate.tsx`: continua conferindo a sessão e a organização ativa, e passa a renderizar o formulário.
  - Organização ativa: lê os membros e renderiza `<CreateTaskForm members={…} />`. Um 401 leva a `endSessionPath`; outra recusa dos membros renderiza o formulário só com "Sem responsável".
  - `choose`: o formulário sem membros, atrás do modal do layout.
  - `none` e `unavailable`: só a mensagem de hoje, sem o formulário.
- `create-task-form.tsx`: recebe `members`; Título e Descrição como hoje; `StatusSelect`, `AssigneeSelect` e `DueField` no lugar do `FormSelect` e do `datetime-local`; os estados inválido, enviando e recusado dos frames.
- `create-form-state.ts`: os valores iniciais de `TaskFormValues` (`status: 'todo'`, o resto vazio).
- `actions.ts`: lê `assigneeId`, `dueDate` e `dueTime`. Recusa sem chamar a API o título vazio, como hoje, e o prazo que `toDueAt` não aceita com data ou hora preenchida ("Informe um prazo válido", em `dueAt`). Manda `assigneeId` só quando há um escolhido.
- `create-task.api.ts`: não muda; o `NewTask` do `schema.d.ts` já tem `assigneeId`. O comentário ganha o 422.
- `apps/web/src/app/(app)/tasks/new/page.tsx`: o título, **Voltar às tarefas**, o `<Suspense fallback={null}>` com o `CreateTaskGate`, e um `<noscript>` fora dele com "Para criar uma tarefa, ligue o JavaScript do navegador.".

**Testes de apoio**

- `apps/web/test/fake-api.ts`: nenhuma rota muda. Um controle novo só se um cenário não fechar sem ele; nesse caso, no fim da lista de controles, com uma linha no comentário do topo.
- `apps/web/test/e2e/support.ts`: helpers novos, só no fim do arquivo.

**Fica para a `integrate`:** `docs/web/reference/tarefas.md` (Nova tarefa, Prazo, Sem JavaScript, Mensagens), `arquitetura.md` (`/tasks/new` sai da lista de formulários fora do `<Suspense>`), `componentes.md` (os três componentes e o que mudou neles) e `testes.md`. Liste no retorno o que mudou de comportamento.

## Passos

1. **Aceitação, em `apps/web/test/e2e/task-create.e2e-spec.ts`**, um teste por cenário, com o ID no nome. Os testes de hoje do arquivo trazem IDs da spec `001-tasks` (`CA-23` a `CA-26`): tire o ID antigo do nome. Os `CA-17` a `CA-20` de `tasks-filter` e `tasks-list` também são da `001-tasks`, e quem os tira é a `03-web-lista`. Os testes fixam o relógio do navegador em 20/12/2026 (`page.clock`), para o calendário abrir em dezembro de 2026.
   - `CA-17`: Ana cria "Escrever o relatório", com Bia no Responsável e o dia 24 no calendário, sem hora. A tarefa gravada na API falsa (`readTasks()`) tem o `assignee` da Bia e `dueAt` `2026-12-25T02:59:00.000Z`, e o navegador está na página da tarefa, com "Tarefa Escrever o relatório criada". Falha porque não há o campo Responsável.
   - `CA-18`: com o dia 24 e a hora 09:00, a tarefa gravada tem `dueAt` `2026-12-24T12:00:00.000Z`. Falha porque não há seletor de data.
   - `CA-19`: abrir o Responsável mostra "Sem responsável", `ana@example.com` e `bia@example.com`, com "Sem responsável" escolhida. Falha porque não há o campo.
   - `CA-20`: com `javaScriptEnabled: false`, sessão e a Acme ativa, a página mostra "Para criar uma tarefa, ligue o JavaScript do navegador.". Falha porque hoje o formulário aparece.

   Ao fim: os quatro falham pelos motivos acima, com `E2E_WEB_PORT=3914 E2E_FAKE_API_PORT=4914`.
2. **Os e2e que já existem no arquivo** passam a usar os campos novos e continuam afirmando o que afirmavam: o sucesso com o aviso, só o título, o título de espaços, o título repetido com os campos mantidos (inclusive o responsável e o prazo), o email não verificado, o login e a volta, e a conta sem organização (agora sem o formulário). Acrescente: o 422 `assignee_not_member` no campo Responsável, com um membro que sai depois de a página abrir (`dropMember`); e o axe (`violationsOf`) na página, com o Responsável aberto e com o calendário aberto, nos temas Claro e Escuro.
3. **Unitários:**
   - `task-fields.spec.ts`: `toDueAt(date, time)` e `toDueInputs`, com os exemplos do `contract.md`, mais a hora sem data. Os casos de hoje, do `datetime-local`, continuam.
   - `task-problems.spec.ts`: `assignee_not_member` no campo; os casos de hoje continuam.
   - `form/list-assignable-members.api.spec.ts`, contra a API falsa: os membros em ordem de email, o `limit` 100 na requisição, o 401 e a API fora do ar.
   - `form/assignee-select.spec.tsx`, `form/status-select.spec.tsx` e `form/due-field.spec.tsx`, com o Testing Library: as opções e a escolhida, o erro ligado ao controle, a data e a hora iniciais de um prazo com hora e de um às 23:59.
   - `create/create-task.api.spec.ts`: o `assigneeId` e o 422.
4. **Implementação, na ordem:** os três componentes pelo CLI, com `pnpm format` e `pnpm install`; `task-fields.ts` e `task-problems.ts`; `form/`; `create/`; a `page.tsx`. Antes de escrever, carregue a skill `shadcn` e consulte o Context7 sobre o `Select` e o `Popover` do Base UI (o valor no formulário, o `container` do portal) e sobre o `react-day-picker` na versão instalada (o locale pt-BR, a seleção de um dia). Ao fim: os passos 1 a 3 passam, e o `task-edit.e2e-spec.ts` passa sem mudança.
5. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com as portas 3914 e 4914 nos e2e do web.

## Convenções

- As portas dos e2e desta task são 3914 e 4914 (`breakdown.md`, Recursos isolados).
- Os textos novos, sem fonte no repositório, são os do `report.md` da `01-design`, Observações de convenção, item 2, aprovados no gate da onda 2: "Escolha uma data", "Hora" e "Opcional. Sem hora, o prazo vence às 23:59.". Os demais são os de `docs/web/reference/tarefas.md` e do `spec.md`, Premissas, Formulário e Prazo. Um texto do frame que não esteja em nenhuma dessas fontes volta ao orquestrador.
- Os três campos novos entram como o `FormTextarea`: o controle dentro do `FieldFrame`, com o erro abaixo e no alerta do topo (`docs/web/reference/componentes.md`, Erros de formulário, "Um controle novo").
- Uma mudança num arquivo de `components/ui/` que a CLI gerou (texto em pt-BR, a prop `container`) leva um comentário com o porquê e entra na lista do retorno (`docs/web/reference/componentes.md`, O que o template mudou).
- `form/` fica na raiz da feature e não importa nenhum fluxo; `create/` não importa `edit/` (`docs/web/reference/arquitetura.md`, Fluxos de uma feature).
- O formulário passa para dentro do `<Suspense>`, contra a regra geral da área (`apps/web/AGENTS.md`, Regras do app): ele não funciona sem os membros, que vêm da API, e o `spec.md` (Premissas, Formulário) já decide que a página precisa de JavaScript.

## Ações ⚠️ previstas

- **Duas dependências novas no web**, as que o `calendar` do shadcn traz: `react-day-picker` e `date-fns` (`spec.md`, Limites; o `breakdown.md` falava em uma).
- **Sem organização (`none`) ou com a organização indisponível, `/tasks/new` mostra só a mensagem**, sem o formulário, que hoje continua na página.
- **Com os membros recusados pela API**, o formulário aparece só com "Sem responsável", sem mensagem de erro.
- **Uma hora sem data é recusada** com "Informe um prazo válido", sem chamar a API.
