# Plano de 02-shell

## Desenho

Hoje o `(app)/layout.tsx` tem a barra do topo (um `<header>` fora do `<main>`, com o botão de recolher e o `SectionTitle`) e um `<main>` com uma coluna única de `max-w-3xl`; o `Sidebar` usa a variante padrão. Cada página põe o próprio `<h1>` e as ações no conteúdo.

Depois desta task:

```
(app)/layout.tsx
├─ <aside aria-label="Menu lateral">  Sidebar variant="inset", sobre a cor da moldura
├─ <header> só abaixo de md           a barra do celular de hoje: botão do menu e nome da organização
└─ <SidebarInset> (o <main>)          o painel: borda de 1px, raio de 12px, sombra leve, a 8px da janela e do menu
   └─ {children}                      cada página põe <PageBar/> e <PageBody/>
```

| Arquivo | O que muda |
|---|---|
| `apps/web/src/app/globals.css` | Os tokens `--shell-frame` e `--shell-panel` do contrato, em `:root` e no bloco `@variant dark`, e as linhas `--color-shell-frame` e `--color-shell-panel` no `@theme inline`, como os tokens vizinhos. |
| `apps/web/src/components/ui/sidebar.tsx` | Na variante `inset`: o fundo da moldura (`has-data-[variant=inset]:bg-sidebar`, no `SidebarProvider`) passa a `bg-shell-frame`, e o `sidebar-inner` fica sem fundo próprio. Só isso; as outras edições à mão do arquivo ficam. |
| `apps/web/src/app/(app)/layout.tsx` | `variant="inset"` no `Sidebar`; o `<header>` fica só abaixo de `md`; o `SidebarInset` ganha as classes do painel (`bg-shell-panel`, borda, raio, sombra, margem) e perde a coluna `max-w-3xl`. As classes `peer-data-[variant=inset]` do `SidebarInset` não valem aqui, porque o `Sidebar` fica dentro do `<aside>` e não é irmão do `<main>`: o painel recebe as classes pelo `className`. |
| `apps/web/src/components/layout/page-bar.tsx` (novo) | O `PageBar` do contrato. Um `<div>` dentro do `<main>`, e não um `<header>`: assim a barra do celular continua sendo o único `banner`, e o conteúdo da barra fica dentro de um landmark. No computador, 52px, com o botão de recolher, um separador, o breadcrumb e as ações à direita. Abaixo de `md`, o botão e o breadcrumb somem e sobra a linha das ações, que some quando vazia. As ações são renderizadas uma vez só; o que muda entre as larguras é CSS. |
| `apps/web/src/components/layout/page-body.tsx` (novo) | O `PageBody` do contrato: a coluna centrada com o respiro de hoje e a largura máxima de `width` (1240px em `list` e `detail`, 760px em `form`). |
| `apps/web/src/components/ui/breadcrumb.tsx` (novo) | O `breadcrumb` do shadcn, pelo CLI, com os textos e o `aria-label` em pt-BR. O `PageBar` o compõe. |
| `apps/web/src/components/layout/sidebar-toggle.tsx` (movido de `features/shell/`) | O `SidebarToggle`, os rótulos `COLLAPSE_LABEL` e `OPEN_LABEL` e o `ToggleLabelScript` passam para `components/layout/`, porque o `PageBar` os usa e `components` não importa `features`. O `sidebar-state.tsx` importa os rótulos de lá. Com dois botões no DOM (o da barra do celular e o do `PageBar`), o script do rótulo acerta os dois. |
| `apps/web/src/features/shell/section-title.tsx` | Sai, com o uso dele no layout: o breadcrumb faz esse papel. `sections.ts` fica, porque a navegação o usa. |
| Páginas de `apps/web/src/app/(app)/` | Todas, inclusive as `not-found.tsx` do grupo, põem o `PageBar` e o `PageBody`. A tabela abaixo diz o breadcrumb, a largura e quem os renderiza. |
| `features/tasks/list/task-list-view.tsx`, `task-list.tsx`, `task-list-skeleton.tsx` | O `NewTaskLink` sai da linha do título e vai para `actions` do `PageBar`; a view, o `WithoutList` e o Skeleton passam a renderizar o `PageBar` e o `PageBody`, porque "Nova tarefa" depende dos dados (no primeiro uso ela não aparece, como hoje). |
| `features/tasks/detail/task-header.tsx`, `tasks/[taskId]/page.tsx` | O link "Voltar às tarefas" e a prop `actions` saem do `TaskHeader`; a página passa `TaskActions` com Editar e Excluir ao `PageBar`. Com `?edit=1`, a largura é `form`; sem ele, `detail`. |
| `features/organizations/organization-tab.tsx`, `organization-area.tsx` | O `OrganizationHeader` e o `OrganizationTabs` passam do `OrganizationArea` (layout) para o `OrganizationTab` (página), que conhece a aba: ele renderiza o `PageBar` (com `actions` opcional), o `PageBody` na largura da aba e, dentro dele, o cabeçalho, as abas e o conteúdo. O `OrganizationArea` fica só com o que o layout bloqueante precisa. |
| `features/organizations/members/members-toolbar.tsx`, `invite/organization-invitations-view.tsx` e as páginas das duas abas | "Convidar" sai da barra de busca e do alto da lista de convites e vai para `actions` do `PageBar`, para quem pode convidar. O estado vazio da aba Convites segue o frame `organization-invitations / empty / 1440`. |
| `features/account/account-tab.tsx`, `account-area.tsx` | O mesmo desenho da organização: o `AccountTab` renderiza o `PageBar`, o `PageBody` e, dentro dele, o `AccountHeader`, as abas e o conteúdo. |
| `apps/web/test/e2e/shell-layout.e2e-spec.ts` (novo) | Os testes de aceitação desta task. |

**Breadcrumb e largura de cada página.** O breadcrumb é o da tabela do `spec.md`, Premissas, Moldura e barra do topo; a largura, a da tabela Largura por tipo de página. O que as duas tabelas não dão:

| Página ou estado | Breadcrumb | Largura |
|---|---|---|
| `/tasks/<id>` enquanto carrega, e a tarefa não encontrada | Tarefas | `detail` |
| `/tasks/<id>?edit=1` | Tarefas / `<título>` | `form` |
| `/organizations/<id>` indisponível ou não encontrada | Organizações | `form` |
| As abas da organização | o nome da aba é o rótulo dela em `OrganizationTabs` | Membros e Convites, `list`; Geral e Zona de perigo, `form` |
| As abas da conta | o rótulo da aba em `AccountTabs` | `form` |
| A conta sem sessão lida (o `AccountArea` de hoje devolve só `children`) | Conta | `form` |

O título de cada página (`<h1>`) e as abas continuam no conteúdo, dentro do `PageBody`.

## Passos

1. **Ler os frames.** Pelo MCP do Figma (`get_design_context` e `get_screenshot`), com os node ids de `tasks/01-design/report.md`, Frames do contrato: `tasks / with-data / 1440`, `task-detail / default / 1440`, `task-detail / long-title / 1280`, `task-new / default / 1440`, `organization-members / owner / 1440`, `account-security / default / 1440`, `home / default / 1440`, um frame `home / collapsed / 1440` e `tasks / with-data / 390`; e os componentes Shell Frame, Page Bar e App Sidebar. Ao fim: as medidas da barra, do painel e do menu recolhido estão anotadas, e uma diferença entre o frame e este plano voltou ao orquestrador.
2. **Testes de aceitação, falhando.** `apps/web/test/e2e/shell-layout.e2e-spec.ts`, numa janela de 1440 por 900 salvo onde o cenário dá outra, com o ID no nome de cada teste:
   - `CA-01`: a caixa do painel (`main`) fica a 8px do topo, da direita, de baixo e do menu lateral, com borda de 1px e raio de 12px (`getBoundingClientRect` e `getComputedStyle`).
   - `CA-02`: o breadcrumb "Tarefas" com `aria-current="page"`; um link "Nova tarefa" na página, dentro da barra.
   - `CA-03`: "Tarefas / Revisar contrato do fornecedor de logística", "Tarefas" com `href="/tasks"`, nenhum link "Voltar às tarefas", "Editar" e "Excluir" na barra.
   - `CA-04`: "Organizações / Acme Ltda / Membros", com os dois destinos.
   - `CA-05`: "Conta / Segurança".
   - `CA-06`: numa janela de 1280, o último item numa linha só, com `scrollWidth` maior que `clientWidth`, e o nome acessível igual ao título de 200 caracteres.
   - `CA-08`: o conteúdo de `/tasks/new` com no máximo 760px.
   - `CA-21` e `CA-22`: a cor de fundo calculada da moldura e do painel igual à de um elemento pintado com o token que o cenário dá, em cada tema.
   - o axe sem violações em `/tasks` e na página da tarefa, nos dois temas.

   Ao fim: os testes existem e falham porque o painel e a barra não existem.
3. **Unitários.** `page-bar.spec.tsx` (o último item sem link e com `aria-current="page"`; os demais, links; sem `actions`, nenhuma linha de ações) e `page-body.spec.tsx`. Ajustar `task-header.spec.tsx`, `task-list-view.spec.tsx` e os outros `*.spec.tsx` que afirmam o que mudou de lugar.
4. **Tokens e moldura.** `globals.css`, `sidebar.tsx` e o `(app)/layout.tsx`. Ao fim: CA-01, CA-21 e CA-22 passam; recolher e abrir o menu funcionam como hoje, no computador e no celular.
5. **`PageBar`, `PageBody` e o breadcrumb.** `pnpm dlx shadcn@latest add breadcrumb`, de `apps/web/`, e `pnpm format`. Ao fim: os unitários do passo 3 passam.
6. **As páginas.** Uma seção por vez (Início, tarefas, organizações, conta), pela tabela do Desenho. Ao fim: CA-02 a CA-06 e CA-08 passam; nenhuma página do grupo fica sem `PageBar` e `PageBody`.
7. **Os e2e de hoje.** Corrigir, no mesmo commit, os que a mudança quebra:
   - os que acham o botão de recolher pelo `banner` no computador (`shell-collapse`, `shell-a11y`);
   - os do link "Voltar às tarefas" (`task-create`, `task-edit`);
   - os que dependem de onde ficam "Nova tarefa" e "Convidar";
   - a largura do menu recolhido em `shell-collapse`, se o frame der outra.

   O cabeçalho de área (`main(page).locator('header')`) e o `<h1>` continuam dentro do `<main>`. Ao fim: os e2e do web passam inteiros.
8. **Conferir contra os frames.** No build de produção, nos dois temas, em 1440 e em 390: a tela ao lado do frame, e o texto de cada rótulo igual ao do frame (Lições, "Texto de um quadro do Figma…").

## Convenções

- As portas dos e2e desta task são 3932 e 4932 (`breakdown.md`, Recursos isolados).
- As mudanças à mão no `sidebar.tsx` são as duas do Desenho; o resto do arquivo é do CLI do shadcn (`breakdown.md`, Pontos de conflito, `src/components/ui/`).
- O que o `PageBar` e o `PageBody` usam não pode vir de `src/features/` (`apps/web/.dependency-cruiser.cjs`, `components-not-to-features-or-app`); um arquivo sem quem o importe derruba o lint (`no-orphans`).
- Recolher o menu, o estado lembrado e a gaveta do celular continuam como em [Shell](../../../../docs/web/reference/shell.md), seções Recolher o menu lateral e Celular.
- Sem JavaScript, a barra, o breadcrumb e as ações aparecem como com ele (`breakdown.md`, Decisões transversais).

## Textos sem fonte

| Texto | Onde | Proposta |
|---|---|---|
| O nome acessível do breadcrumb | `aria-label` do `<nav>` | "Trilha de navegação" |

## Ações ⚠️ previstas

- Tirar o link "Voltar às tarefas" de `/tasks/new` e da página da tarefa (`spec.md`, Premissas, Moldura e barra do topo; CA-03).
- Mudar de lugar, sem renomear: "Nova tarefa", "Editar", "Excluir" e "Convidar" (`task.md`, Limites).
- Acrescentar o componente `breadcrumb` do shadcn/ui.
- Os tokens `--shell-frame` e `--shell-panel` (Q-005; `contract.md`).
