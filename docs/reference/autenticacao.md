# Autenticação

Referência do cadastro, do login, do access token e de como as rotas são protegidas. A autenticação usa o pacote `@nestjs/authentication`; o porquê está no [ADR 0009](../adr/0009-autenticar-com-os-pacotes-do-nest-jwt-bearer-e-refresh-rotativo-no-banco.md).

## Rotas

As duas são públicas e ficam sob `/api/v1`.

| Rota | Body | Resposta | Erros |
|---|---|---|---|
| `POST /auth/register` | `{ email, password }` | 201 com `{ id, email, emailVerified, createdAt }` | 400 `validation_error`, 409 `email_already_registered` |
| `POST /auth/login` | `{ email, password }` | 200 com `{ accessToken, expiresIn }` | 400 `validation_error`, 401 `invalid_credentials` |

### Cadastro

- `email`: um endereço válido, de até 254 caracteres. É gravado sem espaços nas pontas e em minúsculas; veja [Usuários](usuarios.md#email).
- `password`: de 12 a 128 caracteres, contados como caracteres (um emoji conta um). Não há regra de mistura de letras, números e símbolos. Uma senha que passa de 4096 bytes depois da normalização NFKC é recusada com 400.
- Qualquer outro campo do body é ignorado: a conta nasce com `role: 'user'` e `emailVerified: false`.
- O banco guarda só o hash da senha, feito com scrypt pelo `PasswordHasher` do pacote.

### Login

- As regras de senha do cadastro não valem aqui: uma senha fora delas recebe o mesmo 401 de uma senha errada, e não um 400.
- Email inexistente e senha errada recebem a mesma resposta, 401 `invalid_credentials`, no mesmo tempo: sem conta, a senha é conferida contra um hash fictício.
- `expiresIn` é a validade do access token em segundos.
- Quando o hash guardado foi feito com um custo diferente do atual, o login o refaz e grava o novo.

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "ana@example.com", "password": "correct horse battery" }
```

```http
HTTP/1.1 200 OK

{ "accessToken": "eyJhbGciOiJIUzI1NiIs...", "expiresIn": 900 }
```

## Access token

- JWT assinado com HS256 e o segredo de `JWT_SECRET`, que precisa ter 32 bytes ou mais; com um menor a aplicação não sobe. Gere um por ambiente com `openssl rand -base64 32`.
- Vale pelo tempo de `ACCESS_TOKEN_TTL`, 15 minutos por padrão.
- Só identifica o usuário, na claim `sub`. Não carrega papel nem email.
- Não pode ser revogado antes de vencer. Trocar `JWT_SECRET` invalida todos os tokens já emitidos.
- A aplicação não emite refresh token: quando o access token vence, o cliente faz login de novo.

O cliente o envia em toda requisição a uma rota fechada:

```http
GET /api/v1/tasks
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

As duas variáveis estão em [Configuração](configuracao.md).

## Rotas fechadas por padrão

O `AuthenticationModule`, registrado no `AppModule`, instala um guard global. Toda rota exige um access token válido, inclusive as que vierem a ser criadas. Só atende sem token a rota marcada com `@Public()`, no método ou no controller.

Rotas públicas hoje: `POST /auth/register`, `POST /auth/login`, `GET /health`, `GET /ready` e a rota de exemplo `GET /api/v1`. `/docs` e `/docs-json` não passam pelo guard.

O guard roda antes da validação de entrada: um body inválido numa rota fechada, sem token, recebe 401, e não 400.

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

## Limite de requisições

Cadastro e login ainda não têm limite de requisições nem bloqueio por tentativas. Cada chamada custa um hash de senha, cerca de 0,3 s e 128 MiB numa das 4 threads da threadpool do libuv, então poucas dezenas de chamadas simultâneas atrasam o login de todos. Não exponha a aplicação sem um limite na frente dessas duas rotas.

## Nos testes

- `createTestApp` troca o `PasswordHasher` por um de custo mínimo (`logN: 10`). Com o custo real, cada hash leva cerca de 0,3 s e 128 MiB.
- Para autenticar um usuário de teste sem passar pelo login: `app.get(TokenService).issue(user.id)` devolve um access token.
- `test/auth.e2e-spec.ts` mantém um teste que entra pelo login real e chama uma rota fechada.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/app.module.ts` | Registra o `AuthenticationModule`, com o segredo e a validade do namespace `auth`. |
| `src/auth/auth.module.ts` | `AuthModule`: as rotas, o service e o provider. |
| `src/auth/auth.controller.ts` | As rotas `register` e `login`. |
| `src/auth/auth.service.ts` | `AuthService`: faz o hash no cadastro; confere a senha e emite o token no login. |
| `src/auth/auth.schemas.ts` | Schemas Zod dos dois bodies. |
| `src/auth/auth.mapper.ts` | Resposta do cadastro. |
| `src/auth/jwt-auth.provider.ts` | `JwtAuthProvider`: autentica o `Authorization: Bearer` e carrega o usuário. Declara o tipo do usuário para o pacote. |
| `src/config/auth.config.ts` | Namespace `auth`. |
