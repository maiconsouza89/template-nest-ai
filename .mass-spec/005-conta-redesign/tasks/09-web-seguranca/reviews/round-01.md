# Rodada 01 de 09-web-seguranca

## Veredito

- CA-31: atendido
- CA-32: atendido
- CA-33: atendido
- CA-34: atendido
- CA-35: atendido
- CA-39: atendido

## Achados

Nenhum. Commit avaliado: `4acc97adb5cd18da6d110c3728a4b56ba9bd5a8d` (o `HEAD`, sem mudança de código durante a verificação).

**Os testes dos cenários** (`apps/web/test/e2e/account-security.e2e-spec.ts`) exercitam o Dado / Quando / Então de cada um, sem enfraquecer:
- CA-31 preenche os três campos, confere o aviso "Senha alterada", que o cookie de sessão mudou de valor, que recarregar a aba não leva ao login e que sair e entrar com a senha nova funciona.
- CA-32 confere "Senha atual incorreta" no campo "Senha atual" e a ausência do aviso de sucesso.
- CA-33 confere "Esta sessão" sem botão na primeira linha e "Chrome no Windows", "há 5 minutos" e **Encerrar** na segunda.
- CA-34 e CA-35 abrem os diálogos pelo título do cenário, confirmam e conferem o aviso e a lista final (com a ausência de **Encerrar as outras** no CA-34).
- CA-39 roda com `javaScriptEnabled: false` e confere o formulário, as duas linhas e o aviso "Para gerenciar a conta, ligue o JavaScript do navegador.".

Rodei cada um isolado (`evidence/CA-NN.md`, execução 1, saída 0) e na suíte inteira.

**Por fora do teste**, contra a pilha real (API NestJS em :4000 com PostgreSQL e Mailpit; web do build de produção, standalone, em :3000; script em `/tmp/claude-1000/s/933086915631/scratchpad/09-web-seguranca/verify-01/real/exercise.mjs`), cada cenário passou com saída 0 (`evidence/CA-NN.md`; a última execução de cada arquivo). O CA-33 entrou no web com o user agent do Firefox no Linux e a linha "Esta sessão" mostrou "Firefox no Linux": o web repassou o `User-Agent` à API real. No CA-34 e no CA-35, as sessões encerradas recebem 401 da API. Duas execuções intermediárias da pilha real saíram com 1 por causa do meu script, não do código:
- CA-31, execução 2: procurei o cookie pelo nome errado (o do web é `__Host-Http-session`).
- CA-39, execução 2: o limite de 10 logins por minuto por IP da API real respondeu 429 (um 429 no log da API). Espacei as execuções e as duas passaram.

**Contrato (item 4).**
- Os três avisos estão em `src/lib/navigation.ts` e em `account-notice.tsx`, com os textos do contrato; o `account-notice.spec.tsx` cobre os três.
- `getRequestApi()` manda `User-Agent` (cortado em 512) e `X-Forwarded-For`; ela é o único lugar que cria o cliente (`createApiClient(` só é chamado em `src/lib/api/request-api.ts`), e as duas coisas valem para toda chamada.
- `request-api.spec.ts` confere que nenhum outro cabeçalho vai (nem `Origin`, nem `Cookie` do navegador).
- As rotas consumidas são as do contrato da `04-api-sessoes` e da `03-api-senha`, pelos tipos do `schema.d.ts`.

**Limites (item 5).**
- Nenhum teste que já existia foi apagado, pulado ou afirma menos. Em `organization-detail.e2e-spec.ts`, só o helper `signInWithoutJavaScript` mudou para `support.ts`, sem mudar o corpo.
- As duas ações ⚠️ do diff são as previstas no plano: a troca do import da regra da senha nova em `register-form-state.ts` e `password-reset-form-state.ts` (textos e limites iguais), e o `User-Agent` a mais em toda chamada.
- Nenhuma dependência nova. Na tela, nada do IP, do user agent bruto nem do token: a linha só usa `browser`, `os`, `createdAt`, `lastActiveAt` e `current`.

**Convenções (item 6).** Respeitadas as do `context.md` (`apps/web`) e as do plano:
- O cookie novo é gravado na Server Action, antes do `redirect()`, e só depois de o `sessionOfSetCookie()` aceitar o token (por `issuedSessionOf`).
- Só o `User-Agent` entra ao lado do `X-Forwarded-For`.
- O `now` é fixado depois de `await connection()` e da leitura.
- A lista é lida fora de `<Suspense>`.
- Nenhum fluxo importa outro, e a raiz da feature não importa de um fluxo: o `lint:arch` passa.
- `new-password.ts` só depende de `src/lib/form/`.
- O ID da sessão fica opaco: a ação só barra o que mudaria a rota.
- Os helpers novos estão no fim de `support.ts`, num bloco da task, e o controle novo da API falsa tem o id da task no comentário.

**Checks (item 7)**, rodados por mim, com o código de saída gravado à parte em `/tmp/claude-1000/s/933086915631/scratchpad/09-web-seguranca/verify-01/`:

| Comando | Saída |
|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` | 0 (6 tasks, 0 do cache) |
| `pnpm exec prettier --check .` | 0 |
| `pnpm lint` | 0 |
| `rm -rf apps/web/.next && pnpm exec turbo run build --force` | 0 |
| `pnpm build` | 0 |
| `pnpm test` | 0 (web 925 testes, API 181) |
| `pnpm test:int` | 0 (101) |
| `E2E_WEB_PORT=3929 E2E_FAKE_API_PORT=4929 pnpm test:e2e --env-mode=loose` | 0 (API 272, web 403) |

## Observações de convenção

- **Botões dos diálogos diferentes do quadro.** Os quadros `406:12899` e `406:12992` trazem **Cancelar** e **Encerrar** / **Encerrar as outras**. O código usa **Voltar** e **Encerrar sessão** / **Encerrar as outras**, os textos da tabela do plano que o usuário aprovou na Q-09-001 ("valem todos"). Por isso não reprova. A tabela, porém, dizia que o botão de confirmar era "o do quadro", e o do quadro de Encerrar é "Encerrar", não "Encerrar sessão". Vale levar ao usuário na integração para alinhar o quadro ou o texto (e a `10-web-zona-de-perigo` deve seguir a mesma escolha). As descrições dos dois diálogos são iguais às dos quadros, conferidas na captura de cada um.
- **Mudanças fora dos arquivos que o plano listava, sem mudar comportamento:**
  - `src/lib/session/sign-in.ts` passou a usar o novo `issuedSessionOf()`, em `src/lib/api/session-cookie.ts`, dividido com a troca de senha.
  - `signInWithoutJavaScript` e `clickUntilVisible` passaram a ser exportados de `support.ts`.
  - `FAKE_API_SESSION_COOKIE` passou a ser exportado de `fake-api.ts`.

  Os e2e de login e de organização passam sem mudar de asserção.
- **`AccountSessions` trata o 401 da lista** indo a `/session/end`, dentro de `<Suspense>`. O plano só previa o texto de lista indisponível, mas o tratamento segue a regra "num 401, `endRefusedSession()`" do `apps/web/AGENTS.md`.
- **O limite da senha atual é 1024 no atributo**, como no login; o plano não fixava esse limite.
- **Na pilha real, o Chromium headless do Playwright aparece como "Dispositivo desconhecido".** O user agent dele diz `HeadlessChrome/`, que a regra `\bChrome\/` da API (`apps/api/src/account/user-agent.ts`) não reconhece. É comportamento da `04-api-sessoes`, não desta task; num navegador comum o nome aparece (conferido com Firefox no Linux).
