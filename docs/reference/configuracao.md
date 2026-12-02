# Configuração

Referência das variáveis de ambiente, de como elas são validadas e de como o código lê a configuração.

## Variáveis de ambiente

| Variável | Tipo | Padrão | Descrição |
|---|---|---|---|
| `NODE_ENV` | `development`, `production` ou `test` | `development` | Ambiente em que a aplicação roda. |
| `PORT` | inteiro de 1 a 65535 | `3000` | Porta em que o servidor HTTP escuta. |
| `DATABASE_URL` | URL `postgres://` ou `postgresql://`, com host | obrigatória | Conexão com o PostgreSQL. Veja [Banco de dados](banco-de-dados.md). |
| `SMTP_URL` | URL `smtp://` ou `smtps://`, com host | obrigatória | Servidor SMTP. Veja [Email](email.md). |
| `MAIL_FROM` | texto | obrigatória | Remetente dos emails: `endereço` ou `Nome <endereço>`. |
| `JWT_SECRET` | texto de 32 bytes ou mais | obrigatória | Segredo que assina os access tokens. Veja [Autenticação](autenticacao.md#access-token). |
| `ACCESS_TOKEN_TTL` | número de 1 a 9999 e unidade (`s`, `m`, `h` ou `d`) | `15m` | Validade de um access token. |
| `REFRESH_TOKEN_TTL` | número de 1 a 9999 e unidade (`s`, `m`, `h` ou `d`) | `30d` | Validade de um refresh token: no máximo `90d`, a duração de uma família. Veja [Autenticação](autenticacao.md#refresh-token). |
| `EMAIL_VERIFICATION_URL` | URL `http://` ou `https://`, com host | obrigatória | Página do front end que o link de verificação de email abre. Veja [Verificação de email](verificacao-de-email.md#configuração). |
| `PASSWORD_RESET_URL` | URL `http://` ou `https://`, com host | obrigatória | Página do front end que o link de redefinição de senha abre. Veja [Redefinição de senha](redefinicao-de-senha.md#configuração). |
| `CORS_ORIGINS` | origens separadas por vírgula | vazia | Origens de onde um navegador pode chamar a API. Veja [Segurança HTTP](seguranca-http.md#cors). |
| `OPENAPI_ENABLED` | `true` ou `false` | `true` fora de produção, `false` com `NODE_ENV=production` | Serve a documentação em `/docs` e `/docs-json`. Veja [OpenAPI](openapi.md). |
| `TRUST_PROXY` | `true`, `false` ou proxies separados por vírgula | `false` | Proxies cujos headers `X-Forwarded-*` são aceitos. Veja [Segurança HTTP](seguranca-http.md#proxies-confiáveis). |
| `KEEP_ALIVE_TIMEOUT_MS` | inteiro a partir de 1 | `65000` | Milissegundos que uma conexão keep-alive ociosa fica aberta. Veja [Saúde e encerramento](saude.md#conexões-ociosas). |
| `SHUTDOWN_DELAY_MS` | inteiro a partir de 0 | `5000` com `NODE_ENV=production`, `0` nos outros ambientes | Milissegundos que a aplicação continua atendendo depois de `SIGTERM`. Veja [Saúde e encerramento](saude.md#encerramento). |

Uma variável sem padrão é obrigatória: sem ela a aplicação não sobe.

O arquivo `.env.example` lista todas as variáveis. Copie-o para `.env` no ambiente local; o `.env` não é versionado.

## Origem dos valores

O `ConfigModule` do `@nestjs/config` lê o arquivo `.env` da raiz do projeto e o junta ao ambiente do processo. Uma variável definida no ambiente do processo vence a do `.env`.

## Validação no boot

O ambiente é validado pelo schema Zod `envSchema`, em `src/config/env.schema.ts`, antes de qualquer módulo subir. Com uma variável inválida, ou uma obrigatória ausente, a aplicação não sobe: o processo termina com código 1 e uma linha por variável com erro.

```
Error: Config validation error:
NODE_ENV: Invalid option: expected one of "development"|"production"|"test"
PORT: Invalid input: expected number, received NaN
```

Variáveis que o schema não declara (`PATH`, `HOME` e outras) são ignoradas. Uma variável definida como string vazia (`PORT=`) conta como ausente e recebe o padrão.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/config/env.schema.ts` | `envSchema` (o schema do env), `validateEnv` (validação no boot) e `readEnv` (env tipado para os namespaces). |
| `src/config/app.config.ts` | Namespace `app`. |
| `src/config/auth.config.ts` | Namespace `auth`. |
| `src/config/database.config.ts` | Namespace `database`. |
| `src/config/http.config.ts` | Namespace `http` e o tipo `HttpConfig`. |
| `src/config/mail.config.ts` | Namespace `mail`. |
| `src/config/config.module.ts` | `AppConfigModule`: registra o `ConfigModule` como global, com a validação e os namespaces. |
| `.env.example` | Lista de todas as variáveis, com comentário. |

## Namespaces

Um namespace agrupa valores de configuração já convertidos, com nomes em camelCase. É criado com `registerAs` e injetado pela `KEY`.

| Namespace | Arquivo | Campo | Tipo | Variável |
|---|---|---|---|---|
| `app` | `src/config/app.config.ts` | `nodeEnv` | `'development' \| 'production' \| 'test'` | `NODE_ENV` |
| `app` | `src/config/app.config.ts` | `port` | `number` | `PORT` |
| `app` | `src/config/app.config.ts` | `shutdownDelayMs` | `number` | `SHUTDOWN_DELAY_MS` e `NODE_ENV` |
| `auth` | `src/config/auth.config.ts` | `jwtSecret` | `string` | `JWT_SECRET` |
| `auth` | `src/config/auth.config.ts` | `accessTokenTtl` | `Duration` (`'15m'`, `'1h'`) | `ACCESS_TOKEN_TTL` |
| `auth` | `src/config/auth.config.ts` | `refreshTokenTtl` | `Duration` (`'30d'`) | `REFRESH_TOKEN_TTL` |
| `auth` | `src/config/auth.config.ts` | `refreshTokenFamilyTtl` | `Duration` (`'90d'`) | nenhuma: é fixo |
| `auth` | `src/config/auth.config.ts` | `emailVerificationUrl` | `string` | `EMAIL_VERIFICATION_URL` |
| `auth` | `src/config/auth.config.ts` | `emailVerificationTtlHours` | `number` (`24`) | nenhuma: é fixo |
| `auth` | `src/config/auth.config.ts` | `passwordResetUrl` | `string` | `PASSWORD_RESET_URL` |
| `auth` | `src/config/auth.config.ts` | `passwordResetTtlHours` | `number` (`1`) | nenhuma: é fixo |
| `database` | `src/config/database.config.ts` | `url` | `string` | `DATABASE_URL` |
| `http` | `src/config/http.config.ts` | `corsOrigins` | `string[]` | `CORS_ORIGINS` |
| `http` | `src/config/http.config.ts` | `openapiEnabled` | `boolean` | `OPENAPI_ENABLED` e `NODE_ENV` |
| `http` | `src/config/http.config.ts` | `trustProxy` | `boolean \| string[]` | `TRUST_PROXY` |
| `http` | `src/config/http.config.ts` | `keepAliveTimeoutMs` | `number` | `KEEP_ALIVE_TIMEOUT_MS` |
| `mail` | `src/config/mail.config.ts` | `smtpUrl` | `string` | `SMTP_URL` |
| `mail` | `src/config/mail.config.ts` | `from` | `string` | `MAIL_FROM` |

Injeção numa classe:

```ts
import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { appConfig } from '../config/app.config.js';

@Injectable()
export class ExampleService {
  constructor(
    @Inject(appConfig.KEY)
    private readonly config: ConfigType<typeof appConfig>,
  ) {}
}
```

Fora de uma classe, como em `main.ts`:

```ts
const { port } = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);
```

O `AppConfigModule` é global: nenhum módulo precisa importá-lo para injetar um namespace.

O adaptador HTTP é criado antes da aplicação, então `main.ts` não tem de onde injetar o namespace `http`: ele espera `ConfigModule.envVariablesLoaded` (o `.env` já carregado) e chama `httpConfig()` direto.

## Nos testes

O Vitest define `DATABASE_URL`, `SMTP_URL`, `MAIL_FROM`, `JWT_SECRET`, `EMAIL_VERIFICATION_URL` e `PASSWORD_RESET_URL` com valores fixos, no campo `env` de `vitest.config.ts`, que vencem os do shell e os do `.env`. Ele também fixa `ACCESS_TOKEN_TTL`, `REFRESH_TOKEN_TTL`, `CORS_ORIGINS`, `OPENAPI_ENABLED`, `TRUST_PROXY`, `KEEP_ALIVE_TIMEOUT_MS` e `SHUTDOWN_DELAY_MS` nos padrões. Assim os testes rodam sem `.env`, não dependem do ambiente de quem os roda e nunca alcançam o banco nem o servidor de email de desenvolvimento. Os quatro projetos de teste herdam essa configuração. O banco que cada camada usa está em [Testes](testes.md).

## Restrições

- `process.env` só é lido em `src/config/env.schema.ts`, por `readEnv()`. O resto do código injeta um namespace. O `npm run lint` reprova a leitura em outro arquivo; veja [Regras do oxlint](regras-de-arquitetura.md#regras-do-oxlint). A exceção é `drizzle.config.ts`, na raiz e fora do lint: o Drizzle Kit roda fora do Nest e lê `DATABASE_URL` direto do ambiente.
- Não use `ConfigService.get()`: ele devolve o valor bruto do ambiente, como string e sem os padrões do schema. Só os namespaces têm os valores convertidos.
- Um namespace obtém os valores com `readEnv()`, que aplica o `envSchema` ao `process.env`. Toda variável chega ao `process.env` como string, então o schema tem que converter a partir de string (`z.coerce.number()`, `z.stringbool()`, `.transform()` para listas).

Para acrescentar uma variável, veja [Adicionar uma variável de ambiente](../how-to/adicionar-variavel-de-ambiente.md). O motivo de usar Zod está no [ADR 0003](../adr/0003-validar-tudo-com-zod.md).
