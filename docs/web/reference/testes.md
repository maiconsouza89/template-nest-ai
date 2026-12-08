# Testes do web

Referência das duas camadas de teste do web, da API falsa que as duas usam, do teste de acessibilidade e do que cada ferramenta não cobre. Os nomes dos arquivos seguem os da API.

| Camada | Arquivos | Ferramenta | Comando da raiz | Precisa de |
|---|---|---|---|---|
| Unidade | `src/**/*.spec.ts` e `src/**/*.spec.tsx`, ao lado do código | Vitest e Testing Library | `pnpm test` | nada |
| e2e | `test/e2e/*.e2e-spec.ts` | Playwright, no Chromium | `pnpm test:e2e` | o navegador do Playwright |

Nenhuma das duas usa Docker, banco ou a API de verdade. Ainda não há testes de jornada, que rodariam o build da API e do web juntos, com PostgreSQL e Mailpit em container.

## Unidade

O `apps/web/vitest.config.ts` tem dois projetos, separados pela extensão do arquivo:

| Projeto | Arquivos | Ambiente | Para quê |
|---|---|---|---|
| `node` | `src/**/*.spec.ts` | Node.js | Funções: `env.ts`, o cookie, o single-flight e as decisões da sessão, as mensagens dos erros da API e os arquivos de dados (`*.api.ts`), que chamam a API. |
| `jsdom` | `src/**/*.spec.tsx` | jsdom | Componentes síncronos, com o Testing Library. |

- `globals: true`, como na API: `describe`, `it`, `expect` e `vi` não são importados. É também o que faz o Testing Library desmontar os componentes entre os testes.
- O alias `@/` vem do `tsconfig.json`, por `resolve.tsconfigPaths`.
- **`server-only`:** o pacote lança erro quando importado fora do servidor do Next. O `vitest.config.ts` troca o import por `apps/web/test/server-only.ts`, um módulo vazio, para os testes de `env.ts` e das features poderem importar o código de servidor.
- **`problem()`:** `apps/web/test/problem.ts` monta um problema da API com o código dado, para os testes das mensagens dos erros, como `link-request-problems.spec.ts`.
- Um arquivo de dados é testado contra a API falsa, e não com um mock do cliente, em cada resposta que quem o usa distingue: a de sucesso, cada recusa e a API fora do ar. O `useFakeApi()`, de `apps/web/test/unit-api.ts`, chamado no topo do `describe`, sobe a API falsa numa porta livre para o arquivo, aponta a `API_URL` para ela e a zera antes de cada teste. Ele devolve:
  - `client(accessToken?)`, o cliente que o teste passa à função;
  - `setState(estado)`, com `offline` para a API fora do ar;
  - `signIn(email)`, o access token de uma conta do início;
  - `invite(email)`, o token de um convite novo;
  - `lastToken(kind, to)`, o token do último email de um tipo;
  - `drive(method, path, body?)`, para as outras rotas de `/__`.
- O que lê cookie ou headers (`getSession()`, `getRequestApi()`, as Server Actions) só roda dentro do Next: é coberto pelo e2e. Por isso a lógica fica em funções puras, testadas aqui: `unsealSession()`, `safeNext()`, `decideRouteAccess()`, `isAccessTokenDue()` e `createSingleFlight()`.

Outros comandos:

```bash
pnpm --filter web test:watch                      # em watch
pnpm --filter web test src/lib/env.spec.ts        # um arquivo
pnpm --filter web exec vitest run --project jsdom # um projeto
```

### O que o Vitest não cobre

O Vitest não renderiza Server Components assíncronos. Por isso a feature separa o componente em dois: o assíncrono, que chama a API (`health-status.tsx`), só é coberto pelo e2e, e o síncrono, que só recebe o resultado (`health-status-view.tsx`), tem teste de unidade.

## e2e

Os e2e rodam num navegador o servidor standalone do web, o mesmo que a imagem de produção roda, contra a API falsa.

Antes da primeira execução, instale o navegador, uma vez:

```bash
pnpm --filter web exec playwright install --only-shell chromium
```

No Linux, acrescente `--with-deps` para instalar também as bibliotecas do sistema, o que pede `sudo`.

O `apps/web/playwright.config.ts`:

| Opção | Valor | Por quê |
|---|---|---|
| `testDir`, `testMatch` | `test/e2e`, `**/*.e2e-spec.ts` | O padrão do Playwright só encontra `*.spec.*` e `*.test.*`. |
| `webServer` | Dois processos: `node test/fake-api.ts` na porta 4901 e, na 3901, `pnpm run prepare:standalone && node .next/standalone/apps/web/server.js`, com `API_URL` apontando para a API falsa e uma `SESSION_SECRET` só dos testes | O teste não depende da API de verdade nem de Docker, e exercita o artefato da imagem. |
| `reuseExistingServer` | Ligado fora do CI | Um servidor já de pé nessas portas é reaproveitado. |
| `use.baseURL` | `http://localhost:3901` | São dois servidores: o endereço do web fica explícito. |
| `projects` | Só Chromium | |
| `workers` | 1 | Os arquivos de teste dividem a API falsa e o estado dela. |

- **`prepare:standalone`:** o `next build` não põe o `.next/static` nem o `public` dentro da saída standalone. O script `apps/web/scripts/prepare-standalone.mjs` os copia para `.next/standalone/apps/web/`, os mesmos passos do `apps/web/Dockerfile`. Assim um erro nessa cópia aparece no e2e de todo pull request, e não só na tag. Com `output: 'standalone'`, o `next start` ainda funciona, mas avisa que não é o servidor certo.
- O `next build` não está no `webServer`: a task `test:e2e` do web depende da `build` no turbo. Ao rodar o Playwright direto (`pnpm --filter web test:e2e`), rode `pnpm build` antes.
- Os testes dividem a API falsa e rodam em série (`test.describe.configure({ mode: 'serial' })`). Cada teste define o estado de que precisa antes de abrir a página.
- `test/e2e/support.ts` tem o que os arquivos dividem: o que dirige a API falsa (`setApiState()`, `resetAuth()`, `setAccessTokenLifetime()`, `revokeFamilies()`, `refuseNextLogin()`, `readAuth()`, `requestsTo()` e `emailsTo()`, que filtra pelo destinatário e pelo tipo do email), o login (`signIn()`, `fillLogin()` e os campos do formulário), o cadastro (`signUp()`, `fillSignUp()` e `verificationLink()`, o link do último email de verificação), a redefinição de senha (`requestResetLink()`, que pede o link direto à API falsa, e `resetLink()`, o link do último email de redefinição), o convite (`invite()`, que convida o email dado, bia por padrão, e devolve a página do link, `invitationRegisterPath()`, o cadastro a partir desse link, `hasAccount()`, se uma conta entra com a senha dela, `cancelInvitations()`, `limitInvitationPreviews()`, `unverifyEmail()` e `membersOfAcme()`), os erros de um formulário (`formAlert()`, `fieldError()` e `fieldHref()`), `sessionCookie()`, `header()`, `main()`, `visibleText()` e `violationsOf()`, o que o axe encontra na página.
- **Seletores visíveis:** com Cache Components, a página anterior continua no DOM, escondida, depois de uma navegação no navegador. Um seletor de texto ou de rótulo pode casar com as duas: filtre por visibilidade, como o `visibleText()` e os campos de `support.ts`.
- **Campos sem `id` fixo:** os `id` dos campos vêm do `useId()`. Um teste acha o erro de um campo com `fieldError(page, 'Email')` e o destino de um link do alerta com `fieldHref()`.
- **Espere o fim de uma ação antes de navegar:** um `page.goto()` logo depois do clique em **Sair** cancela a resposta da ação, e o cookie fica como estava.
- **Cookie `Secure`:** o Chromium aceita o cookie da sessão em `http://localhost`. Por isso o `baseURL` usa `localhost`, e não `127.0.0.1`.
- **Sem JavaScript:** `test.use({ javaScriptEnabled: false })` cobre os formulários como o servidor os entrega.
- **Vencimento:** um teste que espera o access token vencer encurta a vida dele na API falsa, com `setAccessTokenLifetime(2)`, e volta aos 900 s antes da renovação, para o token novo não vencer no meio do teste. É o `signInAndExpire()` de `test/e2e/session.e2e-spec.ts`.
- **Trocas contadas:** `requestsTo('/api/v1/auth/refresh')` devolve as trocas de refresh token que a API falsa recebeu.
- **Sem JavaScript, o que chega por streaming fica escondido:** o cabeçalho com o email não aparece. Um teste sem JavaScript confere a URL e o que a API recebeu.

### Acessibilidade

O `@axe-core/playwright` roda em cada página de formulário, sem erro, com erros de campo e com erro do formulário, e o teste falha com qualquer violação:

```ts
const { violations } = await new AxeBuilder({ page }).analyze();
expect(violations).toEqual([]);
```

## API falsa

`apps/web/test/fake-api.ts` é um servidor `node:http` que responde as rotas que o web chama, com os corpos da API, tipados pelo `schema.d.ts`.

| Rota | O que responde |
|---|---|
| `GET /health`, `GET /ready` | As verificações de vida e de prontidão. |
| `POST /api/v1/auth/register` | 201 com a conta nova, de email não verificado, e um email de verificação registrado. Com `invitationToken`, a conta nasce verificada e membro da Acme, sem email, e o convite é gasto; 422 `invalid_invitation_token` e 403 `invitation_email_mismatch` como no aceite. 400 `validation_error` com os campos fora das regras da API, 409 `email_already_registered`, que deixa o convite pendente. |
| `POST /api/v1/auth/login` | Um par de tokens novo, de uma família nova, ou o 401 `invalid_credentials`. |
| `POST /api/v1/auth/refresh` | Um par novo da mesma família, e o refresh token enviado fica gasto. 401 `invalid_refresh_token` para um token desconhecido, gasto ou de uma família revogada. Um token gasto que volta revoga a família. |
| `POST /api/v1/auth/logout` | 204, e a família do refresh token fica revogada. 401 sem um access token válido. |
| `POST /api/v1/auth/email/verify` | 200, e o email da conta do token fica verificado. 422 `invalid_email_verification_token` para um token desconhecido, usado ou trocado por um mais novo. |
| `POST /api/v1/auth/email/verification` | 202 e um email novo, que invalida os anteriores. 429 `too_many_requests` depois de 3 pedidos da mesma conta. 401 sem um access token válido. |
| `POST /api/v1/auth/password/forgot` | 202, e um email de redefinição registrado quando o email tem conta. 400 `validation_error` sem email, 429 `too_many_requests` depois de 5 pedidos. |
| `POST /api/v1/auth/password/reset` | 200: troca a senha, marca o email como verificado, invalida os outros links da conta, revoga as famílias dela e registra o aviso de senha alterada. 400 `validation_error` sem token ou com a senha fora das regras, sem gastar o token; 422 `invalid_password_reset_token` para um token desconhecido ou usado. |
| `GET /api/v1/users/me` | A conta do access token, ou 401 quando ele é desconhecido ou venceu. |
| `POST /api/v1/organizations/invitations/preview` | 200 com a organização, o email, o papel e o vencimento do convite do token, sem gastá-lo, ou 422 `invalid_invitation_token`. 429 `too_many_requests` depois de `POST /__invitations/limit`. |
| `POST /api/v1/organizations/invitations/accept` | 200 com a organização: o convite é gasto, a conta vira membro, se ainda não era, e o email dela fica verificado. 403 `invitation_email_mismatch` para outra conta, sem gastar o convite; 422 `invalid_invitation_token`; 401 sem um access token válido. |
| `GET /api/v1/organizations` | A página com as organizações da conta: a Acme, se ela é membro, ou nenhuma. 401 sem um access token válido. |
| `GET /api/v1/organizations/:organizationId` | A organização, com o papel da conta, ou 404 `organization_not_found` quando ela não é membro. 401 sem um access token válido. |

A autenticação tem estado: contas são criadas, os tokens são emitidos, trocados, vencem e são revogados, e emails são enviados. As contas que existem desde o começo são as dos cenários das specs, em `FAKE_ACCOUNTS`: `ana@example.com` e `bia@example.com`, com o email verificado. A organização também: `FAKE_ORGANIZATION`, a Acme, de que `ana@example.com` é dona; os convites são dela.

Os testes a dirigem pelas rotas sob `/__`:

| Rota | Efeito |
|---|---|
| `POST /__state` com `{ "state" }` | O que a API inteira responde: `ok`; `database-down`, em que `/ready` responde o problema 503; `offline`, em que o socket fecha sem resposta, como com a API fora do ar. |
| `POST /__auth` com `{ "expiresIn" }` | Os segundos que um access token dura, dali em diante. O padrão é 900. |
| `POST /__auth` com `{ "refuseNextLogin": true }` | O próximo login responde 429 `too_many_requests`. |
| `POST /__auth/revoke` | Revoga todas as famílias, como uma redefinição de senha. Os access tokens já emitidos continuam valendo até vencer. |
| `POST /__auth/unverify` com `{ "email" }` | O email da conta deixa de estar verificado. |
| `POST /__invitations` com `{ "email" }` | A Acme convida o email como `member`, no lugar do convite que ele já tinha. Registra o email do convite e responde `{ token }`. |
| `POST /__invitations/cancel` | Cancela todos os convites. |
| `POST /__invitations/limit` | O preview responde 429 `too_many_requests`, até o próximo `DELETE /__auth`. |
| `GET /__auth` | As famílias (`email`, `revoked`), os emails enviados (`kind`, que é `email-verification`, `password-reset`, `password-changed` ou `invitation`; `to`; e `token`, salvo no aviso de senha alterada), os membros da Acme (`email`, `role`) e as requisições recebidas (`method`, `path`, `headers`). |
| `DELETE /__auth` | Esquece tokens, famílias, emails, convites, requisições, as contas criadas e os membros que entraram, e volta o `expiresIn` ao padrão. |

- **Num teste de unidade:** `startFakeApi()` sobe o servidor numa porta livre e devolve `url`, `setState(estado)` e `close()`. O `useFakeApi()`, de `test/unit-api.ts`, faz isso por um arquivo de specs.
- **Como processo** (`node test/fake-api.ts`): escuta na porta de `PORT` e, se `HOST` estiver definida, nesse endereço; o padrão é `127.0.0.1`.
- **Num e2e:** o Playwright sobe o arquivo como processo, e o teste usa as funções de `test/e2e/support.ts`, no endereço de `FAKE_API_URL`.
- Uma rota nova da API que o web passa a chamar ganha a sua resposta aqui, com o tipo do schema. O contrato em si não é testado contra a API falsa: quem o garante são os tipos gerados e o check do documento no CI.
- O arquivo só importa tipos do `schema.d.ts`: o teste de fumaça o roda sozinho num container, sem o resto do repositório.

## Imagem

O teste de fumaça da imagem de produção, `apps/web/test/image/smoke.sh`, usa a mesma API falsa, num container. Veja [Entrega](../../reference/entrega.md#teste-de-fumaça-do-web).

## No CI

A camada `e2e` do job `Test` instala o Chromium do Playwright antes de rodar `pnpm turbo run test:e2e`, que cobre os e2e dos dois apps. Veja [Entrega](../../reference/entrega.md#jobs).
