# Plano de 09-web-seguranca

## Desenho

A `08-web-perfil` deixou a área pronta: `src/app/(app)/account/security/page.tsx` já rende `<AccountTab tab="security" …/>` sem conteúdo, e o `AccountTab` (`src/features/account/account-tab.tsx`) já cuida do login, do aviso de `?notice=` e do "Para gerenciar a conta, ligue o JavaScript do navegador." (`AccountNoScript`). Esta task preenche a aba e faz o web repassar o user agent. Leia antes o fluxo `src/features/account/profile/` (o molde do formulário com Server Action), `src/features/auth/password-reset/` (o molde de senha com confirmação) e `src/features/organizations/invite/cancel-invitation-dialog.tsx` com a ação dele (o molde do diálogo de alerta). Os caminhos abaixo são relativos a `apps/web/`.

**Antes de escrever uma tela, leia o quadro dela pelo MCP do Figma** (arquivo `andaime-ai`; node ids em `.mass-spec/005-conta-redesign/tasks/01-design/report.md`):

| O quê | Quadro | Node id |
|---|---|---|
| Formulário e lista | `account-security / default / 1440` | `405:11323` |
| Aviso "Senha alterada" | `account-security / changed / 1440` | `406:12367` |
| Senha atual errada | `account-security / wrong-password / 1440` | `406:12480` |
| Confirmação diferente | `account-security / mismatch / 1440` | `406:12622` |
| Só esta sessão | `account-security / only-this / 1440` | `406:12764` |
| Diálogo Encerrar | `account-security / end-session / 1440` | `406:12899` |
| Diálogo Encerrar as outras | `account-security / end-others / 1440` | `406:12992` |
| Sem JavaScript | `account-security / no-javascript / 1440` | `406:13073` |
| Celular | `account-security / default / 390` | `406:17359` |

Os tamanhos, os espaços e a ordem dos blocos saem do quadro. No celular, as sessões são itens empilhados, sem tabela, com **Encerrar** embaixo.

**Textos.** Os que têm fonte: os rótulos, o botão e as mensagens do `spec.md` (Trocar a senha; Sessões ativas), os três avisos do `contract.md` e as mensagens de senha que o web já usa (`src/features/auth/account-fields.ts`: "Use pelo menos 12 caracteres", "Use de 12 a 128 caracteres"). Os da tabela abaixo não têm fonte no `spec.md` nem em `docs/web/reference/paginas-de-conta.md`; foram levados ao usuário no gate desta onda, e a resposta está no `questions.md` da task. **Use o texto aprovado ali. Um texto que o quadro traga e não esteja nem nas fontes nem nessa tabela, ou que divirja de uma delas, não se escolhe: registre a pergunta (`question add --blocking`) antes de escrevê-lo no código,** dizendo o texto do quadro e o do documento.

| Onde | Texto proposto | De onde vem |
|---|---|---|
| Título do bloco da senha | "Senha" | quadro (criado pelo design) |
| Título do bloco das sessões | "Sessões ativas" | quadro (criado pelo design) |
| Linha da sessão | "Último acesso há 5 minutos · Iniciada em 15/12/2026" | quadro (criado pelo design) |
| Último acesso há menos de um minuto | "Último acesso agora" | este plano; nenhum quadro |
| Título do alerta do formulário inválido | "Corrija os campos para alterar a senha" | o quadro traz "Corrija o campo para alterar a senha", no singular; o formulário tem três campos (no cadastro, a Q-06-002 ficou com o plural) |
| Título do alerta de erro do formulário | "Não foi possível alterar a senha" | este plano, no molde de "Não foi possível salvar o perfil" (Q-08-001) |
| Campos vazios | "Informe a senha atual", "Crie uma senha nova", "Confirme a senha nova" | o primeiro é deste plano; os outros dois são os da redefinição (`password-reset-form-state.ts`) |
| Descrição do diálogo Encerrar | a do quadro `406:12899` | quadro (criado pelo design) |
| Descrição do diálogo Encerrar as outras | a do quadro `406:12992` | quadro (criado pelo design) |
| Botões dos diálogos | "Voltar" e "Encerrar sessão" / "Encerrar as outras" | "Voltar" é o dos diálogos de organização; o de confirmar, o do quadro |
| Erro dentro do diálogo | "Não foi possível encerrar a sessão", "Não foi possível encerrar as outras sessões" | este plano, no molde de "Não foi possível cancelar o convite" |
| Lista que a API não devolveu | "Não foi possível carregar as sessões." | este plano, no molde de "Não foi possível carregar os membros." |

**O user agent repassado** (`contract.md`, O user agent repassado)
- `src/lib/api/request-api.ts`: `getRequestApi()` passa a mandar também o `User-Agent` que o web recebeu, lido do mesmo `headers()`, quando existe. Corte em 512 caracteres, o que a API guarda. O comentário do arquivo, que diz que nada mais da requisição vai, muda junto. Vale para toda chamada, sem mexer em quem chama.

**A regra da senha nova sai da feature `auth`** (`account` não pode importá-la)
- `src/lib/form/new-password.ts`: `NEW_PASSWORD_LIMITS` e `NEW_PASSWORD_MESSAGES`, movidos de `src/features/auth/account-fields.ts` sem mudar valor nem texto. `register-form-state.ts` e `password-reset-form-state.ts` passam a importar de lá. É o que a `08` fez com o nome (`src/lib/form/account-name.ts`).

**Fluxo `src/features/account/password/`**
- `change-password-form-state.ts`: os campos `currentPassword`, `newPassword` e `newPasswordConfirmation`, os rótulos ("Senha atual", "Nova senha", "Confirmar nova senha"), os limites e as mensagens. O estado nunca devolve valor: o formulário só tem senhas, como o da redefinição.
- `change-password.api.ts`: `changePassword(api, { currentPassword, newPassword })` chama `POST /api/v1/users/me/password` e devolve `ApiAnswer<IssuedSession>`, lendo a sessão nova do `Set-Cookie` com `sessionOfSetCookie()` (`src/lib/api/session-cookie.ts`), como `openSession()` faz em `src/lib/session/sign-in.ts`. Timeout de 10 s: a API é lenta onde confere senha.
- `actions.ts`: `changePasswordAction`. Só barra o que impede a chamada: campo vazio e confirmação diferente ("As senhas não conferem", no campo da confirmação). O resto é da API: o 422 `invalid_password` vira "Senha atual incorreta" em `currentPassword`; o 400 vai ao campo por `problemFieldErrors`; o 401 chama `endRefusedSession()`; o 429 e os demais viram erro do formulário por `problemMessage`. No sucesso, grava o cookie novo com `writeSession()` (`src/lib/session/session.ts`) e chama `redirectToAccount()` para `?notice=password-changed`. Um 204 sem a sessão no `Set-Cookie` não deve acontecer; se acontecer, a senha já mudou e a sessão antiga não vale mais: a ação vai para o login, com `next` na aba.
- `change-password-form.tsx`: Client Component com `useActionState` e `useFieldChecks`, no molde do `profile-form.tsx`. O botão **Alterar senha** nasce habilitado, para o formulário funcionar sem JavaScript. `autoComplete="current-password"` e `"new-password"`.

**Fluxo `src/features/account/sessions/`**
- `read-sessions.api.ts`, `end-session.api.ts`, `end-other-sessions.api.ts`: uma rota cada, devolvendo `ApiAnswer`.
- `session.ts`: funções puras, com teste. `sessionLabel({ browser, os })` devolve "`<navegador>` no `<sistema>`", ou "Dispositivo desconhecido" quando falta um dos dois. `lastActiveText(lastActiveAt, now)` devolve o último acesso relativo, com `Intl.RelativeTimeFormat('pt-BR')`: minutos até 59, horas até 23, dias depois, arredondando para baixo. `startedText(createdAt)` devolve `dd/mm/aaaa` no fuso de Brasília, como a data do Perfil.
- `account-sessions.tsx`: Server Component assíncrono. Chama `await connection()`, lê a lista com `getAuthenticatedApi()` fora de `<Suspense>` e fixa `now` uma vez, depois de ler. Rende o título, **Encerrar as outras** só quando há outra sessão, e a lista na ordem que a API manda. A sessão `current` leva o badge **Esta sessão** e nenhum botão. Se a API não devolve a lista, mostra o texto da tabela, sem derrubar a aba.
- `end-session.tsx` e `end-other-sessions.tsx`: Client Components, o botão e o diálogo de alerta de cada ação, com `useActionState`. O título de Encerrar usa o `sessionLabel` da linha: "Encerrar a sessão do Chrome no Windows?".
- `actions.ts`: `endSessionAction` (o `sessionId` vem num campo escondido) e `endOtherSessionsAction`. Sucesso: `redirectToAccount()` para `?notice=session-ended` ou `?notice=other-sessions-ended`. Um 404 `session_not_found` é uma sessão que já terminou: a aba volta com "Sessão encerrada", porque o que a pessoa queria já vale. O 401 chama `endRefusedSession()`. Qualquer outra recusa fica no diálogo, aberto.

**Raiz da feature**
- `account-dialog-error.tsx`: o estado que a ação de um diálogo devolve (`{ formError?: string }`) e o alerta que o mostra dentro dele. Fica na raiz porque a `10-web-zona-de-perigo` usa o mesmo. Não importe o `DialogError` de `organizations`.
- `account-notice.tsx`: `noticeOf()` ganha os três avisos do contrato.
- `src/lib/navigation.ts`: `PASSWORD_CHANGED_NOTICE`, `SESSION_ENDED_NOTICE`, `OTHER_SESSIONS_ENDED_NOTICE` e os caminhos, no grupo da conta, ao lado do `PROFILE_SAVED_*`.

**A página**
- `src/app/(app)/account/security/page.tsx` compõe os dois fluxos como `children` do `AccountTab`: `<ChangePasswordForm />` e, abaixo, `<AccountSessions />`. O `AccountTab` não muda.

**API falsa e helpers** (`test/fake-api.ts`, num bloco `(09-web-seguranca)` com a linha no comentário do topo)
- O login guarda, na sessão que abre, o `User-Agent` que recebeu. Um controle novo, `GET /__sessions`, lista `{ email, userAgent }` de cada sessão. O `GET /__auth` não muda: os e2e de hoje afirmam a forma dele.
- `test/e2e/support.ts`, no fim, num bloco da task: `openOtherSession(email, { browser, os, lastActiveAt })` sobre o `POST /__sessions` que a `04` deixou, e `readSessions()` sobre o controle novo.

## Passos

1. **Ler os nove quadros pelo MCP do Figma** e anotar a ordem dos blocos, as descrições dos dois diálogos, o texto do botão de confirmar e a forma da linha da sessão a 1440px e a 390px. Confira cada texto contra as fontes e a tabela do Desenho; o que sobrar vira pergunta bloqueante **antes** de qualquer código.
2. **Aceitação, um teste por cenário, com o ID e `(005-conta-redesign)` no nome,** em `test/e2e/account-security.e2e-spec.ts`. Escreva os seis antes de qualquer arquivo de `src/` e rode cada um para vê-lo falhar pelo motivo certo.
   - `CA-31 (005-conta-redesign)`: Ana preenche os três campos e clica em **Alterar senha**; o alerta "Senha alterada"; o cookie de sessão mudou de valor (`sessionCookie()`); recarregar a aba não leva ao login; sair e entrar com a senha nova funciona. Falha porque não há o campo "Senha atual".
   - `CA-32 (005-conta-redesign)`: com a senha atual errada, o campo "Senha atual" mostra "Senha atual incorreta", e não há alerta de sucesso. Falha pelo mesmo motivo.
   - `CA-33 (005-conta-redesign)`: outra sessão de Ana por `openOtherSession`, Chrome no Windows, com `lastActiveAt` de 5 minutos atrás; a primeira linha tem "Esta sessão" e nenhum botão; a segunda mostra "Chrome no Windows", "há 5 minutos" e **Encerrar**. Falha porque não há lista.
   - `CA-34 (005-conta-redesign)`: **Encerrar** na linha "Chrome no Windows"; o diálogo "Encerrar a sessão do Chrome no Windows?"; confirmar; o alerta "Sessão encerrada"; só a linha "Esta sessão", sem **Encerrar as outras**.
   - `CA-35 (005-conta-redesign)`: com outras duas sessões, **Encerrar as outras**; o diálogo "Encerrar as outras sessões?"; confirmar; o alerta "Outras sessões encerradas"; só a linha "Esta sessão".
   - `CA-39 (005-conta-redesign)`: sem JavaScript (`javaScriptEnabled: false`, entrando como o `organization-detail.e2e-spec.ts` faz), com outra sessão aberta: o formulário, as duas linhas e "Para gerenciar a conta, ligue o JavaScript do navegador.".
3. **Registre no retorno o motivo da falha de cada um dos seis.** Só então siga: o passo 4 em diante não começa com um teste de aceitação que ainda não foi visto falhar.
4. **Os outros e2e do que a task entrega,** também antes da implementação:
   - a confirmação diferente mostra "As senhas não conferem" e não chama a API; a senha nova de 11 caracteres mostra a mensagem `tooShort`; os campos vazios mostram as mensagens de vazio;
   - sem JavaScript, trocar a senha funciona e mostra "Senha alterada";
   - uma sessão sem navegador ou sem sistema aparece como "Dispositivo desconhecido", e o diálogo dela, "Encerrar a sessão do Dispositivo desconhecido?";
   - uma sessão que já terminou quando Ana confirma volta com "Sessão encerrada";
   - o navegador da sessão encerrada cai no login na requisição seguinte;
   - o user agent chega à API: depois de entrar, `readSessions()` traz, na sessão de Ana, o `User-Agent` do Playwright;
   - a 390px, as sessões empilham e nada transborda;
   - o axe sem violação na aba, com o formulário inválido e com cada diálogo aberto, **nos dois temas**. O cinza `text-muted-foreground` reprovou no contraste do tema escuro num seletor, na `07-web-pessoas`: confira o texto do último acesso.
5. **Unitários:** `session.spec.ts` (o rótulo com e sem navegador ou sistema; o último acesso em 0 s, 59 s, 5 min, 59 min, 1 h, 23 h, 1 dia e 6 dias; a data); `change-password.api.spec.ts`, `read-sessions.api.spec.ts`, `end-session.api.spec.ts` e `end-other-sessions.api.spec.ts` contra a API falsa (`useFakeApi()`), em cada resposta que a ação distingue; `actions.spec.ts` dos dois fluxos (o cookie novo é gravado; o 422 vai ao campo; o 404 vira o aviso); `account-notice.spec.tsx` com os três avisos; um teste de `getRequestApi()` com `headers()` simulado, com e sem `User-Agent`, e com um de mais de 512 caracteres.
6. **Implementação, na ordem:** `request-api.ts`; `lib/form/new-password.ts`, com os dois imports de `auth` trocados; `navigation.ts` e `account-notice.tsx`; `account-dialog-error.tsx`; o fluxo `password/`; o fluxo `sessions/`; a página; a API falsa e os helpers.
7. **Os e2e que já existiam.** Rode todos. Nenhum muda de asserção: o cadastro e a redefinição de senha só trocam um import; `account-profile.e2e-spec.ts` afirma hoje o cabeçalho, as abas e o aviso sem JavaScript em `/account/security`, e continua passando com o conteúdo novo. Se algum precisar mudar, a task para e pergunta.
8. **O caso mais largo** (`.mass-spec/context.md`, Lições): "Dispositivo desconhecido", "Safari no iPhone" e "há 59 minutos" numa linha, a 1440px e a 390px, sem cortar nem empurrar o botão. Um e2e afirma isso.
9. **Checks e passos de qualidade** (`.mass-spec/context.md`, Checks e Passos de qualidade).
   - As portas da task são `E2E_WEB_PORT=3929` e `E2E_FAKE_API_PORT=4929` (`breakdown.md`, Recursos isolados). Rode os e2e com `pnpm test:e2e --env-mode=loose`: três verificadores das ondas anteriores precisaram disso para as portas chegarem ao Playwright.
   - Antes dos e2e, apague `apps/web/.next` e force o build (`pnpm exec turbo run build --force`).
   - Grave o código de saída de cada check à parte, numa subpasta própria do scratchpad (`09-web-seguranca/`): as tasks dividem a pasta.

## Convenções

- **O cookie de sessão só se grava numa Server Action ou num Route Handler,** nunca ao renderizar (`apps/web/node_modules/next/dist/docs/app/api-reference/functions/cookies.md`): o cookie novo da troca de senha é gravado na ação, antes do `redirect()`.
- **O web só guarda um token que `sessionOfSetCookie()` aceitou** (`src/lib/api/session-cookie.ts`; `docs/web/reference/sessao.md`): a ação não lê o `Set-Cookie` por conta própria.
- **Só o `User-Agent` entra ao lado do `X-Forwarded-For`.** Nenhum outro cabeçalho do navegador vai à API: um `Origin` faria a API recusar as escritas (`src/lib/api/request-api.ts`, o comentário; `docs/web/reference/cliente-da-api.md`).
- **O que o servidor lê do relógio vem depois de `await connection()`** (`apps/web/AGENTS.md`, Regras do app; `apps/web/node_modules/next/dist/docs/app/api-reference/functions/connection.md`): o `now` do último acesso é fixado no `AccountSessions`, uma vez por leitura, e passado às funções puras.
- **Rota bloqueante:** a lista é lida fora de `<Suspense>`, para aparecer sem JavaScript; o redirecionamento para o login continua saindo de dentro de `<Suspense>`, no `AccountTab`, que esta task não muda (`docs/web/reference/arquitetura.md`, Rota bloqueante; `src/features/account/account-tab.tsx`).
- **Um fluxo não importa outro, e a raiz da feature não importa de um fluxo:** `password/` e `sessions/` só dividem o que está na raiz de `account`, e a página compõe os dois (`apps/web/.dependency-cruiser.cjs`, `flow-not-to-flow` e `feature-root-not-to-flow`).
- **`src/lib/` não importa componente nem feature** (`apps/web/.dependency-cruiser.cjs`, `lib-not-to-upper-layers`): `new-password.ts` só depende de `src/lib/form/`.
- **O ID da sessão é opaco para o web:** ele o devolve à API como recebeu, e a API é quem diz se é válido (`tasks/04-api-sessoes/contract.md`; Q-04-003).
- **Nada do IP, do user agent bruto ou do token aparece na tela** (`spec.md`, Limites): a linha só usa `browser`, `os`, `createdAt`, `lastActiveAt` e `current`.
- **Helpers novos no fim de `test/e2e/support.ts`,** num bloco da task, e o controle da API falsa com o id da task no comentário (`breakdown.md`, Pontos de conflito).

## Ações ⚠️ previstas

1. **Refatoração sem mudança de comportamento nas páginas de autenticação** (`spec.md`, Limites, "mudar o comportamento das páginas de autenticação… além do que está em Premissas"): `register-form-state.ts` e `password-reset-form-state.ts` passam a importar a regra da senha nova de `src/lib/form/new-password.ts`. Os textos e os limites não mudam, e os e2e de cadastro e de redefinição passam sem alteração.
2. **O web manda um cabeçalho a mais em toda chamada à API,** o `User-Agent` do navegador (`breakdown.md`, Decisões transversais; `contract.md`). Nenhuma rota muda de forma.
