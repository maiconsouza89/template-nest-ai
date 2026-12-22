# Plano de 05-tarefa-detalhe

## Desenho

Hoje a página da tarefa (`apps/web/src/app/(app)/tasks/[taskId]/page.tsx`) põe, dentro do `TaskPageBody`, um abaixo do outro: o `TaskHeader` (só o `<h1>`), o `TaskNotice`, o `TaskSummary` (uma `<dl>` de uma coluna, com Status, Responsável, Prazo, Autor, Criada em e Descrição) e o `EditTask` (só com `?edit=1`). A `02-shell` já pôs o `PageBar`, com Editar e Excluir, e a largura `detail` (1240px) na leitura e `form` (760px) na edição.

Depois desta task, na leitura (frames `task-detail / default / 1440`, `454:16346`; `task-detail / no-description / 1440`, `454:16519`; `task-detail / narrow / 800`, `454:16828`):

```
PageBody width="detail"
├─ TaskNotice                                   o aviso de hoje, na largura toda, acima das colunas
└─ TaskSummaryView                              a partir de 900px, duas colunas com 32px entre elas; abaixo, uma só
   ├─ coluna da esquerda (flex-1, min-w-0, gap 12px)
   │  ├─ TaskHeader                             o <h1> de hoje, 24px semibold
   │  ├─ "Criada por <autor> em <dd/mm/aaaa>"   14px, muted-foreground
   │  └─ [data-slot=task-description]           12px a mais acima; o texto em 16px/24px, com as quebras de linha,
   │                                             ou "Sem descrição" em muted-foreground
   └─ <dl data-slot=task-properties>            320px (a largura toda abaixo de 900px), bg-card, borda, rounded-xl,
                                                 padding 20px, 16px entre os itens; cada item com o termo em 12px
                                                 muted-foreground e o valor em 14px, 6px abaixo:
                                                 Status, Responsável, Prazo, Autor, Criada em
```

Na edição (`?edit=1`, frame `task-detail / edit / 1440`, `480:70238`), nada muda: o `<h1>` e o formulário, na largura `form`.

| Arquivo | O que muda |
|---|---|
| `apps/web/src/features/tasks/detail/task-summary.tsx` | O `TaskSummaryView` passa a desenhar as duas colunas do esquema acima, com o `TaskHeader` dentro da coluna da esquerda. A Descrição sai da `<dl>` e vira o bloco `data-slot="task-description"`, sem termo, como no frame; "—" vira "Sem descrição". O `Entry` passa ao formato empilhado do frame (termo em cima, valor embaixo), sem as bordas entre os itens. O `TaskSummary` (async) devolve o `TaskSummaryView` na leitura e só o `<TaskHeader>` com `?edit=1`, para o título continuar acima do formulário. Responsável e Autor continuam no `Person` (veja Dúvidas no fim). |
| `apps/web/src/features/tasks/task.ts` | `formatDate(iso)`: `dd/mm/aaaa` no horário de Brasília, pelo `partsOf()` que já existe, como o `formatDateTime()`. É a data da linha "Criada por". |
| `apps/web/src/app/(app)/tasks/[taskId]/page.tsx` | Dentro do `TaskPageBody`: sai o `<TaskHeader>` (agora dentro do `TaskSummary`), e a ordem fica `TaskNotice`, `TaskSummary`, `EditTask`. O `PageBar`, o `TaskPageBody`, o `<Suspense>` e o `<noscript>` não mudam. |
| `apps/web/src/features/tasks/detail/task-header.tsx` | Nenhuma mudança: continua só o `<h1>`, usado pelo `TaskSummary` nos dois modos. |
| `apps/web/src/features/tasks/detail/task-detail.tsx` | Nenhuma mudança prevista: a leitura da API e os estados sem tarefa (`TaskPagePlaceholder`) ficam como estão. |
| `apps/web/test/e2e/task-detail-layout.e2e-spec.ts` (novo) | Os testes de aceitação desta task. |
| `apps/web/test/e2e/task-edit.e2e-spec.ts` | Os testes que leem a descrição pelo termo "Descrição" da `<dl>` passam a lê-la pelo bloco `[data-slot="task-description"]`, e o "—" da tarefa sem descrição vira "Sem descrição". |

**A linha "Criada por".** O nome é o `personName()` de `src/components/identity/person-account.ts`, em texto, sem avatar nem tooltip; a data, o `formatDate()` do `createdAt`, num `<time dateTime={createdAt}>`. O autor sem nome e o de conta excluída estão na tabela de textos sem fonte.

**Estados e larguras que o `spec.md` não cobre:**

| Estado ou largura | O que aparece |
|---|---|
| O aviso da página (`TaskNotice`: sucesso sem JavaScript, `action-refused`) | Acima das duas colunas, na largura toda do conteúdo. Nenhum frame mostra o alerta na página nova; o `tasks / toast / 1440` e o `task-detail / saved / 1440` mostram o toast, que é da `06-toasts`. |
| O ponto de quebra de 900px | É a largura da janela (`min-[900px]:`), como no `AuthFrame` (`apps/web/src/features/shell/auth-frame.tsx`) e no CA-17 ("numa janela de 800"). Entre 900 e ~1100px, com o menu lateral aberto, a coluna da esquerda fica estreita (cerca de 220px a 900); o título quebra linha. |
| O celular (390, `task-detail / default / 390`, `464:2411`) | Uma coluna, com o painel abaixo da descrição, como abaixo de 900px. Editar e Excluir continuam onde o `PageBar` da `02-shell` os põe no celular, no topo do conteúdo (veja Dúvidas no fim). |
| A edição (`?edit=1`) | Como hoje: o `<h1>` e o formulário, sem a linha "Criada por" (frame `480:70238`). |
| O prazo vencido | Em vermelho, com "Vencido", pelo `TaskDue` de hoje (`task-detail / overdue / 1440`, `480:69099`). |

## Passos

1. **Ler os frames.** Pelo MCP do Figma (`create_session`, a skill `figma:figma-design-to-code` e `get_design_context`), com os node ids de `tasks/01-design/report.md` e de `tasks/01-design/evidence/figma/round-02/desktop.tsv`: `task-detail / default / 1440` (`454:16346`), `task-detail / no-description / 1440` (`454:16519`), `task-detail / narrow / 800` (`454:16828`), `task-detail / overdue / 1440` (`480:69099`), `task-detail / edit / 1440` (`480:70238`) e `task-detail / default / 390` (`464:2411`). Ao fim: as medidas do esquema do Desenho estão conferidas, e uma diferença entre o frame e este plano voltou ao orquestrador.
2. **Testes de aceitação, falhando.** `apps/web/test/e2e/task-detail-layout.e2e-spec.ts`, com as portas 3935 e 4935 e o ID no nome de cada teste. A tarefa vem do `createTask()` de `test/e2e/support.ts`, de autoria da ana; antes, `nameAccount(ANA, 'Ana Souza')`. O `createdAt` é `2026-12-02T12:00:00.000Z` (a data literal não vence: não é prazo).
   - `CA-15`, numa janela de 1440 por 900, com a tarefa "Revisar contrato do fornecedor de logística" e uma descrição: o bloco `[data-slot="task-description"]` tem o texto e fica abaixo do `<h1>`, com a mesma borda esquerda; "Criada por Ana Souza em 02/12/2026" visível entre os dois; o painel `[data-slot="task-properties"]` começa à direita da descrição, com o topo na altura do `<h1>`; os termos do painel são, em ordem, Status, Responsável, Prazo, Autor e Criada em, sem "Descrição"; nenhum `input`, `textarea`, `select` nem `button` no painel; o axe sem violações.
   - `CA-16`, com uma tarefa sem descrição: o bloco da descrição tem "Sem descrição", com a cor calculada igual à da linha "Criada por" (as duas em `muted-foreground`).
   - `CA-17`, numa janela de 800 por 900, com descrição: o topo do painel fica abaixo da base da descrição, e as duas caixas têm a mesma borda esquerda; o axe sem violações.

   Ao fim: os testes existem e falham porque a página ainda tem uma coluna só e não tem a linha "Criada por".
3. **Unitários.**
   - `apps/web/src/features/tasks/task.spec.ts`: o `formatDate()` de `2026-12-02T12:00:00.000Z` é `02/12/2026`, e o de `2026-12-02T02:00:00.000Z` é `01/12/2026` (23:00 de 1/12 em Brasília).
   - `apps/web/src/features/tasks/detail/task-summary.spec.tsx`, reescrito para o desenho novo, com os dados do cenário no `TaskSummaryView` (autor Bruno Lima, `createdAt` de 2/12/2026): `CA-15`, o `<h1>`, "Criada por Bruno Lima em 02/12/2026", a descrição e a `<dl>` com os cinco termos, sem "Descrição" e sem campo de formulário; `CA-16`, "Sem descrição"; o autor sem nome e o de conta excluída na linha "Criada por", com os textos aprovados no gate; os casos de hoje que continuam (o que a tarefa não tem, "Conta excluída" no Autor, o vencido, o concluído sem "Vencido", as quebras de linha da descrição), agora lendo a descrição pelo bloco e não pela `<dl>`.

   Ao fim: os testes existem e falham pelo motivo certo.
4. **`formatDate()`.** Em `task.ts`. Ao fim: o caso do passo 3 passa.
5. **O detalhe em duas colunas.** `task-summary.tsx` e `page.tsx`, pelo Desenho. Ao fim: CA-15, CA-16 e CA-17 passam, no e2e e no unitário; com `?edit=1`, o `<h1>` e o formulário aparecem como antes.
6. **Os e2e de hoje.** Corrigir, no mesmo commit, os que a mudança quebra: em `task-edit.e2e-spec.ts`, o `summary(page, 'Descrição')` (o `<dt>` "Descrição" não existe mais) e o "—" da tarefa sem descrição. Conferir que continuam passando o teste do vencido na página da tarefa de `tasks-list.e2e-spec.ts` (lê o `<dd>` com "Vencido", que continua), o axe de `tasks-a11y.e2e-spec.ts` na página da tarefa e os de `task-delete.e2e-spec.ts`. Ao fim: os e2e do web passam inteiros.
7. **Passos de qualidade e checks.** Os de `.mass-spec/context.md`, seções Passos de qualidade e Checks, com `E2E_WEB_PORT=3935 E2E_FAKE_API_PORT=4935` no `pnpm test:e2e`, e as Lições sobre o `.next`, as portas livres e o cache do Turborepo.
8. **Conferir contra os frames.** No build de produção, nos dois temas, em 1440, em 800 e em 390: a tela ao lado do frame, e o texto de cada rótulo igual ao do frame (Lições, "Texto de um quadro do Figma…").

## Convenções

- As portas dos e2e desta task são 3935 e 4935 (`breakdown.md`, Recursos isolados).
- O aviso da tarefa (`task-notice.tsx`) é da `06-toasts`: esta task só muda onde ele fica na página, sem mudar o arquivo (`breakdown.md`, Pontos de conflito, os avisos das features; `task.md`, Limites da task).
- Dentro de `src/app/(app)/`, esta task muda só o conteúdo dentro do `PageBody` da página da tarefa; o `PageBar` e as ações dele ficam como a `02-shell` os deixou (`breakdown.md`, Pontos de conflito, páginas de `src/app/(app)/`).
- O painel de propriedades é só para mostrar, sem campo de edição; a edição continua no formulário de `?edit=1` (`spec.md`, Fora do escopo; Q-004).
- Datas no horário de Brasília, pelas funções de `task.ts` ([Tarefas](../../../../docs/web/reference/tarefas.md), Datas).
- O nome de uma pessoa sai do `personName()`: "Sem nome" sem nome, nunca o email no lugar (`src/components/identity/person-account.ts`; `docs/glossario.md`, Nome da conta).

## Textos sem fonte

| Texto | Onde | Proposta |
|---|---|---|
| A linha "Criada por" de uma tarefa cujo autor teve a conta excluída (`author: null`) | Abaixo do título | "Criada por uma conta excluída em `<dd/mm/aaaa>`" |
| A linha "Criada por" de um autor sem nome | Abaixo do título | "Criada por uma conta sem nome em `<dd/mm/aaaa>`" |

## Ações ⚠️ previstas

- Tirar o termo "Descrição" do resumo da tarefa: a descrição passa a ser o texto principal da coluna da esquerda, sem rótulo, como no frame `454:16346` (`spec.md`, Premissas, Detalhe da tarefa).
- Trocar o "—" da tarefa sem descrição por "Sem descrição" (`spec.md`, Premissas, Detalhe da tarefa; CA-16).
- Os textos da tabela acima.

## Dúvidas para o gate

| Dúvida | Opções | Recomendação |
|---|---|---|
| Editar e Excluir no celular. O frame `task-detail / default / 390` (`464:2411`) os põe entre "Criada por" e a descrição, lado a lado, com 44px; o `spec.md` diz "abaixo do título"; o `PageBar` da `02-shell` os põe no topo do conteúdo, acima do título, em todas as páginas (contrato da `02-shell`). | A: manter o `PageBar` como está e registrar o desvio, para todas as páginas. B: esta task esconder as ações do `PageBar` abaixo de `md` e renderizá-las de novo abaixo da linha "Criada por", o que pede uma prop nova no `PageBar` (`src/components/layout/page-bar.tsx`, fora das áreas desta task). | A: a mudança vale para todas as páginas e não é só do detalhe; se for feita, cabe numa task do `PageBar`. |
| Responsável e Autor no painel. O frame mostra só o avatar e o nome; o `Person` de hoje mostra o nome e o email embaixo. | A: manter o `Person`. B: um `Person` só com o nome (mudança em `src/components/identity/person.tsx`, fora das áreas). | A: o glossário diz que o email aparece sempre junto do nome, porque o nome não identifica ninguém (`docs/glossario.md`, Nome da conta), e o painel de 320px tem espaço. |
