# Plano de 01-shell

## Desenho

### Design de referência

O visual sai dos frames aprovados no Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), página **Telas no computador** (`22:5`). Para ler um frame, use o MCP do Figma só para leitura: `get_screenshot` ou `get_design_context` com o node id. Não edite o arquivo Figma.

| Frame | Node | Para quê |
|---|---|---|
| `home / 1440` | `170:56` | O shell: sidebar com 256px, topo com 64px, navegação, rodapé, barra do topo com 48px e a página com 768px de largura |
| `home / loading / 1440` | `342:2465` | Os fallbacks do seletor e do menu da conta enquanto carregam |
| `not-found / 1440` | `171:289` | A 404, fora do shell |
| `error / 1440` | `342:3269` | O erro, fora do shell |
| `login / 1440` | `155:7` | O layout de fora do app: a Logo no canto superior esquerdo |
| `Logo` (componente, página Componentes) | `52:5` | O símbolo e a palavra "Andaime" |

Os tokens e a tipografia do Figma estão em `.mass-spec/002-redesign-saas/design/tokens.md`.

### Arquivos

- `src/app/layout.tsx`: fica só `<html lang="pt-BR">` e `<body>`, com as fontes Geist e Geist Mono por `next/font/google` (`node_modules/next/dist/docs/app/getting-started/fonts.md`). Saem daqui o `<header>`, o `<main>` e o `ChooseOrganizationGate`.
- `src/app/globals.css`: as cores de `:root` e de `.dark` passam a ser as de `design/tokens.md`, escritas em OKLCH. Entram `--destructive-foreground`, `--success`, `--success-foreground`, `--warning` e `--warning-foreground`, com as cores correspondentes em `@theme inline`. `--font-sans` e `--font-mono` apontam para as variáveis das fontes. O `.dark` fica pronto, mas sem ativação, que é da `05-tema`.
- `src/app/(app)/layout.tsx` (novo): o shell, na forma do contrato, seção Encaixes do sidebar. Ele também leva o `ChooseOrganizationGate` e a barra do topo.
- **Páginas movidas** para `src/app/(app)/`, sem mudar o conteúdo, com `git mv` para o histórico seguir o renome: `page.tsx`, `tasks/**`, `organizations/**` e `account/page.tsx` (contrato, Grupo de rotas do shell).
- `src/features/shell/` (nova feature):
  - `sections.ts`: os três itens, cada um com o nome, o ícone lucide e a regra de seção atual. Os ícones são `House`, `ListTodo` e `Building2`, como no frame `170:56`. A regra: Início só em `/`; Tarefas em `/tasks` e abaixo; Organização em `/organizations` e abaixo. Uma função pura decide o item atual de um pathname.
  - `main-nav.tsx`: Server Component. Lê `readActiveOrganization()` para o `href` de Organização: com `status: 'active'`, `/organizations/<id>`; com qualquer outro status, `/organizations`. Dentro de `<Suspense>`, renderiza o `MainNavLinks`.
  - O fallback do `<Suspense>` são os mesmos links, com Organização apontando para `/organizations` e sem `aria-current`. Assim, a navegação é de links de verdade, que também funcionam sem JavaScript (`spec.md`, Limites).
  - `main-nav-links.tsx` (`'use client'`): `<nav aria-label="Navegação principal">` com `SidebarMenu`, `SidebarMenuItem` e `SidebarMenuButton`, que renderiza um `Link` pela prop `render` do Base UI, não `asChild` (skill `shadcn`). O `usePathname()` decide o `aria-current="page"` e o estado ativo do botão. Com Cache Components, `usePathname` numa rota com parâmetro dinâmico precisa de `<Suspense>`, que é o de `main-nav.tsx` (`node_modules/next/dist/docs/app/api-reference/functions/use-pathname.md`, Behavior, Cache Components).
  - `section-title.tsx` (`'use client'`): o nome da seção atual na barra do topo ("Início", "Tarefas", "Organização" ou "Conta" em `/account`), pela mesma função de `sections.ts`, dentro de `<Suspense>` com fallback vazio. Não é título: cada página já tem o seu `<h1>`.
  - `sidebar-skeletons.tsx`: o `OrganizationSwitcherSkeleton` e o `UserMenuSkeleton`, com o `Skeleton` do shadcn, no formato do frame `342:2465`.
  - `outside-app-layout.tsx`: o layout de fora do app. Um `<header>` com a `Logo`, link para `/`, no canto superior esquerdo, e um `<main>` com o conteúdo centralizado, como nos frames `155:7`, `171:289` e `342:3269`. Não lê sessão nem API, para servir também ao `error.tsx`, que é um Client Component.
  - `logo.tsx`: o símbolo do componente `52:5` em SVG inline, exportado do Figma, e a palavra "Andaime". O `<title>` das páginas não muda.
- `src/app/(auth)/layout.tsx`: envolve o conteúdo no `OutsideAppLayout`, numa coluna `max-w-sm` como hoje. O conteúdo das páginas é da `06-paginas-de-autenticacao`.
- `src/app/health/page.tsx`, `src/app/not-found.tsx` e `src/app/error.tsx`: envolvem o conteúdo de hoje no `OutsideAppLayout`, com o texto centralizado na 404 e no erro, como nos frames. Os textos não mudam. O `text-neutral-600` vira `text-muted-foreground`.
- `src/components/ui/`: `sidebar` e `avatar` pelo CLI (contrato, Componentes shadcn adicionados).

### Landmarks

O axe roda com todas as regras (`test/e2e/support.ts`, `violationsOf`), inclusive a que exige todo conteúdo dentro de um landmark.

- O sidebar inteiro (topo, navegação e rodapé) fica num landmark `<aside aria-label="Menu lateral">`, com o seletor e o menu da conta dentro dele. O `data-sidebar="sidebar"` do helper fica nesse elemento ou dentro dele.
- Há um único `<main>` por página, com o conteúdo da página. Se o `SidebarInset` instalado já renderiza um `<main>`, a página não ganha um segundo. Nesse caso, a barra do topo fica fora do `<main>`, para o `main(page)` dos e2e continuar a ser só o conteúdo.
- Os menus do seletor e da conta abrem num `container` dentro do `<aside>` (`context.md`, Convenções, `apps/web`). Na `01`, eles continuam como estão: só a prop `container` que o `OrganizationSwitcher` já passa precisa continuar dentro de um landmark.

### Encaixe do seletor e do menu da conta

O `ActiveOrganizationName` e o `UserMenu` não mudam nesta task: o conteúdo deles é da `02` e da `03`. O layout os põe em `SidebarMenu` > `SidebarMenuItem`, no topo e no rodapé. Até a `02` e a `03`, eles aparecem com o visual de hoje dentro do sidebar.

Sem sessão, `/` continua pública até a `03`. O shell abre com o `UserMenu` de hoje no rodapé, com os links **Entrar** e **Criar conta**.

### Helpers de e2e

Em `test/e2e/support.ts`, além dos do contrato:

- `signOut(page)`: sai da conta pela página, clicando hoje no **Sair** do sidebar. A `03` reescreve o corpo dele quando o **Sair** passar para dentro do menu.
- `signedOutView(page)`: o que a página mostra a quem não tem sessão. É o link **Entrar** do menu da conta, ou o botão **Entrar** do formulário de login, com `page.getByRole('link', { name: 'Entrar' }).or(submit(page))`. Vale antes e depois da `03`, que leva quem sai ao login.

## Passos

1. `test/e2e/shell.e2e-spec.ts`, com as portas `E2E_WEB_PORT=3911` e `E2E_FAKE_API_PORT=4911` (`breakdown.md`, Recursos isolados). Todos falham porque não há navegação principal:
   - `CA-01 page with a session opens in the shell`: ana, só da Acme, em `/tasks` a 1440px. `mainNav` tem os links Início, Tarefas e Organização, e o `sidebar` contém "Acme".
   - `CA-02 marks the section of the page`: uma tarefa criada com `createTask()`, aberta em `/tasks/<id>`. Tarefas tem `aria-current="page"`; Início e Organização não têm o atributo.
   - `CA-03 Organização goes to the active organization`: o clique leva a `/organizations/<id da Acme>`.
   - `CA-07 Organização without an active organization`: uma conta nova do `signUp()`, que na API falsa não é membro de nenhuma organização (`docs/web/reference/testes.md`, API falsa). O clique leva a `/organizations`.
   - `CA-20 pages outside the shell`: sem sessão, em `/login`, `/register`, `/forgot-password` e `/health`. `mainNav` e `sidebar` não existem na página.
   - Mais um teste: o axe sem violações em `/` e em `/tasks`, com sessão e o sidebar aberto, e na 404 e em `/login`, sem sessão.
2. `src/features/shell/sections.spec.ts`: a função de seção atual, para `/`, `/tasks`, `/tasks/new`, `/tasks/<id>`, `/organizations`, `/organizations/<id>`, `/account` e um caminho sem seção.
3. `src/features/shell/main-nav-links.spec.tsx` (Testing Library): os três links na ordem, o `href` de Organização recebido por prop e o `aria-current` só no item atual, com `usePathname` simulado.
4. Os componentes `sidebar` e `avatar` pelo CLI, de `apps/web/`, seguidos de `pnpm format`. Confira no código gerado como o `SidebarMenuButton` aceita a prop `render` e que elemento o `SidebarInset` renderiza.
5. Tokens e fontes em `globals.css` e `src/app/layout.tsx`. Ao fim, `pnpm build` passa e as páginas de hoje aparecem com as cores do Figma.
6. Grupo `src/app/(app)/` com as páginas movidas e o `layout.tsx` do shell. Depois, a feature `shell` até os passos 2 e 3 passarem e os cenários do passo 1 passarem, menos o CA-20.
7. `OutsideAppLayout` e `Logo`, aplicados em `(auth)/layout.tsx`, `health/page.tsx`, `not-found.tsx` e `error.tsx`, até o CA-20 e o axe do passo 1 passarem. Compare cada página com o frame dela.
8. A suíte e2e inteira. Toda linha que a saída do cabeçalho quebrar é corrigida aqui, em qualquer arquivo (`breakdown.md`, Pontos de conflito, `apps/web/test/e2e/`; Q-016). Linhas que já se sabe que quebram:
   - Os cliques em **Sair** (`auth`, `sign-up`, `active-organization`, `active-organization-changes`) passam a usar `signOut(page)`.
   - As checagens do link **Entrar** depois de sair (`auth`, `sign-up`, `session`, `password-reset`, `active-organization`, `active-organization-changes`) passam a usar `signedOutView(page)`.
   - `active-organization.e2e-spec.ts`: a lista da navegação "Conta" do cabeçalho vira a lista da `mainNav` (Início, Tarefas, Organização).
   - `organizations-list.e2e-spec.ts`: o link **Organizações** do cabeçalho vira a checagem equivalente no shell. Se a linha só testava o cabeçalho, ela sai, e o motivo vai no retorno.
   - `sign-up.e2e-spec.ts`: o clique em **Criar conta** do cabeçalho vira `page.goto('/register')`.
   - Nenhuma checagem é apagada para fazer um teste passar sem uma troca equivalente.
9. Os passos de qualidade e os checks do `context.md`.

## Convenções

- `src/app/` só com os arquivos especiais do Next. O layout do grupo compõe `shell`, `active-organization` e `auth/user-menu`, porque uma feature não importa outra (`docs/web/reference/arquitetura.md`, Pastas). O `pnpm lint` confere.
- Componente que lê a sessão ou a API fica num `<Suspense>`, e o resto do layout continua pré-renderizado: nada no layout lê cookie fora de um `<Suspense>` (`apps/web/AGENTS.md`, Regras do app).

## Ações ⚠️ previstas

Nenhuma. Os componentes `sidebar` e `avatar` entram pelo CLI do shadcn, que não é dependência fora do shadcn. As fontes vêm de `next/font/google`, que já faz parte do `next`.
