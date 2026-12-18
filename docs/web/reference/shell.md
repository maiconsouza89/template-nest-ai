# Shell do web

Referência do shell, a moldura das páginas com sessão: o menu lateral, com o seletor de organização, a navegação principal e o menu da conta; a barra do topo; o recolher no computador e o painel no celular. Também traz o Início e o layout das páginas fora do app. O tema tem referência própria, em [Tema](tema.md); a organização ativa, em [Organização ativa](organizacao-ativa.md); o porquê de o estado do menu lateral não ser lido no servidor, em [Por que o tema e o menu lateral não são lidos no servidor](../explanation/por-que-o-tema-e-o-menu-lateral-nao-sao-lidos-no-servidor.md).

| O quê | Onde |
|---|---|
| O layout das páginas com sessão | `apps/web/src/app/(app)/layout.tsx` |
| A navegação principal, as seções, a barra do topo, o estado do menu lateral, o logo e o layout de fora do app | A feature `apps/web/src/features/shell/` |
| O seletor de organização | `apps/web/src/features/active-organization/organization-switcher.tsx` |
| O menu da conta | `apps/web/src/features/auth/user-menu/` |
| O Início | A feature `apps/web/src/features/home/` e `apps/web/src/app/(app)/page.tsx` |
| O componente do menu lateral | O `Sidebar` do shadcn/ui, em `apps/web/src/components/ui/sidebar.tsx`, com as [mudanças feitas à mão](componentes.md#o-que-o-template-mudou) |

O layout de `(app)/` compõe as três features, `shell`, `active-organization` e `auth`, porque uma feature não importa outra; veja [Arquitetura](arquitetura.md#pastas).

## Dentro e fora do shell

| Páginas | Layout | O que têm em volta |
|---|---|---|
| `/`, `/tasks`, `/tasks/new`, `/tasks/<id>`, `/organizations`, `/organizations/new`, `/organizations/<id>`, com as abas dela, e `/account` | `src/app/(app)/layout.tsx` | O shell inteiro, e o [modal](organizacao-ativa.md#modal) de escolha da organização ativa. |
| As [páginas de conta](paginas-de-conta.md): login, cadastro, cadastro a convite, esqueci a senha, redefinir a senha, verificar o email e aceitar convite | `src/app/(auth)/layout.tsx`, sobre o `OutsideAppLayout` | Só o logo e uma coluna estreita (`max-w-sm`). |
| `/health`, a página não encontrada (`not-found.tsx`) e a de erro (`error.tsx`) | O `OutsideAppLayout`, chamado pela própria página | Só o logo e o conteúdo no centro. |

- **Os route groups `(app)` e `(auth)` não entram na URL** e não mudam o acesso: quem decide se uma página é fechada é o proxy; veja [Sessão](sessao.md#proxy).
- **O `OutsideAppLayout`**, de `features/shell/outside-app-layout.tsx`, não lê a sessão: por isso a página de erro, que é um Client Component, também o usa. Ele põe o `Logo` no canto superior esquerdo, num `<header>`, e o conteúdo num `<main>`.
- **O `Logo`**, de `features/shell/logo.tsx`, é o símbolo da marca na cor do token `--primary` e o nome "Andaime", num link para `/`.
- **Uma página não encontrada dentro de uma seção**, como a de uma tarefa (`(app)/tasks/[taskId]/not-found.tsx`), fica dentro do shell. A página de erro fica fora: o `error.tsx` da raiz substitui o layout de `(app)/`.

## Partes do shell

| Parte | Onde fica | O que tem |
|---|---|---|
| Topo do menu lateral | `SidebarHeader` | O [seletor de organização](#seletor-de-organização). |
| Meio do menu lateral | `SidebarContent` | A [navegação principal](#navegação-principal). |
| Rodapé do menu lateral | `SidebarFooter` | O [menu da conta](#menu-da-conta). |
| Barra do topo | Um `<header>` acima do conteúdo, com 48px de altura | O botão que [recolhe ou abre](#recolher-o-menu-lateral) o menu lateral. Ao lado dele, no computador, o nome da seção da página (`SectionTitle`); no celular, o nome da organização ativa (`MobileOrganizationName`), ou nada sem ela. A troca entre os dois é por CSS, para a primeira pintura não esperar o React. |
| Conteúdo | `SidebarInset`, um `<main>` | A página, numa coluna de até `max-w-3xl`. |

- **O seletor e o menu da conta leem a sessão a cada requisição,** cada um no próprio `<Suspense>`. Enquanto isso, um bloco do tamanho do botão (`sidebar-skeletons.tsx`) ocupa o lugar. O resto do shell é pré-renderizado.
- **O seletor, a navegação e o nome da barra do celular dividem uma leitura** da organização ativa por renderização: `readActiveOrganization()` usa o `cache()` do React.

## Navegação principal

A `nav` "Navegação principal", de `features/shell/main-nav.tsx` e `main-nav-links.tsx`, tem três links, nesta ordem:

| Link | Ícone (`lucide-react`) | Destino |
|---|---|---|
| **Início** | `House` | `/` |
| **Tarefas** | `ListTodo` | `/tasks` |
| **Organização** | `Building2` | A aba Geral da área da organização ativa, `/organizations/<id>`. Sem organização ativa, `/organizations`. |

- **"Organização" é a organização ativa;** a lista de todas é o item **Gerenciar organizações** do [seletor](#seletor-de-organização).
- **O link da seção da página tem `aria-current="page"`** e o destaque do item. A seção sai do caminho, por `sectionOf()`, de `features/shell/sections.ts`: `/` é Início; `/tasks` e o que fica abaixo dele, Tarefas; `/organizations` e o que fica abaixo dele, Organização; `/account` e o que fica abaixo dele, Conta. Fora disso, nenhuma: `/taskss` não é Tarefas.
- **A seção Conta não tem link na navegação:** a conta abre pelo menu da conta. Ela só dá o nome "Conta" à barra do topo em `/account`.
- **Os nomes ficam em `SECTION_TITLES`,** do mesmo arquivo: os links e a barra do topo os leem de lá.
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

No computador, o menu lateral recolhe para uma faixa só com os ícones, de 48px, e volta à largura de 256px.

| Como | O que acontece |
|---|---|
| O botão da barra do topo | Recolhe ou abre. O nome dele diz o que o clique faz: **Recolher menu** com o menu aberto, **Abrir menu** com ele recolhido. Um tooltip repete o nome. |
| Ctrl+B, ou Cmd+B no Mac | Recolhe ou abre. O atalho vem do componente do shadcn/ui. |

- **Recolhido, cada item mostra só o ícone,** e o nome aparece num tooltip, ao passar o mouse ou focar o item. O nome continua no link, como o nome acessível dele.

### O estado lembrado

O estado fica no cookie `sidebar_state`, que o componente do shadcn/ui grava a cada mudança:

| Atributo | Valor |
|---|---|
| Valor | `true`, aberto, ou `false`, recolhido. Sem o cookie, aberto. |
| `Path` | `/` |
| `Max-Age` | 1 ano. O componente do shadcn/ui grava 7 dias; o template mudou à mão. |
| `SameSite` | `Lax`, acrescentado à mão. |
| `HttpOnly` | Não: quem grava e quem lê é o JavaScript da página. |

O servidor nunca lê esse cookie: o layout de `(app)/` continua pré-renderizado, sempre com o menu aberto. Quem aplica o estado lembrado é o navegador, em três pontos, de `features/shell/sidebar-state.tsx`:

| Peça | Quando roda | O que faz |
|---|---|---|
| `SidebarStateScript` | Como primeiro filho do menu lateral, antes de o navegador analisar o conteúdo dele | Com o cookie em `false`, marca o menu como recolhido (`data-state="collapsed"` e `data-collapsible="icon"`). Nenhum quadro o mostra aberto, e a largura não anima a partir da aberta. Entra pela prop `stateScript` do `Sidebar`, acrescentada à mão. |
| `ToggleLabelScript` | Logo depois do botão da barra do topo | Dá ao botão o nome **Abrir menu** quando o menu está recolhido ou a janela é de celular. |
| `ShellSidebarProvider` | Na hidratação | Começa o estado do React pelo mesmo cookie, e o React hidrata o que a página já mostra. |

- **Os dois scripts são o guia do Next** para evitar o flash antes da hidratação (`node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md`): `<script>` inline, que só roda num carregamento completo. Numa navegação no navegador, o tipo `text/plain` o torna texto, e o React fica com o estado que já tem.
- **O script e o código usam a mesma função,** `isSidebarCollapsed()`, de `features/shell/sidebar-cookie.ts`: o script a roda a partir do código-fonte dela, que por isso não depende de nada fora do próprio corpo.
- **O elemento do menu lateral tem `suppressHydrationWarning`,** acrescentado à mão: o script muda os atributos dele antes de o React hidratar, e o DOM vale.
- **É uma preferência do navegador,** e não da conta: outro navegador da mesma conta começa com o menu aberto.

## Celular

Abaixo de 768px de largura (`MOBILE_QUERY`, de `src/hooks/use-mobile.ts`), o menu lateral some, e a barra do topo mostra o botão **Abrir menu** e o nome da organização ativa.

- **O botão abre o menu lateral inteiro num painel** que entra pela esquerda, o `Sheet` do shadcn/ui, com 288px de largura. O painel tem o título "Menu lateral", só para leitores de tela.
- **Escolher um link no painel navega e fecha o painel.** Qualquer outra navegação também o fecha, como um redirect (`CloseMenuOnNavigation`).
- **O cookie não vale no celular:** o painel começa fechado em toda página, recolhido ou não o menu do computador.

## Sem JavaScript

| Onde | O que funciona |
|---|---|
| Computador | O menu lateral aparece aberto, e os links da navegação navegam. **Organização** leva à lista, e nenhum item fica marcado. O seletor e o menu da conta, que chegam por streaming, não aparecem; o botão de recolher e o atalho não funcionam. |
| Celular | O menu lateral fica escondido, e o painel não abre. |

## Acessibilidade

| Landmark | Nome | O que tem |
|---|---|---|
| `complementary` (`<aside>`) | "Menu lateral" | O menu lateral do computador. |
| `navigation` | "Navegação principal" | Os três links. |
| `banner` | — | A barra do topo. |
| `main` | — | A página. |

- **Menus e tooltips abrem dentro de um landmark,** e não no `<body>`: o seletor e o menu da conta passam um contêiner do menu lateral à prop `container` do `DropdownMenuContent`; os tooltips da navegação, a `nav`; o do botão da barra do topo, a barra. Sem isso, o axe acusa conteúdo fora de landmark. Veja [Componentes](componentes.md#o-que-o-template-mudou).
- **Enquanto o modal de escolha da organização está aberto,** o shell sai da árvore de acessibilidade. É o que os e2e usam para saber que o login terminou: o `sidebar()` de `test/e2e/support.ts` acha o menu lateral pelo papel e pelo nome.
- O axe roda no shell aberto e recolhido, a 1440px e a 390px com o painel aberto, nos temas Claro e Escuro; veja [Testes](testes.md#acessibilidade).

## Início

`/` é uma página fechada, dentro do shell. Sem sessão, o proxy leva ao login, que volta a ela (`/login?next=%2F`).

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
| A leitura do cookie `sidebar_state` | `src/features/shell/sidebar-cookie.spec.ts` |
| As letras e o avatar da organização | `src/components/identity/organization-avatar.spec.tsx` |
| A saudação do Início, com e sem o email | `src/features/home/home-greeting-view.spec.tsx` |
| O shell nas páginas com sessão, a seção marcada, o destino de **Organização**, as páginas fora do shell e o axe | `test/e2e/shell.e2e-spec.ts` |
| Recolher pelo botão e pelo atalho, e o estado lembrado em todo quadro de três recargas, com a rede lenta | `test/e2e/shell-collapse.e2e-spec.ts` |
| A barra e o painel do celular | `test/e2e/shell-mobile.e2e-spec.ts` |
| O axe no shell aberto, recolhido e no celular, nos dois temas | `test/e2e/shell-a11y.e2e-spec.ts` |
| O seletor de organização: a lista, os atalhos, a troca e a conta sem organização | `test/e2e/organization-switcher.e2e-spec.ts` |
| O Início com e sem sessão, o menu da conta e a API fora do ar | `test/e2e/home.e2e-spec.ts` |
