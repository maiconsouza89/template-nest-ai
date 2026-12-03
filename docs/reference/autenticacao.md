# Autenticação

Referência do cadastro, do login, do access token, do refresh token, do logout e de como as rotas são protegidas. A confirmação do email da conta está em [Verificação de email](verificacao-de-email.md), e a troca de uma senha esquecida, em [Redefinição de senha](redefinicao-de-senha.md). A autenticação usa o pacote `@nestjs/authentication`; o porquê está no [ADR 0009](../adr/0009-autenticar-com-os-pacotes-do-nest-jwt-bearer-e-refresh-rotativo-no-banco.md).

## Rotas

Ficam sob `/api/v1`. As três primeiras são públicas; o logout exige o access token.

| Rota | Body | Resposta | Erros |
|---|---|---|---|
| `POST /auth/register` | `{ email, password }` | 201 com a conta, no mesmo formato de [`GET /users/me`](usuarios.md#rotas): `{ id, email, emailVerified, role, createdAt, updatedAt }` | 400 `validation_error`, 409 `email_already_registered`, 429 `too_many_requests` |
| `POST /auth/login` | `{ email, password }` | 200 com `{ accessToken, expiresIn, refreshToken }` | 400 `validation_error`, 401 `invalid_credentials`, 429 `too_many_requests` |
| `POST /auth/refresh` | `{ refreshToken }` | 200 com `{ accessToken, expiresIn, refreshToken }` | 400 `validation_error`, 401 `invalid_refresh_token` |
| `POST /auth/logout` | `{ refreshToken }` | 204, sem corpo | 400 `validation_error`, 401 `missing_credentials` ou `unauthorized` |

### Cadastro

- `email`: um endereço válido, de até 254 caracteres. É gravado sem espaços nas pontas e em minúsculas; veja [Usuários](usuarios.md#email).
- `password`: de 12 a 128 caracteres, contados como o JavaScript conta (`String.length`): um emoji conta dois. Não há regra de mistura de letras, números e símbolos.
- O `PasswordHasher` recusa uma senha que passa de 4096 bytes depois da normalização NFKC, o que só acontece com caracteres que a normalização expande. O schema não confere isso: o cadastro responde 500, e a redefinição, 422 `invalid_password_reset_token`.
- Qualquer outro campo do body é ignorado: a conta nasce com `role: 'user'` e `emailVerified: false`.
- O banco guarda só o hash da senha, feito com scrypt pelo `PasswordHasher` do pacote.
- Depois de criar a conta, o cadastro envia o email de verificação e só então responde. Uma falha no envio não desfaz o cadastro. Veja [Verificação de email](verificacao-de-email.md#email-no-cadastro).

### Login

- As regras de senha do cadastro não valem aqui: uma senha fora delas recebe o mesmo 401 de uma senha errada, e não um 400.
- O `email` segue o formato do cadastro (`z.email()`, até 254 caracteres), depois de tirados os espaços das pontas: um texto que não é endereço, ou que traz o caractere NUL, responde 400 `validation_error`. Ao atualizar o Zod, confira se o formato de email mudou: um formato mais restrito recusaria no login contas cadastradas antes.
- Email inexistente e senha errada recebem a mesma resposta, 401 `invalid_credentials`, no mesmo tempo: sem conta, a senha é conferida contra um hash fictício.
- `expiresIn` é a validade do access token em segundos.
- Cada login começa uma família de refresh tokens. Dois logins da mesma conta, em dois aparelhos, são duas famílias independentes.
- O login não refaz o hash. Uma mudança no custo do `PasswordHasher` vale só para senhas novas ou redefinidas; as contas antigas seguem com o hash que têm.

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "ana@example.com", "password": "correct horse battery" }
```

```http
HTTP/1.1 200 OK

{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": 900,
  "refreshToken": "kJ8mQ2..."
}
```

### Refresh

Troca um refresh token por um par novo: outro access token e outro refresh token. O refresh token enviado fica gasto.

- O cliente guarda o refresh token novo e descarta o anterior.
- Token desconhecido, vencido, revogado ou já gasto recebe a mesma resposta, 401 `invalid_refresh_token`. O cliente faz login de novo.
- Um token gasto que volta revoga a família inteira; veja [Refresh token](#refresh-token).
- `refreshToken` tem de 1 a 512 caracteres; fora disso, 400.

### Logout

Revoga a família do refresh token enviado: aquele login deixa de poder renovar o access token. Os outros logins da conta continuam valendo.

- A rota é fechada: exige um access token válido. Com o access token vencido, o cliente troca o refresh token primeiro e sai com o par novo.
- Responde 204 também para um token desconhecido ou já revogado, para não revelar quais tokens existem.
- Vale para qualquer token da família, inclusive um já gasto.
- O access token já emitido continua valendo até vencer.

## Access token

- JWT assinado com HS256 e o segredo de `JWT_SECRET`, que precisa ter 32 bytes ou mais; com um menor a aplicação não sobe. Gere um por ambiente com `openssl rand -base64 32`.
- Vale 15 minutos: uma constante de `src/config/auth.config.ts`.
- Só identifica o usuário, na claim `sub`. Não carrega papel nem email.
- Não pode ser revogado antes de vencer, nem pelo logout. Trocar `JWT_SECRET` invalida todos os access tokens já emitidos.
- Quando vence, o cliente pede outro em `POST /auth/refresh`.

O cliente o envia em toda requisição a uma rota fechada:

```http
GET /api/v1/tasks
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

## Refresh token

- Texto opaco, sem significado para o cliente. O banco guarda só o SHA-256 dele.
- De uso único: cada troca em `POST /auth/refresh` gasta o token e emite o sucessor, na mesma família.
- Vale 30 dias, contados da emissão: outra constante do mesmo arquivo. Cada troca recomeça a contagem.
- Uma família dura no máximo 90 dias a partir do login, por mais que seja renovada. Depois disso o usuário faz login de novo. O limite é a constante `REFRESH_TOKEN_FAMILY_TTL`, também em `src/config/auth.config.ts`.
- **Reuso revoga a família.** Um token gasto que volta significa que duas partes o têm: a aplicação revoga a família inteira, inclusive o token mais novo, e as duas fazem login de novo. O `AuthService` registra um aviso no log. Duas trocas simultâneas do mesmo token contam como reuso: uma recebe o par novo, que já nasce revogado.
- As validades não são variáveis de ambiente: mudar uma delas é editar a constante.
- Trocar `JWT_SECRET` não invalida os refresh tokens.
- A [redefinição de senha](redefinicao-de-senha.md#o-que-a-redefinição-faz) revoga todas as famílias da conta.

O cliente deve fazer uma troca por vez e esperar a resposta: repetir a requisição com o mesmo token (um retry depois de um timeout, duas abas) revoga a família.

### Armazenamento

O `DrizzleRefreshTokenStore`, de `src/auth/refresh-token.store.ts`, guarda os refresh tokens no PostgreSQL e se registra no pacote com `AuthenticationStorage.registerSource({ refreshTokens: this })`. Só o `TokenService` do pacote o chama.

| Tabela | Conteúdo |
|---|---|
| `refresh_tokens` | Um token por linha, gasto ou não: o hash, a família, o usuário, as datas e, quando gasto, `used_at`. |
| `revoked_refresh_token_families` | As famílias revogadas. Uma tabela à parte, para que um token gravado depois da revogação também esteja revogado. |

- `user_id` não tem chave estrangeira para `users`. Os tokens de uma conta apagada ficam até a família vencer e não autenticam ninguém: o access token de uma conta que não existe é recusado.
- O store não apaga nada ao gravar: os tokens de famílias vencidas e as revogações vencidas saem pelo [job de limpeza](#job-de-limpeza).
- Com `NODE_ENV=production`, a aplicação não sobe se os refresh tokens fossem ficar em memória, isto é, sem o store registrado.

A variável `JWT_SECRET` está em [Configuração](configuracao.md).

### Job de limpeza

O `ExpiredTokensJob`, de `src/auth/expired-tokens.job.ts`, apaga a cada hora cheia o que venceu. É um `@Cron(CronExpression.EVERY_HOUR)` do `@nestjs/schedule`, registrado com `ScheduleModule.forRoot()` no `AppModule`. O job só chama o `deleteExpired(now)` de cada store, com o relógio do processo; as queries ficam nos stores.

| Tabela | O que sai |
|---|---|
| `refresh_tokens` | Os tokens de famílias que passaram do vencimento absoluto (`family_expires_at`). |
| `revoked_refresh_token_families` | As revogações de famílias vencidas. |
| `email_tokens` | Os [tokens de email](verificacao-de-email.md#armazenamento) vencidos, das duas finalidades. |

- Com várias instâncias, todas rodam o job na mesma hora. Não há lock: os `DELETE` são idempotentes, e a instância que chega depois apaga zero linhas.
- Uma falha vai para o log pelo próprio `@nestjs/schedule` (contexto `Scheduler`), e a hora seguinte tenta de novo.
- O horário segue o fuso do servidor. Uma rodada em andamento quando a aplicação encerra não é esperada.

## Rotas fechadas por padrão

O `AuthenticationModule`, registrado no `AppModule`, instala um guard global. Toda rota exige um access token válido, inclusive as que vierem a ser criadas. Só atende sem token a rota marcada com `@Public()`, no método ou no controller.

Rotas públicas hoje: `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/email/verify`, `POST /auth/password/forgot`, `POST /auth/password/reset`, `GET /health` e `GET /ready`. `/docs` e `/docs-json` não passam pelo guard.

O guard roda antes da validação de entrada: um body inválido numa rota fechada, sem token, recebe 401, e não 400.

Um token válido não basta: a rota também declara quem pode chamá-la, com `@Can.Anyone()` ou `@Can()`, ou responde 403. Veja [Autorização](autorizacao.md).

## Usuário autenticado

A cada requisição, o `JwtAuthProvider` confere o token e carrega a conta do banco pelo `sub`. Por isso uma mudança de papel vale na requisição seguinte, e o token de uma conta apagada deixa de funcionar.

O usuário autenticado é do tipo `UserAccount`, exportado por `src/users/users.service.ts`: a linha da tabela sem o hash da senha.

| Onde | Como ler |
|---|---|
| Controller | `@CurrentUser() user: UserAccount`, ou `@CurrentUser('id') userId: string` para um campo. |
| Service | Injete `AuthenticationContext` e chame `requireUser()`. |

Numa rota pública, `@CurrentUser()` entrega `null`. A [linha de requisição](logs.md#linha-por-requisição) do log registra o `userId`.

## Respostas 401

Todas seguem o formato de [Erros](erros.md).

| Situação | `type` | `WWW-Authenticate` |
|---|---|---|
| Rota fechada, requisição sem token | `/problems/missing_credentials` | `Bearer realm="api"` |
| Token malformado, com assinatura errada, vencido, com um `sub` que não é ID de usuário ou de conta que não existe mais | `/problems/unauthorized` | `Bearer` com `error="invalid_token"`, o sinal para o cliente fazer login de novo |
| Login com email ou senha errados | `/problems/invalid_credentials` | ausente |
| Refresh com token desconhecido, vencido, revogado ou já gasto | `/problems/invalid_refresh_token` | ausente |

## Limite de requisições

`POST /auth/register` e `POST /auth/login` aceitam 10 requisições por minuto de cada endereço IP, cada rota com o seu contador; passado o limite, respondem 429 com `Retry-After`. Cada chamada custa um hash de senha, cerca de 0,3 s e 128 MiB numa das 4 threads da threadpool do libuv. O refresh e o logout só têm o limite padrão.

O limite é por endereço: não há bloqueio de conta por tentativas de senha. Veja [Limite de requisições](limite-de-requisicoes.md).

## Nos testes

- `createTestApp` troca o `PasswordHasher` por um de custo mínimo (`logN: 10`). Com o custo real, cada hash leva cerca de 0,3 s e 128 MiB.
- Para autenticar um usuário de teste sem passar pelo login: `signIn(app, email)`, de `test/create-test-app.ts`, cria a conta e devolve `{ accessToken, expiresIn, refreshToken }`, emitidos por `TokenService.issue`. O email fica verificado, salvo com `{ verified: false }`.
- O store roda a suíte de contrato do pacote, `authenticationStoreContract` de `@nestjs/authentication/testing`: em `src/auth/refresh-token.store.int-spec.ts`, com as corridas (`concurrent: true`).
- `src/auth/expired-tokens.job.int-spec.ts` grava linhas vencidas e válidas nas três tabelas, chama o método do job e confere que só as vencidas saíram.
- `test/auth.e2e-spec.ts` cobre as rotas de `/auth`, cada uma com o caminho feliz e o erro principal. Mantém um teste que entra pelo login real e chama uma rota fechada, e outro que sobe a aplicação com `NODE_ENV=production`, em que o pacote recusa guardar tokens em memória.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/app.module.ts` | Registra o `AuthenticationModule`, com o segredo e as validades do namespace `auth`, e o `ScheduleModule`. |
| `src/auth/auth.module.ts` | `AuthModule`: as rotas, o service, o provider, os stores e o job de limpeza. |
| `src/auth/auth.controller.ts` | As rotas `register`, `login`, `refresh` e `logout`, as de [verificação de email](verificacao-de-email.md#peças) e as de [redefinição de senha](redefinicao-de-senha.md#peças). |
| `src/auth/auth.service.ts` | `AuthService`: faz o hash no cadastro; confere a senha e emite os tokens no login; troca e revoga refresh tokens. |
| `src/auth/auth.schemas.ts` | Schemas Zod dos bodies. |
| `src/auth/refresh-token.store.ts` | `DrizzleRefreshTokenStore`: os refresh tokens no PostgreSQL. |
| `src/auth/refresh-tokens.table.ts` | Tabelas `refresh_tokens` e `revoked_refresh_token_families`. |
| `src/auth/expired-tokens.job.ts` | `ExpiredTokensJob`: o [job de limpeza](#job-de-limpeza). |
| `src/auth/jwt-auth.provider.ts` | `JwtAuthProvider`: autentica o `Authorization: Bearer` e carrega o usuário. Declara o tipo do usuário para o pacote. |
| `src/config/auth.config.ts` | Namespace `auth` e as constantes das validades. |
