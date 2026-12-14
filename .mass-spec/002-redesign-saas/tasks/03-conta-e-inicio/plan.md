# Plano de 03-conta-e-inicio

Os caminhos são relativos a `apps/web/`.

## Desenho

### Design de referência

Frames aprovados no Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), página **Telas no computador** (`22:5`). Leia com o MCP do Figma, só para leitura. Não edite o arquivo.

| Frame | Node | Para quê |
|---|---|---|
| `home / 1440` | `170:56` | O Início (saudação, email e o link para a saúde da API) e o botão do menu da conta, no rodapé do sidebar |
| `home / account-menu / 1440` | `342:2718` | O menu da conta aberto. O item **Tema** do frame é da `05-tema` e não entra aqui |
| `home / loading / 1440` | `342:2465` | O Início enquanto a conta é lida |
| `home / 390` (página **Telas no celular**, `22:6`) | `172:55` | O Início no celular |

### Menu da conta

- `src/features/auth/user-menu/user-menu.tsx` (Server Component): lê a sessão como hoje (`getSessionToken()` e `fetchUser()` com `catch`). Sem cookie ou com a sessão recusada (`user === null`), devolve `null`: os links **Entrar** e **Criar conta** saem (`task.md`, Limites). Com sessão, renderiza o `UserMenuButton` com o email; com a API fora do ar, sem o email, e **Sair** continua funcionando.
- `src/features/auth/user-menu/user-menu-button.tsx` (novo, `'use client'`): o HTML do contrato.
  - Botão: `DropdownMenuTrigger` que renderiza um `SidebarMenuButton size="lg"` pela prop `render`, com o `Avatar` redondo (a inicial do email, maiúscula, `aria-hidden`), o email truncado e o ícone `ChevronsUpDown`. Sem o email, o avatar mostra o ícone `User` e o `aria-label` é "Menu da conta".
  - Menu, acima do botão, com a largura dele e um mínimo (`min-w-56`): **Conta** (ícone `User`, um `Link` para `/account`), o comentário `{/* 05-tema: item "Tema" aqui */}`, `DropdownMenuSeparator` e **Sair** (ícone `LogOut`).
  - **Sair** é o `<button type="submit">` de dentro do `<form action={logout}>`, como no contrato. Confira no e2e que o envio acontece antes de o menu fechar e desmontar o formulário.
  - A prop `container` do `DropdownMenuContent` aponta para um elemento de dentro do sidebar (`context.md`, Convenções, `apps/web`).
- `src/features/auth/user-menu/actions.ts`: o `logout` não muda. Ele continua indo a `/`, que agora é fechada, e o proxy leva ao login: a URL final é `/login?next=%2F`. Só o comentário que diz "home page" é atualizado.

### `/` fechada

- `src/lib/session/route-access.ts`: `/` sai de `PUBLIC_ROUTES` (contrato, Rota `/` fechada).

### Início

- `src/features/home/` (feature nova):
  - `home-greeting.tsx` (Server Component assíncrono): `await connection()`; sem cookie, `redirect(loginPath('/'))`; `fetchUser(token)` com `catch`; com a sessão recusada (`null`), `redirect(endSessionPath('/'))`; senão, o `HomeGreetingView` com o email, ou sem ele quando a API não respondeu. É a mesma checagem de `getCurrentUser()`, menos o erro com a API fora do ar (Q-022; veja Convenções).
  - `home-greeting-view.tsx` (síncrono): o `<h1>` "Olá!" e, abaixo, o email, quando houver.
  - `home-greeting-skeleton.tsx`: os dois blocos do frame `342:2465`, com o `Skeleton`.
  - `health-link.tsx`: o cartão-link do frame, um `Link` para `/health` com o título "Ver a saúde da API", a descrição "Mostra se a API está no ar e responde." e o ícone `ArrowRight`. O nome acessível do link começa por "Ver a saúde da API".
- `src/app/(app)/page.tsx`: compõe o `HomeGreeting`, dentro de `<Suspense>` com o skeleton, e o `HealthLink`, fora dele. Ganha `metadata` com o título "Início". O `Card` de hoje sai.

### Helpers de e2e

Em `test/e2e/support.ts`: o corpo de `signOut(page)` passa a abrir o menu da conta (o botão de nome `/^Menu da conta/`, dentro de `sidebar(page)`) e a clicar no `menuitem` **Sair**. O `signedOutView(page)` não muda. Helper novo, no fim do arquivo: `accountMenu(page)`, o botão do menu da conta.

## Passos

Portas dos e2e desta task: `E2E_WEB_PORT=3913` e `E2E_FAKE_API_PORT=4913` (`breakdown.md`, Recursos isolados).

1. `test/e2e/home.e2e-spec.ts` (novo). Falham porque o Início não saúda a conta e `/` é pública:
   - `CA-18 the home with a session`: ana em `/`. O `<h1>` "Olá!", o texto `ana@example.com` no `main(page)` e o link "Ver a saúde da API" com `href` `/health`.
   - `CA-19 the home without a session goes to the login`: sem sessão, `page.goto('/')` termina em `/login?next=%2F`.
   - Mais um teste: o axe sem violações em `/` com o menu da conta aberto, e o menu com exatamente os `menuitem` **Conta** e **Sair**, **Conta** com `href` `/account`.
   - Mais um teste: com a API fora do ar (`setApiState('offline')`) e sessão, `/` mostra "Olá!" sem o email, dentro do shell.
2. `test/e2e/auth.e2e-spec.ts`: o teste `signs out` vira `CA-09 signs out by the account menu`. Depois de `signOut(page)`, o caminho da URL é `/login` (a URL inteira é `/login?next=%2F`), a sessão está encerrada na API e o cookie saiu. O teste `signs out even with the API down` passa a esperar o mesmo caminho.
3. `src/lib/session/route-access.spec.ts`: `/` sem cookie redireciona para `/login?next=%2F`; os casos que usavam `/` como exemplo de rota pública passam a usar `/health`.
4. `src/features/home/home-greeting-view.spec.tsx` (Testing Library): com o email, o título e o email; sem ele, só o título.
5. A implementação, até os passos 1 a 4 passarem. Compare o Início e o menu com os frames, a 1440px e a 390px.
6. A suíte e2e inteira. Linhas que já se sabe que mudam:
   - `health.e2e-spec.ts`, `the home page links to the health page`: entra com `signIn()` antes de abrir `/`, e o título esperado é "Olá!".
   - `organizations-list.e2e-spec.ts`, `CA-01: the header links to the organizations`: o link **Organizações** deixa de existir com o menu novo, e o teste sai. O caminho equivalente, **Gerenciar organizações** no seletor, é o CA-04 da `02-seletor-de-organizacao`; diga isso no retorno (`tasks/01-shell/report.md`, Pendências).
   - `session.e2e-spec.ts`, `a public page shows a session the API ended as signed out`: `/` não é mais pública. O teste continua (uma sessão que a API encerrou leva `/` ao login) e só o nome dele muda.
   - `sign-up.e2e-spec.ts` e `organization-leave.e2e-spec.ts`: só o que o `signOut()` novo ou a `/` fechada quebrar.
   - Nenhuma checagem é apagada sem uma troca equivalente, fora a do link **Organizações**, justificada acima.
7. Os passos de qualidade e os checks do `context.md`.

## Convenções

- O Início não chama `getCurrentUser()`: faz a mesma checagem com `getSessionToken()` e `fetchUser()`, para abrir com a API fora do ar, como o menu da conta. É a exceção aprovada na Q-022 à regra "toda página nasce fechada" (`apps/web/AGENTS.md`, Regras do app); não vale para outra página.
- `home` é uma feature: não importa `auth`, `shell` nem `active-organization` (`docs/web/reference/arquitetura.md`, Pastas).
- O `Avatar` e o `SidebarMenuButton` são os que a `01-shell` instalou: esta task não roda o CLI do shadcn para eles (`breakdown.md`, Pontos de conflito).
- Em `test/e2e/support.ts`, fora o corpo de `signOut()`, só entram helpers no fim do arquivo (`breakdown.md`, Pontos de conflito, `apps/web/test/e2e/`).

## Ações ⚠️ previstas

Nenhuma. A descrição "Mostra se a API está no ar e responde." do link vem do frame aprovado `170:56`.
