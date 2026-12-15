# Plano de 04-recolher-e-celular

Os caminhos são relativos a `apps/web/`.

## Desenho

### Design de referência

Frames aprovados no Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`). Leia com o MCP do Figma, só para leitura. Não edite o arquivo.

| Frame | Node | Página | Para quê |
|---|---|---|---|
| `home / collapse-sidebar / 1440` | `342:2534` | Telas no computador (`22:5`) | A barra do topo: o botão **Recolher menu** com o tooltip dele, o separador e o nome da seção |
| `home / collapsed / 1440` | `342:2601` | Telas no computador | O sidebar recolhido, com 48px: só os ícones, e o tooltip "Tarefas" à direita do item |
| `home / 390` | `172:55` | Telas no celular (`22:6`) | A barra do celular: **Abrir menu** e o nome da organização ativa |
| `home / menu-open / 390` | `343:1126` | Telas no celular | O painel lateral aberto, com 288px, sem botão de fechar à vista |
| `home / loading / 390` | `343:1290` | Telas no celular | A barra do celular enquanto a organização é lida |

### Recolher no computador

- `src/app/(app)/layout.tsx`: o `Sidebar` passa a `collapsible="icon"`. A barra do topo ganha, antes do nome da seção, o `SidebarToggle` e um `Separator` vertical. Sai a classe `[&>nav]:flex-wrap` do item do rodapé, que só servia ao menu da conta antigo.
- `src/features/shell/sidebar-toggle.tsx` (novo, `'use client'`): o botão que chama `toggleSidebar()` de `useSidebar()`. O nome acessível e o tooltip dizem o que o clique faz: **Recolher menu** com o sidebar aberto no computador; **Abrir menu** com ele recolhido e no celular.
- `src/features/shell/main-nav-links.tsx`: cada `SidebarMenuButton` recebe `tooltip` com o nome da seção, que o componente só mostra com o sidebar recolhido. Recolhido, o texto do item some da vista e continua sendo o nome acessível do link (o texto fica no DOM, sem `display: none`).
- O atalho Ctrl+B e Cmd+B já vem do `SidebarProvider` instalado (`src/components/ui/sidebar.tsx`).

### Lembrar o estado desde o primeiro quadro

O HTML é pré-renderizado com o sidebar aberto, e nada no servidor lê o estado (Q-010). Siga `node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md`, seções Extracting a reusable component e Syncing with React state:

- Onde fica guardado: no cookie `sidebar_state`, que o `SidebarProvider` instalado já grava a cada mudança. O servidor não o lê. A validade passa de 7 dias a 1 ano, com `SameSite=Lax`, em `src/components/ui/sidebar.tsx`.
- `src/features/shell/sidebar-state.tsx` (novo, `'use client'`): o `ShellSidebarProvider`, que o layout usa no lugar do `SidebarProvider`. Ele controla o `SidebarProvider` (`open` e `onOpenChange`) com um estado de inicializador preguiçoso, que no navegador lê o cookie e no servidor devolve aberto. Renderiza também o script inline, no formato `InlineScript` do guia, logo depois do sidebar: o script lê o mesmo cookie e, se o estado é recolhido, ajusta no DOM os atributos que o React renderizaria (`data-state` e `data-collapsible` do sidebar) e o nome do botão da barra do topo, antes da primeira pintura.
- Os elementos que o script ajusta levam `suppressHydrationWarning`. Se um deles é de `src/components/ui/sidebar.tsx`, a mudança entra lá, com um comentário que a explica.
- O script e o inicializador leem o cookie pela mesma função, exportada de um arquivo só, para nunca discordarem.
- Sem JavaScript, o sidebar fica aberto e os links funcionam (`spec.md`, Limites).

### Celular

- Abaixo de 768px, o `Sidebar` instalado já troca o sidebar fixo por um painel lateral (`Sheet`), de título "Menu lateral", que o `SidebarToggle` abre.
- Barra do topo, em `src/app/(app)/layout.tsx`: no celular, mostra o `SidebarToggle` e o nome da organização ativa; no computador, o `SidebarToggle`, o separador e o nome da seção. A troca é por CSS (`md:`), sem depender da hidratação.
- `src/features/shell/mobile-organization-name.tsx` (novo, Server Component): `await connection()`, `readActiveOrganization()` e o nome da organização ativa em texto, ou nada sem `status: 'active'`. Fica num `<Suspense>` com o skeleton do frame `343:1290`. A feature `shell` lê a sessão por `src/lib/session/`, como o `main-nav.tsx` já faz: não importa `active-organization`.
- `src/features/shell/main-nav-links.tsx`: o clique num link fecha o painel (`setOpenMobile(false)`), para o CA-14.
- O seletor de organização e o menu da conta aparecem dentro do painel sem mudança de conteúdo (`task.md`, Limites).

## Passos

Portas dos e2e desta task: `E2E_WEB_PORT=3914` e `E2E_FAKE_API_PORT=4914` (`breakdown.md`, Recursos isolados). Os testes entram com `signIn()` numa janela de 1440px e só depois mudam o tamanho: o helper espera o sidebar do computador.

1. `test/e2e/shell-collapse.e2e-spec.ts` (novo), a 1440px. Falham porque não há botão de recolher:
   - `CA-10 collapses the sidebar by the button`: clica em **Recolher menu**. O sidebar passa a 48px de largura e a caixa de cada link da navegação fica só com o ícone; focar o link **Tarefas** pelo teclado mostra o `tooltip` "Tarefas". Com o sidebar recolhido, o axe não aponta violação.
   - `CA-11 collapses and opens by the shortcut`: `Control+b` recolhe; `Control+b` de novo abre.
   - `CA-12 the collapsed sidebar is remembered`: recolhe, registra com `page.addInitScript` o estado do sidebar (`data-state` e a largura) no primeiro quadro (`requestAnimationFrame`) depois de ele existir no DOM, e recarrega. O registro diz recolhido e 48px, e o sidebar continua recolhido depois da hidratação. A página não escreve erro nem aviso de hidratação no console (`page.on('console')` e `pageerror`). É a evidência prevista no `breakdown.md`, Evidências previstas.
2. `test/e2e/shell-mobile.e2e-spec.ts` (novo), a 390px. Falham porque não há barra do celular:
   - `CA-13 the bar of the phone`: em `/`, o sidebar do computador não está visível; a barra do topo mostra o botão **Abrir menu** e "Acme".
   - `CA-14 the panel of the menu on the phone`: toca em **Abrir menu**; o diálogo "Menu lateral" mostra a navegação principal; toca em **Tarefas**; a URL é `/tasks` e o diálogo não existe mais. Com o painel aberto, antes do toque, o axe não aponta violação.
3. `src/features/shell/main-nav-links.spec.tsx`: os testes de hoje continuam passando, com o `SidebarProvider` que o componente passar a exigir; entra um caso para o `tooltip` de cada item.
4. Um teste de unidade da função que lê o estado do cookie: sem cookie, aberto; `sidebar_state=false`, recolhido; `sidebar_state=true` entre outros cookies, aberto.
5. A implementação, até os passos 1 a 4 passarem. Compare com os frames, a 1440px (aberto e recolhido) e a 390px (fechado e com o painel aberto).
6. A suíte e2e inteira: nenhum teste que já existe muda de comportamento. Se um quebrar, a causa é desta task e se corrige no código dela, não no teste.
7. Os passos de qualidade e os checks do `context.md`.

## Convenções

- O estado não é lido no servidor: nenhum `cookies()` no layout nem em `src/features/shell/` para o sidebar, e o HTML das páginas continua pré-renderizado (Q-010; `apps/web/AGENTS.md`, Regras do app).
- Mudança à mão num componente de `src/components/ui/` leva um comentário que diz por quê, porque um `shadcn add ... --overwrite` a desfaz, como já acontece com a prop `container` (`docs/web/reference/componentes.md`, shadcn/ui). Liste no retorno cada uma, para a documentação da fase `integrate`.
- `src/hooks/use-mobile.ts` já foi reescrito pela `01-shell` com `useSyncExternalStore`; não volte à versão do CLI (`tasks/01-shell/report.md`, Observações de convenção).
- Os helpers novos de e2e ficam nos dois arquivos de teste desta task: `test/e2e/support.ts` é da `03-conta-e-inicio` nesta onda (`breakdown.md`, Pontos de conflito).

## Ações ⚠️ previstas

Nenhuma. O script inline é escrito à mão, sem biblioteca (Q-010), e os componentes `sidebar`, `sheet` e `tooltip` já estão instalados.
