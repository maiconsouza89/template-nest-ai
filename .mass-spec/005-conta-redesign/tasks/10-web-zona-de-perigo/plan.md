# Plano de 10-web-zona-de-perigo

## Desenho

A `08-web-perfil` deixou a aba pronta e vazia: `src/app/(app)/account/danger/page.tsx` já rende `<AccountTab tab="danger" …/>`, e o `AccountTab` (`src/features/account/account-tab.tsx`) já cuida do login, do aviso de `?notice=` e do "Para gerenciar a conta, ligue o JavaScript do navegador.". A `09-web-seguranca` deixou os moldes: `src/features/account/sessions/` (a leitura fora de `<Suspense>` em `account-sessions.tsx`, a ação e o diálogo com `useActionState`) e `src/features/account/account-dialog-error.tsx`. A API falsa já tem as duas rotas da `05-api-exclusao` (`test/fake-api.ts`, bloco `(05-api-exclusao)`). Esta task preenche a aba, põe o aviso no login e fecha com o axe. Leia também `src/features/organizations/delete/delete-organization.tsx`: é o molde do diálogo com campo, montado a cada abertura. Os caminhos abaixo são relativos a `apps/web/`.

**Antes de escrever uma tela, leia o quadro dela pelo MCP do Figma** (arquivo `andaime-ai`; node ids em `.mass-spec/005-conta-redesign/tasks/01-design/report.md`):

| O quê | Quadro | Node id |
|---|---|---|
| Cartão sem bloqueio | `account-danger / default / 1440` | `406:13413` |
| Cartão bloqueado | `account-danger / blocked / 1440` | `406:13514` |
| Diálogo sem organizações | `account-danger / confirm / 1440` | `406:13628` |
| Diálogo com organizações | `account-danger / confirm-orgs / 1440` | `406:13704` |
| Senha errada | `account-danger / wrong-password / 1440` | `406:13784` |
| O 409 dentro do diálogo | `account-danger / blocked-in-dialog / 1440` | `406:13865` |
| Aviso no login | `login / account-deleted / 1440` | `406:14302` |
| Celular, cartão | `account-danger / default / 390` | `407:1731` |
| Celular, diálogo | `account-danger / confirm-orgs / 390` | `407:1839` |

Os tamanhos, os espaços e a ordem saem do quadro. No celular, o diálogo empilha as ações, com a principal em cima.

**Textos.** Os que têm fonte: o título do cartão e o botão "Excluir conta", o alerta do único proprietário, a frase da lista de organizações, "Senha incorreta", o rótulo **Senha** e o aviso "Sua conta foi excluída" (`spec.md`, Excluir a conta (web); CA-36 a CA-38). Os da tabela abaixo não têm fonte no `spec.md` nem em `docs/web/reference/paginas-de-conta.md`; foram levados ao usuário no gate desta onda, e a resposta está no `questions.md` da task. **Use o texto aprovado ali. Um texto que o quadro traga e não esteja nem nas fontes nem nessa tabela, ou que divirja de uma delas, não se escolhe: registre a pergunta (`question add --blocking`) antes de escrevê-lo no código,** dizendo o texto do quadro e o do documento.

| Onde | Texto proposto | De onde vem |
|---|---|---|
| Descrição do cartão | "Apaga a sua conta e os dados dela para sempre. Não dá para desfazer." | quadro (criado pelo design) |
| Título do diálogo | "Excluir a sua conta?" | quadro `406:13628` (criado pelo design) |
| Descrição do diálogo | "A sua conta e os dados dela serão apagados para sempre. Não dá para desfazer." | quadro `406:13628` (criado pelo design); o `spec.md` só diz o que ela comunica |
| Botões do diálogo | "Voltar" e, para confirmar, o do quadro ("Excluir conta") | "Voltar" é a decisão da Q-09-001, mesmo que o quadro traga "Cancelar"; o de confirmar, o do quadro |
| Senha vazia | "Informe sua senha" | o do login (`src/features/auth/login/login-form-state.ts`) |
| Título do erro dentro do diálogo | "Não foi possível excluir a conta" | este plano, no molde de "Não foi possível encerrar a sessão" (Q-09-001) |
| Prévia que a API não devolveu | "Não foi possível carregar a Zona de perigo." | este plano, no molde de "Não foi possível carregar as sessões." (Q-09-001) |
| O 409 dentro do diálogo | o alerta do cartão, com os links, acima do campo **Senha**, que continua; **Voltar** e **Excluir conta** desabilitado | o texto é do `spec.md`; a forma é a do quadro `406:13865`, que mantém o campo e mostra o botão de confirmar desabilitado (conferido pelo orquestrador na captura `tasks/01-design/evidence/CA-41-22-406-13865.png`) |

**O cartão sai da feature `organizations`** (`account` não pode importá-la)
- `src/components/layout/danger-card.tsx`: o `DangerCard` de `src/features/organizations/danger-card.tsx`, movido sem mudar o HTML. `delete-organization.tsx`, `leave-organization.tsx` e `transfer-ownership-card.tsx` passam a importar de lá. O `TRANSFER_CARD_ID` é de organizações e fica na feature, em `src/features/organizations/transfer-card-id.ts`. É o que a `08` fez com as abas (`src/components/navigation/link-tabs.tsx`).

**Fluxo `src/features/account/deletion/`**
- `read-deletion-preview.api.ts`: `readDeletionPreview(api)` chama `GET /api/v1/users/me/deletion` e devolve `ApiAnswer` com as duas listas.
- `delete-account.api.ts`: `deleteAccount(api, { password })` chama `DELETE /api/v1/users/me` e devolve `ApiAnswer`. Timeout de 10 s, como a troca de senha: a API é lenta onde confere senha.
- `sole-owner-alert.tsx`: o alerta do único proprietário, com o nome de cada organização num link para `organizationTabPath(id, 'danger')` (`src/lib/navigation.ts`). O cartão e o diálogo usam o mesmo.
- `account-danger.tsx`: Server Component assíncrono, no molde do `account-sessions.tsx`. Chama `await connection()` e lê a prévia com `getAuthenticatedApi()` fora de `<Suspense>`, para o cartão aparecer sem JavaScript. Com `blockingOrganizations`, rende o alerta e o botão **Excluir conta** desabilitado, sem diálogo. Sem bloqueio, rende `<DeleteAccount organizationsToDelete={…} />`. Um 401 sai por `/session/end`, de dentro de `<Suspense>`, como lá. Se a API não devolve a prévia, mostra o texto da tabela e nenhum botão, sem derrubar a aba.
- `delete-account.tsx`: Client Component, o botão e o diálogo (`Dialog`, não `AlertDialog`: tem um campo). O formulário é montado a cada abertura, com `useActionState`: a descrição, a lista "Estas organizações, em que você é o único membro, serão excluídas junto, com as tarefas delas:" quando há alguma, o campo **Senha** (`type="password"`, `autoComplete="current-password"`, até 1024 caracteres, como a senha atual da `09`) e as ações. Quando o estado traz organizações que bloqueiam, o diálogo mostra o `SoleOwnerAlert` no lugar do campo.
- `delete-account-state.ts`: o estado que a ação devolve, `{ formError?, passwordError?, blockingOrganizations? }`. Nunca devolve a senha.
- `actions.ts`: `deleteAccountAction`.
  - Só barra o que impede a chamada: a senha vazia.
  - 204: apaga o cookie com `deleteSession()` (`src/lib/session/session.ts`), como o `signOut()` faz, e vai para `ACCOUNT_DELETED_LOGIN_PATH` com `redirect()`. Não chama o logout da API: as sessões já terminaram com a conta.
  - 422 `invalid_password`: "Senha incorreta" no campo, o diálogo aberto.
  - 409 `sole_owner`: lê a prévia de novo e devolve `blockingOrganizations`. Se a prévia nova não trouxer nenhuma, ou não vier, devolve o erro do formulário por `problemMessage`.
  - 401: `endRefusedSession()`. O 429 e os demais: erro do formulário por `problemMessage`, com o título da tabela.

**Raiz da feature e o login**
- `src/lib/navigation.ts`: `ACCOUNT_DELETED_NOTICE` (`'account-deleted'`) e `ACCOUNT_DELETED_LOGIN_PATH`, no grupo dos avisos do login, ao lado do `REGISTERED_*`.
- `src/features/auth/login/login-notice.tsx`: o `NOTICES` ganha "Sua conta foi excluída".
- `src/app/(app)/account/danger/page.tsx` compõe `<AccountDanger />` como `children` do `AccountTab`, que não muda.

**API falsa e helpers.** As rotas e os controles que os cenários pedem já existem. A conta `ana@example.com` começa como única integrante da Acme, então a Acme aparece, de saída, entre as organizações excluídas junto. Monte cada cenário com os helpers de `test/e2e/support.ts` (`createOrganization`, `addMember`, `setMemberRole`, `dropMember`, `signUpWithoutOrganization`, `openOtherSession`, `emailsTo`, `hasAccount`). Um helper novo, se precisar, entra no fim do arquivo, num bloco `10-web-zona-de-perigo`.

## Passos

1. **Ler os nove quadros pelo MCP do Figma** e anotar o título e a descrição do diálogo, o texto do botão de confirmar, a forma do diálogo com o 409 e a ordem dos blocos a 1440px e a 390px. Confira cada texto contra as fontes e a tabela do Desenho; o que sobrar vira pergunta bloqueante **antes** de qualquer código.
2. **Aceitação, um teste por cenário, com o ID e `(005-conta-redesign)` no nome.** Escreva os quatro antes de qualquer arquivo de `src/` e rode cada um para vê-lo falhar pelo motivo certo.
   - Em `test/e2e/account-danger.e2e-spec.ts`:
     - `CA-36 (005-conta-redesign)`: Bia entra na Acme como membro; em `/account/danger`, o cartão "Excluir conta" mostra o alerta e o link "Acme", com `href` em `/organizations/<id>/danger`, e o botão está desabilitado. Falha porque não há o cartão.
     - `CA-37 (005-conta-redesign)`: Ana única integrante da "Solo", sem organização que bloqueie; **Excluir conta** abre o diálogo com a "Solo" na lista; a senha certa; o navegador está em `/login` com "Sua conta foi excluída"; abrir `/account` leva ao login; o cookie de sessão sumiu (`sessionCookie()`), e a conta não existe mais (`hasAccount()`). Falha porque não há o botão.
     - `CA-38 (005-conta-redesign)`: com uma senha errada, o diálogo continua aberto com "Senha incorreta"; recarregar `/account/danger` não leva ao login. Falha pelo mesmo motivo.
   - Em `test/e2e/account-a11y.e2e-spec.ts`, no molde do `organization-a11y.e2e-spec.ts`:
     - `CA-40 (005-conta-redesign)`: Ana com outra sessão aberta e owner da Acme junto com Bia, também owner. O axe sem violação em `/account`, `/account/security`, `/account/danger`, `/register` e no cadastro a convite, a 1440px e a 390px, e com os diálogos "Encerrar", "Encerrar as outras" e "Excluir conta" abertos, nos temas Claro e Escuro. Falha no diálogo "Excluir conta", que não existe.
3. **Registre no retorno o motivo da falha de cada um dos quatro.** Só então siga: o passo 4 em diante não começa com um teste de aceitação que ainda não foi visto falhar.
4. **Os outros e2e do que a task entrega,** em `account-danger.e2e-spec.ts`, também antes da implementação:
   - sem organizações a excluir (uma conta de `signUpWithoutOrganization`), o diálogo não mostra a lista;
   - a senha vazia mostra a mensagem da tabela e não chama a API (`requestsTo()`);
   - o 409 dentro do diálogo: com o diálogo aberto, Bia entra na "Solo" e Ana vira a única proprietária com outro membro; confirmar mostra o alerta com o link da organização, e a conta continua existindo;
   - a API recusa por outro motivo (`setApiState`): o diálogo continua aberto com o título de erro da tabela;
   - reabrir o diálogo depois de uma recusa não mostra a recusa nem a senha;
   - a exclusão manda o email (`emailsTo(ANA, 'account-deleted')`);
   - sem JavaScript, a aba mostra o cartão, o alerta do bloqueio quando há, e "Para gerenciar a conta, ligue o JavaScript do navegador.";
   - a 390px, o cartão e o diálogo não transbordam, com o nome de organização mais largo (100 caracteres) no alerta e na lista;
   - o axe no cartão bloqueado e no diálogo com a senha errada, **nos dois temas**. O cinza `text-muted-foreground` reprovou no contraste do tema escuro num seletor, na `07-web-pessoas`: confira a descrição do cartão e a do diálogo.
5. **Unitários:** `read-deletion-preview.api.spec.ts` e `delete-account.api.spec.ts` contra a API falsa (`useFakeApi()`), em cada resposta que a ação distingue; `actions.spec.ts` (o 204 apaga o cookie e redireciona para o login; o 422 vai ao campo; o 409 relê a prévia e devolve as organizações; o 401; a senha vazia não chama a API); `sole-owner-alert.spec.tsx` (um link por organização, com o caminho certo); o teste do `login-notice` com o aviso novo; `navigation.spec.ts` com o caminho novo.
6. **Implementação, na ordem:** `components/layout/danger-card.tsx`, com os três imports de organizações trocados e o `transfer-card-id.ts`; `navigation.ts` e `login-notice.tsx`; os dois arquivos `.api.ts`; `sole-owner-alert.tsx`; `delete-account-state.ts` e `actions.ts`; `delete-account.tsx`; `account-danger.tsx`; a página.
7. **Os e2e que já existiam.** Rode todos. Nenhum muda de asserção: a Zona de perigo de organizações só troca um import, e `account-profile.e2e-spec.ts` afirma hoje o cabeçalho, as abas e o aviso sem JavaScript em `/account/danger`, e continua passando com o conteúdo novo. Se algum precisar mudar, a task para e pergunta.
8. **Checks e passos de qualidade** (`.mass-spec/context.md`, Checks e Passos de qualidade).
   - As portas da task são `E2E_WEB_PORT=3930` e `E2E_FAKE_API_PORT=4930` (`breakdown.md`, Recursos isolados). Rode os e2e com `pnpm test:e2e --env-mode=loose`, como os verificadores das ondas anteriores precisaram para as portas chegarem ao Playwright.
   - Antes dos e2e, apague `apps/web/.next` e force o build (`pnpm exec turbo run build --force`).
   - Grave o código de saída de cada check à parte, numa subpasta própria do scratchpad (`10-web-zona-de-perigo/`).
   - A task roda na pasta principal, direto na branch `spec/005-conta-redesign`: o commit é nela.

## Convenções

- **O cookie de sessão só se apaga numa Server Action ou num Route Handler** (`apps/web/node_modules/next/dist/docs/app/api-reference/functions/cookies.md`; `src/lib/session/session.ts`): o `deleteSession()` roda na ação, antes do `redirect()`.
- **O aviso do login vem do `NOTICES` do `login-notice.tsx`, um `Map`,** e o caminho com `?notice=` mora em `src/lib/navigation.ts` (o comentário do topo do arquivo; `task.md`, Limites da task).
- **Rota bloqueante:** a prévia é lida fora de `<Suspense>`, para o cartão aparecer sem JavaScript; um redirecionamento depois que a resposta começou sai de dentro de `<Suspense>` (`docs/web/reference/arquitetura.md`, Rota bloqueante; `src/features/account/sessions/account-sessions.tsx`).
- **O que o diálogo mostra do bloqueio vem da prévia, nunca do 409:** o 409 `sole_owner` não traz a lista (`tasks/05-api-exclusao/contract.md`, DELETE /users/me; Q-008).
- **Uma feature não importa outra, e `src/components/` não importa feature** (`apps/web/.dependency-cruiser.cjs`, `feature-not-to-feature` e `components-not-to-features-or-app`): `account` não importa o `DangerCard` nem os diálogos de `organizations`, e o link da organização usa `organizationTabPath` de `src/lib/navigation.ts`.
- **Um fluxo não importa outro:** `deletion/` só usa o que está na raiz de `account`, como o `AccountDialogError` (`apps/web/.dependency-cruiser.cjs`, `flow-not-to-flow`).
- **A senha nunca volta no estado da ação nem aparece em log** (`spec.md`, Limites).
- **O axe roda pelo `violationsOf()`,** que espera o `<title>` e o fim das animações (`docs/web/reference/testes.md`, Acessibilidade).
- **Helpers novos no fim de `test/e2e/support.ts`,** num bloco da task (`breakdown.md`, Pontos de conflito).

## Ações ⚠️ previstas

1. **Refatoração sem mudança de comportamento na área da organização** (`spec.md`, Limites, "mudar o comportamento das páginas… de organizações além do que está em Premissas"): o `DangerCard` muda para `src/components/layout/danger-card.tsx`, e os três cartões da Zona de perigo de organizações trocam o import. O HTML não muda, e os e2e de organizações passam sem alteração. Se algum precisar mudar, a task para e pergunta.
2. **O login ganha um aviso** (`spec.md`, Limites, páginas de autenticação): "Sua conta foi excluída", previsto nas Premissas (Excluir a conta (web)) e no `task.md`. Nada mais muda na página.
