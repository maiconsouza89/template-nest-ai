# Plano de 01-organizacao-ativa

## Desenho

- `apps/web/src/lib/session/active-organization.ts` (novo, `server-only`): o cookie, `readActiveOrganization()`, `syncActiveOrganization()`, `writeActiveOrganization()` e `deleteActiveOrganization()` do contrato. `readActiveOrganization` é embrulhada em `cache()` do React, como o `fetchUser` de `src/lib/session/current-user.ts`: o cabeçalho, o modal e a página chamam a mesma leitura uma vez por requisição. A chamada a `GET /api/v1/organizations` mora aqui mesmo, porque `lib/session` é a única pasta de `lib/` que chama a API (`docs/web/reference/arquitetura.md`, Pastas).
- `apps/web/src/lib/session/active-organization-choice.ts` (novo, sem `server-only` nem Next): a decisão pura, testável no Vitest. `activeOrganizationOf(organizations, cookieId)` devolve `active`/`choose`/`none` pela tabela do contrato; `organizationToKeep(organizations, preferredId, currentId)` devolve o id a gravar ou `undefined` (apagar), para `syncActiveOrganization`.
- `apps/web/src/lib/session/cookie.ts`: a constante do nome do cookie novo e o `EXPIRED_…` dele, ao lado dos da sessão, com os mesmos atributos. O comentário "The only cookie of the web" muda.
- O logout (`apps/web/src/features/auth/user-menu/actions.ts`) chama `deleteActiveOrganization()` junto com o fim da sessão (a premissa da spec: o cookie é apagado no logout).
- `apps/web/src/features/active-organization/` (feature nova, plana):
  - `active-organization-name.tsx`: Server Component do cabeçalho; chama `connection()` e `readActiveOrganization()` e mostra o botão "Organização ativa: <nome>" (contrato) só em `active`. Nesta task o botão não abre nada; a `08-trocar-organizacao` liga o menu a ele.
  - `choose-organization-gate.tsx`: Server Component; em `choose`, entrega as organizações ao diálogo.
  - `choose-organization-dialog.tsx` (`'use client'`): o `Dialog` do shadcn, sempre aberto (`open` fixo), com `disablePointerDismissal` e um `onOpenChange` que cancela o fechamento (`eventDetails.cancel()` para `escape-key`), sem `Dialog.Close`. Um `<form action={chooseOrganizationAction}>` com um botão por organização (`name="organizationId"`, `value=<id>`).
  - `actions.ts`: `chooseOrganizationAction`, do contrato.
- `apps/web/src/app/layout.tsx`: compõe `ActiveOrganizationName` no cabeçalho, antes do `UserMenu`, e `ChooseOrganizationGate` depois do `<main>`, cada um no seu `<Suspense fallback={null}>`.
- `apps/web/src/features/auth/user-menu/user-menu.tsx`: o link **Tarefas** (`/tasks`), entre **Organizações** e **Conta**.
- `apps/web/src/components/ui/dialog.tsx`: pelo CLI do shadcn.
- `apps/web/playwright.config.ts`: as portas de `E2E_WEB_PORT` e `E2E_FAKE_API_PORT` (contrato), com os padrões de hoje.
- `apps/web/test/e2e/active-organization.e2e-spec.ts` (novo).

## Passos

1. `apps/web/playwright.config.ts`: ler as duas variáveis, padrão 3901 e 4901; `FAKE_API_URL` e `WEB_URL` montados com elas. Ao fim, `E2E_WEB_PORT=3911 E2E_FAKE_API_PORT=4911 pnpm --filter web test:e2e -- organizations-list` passa nessas portas (a partir daqui, todo e2e desta task roda com 3911 e 4911; veja `breakdown.md`, Recursos isolados).
2. `test/e2e/active-organization.e2e-spec.ts`, cada teste com o ID no nome, falhando pelo motivo certo (o nome ou o modal não existem):
   - `CA-01`: `signIn(page)` (ana, só da Acme); o `banner` tem o botão "Organização ativa: Acme" com o texto "Acme"; nenhum `dialog`.
   - `CA-02`: `createOrganization('Globex', [{ email: ANA, role: 'member' }])`, `signIn(page)`; o `dialog` "Escolha a organização" tem os botões "Acme" e "Globex"; clicar em "Globex" fecha o diálogo e o cabeçalho mostra "Globex"; o cookie `__Host-Http-organization` tem o id da Globex.
   - `CA-03`: com o diálogo aberto, `page.keyboard.press('Escape')` e um clique fora do popup (`page.mouse.click(5, 5)`): o diálogo continua visível; o diálogo não tem outro botão além dos das organizações. O axe roda com o diálogo aberto.
   - `CA-05`: `signUp(page)` (carla, sem organização); o cabeçalho não tem o botão "Organização ativa"; nenhum `dialog`.
   - `CA-12`: com sessão, o link "Tarefas" do `banner` aponta para `/tasks`; depois do logout, o cabeçalho não tem o link.
3. `src/lib/session/active-organization-choice.spec.ts`: as linhas da tabela do contrato para `activeOrganizationOf` (cookie de uma delas; única sem cookie; única com cookie de outra; várias sem cookie; várias com cookie inválido; nenhuma) e para `organizationToKeep` (a preferida de que é membro; a preferida que não é dela; a atual que ainda vale; a única; várias; nenhuma). Falham: o arquivo não existe.
4. `active-organization-choice.ts`, até os unitários passarem.
5. `cookie.ts` e `active-organization.ts`: o cookie, a leitura com `cache()` e a escrita; o 401 vira `signed-out`, a API fora do ar `unavailable`.
6. `pnpm dlx shadcn@latest add dialog` em `apps/web/`, `pnpm format` e revisão do diff (textos em pt-BR).
7. A feature `active-organization` e o `layout.tsx`, até CA-01, CA-02, CA-03 e CA-05 passarem.
8. O logout apaga o cookie da organização; o link **Tarefas** no `user-menu.tsx`, até CA-12 passar.
9. Checks e passos de qualidade do `.mass-spec/context.md`.

## Convenções

- `readActiveOrganization()` só lê; só Server Action ou Route Handler grava cookie, como `writeSession()` em `apps/web/src/lib/session/session.ts`.
- O cookie novo usa os mesmos atributos do da sessão e é apagado regravando com `Max-Age=0`, porque o `cookies().delete()` do Next não manda `Secure` e o navegador ignora o `Set-Cookie` de um `__Host-` (`docs/web/reference/sessao.md`, Cookie).
- Nas páginas públicas (login, cadastro) o cabeçalho e o modal não aparecem: `signed-out` não mostra nada (`apps/web/src/features/auth/user-menu/user-menu.tsx` faz o mesmo com o 401).

## Ações ⚠️ previstas

- Mudar o menu do cabeçalho além da organização ativa e do item **Tarefas**: o logout passa a apagar também o cookie da organização ativa (`features/auth/user-menu/actions.ts`). Não muda o que o menu mostra.
