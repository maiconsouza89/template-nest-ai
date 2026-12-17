# Plano de 08-web-perfil

## Desenho

Hoje `/account` é uma página só, dentro de `<Suspense>`: `src/app/(app)/account/page.tsx` compõe `InvitationAcceptedNotice` (feature `invitations`), `EmailVerificationStatus` (feature `auth`) e `AccountDetails` (feature `account`, um cartão com email, papel e data). A task a transforma numa área de três rotas, no molde da área da organização: leia antes `src/app/(app)/organizations/[organizationId]/` (`layout.tsx`, `page.tsx`) e, em `src/features/organizations/`, `organization-area.tsx`, `organization-tabs.tsx`, `organization-tab.tsx`, `organization-header.tsx`, `organization-notice.tsx`, `organization-no-script.tsx` e o fluxo `rename/`. A API falsa e o `schema.d.ts` já têm `PATCH /users/me` e o `name` da conta (`02-api-nome`); as peças da pessoa já existem (`07-web-pessoas`).

**Antes de escrever uma tela, leia o quadro dela pelo MCP do Figma** (arquivo `andaime-ai`; node ids em `.mass-spec/005-conta-redesign/tasks/01-design/report.md`):

| O quê | Quadro | Node id |
|---|---|---|
| Cabeçalho, abas e aba Perfil | `account-profile / default / 1440` | `403:13467` |
| Sem nome | `account-profile / no-name / 1440` | `404:10976` |
| Aviso "Perfil salvo" | `account-profile / saved / 1440` | `404:11071` |
| Nome inválido | `account-profile / invalid / 1440` | `404:11158` |
| Enviando | `account-profile / submitting / 1440` | `404:11274` |
| Email não verificado | `account-profile / unverified / 1440` | `404:11375` |
| Administrador do sistema | `account-profile / system-admin / 1440` | `404:11490` |
| Celular | `account-profile / default / 390` | `406:17304` |

Os tamanhos, os espaços, a ordem dos blocos e o lugar do selo e do badge saem do quadro, não deste plano. **Um texto do quadro que difira do `spec.md` (Aba Perfil, Área da conta no web) ou de `docs/web/reference/paginas-de-conta.md`, seção Conta, não se escolhe: a task para e pergunta** (`question add --blocking`), dizendo o texto do quadro e o do documento. Vale também para um texto que o quadro traga e nenhum documento dê (o título do alerta do formulário, por exemplo).

**Rotas, em `src/app/(app)/account/`** (só os arquivos especiais do Next; cada um exporta `instant = false`)

- `layout.tsx` (novo): `<AccountArea>{children}</AccountArea>`.
- `page.tsx`: a aba Perfil. Sai o `<Suspense>`. Compõe `<AccountTab tab="profile" …>` com os dois avisos das outras features, passados pela página (uma feature não importa outra), e o conteúdo do Perfil.
- `security/page.tsx` e `danger/page.tsx` (novos): `<AccountTab tab="security|danger" …>` sem conteúdo. A `09-web-seguranca` e a `10-web-zona-de-perigo` preenchem.
- O `metadata.title` continua "Sua conta" nas três.

**Raiz da feature, `src/features/account/`**

- `account-area.tsx`: `await connection()`, lê a conta (`getSessionToken()` e `fetchUser()`, de `src/lib/session/`, que já lê uma vez por requisição) e monta `AccountHeader`, `AccountTabs` e `children`. Sem sessão, com a sessão recusada ou com a API fora, devolve só `children`: quem redireciona ou falha é a página, como em `organization-area.tsx`.
- `account-header.tsx`: `<Person size="lg" person={{ email, name }} />`, de `src/components/identity/`, dentro de um `<header>`. O `h1` da página é "Sua conta", o texto de hoje, só para leitor de tela (`sr-only`) se o quadro não o mostrar; o `Person` não vira título, porque o bloco dele tem `tabIndex` e tooltip.
- `account-tabs.tsx` (`'use client'`): as três abas como links, a marcada por `aria-current="page"`, lida de `useSelectedLayoutSegment()` (nenhum segmento é Perfil), com `aria-label="Seções da conta"`. O visual do link é o mesmo de `organization-tabs.tsx`: a constante `LINK` e a lista rolável de lá vão para um componente novo, `src/components/navigation/link-tabs.tsx` (não para `src/components/ui/`, que é do shadcn) (`LinkTabs({ label, tabs: { href, label, current }[] })`), que as duas áreas usam; `organization-tabs.tsx` passa a usá-lo sem mudar o que mostra.
- `account-tab.tsx`: `AccountTab({ tab, searchParams, notices?, children })`. `await connection()`; `getCurrentUser(accountTabPath(tab))` é a conferência real da página; mostra `AccountNotice`, depois `notices` (o que a página passou), o `AccountNoScript` nas abas com diálogo (Segurança e Zona de perigo) e `children(user)`.
- `account-notice.tsx`: `noticeOf(query)` e o alerta `role="status"`, no molde de `organization-notice.tsx`. Hoje só `profile-saved` → "Perfil salvo"; a `09` e a `10` acrescentam os delas.
- `account-no-script.tsx`: o `<noscript>` com o texto do `contract.md`.
- `redirect-to-account.ts`: `redirectToAccount(path)`, `refresh()` e depois `redirect()`, para o layout da área e o shell (o menu da conta) renderizarem de novo com o nome novo (`docs/web/reference/arquitetura.md`, Rota bloqueante, "O layout não renderiza de novo").
- Saem `account-details.tsx`, `account-details-view.tsx` e o spec da view.

**Fluxo `src/features/account/profile/`**

- `account-profile.tsx` (view síncrona): recebe a conta e o formulário do nome como prop (`nameForm`). Mostra o formulário, o Email só para leitura com a nota "Ainda não é possível trocar o email.", o selo "Email não verificado" quando `emailVerified` é `false`, "Conta criada em `<dd/mm/aaaa>`" (no fuso `America/Sao_Paulo`, como hoje) e, só para `role: 'admin'`, o badge "Administrador do sistema". Quem é `user` não vê papel nenhum: saem a linha "Papel" e o mapa `ROLES`.
- `profile-form.tsx` (`'use client'`): no molde de `rename/rename-organization-form.tsx`, com `useActionState`, `useFieldChecks`, `FormAlert` e `FormField` (`autoComplete="name"`). **Salvar** fica desabilitado enquanto o campo tem o nome da conta (vazio, para a conta sem nome), só depois de hidratar: no HTML do servidor vem habilitado, para o formulário funcionar sem JavaScript. A página passa `key={user.name}`, para o campo recomeçar do nome salvo.
- `profile-form-state.ts`, `actions.ts` (`saveProfileAction`) e `rename-account.api.ts` (`PATCH /api/v1/users/me`, com `answerOf`, sem React nem Next). A ação: o nome aparado e vazio responde `NAME_MESSAGES.missing` ("Informe o seu nome") sem chamar a API, **inclusive o nome só de espaços** (`spec.md`, Aba Perfil; no cadastro a regra é outra, Q-06-001, e não muda); 401 → `endRefusedSession('/account')`; 400 no `name` → a mensagem `invalid` no campo; outro erro → o erro do formulário; sucesso → `redirectToAccount(PROFILE_SAVED_PATH)`.

**O que sai de uma feature para ser dividido**

- A regra do Nome da conta (`NAME_LIMITS`, `NAME_MESSAGES`) está em `src/features/auth/account-fields.ts`, e a feature `account` não pode importá-la. Ela muda para `src/lib/form/account-name.ts`, com os nomes `ACCOUNT_NAME_LIMITS` e `ACCOUNT_NAME_MESSAGES`; `features/auth/register/register-form-state.ts` passa a importar de lá, e os dois saem de `account-fields.ts`. Os textos não mudam.
- O hook `useFieldValue`, hoje dentro de `rename-organization-form.tsx`, muda para `src/lib/form/use-field-value.ts`, e os dois formulários o importam.

**`src/lib/navigation.ts`, grupo `/account`:** `AccountTabName` (`'profile' | 'security' | 'danger'`), `accountTabPath(tab, params?)`, `PROFILE_SAVED_NOTICE` e `PROFILE_SAVED_PATH` (`/account?notice=profile-saved`). Os dois caminhos que já existem no grupo não mudam.

**Testes e2e:** os novos ficam em `test/e2e/account-profile.e2e-spec.ts`. A API falsa não tem como fazer de uma conta administradora do sistema: o controle `PATCH /__accounts` passa a aceitar `"role"` (`'user' | 'admin'`), num trecho marcado `(08-web-perfil)`, com a linha no comentário do topo; em `test/e2e/support.ts`, no fim do arquivo, num bloco da task, o helper que o chama.

**Fica para a `integrate`:** `docs/web/reference/paginas-de-conta.md` (Conta), `arquitetura.md` (a área da conta nas rotas bloqueantes), `componentes.md` (`LinkTabs`) e `testes.md`.

## Passos

1. **Ler os oito quadros da tabela pelo MCP do Figma** e anotar a ordem dos blocos, o lugar do selo e do badge, o título do alerta do formulário e os tamanhos. Texto divergente ou sem fonte: parar e perguntar, como diz o Desenho.
2. **Aceitação, um teste por cenário, com o ID e `(005-conta-redesign)` no nome,** em `test/e2e/account-profile.e2e-spec.ts`. Escreva os quatro antes da implementação e rode cada um para vê-lo falhar pelo motivo certo.
   - `CA-24 (005-conta-redesign)`: Ana nomeada "Ana Souza" por `nameAccount`; escolhe **Conta** no menu da conta; a URL é `/account`; o cabeçalho mostra "Ana Souza", "ana@example.com" e o avatar "AS"; as três abas existem e só Perfil tem `aria-current="page"`. Falha porque não há abas.
   - `CA-25 (005-conta-redesign)`: Ana sem nome preenche Nome com "Ana Souza" e salva; o alerta "Perfil salvo"; o cabeçalho e o menu da conta mostram "Ana Souza"; o Início mostra "Olá, Ana!". Falha porque não há campo Nome.
   - `CA-26 (005-conta-redesign)`: a conta "ana.souza@example.com" sem nome (criada pelo cadastro e desnomeada por `nameAccount(…, null)`, ou por um controle que já exista); o cabeçalho e o menu mostram "Sem nome", o email e "AN"; o Início mostra "Olá!"; **Salvar** está desabilitado e habilita ao digitar. Falha porque não há cabeçalho nem botão.
   - `CA-28 (005-conta-redesign)`: Ana como `admin` pelo controle novo vê "Administrador do sistema"; Bia, `user`, não vê "Administrador do sistema" nem "Usuário" na página. Falha porque a página mostra "Administrador" e "Usuário".
3. **Os outros e2e do que a task entrega,** também antes:
   - o nome vazio e o nome só de espaços mostram "Informe o seu nome" e não salvam; um nome de 101 caracteres, que o atributo não deixa digitar, vai pela API falsa e volta com a mensagem `invalid`;
   - sem JavaScript (`javaScriptEnabled: false`): o cabeçalho, as abas e o formulário aparecem, e salvar o nome funciona;
   - `/account/security` e `/account/danger`: o cabeçalho, as abas com a certa marcada, e o aviso "Para gerenciar a conta, ligue o JavaScript do navegador." sem JavaScript; sem sessão, as três vão para o login e voltam à aba;
   - a 390px, as abas rolam de lado e a aba Perfil não transborda;
   - o axe sem violação na aba Perfil, com o formulário inválido e com o aviso "Perfil salvo", **nos dois temas** (a cor esmaecida de "Sem nome" reprovou no contraste do tema escuro num seletor, na `07-web-pessoas`; confira o cabeçalho da conta sem nome).
4. **Unitários e de view:** `account-notice.spec.tsx` (`noticeOf`); `account-profile.spec.tsx` (com e sem verificação, `admin` e `user`, a data em `dd/mm/aaaa`, a nota do email); `rename-account.api.spec.ts` contra a API falsa (`useFakeApi()`), em cada resposta que a ação distingue (200, 400, 401, erro); `link-tabs.spec.tsx`; `navigation.spec.ts`, para os caminhos novos.
5. **Implementação, na ordem:** `lib/form/account-name.ts` e `use-field-value.ts`, com os dois imports trocados; `navigation.ts`; `components/navigation/link-tabs.tsx` e `organization-tabs.tsx` sobre ele; a raiz da feature (`account-area`, `account-header`, `account-tabs`, `account-tab`, `account-notice`, `account-no-script`, `redirect-to-account`); o fluxo `profile/`; as três páginas e o layout; o controle da API falsa e o helper. Ao fim, os passos 2 a 4 passam.
6. **Os e2e que já existiam.** Rode todos. O que muda de asserção, e só por causa do que as Premissas mudam (`spec.md`, Aba Perfil):
   - `auth.e2e-spec.ts`, "shows the account…": "Usuário" deixa de aparecer, e a data passa de "1 de dezembro de 2026" para `01/12/2026`;
   - os que esperam o alerta "Confirme seu email" com **Reenviar**, "Email confirmado" e "Você entrou na `<organização>`" continuam passando sem mudança (`task.md`, Limites da task);
   - os e2e da área da organização continuam passando sem mudança, com as abas sobre o `LinkTabs`.
7. **O caso mais largo** (`.mass-spec/context.md`, Lições): um nome de 100 caracteres e um email longo no cabeçalho, a 1440px e a 390px, cortam com reticências e não empurram as abas. Um e2e afirma isso.
8. **Checks e passos de qualidade** (`.mass-spec/context.md`, Checks e Passos de qualidade).
   - As portas da task são `E2E_WEB_PORT=3928` e `E2E_FAKE_API_PORT=4928` (`breakdown.md`, Recursos isolados). Elas só chegam ao Playwright com `pnpm test:e2e --env-mode=loose`: o `turbo.json` não as repassa no modo estrito.
   - Antes dos e2e, apague `apps/web/.next` e force o build (`pnpm exec turbo run build --force`), e grave o código de saída de cada check à parte.
   - Os logs dos checks ficam numa subpasta própria da pasta temporária (`…/08-web-perfil/`): as tasks dividem a pasta, e um log de nome genérico é sobrescrito.

## Convenções

- **Rota bloqueante:** o `layout.tsx` e cada `page.tsx` exportam `instant = false`; a conta é lida fora de `<Suspense>`, com `await connection()`; a ação que muda o que o layout mostra chama `refresh()` antes do `redirect()` (`docs/web/reference/arquitetura.md`, Rota bloqueante; `docs/adr/0024-servir-a-area-da-organizacao-como-rota-bloqueante.md`).
- **Os avisos das outras features entram pela página,** como props: a feature `account` não importa `auth` nem `invitations` (`apps/web/.dependency-cruiser.cjs`, `feature-not-to-feature`).
- **Um arquivo da raiz da feature não importa de um fluxo dela:** `account-tab.tsx` recebe o conteúdo da aba por `children` (`apps/web/.dependency-cruiser.cjs`, `feature-root-not-to-flow`).
- **`src/lib/` não importa componente nem feature:** `account-name.ts` e `use-field-value.ts` só dependem de `src/lib/form/` e do React (`apps/web/.dependency-cruiser.cjs`, `lib-not-to-upper-layers`).
- **`src/components/navigation/` não conhece feature nem rota:** o `LinkTabs` recebe os links prontos (`apps/web/.dependency-cruiser.cjs`, `components-not-to-features-or-app`).
- **O alerta "Email confirmado" e o "Você entrou na…" só aparecem pelo que a API confirma,** como hoje (`docs/web/reference/paginas-de-conta.md`, Conta): a task muda onde eles aparecem, não como decidem.
- **"Sem nome" nunca é trocado pelo email** no cabeçalho (`spec.md`, Domínio e armadilhas).
- **Nenhum texto novo para um estado que já tem texto** (`breakdown.md`, Decisões transversais, Textos): "Sua conta", "Confirme seu email", "Email não verificado" e "Email confirmado" são os de hoje.
- **Helpers novos no fim de `test/e2e/support.ts`,** num bloco da task, e o controle da API falsa com o id da task no comentário (`breakdown.md`, Pontos de conflito).

## Ações ⚠️ previstas

1. **Refatoração sem mudança de comportamento na área da organização** (`spec.md`, Limites, "mudar o comportamento das páginas… de organizações além do que está em Premissas"): `organization-tabs.tsx` passa a usar o `LinkTabs` e `rename-organization-form.tsx`, o `useFieldValue` de `src/lib/form/`. O HTML e o comportamento das abas e do formulário do nome não mudam, e os e2e de organizações passam sem alteração. Se algum precisar mudar, a task para e pergunta.
2. **Refatoração sem mudança de comportamento no cadastro** (mesmo Limite, páginas de autenticação): `register-form-state.ts` importa a regra do Nome de `src/lib/form/account-name.ts`. Os textos e os limites não mudam.
3. **A página da conta deixa de mostrar o papel `user` e muda o formato da data,** como as Premissas preveem (`spec.md`, Aba Perfil); um e2e existente muda de asserção por isso (passo 6).
