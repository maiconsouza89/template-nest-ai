# Plano de 08-paleta

## Desenho

Hoje o web não tem paleta, `Command` nem `Kbd` (`.mass-spec/context.md`, Descoberta, `discover` · `38c8f8a`). O único atalho é o ⌘B/Ctrl+B do `sidebar.tsx`. O cabeçalho do menu lateral tem só o `OrganizationSwitcher`.

**Ponto de partida: o lote 1 integrado.** A worktree desta task nasce depois do merge da `04`, da `05` e da `06` na integração. Ela já tem:

- o `role` no `ActiveOrganization`, em `src/lib/session/active-organization-choice.ts` e `active-organization.ts`;
- o `canInvite(role)` em `src/lib/organization-roles.ts`, ambos da `04-tarefas-lista` (`tasks/04-tarefas-lista/plan.md`, Desenho);
- o `Toaster` da `06-toasts` no `(app)/layout.tsx`;
- o `sonner` no `package.json`.

Esta task não cria nem muda nenhum deles. Se, ao começar, o `role` ou o `canInvite` não existirem, o implementador para e pergunta ao orquestrador, em vez de criá-los.

Depois desta task:

```
(app)/layout.tsx
├─ <aside> Sidebar
│  └─ SidebarHeader
│     ├─ OrganizationSwitcher                      como hoje
│     └─ CommandPaletteButton                      novo: "Buscar ou executar…" ⌘K, só com JavaScript
├─ … (barra do celular, SidebarInset)              sem mudança
├─ ChooseOrganizationGate e o Toaster da 06        como já estão
└─ <Suspense fallback={<CommandPalette />}>        novo, no fim, ao lado do que a 06 já pôs
     <ActiveCommandPalette searchTasks chooseOrganization />
```

O estado da paleta (aberta ou não, a lista, a lista de atalhos e quem a abriu) fica num store de módulo com `useSyncExternalStore`, como `src/lib/theme/use-theme.ts`. Por isso não há provider envolvendo o layout: a task põe uma linha no `SidebarHeader` e um bloco no fim do layout, ao lado do `Toaster` que a `06-toasts` já pôs, sem mexer nele (`breakdown.md`, Pontos de conflito). Quando os dados da organização chegam e o fallback dá lugar ao conteúdo, o `Suspense` não perde a paleta aberta.

A paleta não importa outra feature (`apps/web/.dependency-cruiser.cjs`, `feature-not-to-feature`). O que ela usa das outras chega pelo layout, que compõe as features (`breakdown.md`, Decisões transversais, "Peças compartilhadas"):

- a Server Action de buscar tarefas, de `features/tasks`;
- a `chooseOrganizationAction`, de `features/active-organization`, como prop.

O papel vem do `ActiveOrganization`, e a regra de quem pode convidar, do `canInvite` de `@/lib/organization-roles`, que a paleta importa direto, porque fica em `lib`.

A forma de passar uma action como prop está na documentação empacotada do Next, em `node_modules/next/dist/docs/app/getting-started/mutating-data.md`, seção Passing actions as props.

| Arquivo | O que muda |
|---|---|
| `apps/web/src/components/ui/command.tsx` (novo) | O `command` do shadcn/ui pelo CLI (estilo `base-nova`: `cmdk` sobre o `Dialog` e o `InputGroup` que já existem). À mão: os padrões em inglês do `CommandDialog` (`title`, `description`) passam a pt-BR, com o comentário do porquê ([Componentes](../../../../docs/web/reference/componentes.md), O que o template mudou). |
| `apps/web/src/components/ui/kbd.tsx` (novo) | O `kbd` do shadcn/ui pelo CLI. À mão: o visual do componente Kbd do Figma (`442:1438`): Geist Mono (`font-mono`), 12px, borda de 1px `border-border`, sem fundo, raio `sm`, 20px de altura, `px-1.5`. Com o comentário do porquê. |
| `apps/web/package.json`, `pnpm-lock.yaml` | A dependência `cmdk`, que o CLI acrescenta com o `command`. |
| `apps/web/src/features/command-palette/palette-store.ts` (novo) | O store: `open`, `view` (`'main'` ou `'organizations'`), `shortcutsOpen` e o elemento que tinha o foco ao abrir. Expõe `openPalette()`, `togglePalette()`, `closePalette()`, `showOrganizations()`, `showMain()`, `openShortcuts()`, `closeShortcuts()` e o hook `usePalette()`. |
| `apps/web/src/features/command-palette/palette-items.ts` (novo) | Puro, sem React. As opções de "Ir para" e "Ações", com rótulo, ícone e destino (caminho, ou `theme`/`organizations`), para `{ organizationId?, canInvite }`. Também o filtro por nome: o texto contido no rótulo, sem diferenciar maiúsculas nem acentos. |
| `apps/web/src/features/command-palette/shortcut-keys.ts` (novo) | Puro. `shortcutOf(event, { dialogOpen })` devolve `'palette'`, `'new-task'`, `'shortcuts'` ou nada. `isMac(platform)` diz qual tecla mostrar. `isTextEntry(element)` diz se o foco está num `input` de texto, num `textarea`, num `select` ou num elemento editável. As regras estão em Estados e larguras, abaixo. |
| `apps/web/src/features/command-palette/command-palette-button.tsx` (novo, cliente) | O `CommandTrigger` do Figma (`442:1453`), num `SidebarMenuItem`, só depois da hidratação (`useHydrated`, de `src/hooks/use-hydrated.ts`, como o `PasswordInput`). O nome acessível é "Buscar ou executar…", com `aria-keyshortcuts="Meta+K Control+K"` e o `Kbd` com `aria-hidden`. Com o menu recolhido, vira o botão só com o ícone, como no frame `home / collapsed / 1440` (`480:36487`), com o nome no tooltip, aberto dentro do menu como o da `MainNavList`. O clique chama `openPalette()` e guarda o botão como quem abriu. |
| `apps/web/src/features/command-palette/command-palette.tsx` (novo, cliente) | O ouvinte de teclado na `window` e os dois diálogos: a paleta e a lista de atalhos. A paleta é o `CommandDialog` com `shouldFilter={false}`, porque a busca de tarefas já vem filtrada da API e as opções são filtradas por `palette-items.ts`. Tem os grupos "Ir para", "Ações" e "Tarefas", a lista "Trocar de organização" e o rodapé de teclas. O tema muda pelo `useTheme` de `src/lib/theme/use-theme.ts`, a navegação pelo `useRouter`, e a troca de organização chama a `chooseOrganization` recebida, num `startTransition`, com o `redirectTo` de `switchDestination`. Ao fechar, o foco volta a quem abriu (`finalFocus` do `Popup` da Base UI 1.9, `node_modules/@base-ui/react/dialog/popup/DialogPopup.d.ts`). Props, todas opcionais (o fallback não tem nenhuma): `organization` (`{ id, canInvite }`), `organizations` (`{ id, name }[]`), `searchTasks` e `chooseOrganization`. |
| `apps/web/src/features/command-palette/shortcuts-dialog.tsx` (novo, cliente) | "Atalhos do teclado", como no frame `command-palette / shortcuts / 1440`: as quatro linhas, com as teclas em `Kbd` (`<kbd>`), numa lista de definição (`<dl>`), e o "Fechar" do `dialog.tsx`. |
| `apps/web/src/features/command-palette/active-command-palette.tsx` (novo, servidor) | `await connection()`, `readActiveOrganization()` e o `CommandPalette` com os dados. Com `status: 'active'`: `organization = { id, canInvite: canInvite(organization.role) }`, com o `canInvite` de `@/lib/organization-roles`, e as organizações. Com outro status: sem organização. Recebe do layout `searchTasks` e `chooseOrganization`. |
| `apps/web/src/features/tasks/search/search-tasks.api.ts` (novo) | O arquivo de dados: `searchTasks(api, organizationId, q)` chama `GET /api/v1/organizations/{organizationId}/tasks` com `{ q, limit: 5 }`, a mesma busca da lista ([Tarefas](../../../../docs/web/reference/tarefas.md)). Fica no fluxo novo `search/`, porque `list/list-tasks.api.ts` é de outro fluxo (`flow-not-to-flow`). |
| `apps/web/src/features/tasks/search/actions.ts` (novo) | `searchTasksAction(q, from)`, Server Action fechada como a `loadMoreTasksAction` de `list/actions.ts`. Lê `q` como texto, aparado e cortado em 200 caracteres, o limite da API (`apps/api/src/http/pagination.ts`). A organização é a ativa, lida no servidor, nunca uma vinda do navegador. Sem organização ativa, devolve a lista vazia e não chama a API. Num 401, chama `endRefusedSession(from)`, com `from` validado por `safeNext`. Devolve `{ ok: true, items: { id, title, statusLabel }[] }` ou `{ ok: false }`. O rótulo do status vem de `statusLabel`, em `features/tasks/task.ts`. |
| `apps/web/src/lib/session/switch-destination.ts` (movido de `features/active-organization/`, com o spec) | O `switchDestination`, sem mudança, para a paleta e o `OrganizationSwitcher` usarem o mesmo destino da troca. O `organization-switcher.tsx` passa a importá-lo daqui. |
| `apps/web/src/app/(app)/layout.tsx` | Um `SidebarMenuItem` com o `CommandPaletteButton` depois do `OrganizationSwitcher` e, no fim, o `Suspense` do esquema acima, ao lado do `Toaster` da `06`, que fica como está. |
| `apps/web/test/e2e/command-palette.e2e-spec.ts` (novo) | Os testes de aceitação desta task. |

**O que a paleta mostra.** Os textos e os ícones são os do frame `command-palette / empty / 1440` (`459:19479`), com os ícones da Lucide que os componentes do Figma nomeiam. Em "Ir para":

| Opção | Ícone | Destino | Quando aparece |
|---|---|---|---|
| Início | `House` | `/` | sempre |
| Tarefas | `ListTodo` | `/tasks` | com organização ativa |
| Membros | `Users` | `/organizations/<id>/members` | com organização ativa |
| Convites | `Mail` | `/organizations/<id>/invitations` | com organização ativa e `canInvite` |
| Conta | `User` | `/account` | sempre |

Em "Ações":

| Opção | Ícone | Destino | Quando aparece |
|---|---|---|---|
| Nova tarefa, com o `Kbd` "C" | `Plus` | `/tasks/new` | com organização ativa |
| Convidar pessoa | `UserPlus` | `/organizations/<id>/invitations` (veja Decisões do orquestrador) | com organização ativa e `canInvite` |
| Trocar de organização… | `ChevronsUpDown` | abre a lista "Trocar de organização" | com organização ativa |
| Tema: Claro, Tema: Escuro, Tema: Sistema | `Sun`, `Moon`, `Monitor` | `setTheme` | sempre |

A paleta tem 640px de largura, fica a 110px do topo e tem o campo de 56px, as opções de 44px e o rodapé de 40px, como no frame. Os grupos levam os títulos "Ir para", "Ações", "Tarefas" e "Trocar de organização". A opção marcada tem o fundo `accent`. Cada tarefa achada mostra o título, cortado com reticências, e o rótulo do status à direita, como no frame `command-palette / search / 1440` (`459:19673`). Na lista de organizações, a ativa tem o ícone `Check` e as outras, `Building2`, como no frame `command-palette / organizations / 1440` (`459:19749`).

## Passos

1. **Ler os frames.** Pelo MCP do Figma, com os node ids de `tasks/01-design/report.md`, Frames do contrato, e a skill `figma:figma-design-to-code` antes do `get_design_context`:
   - os quatro `command-palette / … / 1440` e o `command-palette / empty / 1440` no modo Dark;
   - o `home / collapsed / 1440` (`480:36487`);
   - os componentes CommandPalette (`446:2155`), CommandItem (`446:2154`), CommandGroupHeading (`448:2114`), CommandTrigger (`442:1453`) e Kbd (`442:1438`).

   Ao fim: as medidas estão anotadas, e uma diferença entre um frame e este plano voltou ao orquestrador.
2. **Testes de aceitação, falhando.** Em `apps/web/test/e2e/command-palette.e2e-spec.ts`, numa janela de 1440 por 900, com o ID no nome de cada teste. Os dados vêm dos helpers de `test/e2e/support.ts` (`signIn`, `createTask`, `createOrganization`, `addMember`, `setMemberRole`, `requestsTo`, `violationsOf`). A organização da API falsa se chama "Acme", e não "Acme Ltda"; o teste usa o nome da API falsa.
   - `CA-43`: em `/tasks`, `Control+K` abre um `dialog`, e o foco fica no `combobox` "Buscar tarefas, pessoas ou ações…". O mesmo vale para `Meta+K`. Com o foco no campo de busca de `/tasks`, `Control+K` também abre a paleta. O axe passa com a paleta aberta, nos dois temas.
   - `CA-44`: o clique em "Buscar ou executar…" e depois Esc fecham o diálogo, e o botão fica com o foco (`toBeFocused`). Aberta por `Control+K`, Esc devolve o foco ao elemento que o tinha.
   - `CA-45`: para a ana, `owner`, as opções do grupo "Ir para" são, nesta ordem, Início, Tarefas, Membros, Convites e Conta; as de "Ações", Nova tarefa, Convidar pessoa, Trocar de organização…, Tema: Claro, Tema: Escuro e Tema: Sistema. Antes de digitar, não há grupo "Tarefas". Setas e Enter em "Membros" abrem `/organizations/<id>/members`.
   - `CA-46`: para uma conta `member` da Acme, nem "Convites" nem "Convidar pessoa"; "Membros" e "Nova tarefa" continuam.
   - `CA-47`: com as tarefas "Revisar contrato do fornecedor de logística" e "Agendar reunião", "contr" deixa no grupo "Tarefas" só a primeira, com o status dela, e nenhuma opção de "Ir para" nem de "Ações". Enter abre `/tasks/<id>` dessa tarefa, com o título no `<h1>`.
   - `CA-48`: com 7 tarefas com "relatório" no título e uma sem, "relatório" deixa 5 opções no grupo "Tarefas".
   - `CA-49`: a ana é membro também de "Cliente Beta" (`createOrganization`). "Trocar de organização…" mostra a lista com "Acme" marcada como ativa; "Cliente Beta" a troca, e o botão "Organização ativa: Cliente Beta" aparece no menu lateral. Em `/tasks/<id>`, a troca leva a `/tasks`, como o seletor faz.
   - `CA-50`: com o tema Claro, "Tema: Escuro" põe a classe `dark` no `<html>` e grava a escolha, como `theme.e2e-spec.ts`, CA-15, confere.
   - `CA-51`: uma conta sem organização, como em `active-organization.e2e-spec.ts`, CA-05. Sem texto, a paleta não tem Tarefas, Membros, Convites, Nova tarefa nem Convidar pessoa. Com "contr", não há grupo "Tarefas", e `requestsTo` não registra nenhum pedido a `/api/v1/organizations/…/tasks`.
   - `CA-52`: em `/tasks`, com o foco no `<body>`, "c" abre `/tasks/new`. `Control+C` e `Alt+C` não mudam a página.
   - `CA-53`: com o foco no campo de busca de `/tasks`, "c" entra no campo, e a URL não muda; o mesmo com "?".
   - `CA-54`: com o foco no `<body>`, "?" abre o diálogo "Atalhos do teclado". As linhas são "Abrir a paleta de comandos", com ⌘K e Ctrl+K; "Nova tarefa", com C; "Mostrar os atalhos", com ?; e "Recolher o menu lateral", com ⌘B e Ctrl+B. O axe passa com o diálogo aberto.
   - Sem JavaScript (`javaScriptEnabled: false`), em `/tasks`, não há botão "Buscar ou executar…" (`task.md`, Limites).
   - Com `prefers-reduced-motion: reduce` (`page.emulateMedia`), a paleta e a lista de atalhos abrem sem animação (`animation-name` calculado `none`).

   Ao fim: os testes existem e falham porque a paleta não existe.
3. **Unitários, falhando.**
   - `palette-items.spec.ts`: as opções de cada caso (com e sem organização, com e sem `canInvite`) e o filtro: "inicio" acha "Início", "TEMA" acha os três temas, e "contr" não acha nenhuma opção.
   - `shortcut-keys.spec.ts`: cada linha da tabela Estados e larguras sobre teclas.
   - `command-palette.spec.tsx`: com o Testing Library e um `searchTasks` falso. Cobre os grupos pelas props, a busca depois da pausa, a resposta velha ignorada, a linha de erro, "Trocar de organização…" com a ativa marcada, Backspace no campo vazio, que volta à lista principal, e a paleta que abre de novo na lista principal com o campo vazio. O `cmdk` no jsdom precisa de `ResizeObserver` e `Element.prototype.scrollIntoView`; os stubs ficam no próprio spec.
   - `shortcuts-dialog.spec.tsx`: as quatro linhas e as teclas.
   - `features/tasks/search/search-tasks.api.spec.ts`, contra a API falsa (`useFakeApi()`): manda `q` e `limit=5`, devolve as tarefas e devolve o erro.
4. **Componentes do shadcn/ui.** De `apps/web/`, `pnpm dlx shadcn@latest add command kbd`, sem sobrescrever o `dialog.tsx` nem o `input-group.tsx` que já existem; depois, `pnpm format`. Então as duas mudanças à mão do Desenho, com o comentário. Ao fim: `cmdk` está em `dependencies`, e o `git diff` de `src/components/ui/` mostra só os dois arquivos novos.
5. **O destino da troca.** Conferir antes que o `ActiveOrganization` tem `role` e que `@/lib/organization-roles` exporta `canInvite`; sem um deles, parar e perguntar ao orquestrador. Depois, mudar o `switchDestination` para `src/lib/session/`. Ao fim: o spec movido passa, e `organization-switcher.e2e-spec.ts` e `active-organization-switch.e2e-spec.ts` continuam passando.
6. **A busca de tarefas.** `features/tasks/search/`. Ao fim: o spec do arquivo de dados passa.
7. **A paleta.** O store, `palette-items.ts`, `shortcut-keys.ts`, o `CommandPalette`, o `ShortcutsDialog` e o `ActiveCommandPalette`. Os diálogos levam `motion-reduce:animate-none` no conteúdo e na camada de fundo, pelo `className`, sem mudar o `dialog.tsx`. Ao fim: os unitários do passo 3 passam.
8. **O botão e o layout.** O `CommandPaletteButton` e as duas inserções no `(app)/layout.tsx`, ao lado do `Toaster` da `06`. Ao fim: CA-43 a CA-54 e os dois testes extras do passo 2 passam, e `toasts.e2e-spec.ts`, da `06`, continua passando (`breakdown.md`, Plano de integração, Merges da onda 3).
9. **Os e2e de hoje.** Corrigir, no mesmo commit, os que o botão novo no cabeçalho do menu lateral quebra: os que contam os botões do menu, seguem a ordem do Tab ou acham "Buscar" pelo nome sem escopo. Um seletor `getByRole('button', { name: 'Buscar' })` em `main` não pega o botão do menu, mas um sem escopo pega. Ao fim: os e2e do web passam inteiros.
10. **Conferir contra os frames.** No build de produção, nos dois temas, em 1440, ao lado dos quatro frames da paleta e do `home / collapsed / 1440`; o texto de cada rótulo igual ao do frame (Lições, "Texto de um quadro do Figma…"). Em 390, sem frame, conferir que a paleta cabe na tela e que abrir e fechar a partir da gaveta segue a tabela abaixo.
11. **Passos de qualidade e checks.** Os de `.mass-spec/context.md`, seções Passos de qualidade e Checks, com `E2E_WEB_PORT=3938 E2E_FAKE_API_PORT=4938`, as portas livres (`ss -ltnp | grep -E ':(3938|4938) '`), `apps/web/.next` apagado e o build forçado antes dos e2e (Lições, "Os e2e do web exigem o build do commit…"). Leia a linha `Cached:` do lint e do test (Lições, "`pnpm lint` e `pnpm test` da raiz podem vir inteiros do cache…").

## Estados e larguras que o `spec.md` não cobre

Propostas desta task; o gate da onda as aprova ou muda.

| Caso | Comportamento |
|---|---|
| Teclas: ⌘K ou Ctrl+K | Abrem a paleta em qualquer sistema, também com o foco num campo, como o ⌘B/Ctrl+B do `sidebar.tsx`. Com a paleta aberta, fecham. Com outro diálogo ou menu aberto (Base UI com `data-open`), não fazem nada. O `preventDefault` evita a busca do navegador. |
| Teclas: C e ? | Não disparam num campo de texto, num `textarea`, num `select` ou num elemento editável; com Ctrl, ⌘ ou Alt; com a tecla repetida (`repeat`); durante a composição (`isComposing`); nem com qualquer diálogo ou menu aberto, a paleta inclusive. O Shift é permitido, porque o ? precisa dele. |
| C sem organização ativa | Abre `/tasks/new` mesmo assim, como diz o `spec.md`; a página mostra o que mostra hoje. |
| A tecla no botão e na opção "Nova tarefa" | "⌘K" no macOS e "Ctrl+K" nos outros sistemas, pelo `navigator.platform`. A lista de atalhos mostra as duas, como no frame. |
| Menu recolhido | O botão só com o ícone de busca, de 32px, com o tooltip "Buscar ou executar…" (`home / collapsed / 1440`). |
| Celular (390), sem frame | O botão fica no cabeçalho da gaveta. O clique fecha a gaveta e abre a paleta, com até 640px de largura e 16px de margem de cada lado. Esc devolve o foco ao botão do menu da barra do celular, porque o botão da gaveta saiu da tela. |
| Cada abertura | Começa na lista principal, com o campo vazio. |
| Filtro das opções | O texto contido no rótulo, sem diferenciar maiúsculas nem acentos. Um grupo sem opções some. |
| Busca de tarefas | Depois de 200 ms sem digitar. Começa com 1 caractere depois de aparar e corta o texto em 200 caracteres. Uma resposta mais velha que a última digitação é ignorada. Até 5 tarefas, sem "Carregar mais". |
| Busca em andamento | A linha "Buscando tarefas…" no lugar do grupo "Tarefas" (`Command.Loading`). |
| Busca que falhou (API fora ou recusa) | A linha "Não foi possível buscar as tarefas." no lugar do grupo. As opções de "Ir para" e "Ações" continuam. |
| Nada achado (opções e tarefas) | A linha "Nenhum resultado." (`CommandEmpty`), só depois de a busca responder. |
| Sessão recusada (401) na busca | A Server Action leva ao login, de volta à página em que a paleta estava (`endRefusedSession`). |
| Lista "Trocar de organização" | Começa com o campo vazio, que passa a filtrar os nomes das organizações, sem buscar tarefas. Backspace com o campo vazio volta à lista principal; Esc fecha a paleta. Escolher a ativa só fecha a paleta. |
| Organização a escolher (`choose`, com o diálogo do `ChooseOrganizationGate`), sem organização ou API fora | A paleta como sem organização ativa, e sem "Trocar de organização…". |
| Opções de tema | Sem marcar o tema atual, como no frame; escolher uma fecha a paleta. |
| Executar uma opção | Fecha a paleta. Ao navegar, o foco segue a página nova, e não volta ao botão. |

## Convenções

- As portas dos e2e desta task são 3938 e 4938 (`breakdown.md`, Recursos isolados).
- Toda mudança à mão num arquivo de `src/components/ui/` leva um comentário que diz o porquê ([Componentes](../../../../docs/web/reference/componentes.md), O que o template mudou). A linha na tabela dessa seção cai na fase `integrate` (`breakdown.md`, Pontos de conflito, `src/components/ui/`).
- A paleta não importa outra feature. O que ela usa de `features/tasks` e `features/active-organization` chega pelo `(app)/layout.tsx`, e a regra do papel vem de `src/lib/organization-roles.ts` (`apps/web/.dependency-cruiser.cjs`, `feature-not-to-feature`). O fluxo `tasks/search/` não importa `tasks/list/` (`flow-not-to-flow`).
- O `role` do `ActiveOrganization` e o `canInvite` são da `04-tarefas-lista`. Esta task os usa e não os muda (`tasks/04-tarefas-lista/plan.md`, Desenho).
- A organização da busca é a ativa, lida no servidor, nunca uma do navegador, como em `apps/web/src/features/tasks/list/actions.ts` (`loadMoreTasksAction`).
- Uma Server Action que recebe um caminho do navegador o valida com `safeNext` antes de usá-lo, como `chooseOrganizationAction` (`apps/web/src/features/active-organization/actions.ts`).
- O que só existe com JavaScript renderiza depois da hidratação, pelo `useHydrated` (`apps/web/src/hooks/use-hydrated.ts`, comentário do hook).
- Um tooltip ou popup do menu lateral abre dentro de um landmark, pela prop `container`, como em `apps/web/src/features/shell/main-nav-links.tsx`.
- O layout continua prerenderizado: só o que está dentro de `<Suspense>` lê a sessão (`apps/web/src/app/(app)/layout.tsx`, comentário "Read the session on every request").

## Textos sem fonte

| Texto | Onde | Proposta |
|---|---|---|
| Título do diálogo da paleta, só para leitores de tela | `title` do `CommandDialog` | "Paleta de comandos" |
| Descrição do diálogo da paleta, só para leitores de tela | `description` do `CommandDialog` | "Busque uma tarefa, vá a uma página ou execute uma ação." |
| A tecla fora do macOS | `Kbd` do botão e lista de atalhos | "Ctrl+K", como a lista de atalhos do frame |
| Busca em andamento | `Command.Loading`, visível e `label` | "Buscando tarefas…" |
| Busca que falhou | linha no lugar do grupo "Tarefas" | "Não foi possível buscar as tarefas." |
| Nada achado | `CommandEmpty` | "Nenhum resultado." |
| A organização ativa na lista, só para leitores de tela | texto `sr-only` depois do nome | ", ativa" (o nome acessível fica "Acme, ativa") |

Os outros textos vêm do `spec.md` ("Buscar ou executar…", "Buscar tarefas, pessoas ou ações…", os nomes das opções) ou dos frames: "navegar", "abrir", "fechar"; "Trocar de organização"; "Atalhos do teclado" e as quatro linhas; o "Fechar" do `dialog.tsx`.

## Decisões do orquestrador

- "Convidar pessoa" leva à aba Convites (`/organizations/<id>/invitations`), onde fica o botão "Convidar" da barra. Não muda URL nem toca `features/organizations/`.
- O campo da paleta fica com o texto do CA-43: "Buscar tarefas, pessoas ou ações…".

## Ações ⚠️ previstas

- Acrescentar os componentes `command` e `kbd` do shadcn/ui, que trazem a dependência `cmdk` 1.1.1. É a versão estável mais recente, de 14/03/2025 (registro do npm), com `react ^18 || ^19` como peer. Ela instala, por sua vez, `@radix-ui/react-dialog`, `@radix-ui/react-primitive`, `@radix-ui/react-id` e `@radix-ui/react-compose-refs`. É o que o registro do shadcn/ui dá para o estilo `base-nova` (`https://ui.shadcn.com/r/styles/base-nova/command.json`). O ADR da dependência cai na fase `integrate` (`breakdown.md`, Plano de integração).
- Mudar à mão `command.tsx` (os padrões em pt-BR) e `kbd.tsx` (o visual do Kbd do Figma).
- Os textos da tabela "Textos sem fonte".
