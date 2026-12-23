# Shell do web

Referência do shell, a moldura das páginas com sessão: o menu lateral, com o seletor de organização, o botão da paleta de comandos, a navegação principal, o cartão de primeiros passos e o menu da conta; a moldura e o painel; a barra da página; o recolher no computador e o painel no celular; a paleta de comandos, os atalhos do teclado e os toasts. Também traz o Início e o que fica fora do shell. O tema tem referência própria, em [Tema](tema.md); a organização ativa, em [Organização ativa](organizacao-ativa.md); os primeiros passos, em [Primeiros passos](primeiros-passos.md); o porquê de o estado do menu lateral não ser lido no servidor, em [Por que o tema e o menu lateral não são lidos no servidor](../explanation/por-que-o-tema-e-o-menu-lateral-nao-sao-lidos-no-servidor.md).

| O quê | Onde |
|---|---|
| O layout das páginas com sessão | `apps/web/src/app/(app)/layout.tsx` |
| A navegação principal, as seções, o estado do menu lateral, o nome da organização na barra do celular, o logo, o `AuthFrame` e o layout de fora do app | A feature `apps/web/src/features/shell/` |
| A barra da página, o corpo da página, o botão de recolher o menu e a leitura do cookie dele | `apps/web/src/components/layout/`; veja [Componentes](componentes.md#barra-e-corpo-da-página) |
| O seletor de organização | `apps/web/src/features/active-organization/organization-switcher.tsx` |
| A paleta de comandos e os atalhos do teclado | A feature `apps/web/src/features/command-palette/` |
| O cartão de primeiros passos | `apps/web/src/features/onboarding/getting-started-card.tsx` |
| O menu da conta | `apps/web/src/features/auth/user-menu/` |
| A região dos toasts | `NoticeToaster`, de `apps/web/src/components/feedback/notice-toaster.tsx`; veja [Componentes](componentes.md#toast) |
| O Início | A feature `apps/web/src/features/home/` e `apps/web/src/app/(app)/page.tsx` |
| O componente do menu lateral | O `Sidebar` do shadcn/ui, em `apps/web/src/components/ui/sidebar.tsx`, na variante `inset`, com as [mudanças feitas à mão](componentes.md#o-que-o-template-mudou) |

O layout de `(app)/` compõe as features `shell`, `active-organization`, `command-palette`, `onboarding`, `tasks` e `auth`, porque uma feature não importa outra; veja [Arquitetura](arquitetura.md#pastas). É ele que entrega à paleta as Server Actions de outras features: a busca de tarefas (`searchTasksAction`, de `tasks`) e a troca da organização ativa (`chooseOrganizationAction`, de `active-organization`).

## Dentro e fora do shell

| Páginas | Moldura | O que têm em volta |
|---|---|---|
| `/`, `/tasks`, `/tasks/new`, `/tasks/<id>`, `/organizations`, `/organizations/new`, `/organizations/<id>`, com as abas dela, e `/account`, com as abas dela | `src/app/(app)/layout.tsx` | O shell inteiro, o [modal](organizacao-ativa.md#modal) de escolha da organização ativa, a região dos toasts e a paleta de comandos. |
| As [páginas de conta](paginas-de-conta.md): login, cadastro, cadastro a convite, esqueci a senha, redefinir a senha, verificar o email e aceitar convite | O `AuthFrame`, chamado pela própria página, em `src/app/(auth)/` | O painel da marca à esquerda, a partir de 900px, e a coluna do conteúdo; veja [O molde de duas metades](paginas-de-conta.md#o-molde-de-duas-metades). |
| Os [primeiros passos](primeiros-passos.md), `/getting-started` | O `AuthFrame` sem o painel da marca (`brand={false}`), em `src/app/(onboarding)/` | Só o logo e a coluna do conteúdo. |
| `/health`, a página não encontrada (`not-found.tsx`) e a de erro (`error.tsx`) | O `OutsideAppLayout`, chamado pela própria página | Só o logo e o conteúdo no centro. |

- **Os route groups `(app)`, `(auth)` e `(onboarding)` não entram na URL** e não mudam o acesso: quem decide se uma página é fechada é o proxy; veja [Sessão](sessao.md#proxy). Só o `(app)` tem `layout.tsx`.
- **O `OutsideAppLayout`**, de `features/shell/outside-app-layout.tsx`, é das páginas de fora do app que não pedem nada ao usuário. Não lê a sessão: por isso a página de erro, que é um Client Component, também o usa. Ele põe o `Logo` no canto superior esquerdo, num `<header>`, e o conteúdo num `<main>`.
- **O `AuthFrame`**, de `features/shell/auth-frame.tsx`, é das páginas de fora do shell que pedem algo ao usuário; veja [Páginas de conta](paginas-de-conta.md#o-molde-de-duas-metades).
- **O `Logo`**, de `features/shell/logo.tsx`, é o símbolo da marca na cor do token `--primary` e o nome "Andaime", num link para `/`, com um toque de 44px no celular em volta dos 28px dele (`::after`). Com `onPrimary`, os dois ficam na cor `--primary-foreground`, como no painel da marca.
- **Uma página não encontrada dentro de uma seção**, como a de uma tarefa (`(app)/tasks/[taskId]/not-found.tsx`), fica dentro do shell. A página de erro fica fora: o `error.tsx` da raiz substitui o layout de `(app)/`.

## Partes do shell

| Parte | Onde fica | O que tem |
|---|---|---|
| Topo do menu lateral | `SidebarHeader` | O [seletor de organização](#seletor-de-organização) e, abaixo dele, o botão da [paleta de comandos](#paleta-de-comandos). |
| Meio do menu lateral | `SidebarContent` | A [navegação principal](#navegação-principal). |
| Rodapé do menu lateral | `SidebarFooter` | O [cartão de primeiros passos](#cartão-de-primeiros-passos), para o `owner`, e o [menu da conta](#menu-da-conta). |
| Barra do celular | Um `<header>` de 48px acima do painel, só abaixo de 768px (`md:hidden`) | O botão que abre o menu lateral, de 44px, e o nome da organização ativa (`MobileOrganizationName`), ou nada sem ela. |
| Painel | `SidebarInset`, um `<main>` | A página: a [barra da página](#barra-da-página) e o corpo dela. Veja [Moldura e painel](#moldura-e-painel). |
| Fora da moldura | Irmãos do `ShellSidebarProvider` | O modal da organização ativa, o `NoticeToaster` e a paleta de comandos, com a lista de atalhos. |

- **O seletor, o menu da conta e o cartão leem a sessão a cada requisição,** cada um no próprio `<Suspense>`. Enquanto isso, um bloco do tamanho do botão (`sidebar-skeletons.tsx`) ocupa o lugar do seletor e do menu da conta; o cartão não tem fallback. O resto do shell é pré-renderizado.
- **O seletor, a navegação, o nome da barra do celular, a paleta e o cartão dividem uma leitura** da organização ativa por renderização: `readActiveOrganization()` usa o `cache()` do React.

## Moldura e painel

No computador, o menu lateral fica sobre a moldura, e a página num painel ao lado: a variante `inset` do `Sidebar`.

| Peça | Cor | Token |
|---|---|---|
| Moldura, atrás do menu lateral | No tema Claro, a do menu lateral; no Escuro, a do fundo | `--shell-frame` |
| Painel da página | No tema Claro, a do fundo; no Escuro, a do cartão, a mais clara das duas | `--shell-panel` |

- **O painel fica a 8px da janela e do menu lateral**, também com o menu recolhido, com os cantos de 12px, borda e a sombra `shadow-xs`. No celular, ocupa a tela toda, sem borda.
- **As margens do painel estão no `className` do `SidebarInset`**, e não nas classes `peer-data` da variante `inset` do shadcn/ui: o menu lateral fica dentro do `<aside>`, e não ao lado do painel.
- **Os tokens ficam em `globals.css`**, com as classes `bg-shell-frame` e `bg-shell-panel`; veja [Tema](tema.md#moldura-e-painel).

## Barra da página

Toda página do shell começa pelo `PageBar`, de `components/layout/page-bar.tsx`, e põe o conteúdo num `PageBody`, com a largura do tipo dela. As props e as larguras estão em [Componentes](componentes.md#barra-e-corpo-da-página); para montar uma página nova, veja [Criar uma página](../how-to/criar-uma-pagina.md).

No computador, a barra fica no alto do painel, com uma linha embaixo: o botão que [recolhe ou abre](#recolher-o-menu-lateral) o menu lateral, o breadcrumb, da seção à página, e as ações da página à direita. No celular, onde o breadcrumb não aparece, ficam no alto do conteúdo o [link de voltar](#link-de-voltar-no-celular) à seção, numa página abaixo de uma, e a linha das ações.

| Página | Breadcrumb | Ações |
|---|---|---|
| `/` | Início | — |
| `/tasks` | Tarefas | **Nova tarefa**; no celular, flutuante no canto inferior direito |
| `/tasks/new` | Tarefas / Nova tarefa | — |
| `/tasks/<id>` | Tarefas / `<título>` | **Editar** e **Excluir** |
| `/organizations` | Organizações | — |
| `/organizations/new` | Organizações / Criar organização | — |
| `/organizations/<id>` e as abas | Organizações / `<organização>` / `<aba>` | As da aba, como **Convidar** |
| `/account` e as abas | Conta / `<aba>` | — |

- **Cada item, menos o último, é um link;** o último é a página, marcada com `aria-current="page"`.
- **Um item que não cabe é cortado com reticências.** A seção nunca é cortada; o nome de uma organização fica inteiro enquanto cabe e cede a largura antes do nome da página.
- **O breadcrumb é uma navegação** com o nome "Trilha de navegação".

### Link de voltar no celular

No celular, o `PageBar` mostra no alto do conteúdo, antes da linha das ações, um link de voltar à seção, quando o primeiro item do breadcrumb tem link, traz o texto do link (`back`, no `Crumb`) e a página fica abaixo dele. O link tem a seta `chevron-left` antes do texto e 44px de altura, e some a partir de 768px (`md`), onde o breadcrumb volta.

| Página | Link |
|---|---|
| `/tasks/new`, `/tasks/<id>`, também em `?edit=1` | **Voltar às tarefas**, para `/tasks` (`taskCrumbs()`) |
| `/organizations/new` e as abas de uma organização | **Voltar às organizações**, para `/organizations` (`organizationsCrumb(true)`) |
| `/`, `/tasks`, `/organizations`, `/account` e as abas | Nenhum: a seção é a página, ou o item dela não traz o texto, como "Conta" |

## Navegação principal

A `nav` "Navegação principal", de `features/shell/main-nav.tsx` e `main-nav-links.tsx`, tem três links, nesta ordem:

| Link | Ícone (`lucide-react`) | Destino |
|---|---|---|
| **Início** | `House` | `/` |
| **Tarefas** | `ListTodo` | `/tasks` |
| **Organização** | `Building2` | A aba Geral da área da organização ativa, `/organizations/<id>`. Sem organização ativa, `/organizations`. |

- **"Organização" é a organização ativa;** a lista de todas é o item **Gerenciar organizações** do [seletor](#seletor-de-organização).
- **O link da seção da página tem `aria-current="page"`** e o destaque do item. A seção sai do caminho, por `sectionOf()`, de `features/shell/sections.ts`: `/` é Início; `/tasks` e o que fica abaixo dele, Tarefas; `/organizations` e o que fica abaixo dele, Organização; `/account` e o que fica abaixo dele, Conta. Fora disso, nenhuma: `/taskss` não é Tarefas.
- **A seção Conta não tem link na navegação:** a conta abre pelo menu da conta, e em `/account` nenhum link fica marcado.
- **Os nomes ficam em `SECTION_TITLES`,** do mesmo arquivo.
- **Os links são `<Link>` do Next de verdade**, que navegam sem JavaScript. Até a sessão e a URL serem lidas, o fallback do `<Suspense>` mostra os mesmos três links, com **Organização** levando à lista e nenhum marcado.

Para acrescentar um link, veja [Adicionar um item à navegação](../how-to/adicionar-um-item-a-navegacao.md).

## Seletor de organização

O `OrganizationSwitcher` fica no topo do menu lateral. O comportamento da troca, os estados da organização ativa e os destinos estão em [Organização ativa](organizacao-ativa.md#seletor-de-organização).

| Estado | O botão mostra | O menu tem |
|---|---|---|
| Com organização ativa | O logo, ou as duas primeiras letras do nome, em maiúsculas, no avatar, e o nome | O rótulo "Organizações", as organizações da conta com a ativa marcada, e os itens **Criar organização** (`/organizations/new`) e **Gerenciar organizações** (`/organizations`) |
| Sem organização (`none`) | "—" no avatar e "Sem organização" | Só **Criar organização** e **Gerenciar organizações** |
| Escolha pendente, API fora do ar ou sem sessão | Nada | — |

- **O avatar** é o [`OrganizationAvatar`](componentes.md#pessoas-e-organizações), de `src/components/identity/organization-avatar.tsx`. Mostra o logo da organização quando ela tem um, e as letras enquanto ele carrega, quando não carrega e sem ele. As letras saem de `organizationInitials()`, do mesmo arquivo, por code point: um emoji não é cortado ao meio.
- **O nome acessível do botão vem do conteúdo:** "Organização ativa: `<nome>`", ou "Organização ativa: Sem organização". As letras do avatar ficam fora (`aria-hidden`), e o texto visível entra no nome, como pede o WCAG 2.5.3.

## Cartão de primeiros passos

No rodapé do menu lateral, acima do menu da conta, o `owner` da organização ativa vê o cartão **Primeiros passos** enquanto falta uma etapa e ele não o fechou: "`<N>` de 3", uma barra do progresso e a etapa que falta, num link para ela. O botão **Fechar primeiros passos** o esconde nessa organização, neste navegador. Com o menu recolhido, o cartão some. O que ele mostra, quando aparece e o cookie de fechar estão em [Primeiros passos](primeiros-passos.md#cartão-de-primeiros-passos).

## Menu da conta

O `UserMenu`, de `features/auth/user-menu/user-menu.tsx`, fica no rodapé do menu lateral. Ele lê a conta com `getSessionToken()` e `fetchUser()`, e entrega o nome e o email ao `UserMenuButton`, de `user-menu-button.tsx`.

| Situação | O botão mostra |
|---|---|
| A API respondeu com a conta | O avatar, com a foto da conta ou as duas letras, pelo [`PersonAvatar`](componentes.md#pessoas-e-organizações), o nome e, abaixo dele, o email, cada um cortado com reticências quando não cabe. Sem nome, "Sem nome" em cinza no lugar dele. Nome acessível: "Menu da conta: `<nome> <email>`", como "Menu da conta: Ana Souza ana@example.com". |
| A API não respondeu | Um ícone no avatar, sem o nome e sem o email. Nome acessível: "Menu da conta". O **Sair** continua funcionando. |
| Sem sessão, ou a API recusou a sessão (401) | Nada: a página, que é fechada, leva ao login. |

O menu abre para cima e tem:

| Item | O que faz |
|---|---|
| **Conta** | Leva a `/account`, a [área da conta](paginas-de-conta.md#área-da-conta). |
| **Tema** | Abre o submenu Claro, Escuro e Sistema; veja [Tema](tema.md). |
| **Sair** | Envia o formulário da ação `logout`, que encerra a sessão e leva ao login com `next=/`; veja [Login e logout](sessao.md#login-e-logout). |

Depois de a conta salvar o nome no [Perfil](paginas-de-conta.md#aba-perfil), o menu aparece com o nome novo: a ação chama `refresh()` antes de redirecionar.

## Recolher o menu lateral

No computador, o menu lateral recolhe para uma faixa só com os ícones e volta à largura de 256px. Com os 8px da moldura em volta, a faixa recolhida ocupa 66px.

| Como | O que acontece |
|---|---|
| O botão da barra da página | Recolhe ou abre. O nome dele diz o que o clique faz: **Recolher menu** com o menu aberto, **Abrir menu** com ele recolhido. Um tooltip repete o nome. |
| Ctrl+B, ou ⌘B no Mac | Recolhe ou abre. O atalho vem do componente do shadcn/ui e está na [lista de atalhos](#atalhos-do-teclado). |

- **Recolhido, cada item mostra só o ícone,** e o nome aparece num tooltip, ao passar o mouse ou focar o item. O nome continua no link, como o nome acessível dele. O botão da paleta também fica só com o ícone, e o cartão de primeiros passos some.
- **O botão é o `SidebarToggle`**, de `components/layout/sidebar-toggle.tsx`. A página tem dois: o da barra do celular, no layout, e o da barra da página; cada um fica escondido pelo CSS na outra largura.

### O estado lembrado

O estado fica no cookie `sidebar_state`, que o componente do shadcn/ui grava a cada mudança:

| Atributo | Valor |
|---|---|
| Valor | `true`, aberto, ou `false`, recolhido. Sem o cookie, aberto. |
| `Path` | `/` |
| `Max-Age` | 1 ano. O componente do shadcn/ui grava 7 dias; o template mudou à mão. |
| `SameSite` | `Lax`, acrescentado à mão. |
| `HttpOnly` | Não: quem grava e quem lê é o JavaScript da página. |

O servidor nunca lê esse cookie: o layout de `(app)/` continua pré-renderizado, sempre com o menu aberto. Quem aplica o estado lembrado é o navegador, em três pontos:

| Peça | Onde | Quando roda | O que faz |
|---|---|---|---|
| `SidebarStateScript` | `features/shell/sidebar-state.tsx` | Como primeiro filho do menu lateral, antes de o navegador analisar o conteúdo dele | Com o cookie em `false`, marca o menu como recolhido (`data-state="collapsed"` e `data-collapsible="icon"`). Nenhum quadro o mostra aberto, e a largura não anima a partir da aberta. Entra pela prop `stateScript` do `Sidebar`, acrescentada à mão. |
| `ToggleLabelScript` | `components/layout/sidebar-toggle.tsx`, renderizado pelo `PageBar`, depois dos dois botões | Logo depois do último botão | Dá a todos os botões de recolher da página o nome **Abrir menu** quando o menu está recolhido ou a janela é de celular. |
| `ShellSidebarProvider` | `features/shell/sidebar-state.tsx` | Na hidratação | Começa o estado do React pelo mesmo cookie, e o React hidrata o que a página já mostra. |

- **Os dois scripts são o guia do Next** para evitar o flash antes da hidratação (`node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md`): o `InlineScript`, de `src/lib/inline-script.tsx`, um `<script>` inline que só roda num carregamento completo. Numa navegação no navegador, o tipo `text/plain` o torna texto, e o React fica com o estado que já tem. O [script do tema](tema.md) usa a mesma peça.
- **O script e o código usam a mesma função,** `isSidebarCollapsed()`, de `components/layout/sidebar-cookie.ts`: o script a roda a partir do código-fonte dela (`COLLAPSED_EXPRESSION`), que por isso não depende de nada fora do próprio corpo.
- **O elemento do menu lateral tem `suppressHydrationWarning`,** acrescentado à mão: o script muda os atributos dele antes de o React hidratar, e o DOM vale.
- **É uma preferência do navegador,** e não da conta: outro navegador da mesma conta começa com o menu aberto.

## Celular

Abaixo de 768px de largura (`MOBILE_QUERY`, de `src/hooks/use-mobile.ts`), o menu lateral some, e a barra do celular mostra o botão **Abrir menu** e o nome da organização ativa.

- **O botão abre o menu lateral inteiro num painel** que entra pela esquerda, o `Sheet` do shadcn/ui, com 288px de largura. O painel tem o título "Menu lateral", só para leitores de tela.
- **Escolher um link no painel navega e fecha o painel.** Qualquer outra navegação também o fecha, como um redirect (`CloseMenuOnNavigation`).
- **O botão da paleta, no painel, fecha o painel** e abre a paleta; fechá-la devolve o foco ao botão da barra do celular.
- **O cookie não vale no celular:** o painel começa fechado em toda página, recolhido ou não o menu do computador.
- **Os controles têm pelo menos 44px de altura,** ou um toque de 44px em volta: o botão da barra, as ações da barra da página, os itens do menu lateral, os botões dos cards, os campos e os botões dos formulários e dos diálogos, os itens dos menus e das listas de um `Select`, os dias do calendário e as ações de um estado vazio. A regra fica num lugar por tipo de controle, quase sempre um componente do shadcn/ui mudado à mão ([Componentes](componentes.md#o-que-o-template-mudou)), e o `FormActions`. O computador fica com as alturas de antes.
- **O que a regra não cobre fica abaixo de 44px:** um link dentro de um parágrafo ou de uma frase, como o **Ir para a conta** depois do erro de um formulário (WCAG 2.5.8 deixa de fora o alvo numa linha de texto) e o texto que só mostra um tooltip, como o nome de uma pessoa, que recebe o foco mas não faz nada ao toque. Os links de um alerta numa linha só deles, como **Ir para a conta** ou a lista dos erros de um formulário, têm 44px.
- **A varredura do celular,** `test/e2e/mobile-sweep.e2e-spec.ts`, falha com o controle cujo toque fica abaixo de 44px; com um menu, uma lista ou um diálogo aberto, mede só o que está no último aberto. A 390px e a 767px, a maior largura do celular, ela abre: o Início, o menu lateral com o cartão de primeiros passos, o menu da conta e o submenu Tema, o seletor de organização, a paleta (vazia, com uma busca e com "Nenhum resultado.") e a lista de atalhos; `/tasks` com **Carregar mais**, o menu de ordenação, a busca e a aba sem resultado e o toast; `/tasks/new`, com os dois `Select` e o calendário abertos e com erros; a tarefa, o diálogo de excluir, a edição e a não encontrada; `/organizations`, `/organizations/new` e a não encontrada; as quatro abas da organização, o diálogo de recortar o logo, o menu do logo, o menu e os dois diálogos de um membro, o diálogo de convidar com o `Select` de papel aberto, o menu de um convite e o diálogo de cancelá-lo, e os três diálogos da Zona de perigo; as três abas da conta, o diálogo de recortar a foto, o menu da foto e o diálogo de encerrar uma sessão; as páginas e os diálogos de sair e de excluir a conta de um `member`; seis páginas com o email não confirmado; seis páginas com a API fora do ar (`database-down` e `offline`), que podem mostrar a página de erro; a página de um endereço que não existe; e uma conta sem organização, com a paleta. Uma página ou um estado novo do shell entra nela.

## Paleta de comandos

A paleta de comandos é o diálogo de busca e de ações do app: vai a uma página, executa uma ação, troca a organização ativa ou o tema e busca as tarefas da organização ativa. É o `CommandPalette`, de `features/command-palette/command-palette.tsx`, sobre o [`Command`](componentes.md#o-que-o-template-mudou) do shadcn/ui, que usa a biblioteca `cmdk`.

| Arquivo | O que tem |
|---|---|
| `command-palette.tsx` | O `CommandPalette`: o diálogo, as opções, a busca de tarefas, a troca de organização e os atalhos do teclado. |
| `active-command-palette.tsx` | O `ActiveCommandPalette`, um Server Component que lê a organização ativa e as organizações da conta e as entrega à paleta. |
| `command-palette-button.tsx` | O `CommandPaletteButton`, o botão **Buscar…** do menu lateral. |
| `palette-items.ts` | `paletteItems()`, as opções de "Ir para" e de "Ações" pela organização ativa, e `matchesText()`, o filtro do texto. |
| `palette-store.ts` | O estado da paleta e da lista de atalhos, fora do React, e as funções que o mudam (`openPalette()`, `closePalette()`, `openShortcuts()`…). |
| `shortcut-keys.ts` | `shortcutOf()`, o atalho de um `keydown`, `isTextEntry()` e `isMac()`. |
| `shortcuts-dialog.tsx` | O `ShortcutsDialog`, "Atalhos do teclado". |

### Abrir e fechar

| Como | O que acontece |
|---|---|
| ⌘K ou Ctrl+K | Abre a paleta, também de dentro de um campo. Com ela aberta, fecha. |
| O botão **Buscar…** | Abre a paleta. Fica no topo do menu lateral, abaixo do seletor, com a tecla do sistema: ⌘K num Mac, Ctrl+K nos outros. O rótulo é curto para caber inteiro ao lado de "Ctrl+K" nos 224px do botão; o do Figma, "Buscar ou executar…", era cortado. |
| Esc, ou um clique fora | Fecha. |

- **Cada abertura começa do zero:** o campo vazio, a lista das páginas e das ações, e nenhuma resposta de uma busca anterior.
- **Fechar devolve o foco a quem a abriu:** o botão, ou o elemento que tinha o foco quando o atalho foi usado. Depois de uma navegação, o foco não volta: segue a página nova.
- **O botão só aparece com JavaScript**, que a paleta precisa: ele não está no HTML do servidor. Com o menu recolhido, fica só o ícone, com o nome num tooltip.
- **O diálogo** tem 640px de largura e fica a 110px do alto da janela; no celular, a 16px de cada lado. Com o movimento reduzido do sistema, abre sem animação.
- **O título e a descrição** são só para leitores de tela: "Paleta de comandos" e "Busque uma tarefa, vá a uma página ou execute uma ação.". O campo tem o texto "Buscar tarefas, pessoas ou ações…".
- **No rodapé**, as teclas: ↑ ↓ navegar, ↵ abrir, esc fechar.

### Opções

Sem texto no campo, a paleta lista dois grupos:

| Grupo | Opções, nesta ordem | Destino |
|---|---|---|
| Ir para | **Início**; **Tarefas**; **Membros**; **Convites**; **Conta** | `/`, `/tasks`, a aba Membros e a aba Convites da organização ativa, `/account` |
| Ações | **Nova tarefa**, com a tecla C; **Convidar pessoa**; **Trocar de organização…**; **Tema: Claro**, **Tema: Escuro** e **Tema: Sistema** | `/tasks/new`; a aba Convites, onde a barra tem **Convidar**; a lista das organizações; o tema escolhido, guardado como no submenu **Tema** |

- **Convites e Convidar pessoa** só aparecem para quem pode convidar: o `owner` e o `admin`, pelo `canInvite()`, de `src/lib/organization-roles.ts`.
- **Sem organização ativa** (nenhuma, uma a escolher ou a API fora do ar), a paleta tem só **Início** e **Conta**, e os três temas, e não busca tarefas.
- **O texto filtra as opções** pelo nome, sem diferença entre maiúsculas e minúsculas nem de acentos: "inicio" acha "Início". Quem filtra é o `matchesText()`, e não o `cmdk` (`shouldFilter={false}`).
- **Sem nada que case,** "Nenhum resultado.".

### Buscar tarefas

Com texto no campo e uma organização ativa, a paleta busca as tarefas que têm o texto no título, depois de uma pausa de 200 ms na digitação, e as lista no grupo "Tarefas", abaixo das opções: até cinco, das mais novas, cada uma com o status ao lado. Escolher uma abre `/tasks/<id>`.

| Situação | O que aparece |
|---|---|
| A busca ainda não respondeu | "Buscando tarefas…" |
| A busca falhou, ou a API não respondeu | "Não foi possível buscar as tarefas." |
| Nenhuma tarefa | Só as opções que casam, ou "Nenhum resultado.". |

- **Quem busca é a Server Action `searchTasksAction(q, from)`**, de `features/tasks/search/actions.ts`, que a paleta recebe do layout; veja [Busca da paleta](tarefas.md#busca-da-paleta). A organização é sempre a ativa, lida no servidor, e não uma que o navegador mande. `from` é a página aberta, para onde o login volta se a sessão acabou.
- **Uma resposta só vale para a busca dela:** a de um texto anterior, de outra abertura ou de outra organização é descartada.
- **Os estados da busca são anunciados** a um leitor de tela: "Buscando tarefas…", o erro e "Nenhum resultado." ficam também num `role="status"` escondido, fora da lista, que está na página desde que a paleta abre. "Nenhum resultado." só entra quando se sabe, depois de a busca responder, como na lista. O texto dele não muda enquanto a digitação segue, então não é anunciado de novo a cada tecla. A nota e o "Nenhum resultado." da lista têm `aria-hidden`, para não serem lidos duas vezes.

### Trocar de organização

**Trocar de organização…** troca a lista pela das organizações da conta, no grupo "Trocar de organização", com a ativa marcada por um check e o nome acessível "`<nome>`, ativa". O texto filtra pelo nome.

- **Escolher outra organização** fecha a paleta e chama a Server Action `chooseOrganizationAction`, que a paleta recebe do layout, com o destino de `switchDestination()`, de `src/lib/session/switch-destination.ts`: o mesmo do [seletor](organizacao-ativa.md#seletor-de-organização). Escolher a ativa só fecha a paleta.
- **Backspace com o campo vazio** volta às páginas e às ações.

### Atalhos do teclado

| Tecla | O que faz |
|---|---|
| ⌘K ou Ctrl+K | Abre a paleta, também de um campo. |
| C | Abre `/tasks/new`. |
| ? | Abre a lista de atalhos, "Atalhos do teclado". |
| ⌘B ou Ctrl+B | Recolhe ou abre o menu lateral (do `Sidebar`). |

- **C e ? não valem num campo de texto**: um `<input>` que recebe texto, um `<textarea>`, um `<select>` ou um elemento editável (`isTextEntry()`). Também não valem com Ctrl, ⌘ ou Alt, com a tecla segurada nem no meio de uma composição.
- **Nenhum atalho vale com um diálogo, um menu ou a lista de um `Select` aberto,** o painel do menu no celular incluído; com a paleta aberta, só ⌘K, que a fecha.
- **A lista de atalhos** mostra as teclas dos dois sistemas, como no Figma, e devolve o foco a quem o tinha ao fechar.
- **Os atalhos rodam num `keydown` da janela**, montado pela paleta.

### O estado e a sessão

- **O estado fica no módulo `palette-store.ts`,** e não num provider, lido com `useSyncExternalStore`. A paleta do fallback e a com os dados da sessão o dividem: ela continua aberta quando uma dá lugar à outra.
- **O layout monta a paleta dentro de `<Suspense>`:** até a sessão ser lida, o fallback é a paleta sem organização ativa, e os atalhos já funcionam.
- **Para acrescentar uma opção,** veja [Adicionar um item à paleta](../how-to/adicionar-um-item-a-paleta.md).

## Toasts

O layout de `(app)/` monta o `NoticeToaster`, a região dos toasts, uma vez, fora da moldura. Um aviso de sucesso de uma página do shell aparece ali, no canto inferior direito, por 5 segundos; no celular, acima do **Nova tarefa** flutuante. O comportamento está em [Componentes](componentes.md#toast).

## Sem JavaScript

| Onde | O que funciona |
|---|---|
| Computador | O menu lateral aparece aberto, sobre a moldura, e os links da navegação navegam. **Organização** leva à lista, e nenhum item fica marcado. O seletor, o menu da conta e o cartão de primeiros passos, que chegam por streaming, não aparecem; o botão de recolher e o atalho não funcionam. A barra da página mostra o breadcrumb, que navega. |
| Celular | O menu lateral fica escondido, e o painel não abre. |
| Paleta e atalhos | Não existem: o botão da paleta não está no HTML. |
| Avisos | Ficam no conteúdo da página, no alerta dentro de um `<noscript>`, no lugar do toast. |

## Acessibilidade

| Landmark | Nome | O que tem |
|---|---|---|
| `complementary` (`<aside>`) | "Menu lateral" | O menu lateral do computador. |
| `navigation` | "Navegação principal" | Os três links. |
| `navigation` | "Trilha de navegação" | O breadcrumb da barra da página. |
| `banner` | — | A barra do celular. |
| `main` | — | O painel, com a página. |
| `region` | "Notificações" | Os toasts. |

- **Menus e tooltips abrem dentro de um landmark,** e não no `<body>`: o seletor e o menu da conta passam um contêiner do menu lateral à prop `container` do `DropdownMenuContent`; os tooltips da navegação, a `nav`; o do botão de recolher, um elemento em volta dele, e o do botão da paleta, o item do menu que o contém. Sem isso, o axe acusa conteúdo fora de landmark. Veja [Componentes](componentes.md#o-que-o-template-mudou).
- **O título da paleta fica dentro do popup do diálogo,** pelo mesmo motivo.
- **O botão da paleta e a opção Nova tarefa** declaram as teclas em `aria-keyshortcuts`; as teclas desenhadas (`Kbd`) ficam fora do nome (`aria-hidden`).
- **Enquanto o modal de escolha da organização está aberto,** o shell sai da árvore de acessibilidade. É o que os e2e usam para saber que o login terminou: o `sidebar()` de `test/e2e/support.ts` acha o menu lateral pelo papel e pelo nome.
- O axe roda no shell aberto e recolhido, a 1440px e a 390px com o painel aberto, nos temas Claro e Escuro, e na paleta aberta, nos dois temas; veja [Testes](testes.md#acessibilidade).

## Início

`/` é uma página fechada, dentro do shell, com o breadcrumb "Início" e a largura de um formulário. Sem sessão, o proxy leva ao login, que volta a ela (`/login?next=%2F`).

| Situação | O que aparece |
|---|---|
| Com sessão | O título "Olá, `<primeiro nome>`!", com a primeira palavra do nome da conta, ou "Olá!" para uma conta sem nome, o email da conta abaixo dele, e o link **Ver a saúde da API**, com "Mostra se a API está no ar e responde.", que leva a `/health`. |
| A API não responde | "Olá!", sem o email, e o link. O shell continua de pé. |
| A API recusa a sessão (401) | Vai para `/session/end`, que apaga o cookie e leva ao login. |

- **O `HomeGreeting`**, de `features/home/home-greeting.tsx`, faz a checagem de `getCurrentUser()` com `getSessionToken()` e `fetchUser()`, menos o erro da API fora do ar: como o menu da conta, ele só perde o nome e o email. A view é o `HomeGreetingView`, testada no Vitest.
- **Enquanto a conta é lida,** o `HomeGreetingSkeleton` mostra dois blocos do tamanho do título e do email.

## Testes

| O quê | Onde |
|---|---|
| A seção de cada caminho e os nomes das seções | `src/features/shell/sections.spec.ts` |
| Os links, a ordem, o destino de **Organização**, o item marcado e o tooltip com o menu recolhido | `src/features/shell/main-nav-links.spec.tsx` |
| A leitura do cookie `sidebar_state` | `src/components/layout/sidebar-cookie.spec.ts` |
| A barra da página: o breadcrumb, o corte, as ações no celular; e as larguras do corpo | `src/components/layout/page-bar.spec.tsx` e `page-body.spec.tsx` |
| As letras e o avatar da organização | `src/components/identity/organization-avatar.spec.tsx` |
| A saudação do Início, com e sem o email | `src/features/home/home-greeting-view.spec.tsx` |
| As opções da paleta, o filtro, os atalhos, a paleta no Vitest e a lista de atalhos | `src/features/command-palette/palette-items.spec.ts`, `shortcut-keys.spec.ts`, `command-palette.spec.tsx` e `shortcuts-dialog.spec.tsx` |
| A região dos toasts e o fechar sobre o foco | `src/components/feedback/notice-toaster.spec.tsx` |
| O shell nas páginas com sessão, a seção marcada, o destino de **Organização**, as páginas fora do shell e o axe na página não encontrada | `test/e2e/shell.e2e-spec.ts` |
| O painel separado da moldura, nos dois temas, o breadcrumb de cada página, o título longo e a largura do formulário | `test/e2e/shell-layout.e2e-spec.ts` |
| Recolher pelo botão e pelo atalho, e o estado lembrado em todo quadro de três recargas, com a rede lenta | `test/e2e/shell-collapse.e2e-spec.ts` |
| A barra e o painel do celular | `test/e2e/shell-mobile.e2e-spec.ts` |
| O axe no shell aberto, recolhido e no celular, nos dois temas | `test/e2e/shell-a11y.e2e-spec.ts` |
| A paleta: abrir e fechar, o foco, as opções por papel, a busca, as cinco tarefas, a troca de organização e de tema, sem organização, os atalhos C e ? e o axe | `test/e2e/command-palette.e2e-spec.ts` |
| Os toasts: o sucesso, os 5 segundos, a recarga, sem JavaScript e o aviso que não é de sucesso | `test/e2e/toasts.e2e-spec.ts` |
| O seletor de organização: a lista, os atalhos, a troca e a conta sem organização | `test/e2e/organization-switcher.e2e-spec.ts` |
| O Início com e sem sessão, o menu da conta e a API fora do ar | `test/e2e/home.e2e-spec.ts` |
