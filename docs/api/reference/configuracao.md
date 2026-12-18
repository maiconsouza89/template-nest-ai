# Configuração

Referência das variáveis de ambiente, de como elas são validadas e de como o código lê a configuração.

## Variáveis de ambiente

| Variável | Tipo | Padrão | Descrição |
|---|---|---|---|
| `NODE_ENV` | `development`, `production` ou `test` | `development` | Ambiente em que a aplicação roda. |
| `PORT` | inteiro de 1 a 65535 | `4000` | Porta em que o servidor HTTP escuta. |
| `DATABASE_URL` | URL `postgres://` ou `postgresql://`, com host | obrigatória | Conexão com o PostgreSQL. Veja [Banco de dados](banco-de-dados.md). |
| `SMTP_URL` | URL `smtp://` ou `smtps://`, com host | obrigatória | Servidor SMTP. Veja [Email](email.md). |
| `MAIL_FROM` | texto | obrigatória | Remetente dos emails: `endereço` ou `Nome <endereço>`. |
| `EMAIL_VERIFICATION_URL` | URL `http://` ou `https://`, com host | obrigatória | Página do front end que o link de verificação de email abre. No `.env.example`, a do web: `http://localhost:3000/verify-email`. Veja [Autenticação](autenticacao.md#configuração). |
| `PASSWORD_RESET_URL` | URL `http://` ou `https://`, com host | obrigatória | Página do front end que o link de redefinição de senha abre. No `.env.example`, `http://localhost:3000/reset-password`. Veja [Autenticação](autenticacao.md#configuração). |
| `ORGANIZATION_INVITATION_URL` | URL `http://` ou `https://`, com host | obrigatória | Página do front end que o link de convite para uma organização abre, com `?token=`. No `.env.example`, `http://localhost:3000/accept-invitation`. Veja [Convites](organizacoes.md#convites). |
| `ORGANIZATION_URL` | URL `http://` ou `https://`, com host | obrigatória | Página do front end que lista as organizações. O email ao novo `owner` de uma organização leva o link `ORGANIZATION_URL/<id da organização>`. No `.env.example`, `http://localhost:3000/organizations`. Veja [Emails de aviso](organizacoes.md#emails-de-aviso). |
| `S3_ENDPOINT` | URL `http://` ou `https://`, com host | obrigatória | Endereço do serviço compatível com S3 que guarda as imagens. No `.env.example`, o RustFS do `docker-compose.yml`: `http://localhost:9000`. Na AWS, o endpoint da região (`https://s3.us-east-1.amazonaws.com`): vazio não vale. Veja [Armazenamento](armazenamento.md). |
| `S3_REGION` | texto, não vazio | obrigatória | Região do bucket. No `.env.example`, `us-east-1`; no Cloudflare R2, `auto`. |
| `S3_BUCKET` | texto, não vazio | obrigatória | Nome do bucket, de leitura pública e só com as imagens. No `.env.example`, `template-nest-ai-images`. |
| `S3_PUBLIC_URL` | URL `http://` ou `https://`, com host | obrigatória | Endereço de onde o navegador baixa uma imagem: o público do bucket ou o de uma CDN à frente dele. Uma imagem fica em `<S3_PUBLIC_URL>/<chave>`. No `.env.example`, `http://localhost:9000/template-nest-ai-images`. |
| `S3_FORCE_PATH_STYLE` | `true` ou `false` | obrigatória | `true` para `<endpoint>/<bucket>/<chave>`, como o RustFS pede; `false` para `<bucket>.<endpoint>/<chave>`. No `.env.example`, `true`. |
| `S3_ACCESS_KEY_ID` | texto, não vazio | obrigatória | Chave de acesso com permissão de gravar e apagar no bucket. No `.env.example`, a do RustFS local, `rustfs-dev`. |
| `S3_SECRET_ACCESS_KEY` | texto, não vazio | obrigatória | Segredo da chave de acesso. No `.env.example`, `rustfs-dev-secret`. |
| `CORS_ORIGINS` | lista separada por vírgula | vazia | Origens de onde um navegador pode chamar a API. Veja [Pipeline HTTP](pipeline-http.md#cors). |
| `OPENAPI_ENABLED` | `true` ou `false` | `true` fora de produção, `false` com `NODE_ENV=production` | Serve a documentação em `/docs` e `/docs-json`. Veja [OpenAPI](pipeline-http.md#openapi). |
| `TRUST_PROXY` | `true`, `false` ou lista separada por vírgula | `false` | Proxies cujos headers `X-Forwarded-*` são aceitos. Veja [Pipeline HTTP](pipeline-http.md#proxies-confiáveis). |

Uma variável sem padrão é obrigatória: sem ela a aplicação não sobe.

As credenciais do bucket vêm só de `S3_ACCESS_KEY_ID` e `S3_SECRET_ACCESS_KEY`, passadas ao disco do `@nestjs/storage` uma a uma: as variáveis `AWS_*` do ambiente não são lidas.

O schema não confere o formato de cada item de `CORS_ORIGINS` e de `TRUST_PROXY`: uma origem escrita errado só não libera nada, e um proxy que não é nome, endereço nem sub-rede é recusado pelo adaptador HTTP, que interrompe o boot. Veja [Pipeline HTTP](pipeline-http.md#proxies-confiáveis).

O arquivo `apps/api/.env.example` lista todas as variáveis. Copie-o para `apps/api/.env` no ambiente local; o `apps/api/.env` não é versionado.

## Origem dos valores

O `ConfigModule` do `@nestjs/config` lê o arquivo `.env` do diretório de trabalho, que é `apps/api/` quando o script roda pelo pnpm, e copia para o `process.env` as variáveis que o processo ainda não tem. Uma variável definida no ambiente do processo vence a do `apps/api/.env`.

## Validação no boot

O ambiente é validado pelo schema Zod `envSchema`, em `apps/api/src/config/env.schema.ts`. Quem aplica o schema é `loadEnv()`, uma vez por processo: a primeira chamada valida o `process.env` e guarda o resultado, e as seguintes devolvem o mesmo objeto. Os namespaces chamam `loadEnv()` quando o `ConfigModule` os carrega, no boot. Com uma variável inválida, ou uma obrigatória ausente, a aplicação não sobe: o processo termina com código 1 e uma linha por variável com erro.

```
Error: Config validation error:
NODE_ENV: Invalid option: expected one of "development"|"production"|"test"
PORT: Invalid input: expected number, received NaN
```

Variáveis que o schema não declara (`PATH`, `HOME` e outras) são ignoradas. Uma variável definida como string vazia (`PORT=`) conta como ausente e recebe o padrão.

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/src/config/env.schema.ts` | `envSchema` (o schema do env) e `loadEnv` (o env validado e tipado, lido uma vez por processo). |
| `apps/api/src/config/app.config.ts` | Namespace `app`. |
| `apps/api/src/config/auth.config.ts` | Namespace `auth`. |
| `apps/api/src/config/database.config.ts` | Namespace `database`. |
| `apps/api/src/config/http.config.ts` | Namespace `http` e o tipo `HttpConfig`. |
| `apps/api/src/config/mail.config.ts` | Namespace `mail`. |
| `apps/api/src/config/organizations.config.ts` | Namespace `organizations`. |
| `apps/api/src/config/storage.config.ts` | Namespace `storage` e o tipo `StorageConfig`. |
| `apps/api/src/config/config.module.ts` | `AppConfigModule`: registra o `ConfigModule` como global, com os namespaces. |
| `apps/api/.env.example` | Lista de todas as variáveis, com comentário. |

## Namespaces

Um namespace agrupa valores de configuração já convertidos, com nomes em camelCase. É criado com `registerAs` e injetado pela `KEY`.

| Namespace | Arquivo | Campo | Tipo | Variável |
|---|---|---|---|---|
| `app` | `apps/api/src/config/app.config.ts` | `nodeEnv` | `'development' \| 'production' \| 'test'` | `NODE_ENV` |
| `app` | `apps/api/src/config/app.config.ts` | `port` | `number` | `PORT` |
| `auth` | `apps/api/src/config/auth.config.ts` | `sessionCookieName` | `string` (`'__Host-sid'`) | nenhuma: é fixo |
| `auth` | `apps/api/src/config/auth.config.ts` | `sessionIdleTtl` | `Duration` (`'1d'`) | nenhuma: é fixo |
| `auth` | `apps/api/src/config/auth.config.ts` | `sessionAbsoluteTtl` | `Duration` (`'7d'`) | nenhuma: é fixo |
| `auth` | `apps/api/src/config/auth.config.ts` | `sessionTouchInterval` | `Duration` (`'1m'`) | nenhuma: é fixo |
| `auth` | `apps/api/src/config/auth.config.ts` | `emailVerificationUrl` | `string` | `EMAIL_VERIFICATION_URL` |
| `auth` | `apps/api/src/config/auth.config.ts` | `emailVerificationTtlHours` | `number` (`24`) | nenhuma: é fixo |
| `auth` | `apps/api/src/config/auth.config.ts` | `passwordResetUrl` | `string` | `PASSWORD_RESET_URL` |
| `auth` | `apps/api/src/config/auth.config.ts` | `passwordResetTtlHours` | `number` (`1`) | nenhuma: é fixo |
| `database` | `apps/api/src/config/database.config.ts` | `url` | `string` | `DATABASE_URL` |
| `http` | `apps/api/src/config/http.config.ts` | `corsOrigins` | `string[]` | `CORS_ORIGINS` |
| `http` | `apps/api/src/config/http.config.ts` | `openapiEnabled` | `boolean` | `OPENAPI_ENABLED` e `NODE_ENV` |
| `http` | `apps/api/src/config/http.config.ts` | `trustProxy` | `boolean \| string[]` | `TRUST_PROXY` |
| `mail` | `apps/api/src/config/mail.config.ts` | `from` | `string` | `MAIL_FROM` |
| `organizations` | `apps/api/src/config/organizations.config.ts` | `invitationUrl` | `string` | `ORGANIZATION_INVITATION_URL` |
| `organizations` | `apps/api/src/config/organizations.config.ts` | `organizationUrl` | `string`, sem barra no fim | `ORGANIZATION_URL` |
| `organizations` | `apps/api/src/config/organizations.config.ts` | `invitationTtlDays` | `number` (`7`) | nenhuma: é fixo |
| `storage` | `apps/api/src/config/storage.config.ts` | `endpoint` | `string` | `S3_ENDPOINT` |
| `storage` | `apps/api/src/config/storage.config.ts` | `region` | `string` | `S3_REGION` |
| `storage` | `apps/api/src/config/storage.config.ts` | `bucket` | `string` | `S3_BUCKET` |
| `storage` | `apps/api/src/config/storage.config.ts` | `publicUrl` | `string`, sem barra no fim | `S3_PUBLIC_URL` |
| `storage` | `apps/api/src/config/storage.config.ts` | `forcePathStyle` | `boolean` | `S3_FORCE_PATH_STYLE` |
| `storage` | `apps/api/src/config/storage.config.ts` | `accessKeyId` | `string` | `S3_ACCESS_KEY_ID` |
| `storage` | `apps/api/src/config/storage.config.ts` | `secretAccessKey` | `string` | `S3_SECRET_ACCESS_KEY` |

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

Os campos fixos dos namespaces `auth` e `organizations` são constantes dos arquivos deles. Outros ajustes finos também são constantes do código, e não variáveis: o keep-alive do servidor e a espera do encerramento estão em [Saúde e encerramento](saude.md).

O `AppConfigModule` é global: nenhum módulo precisa importá-lo para injetar um namespace.

O adaptador HTTP é criado antes da aplicação, então `main.ts` não tem de onde injetar o namespace `http`: ele espera `ConfigModule.envVariablesLoaded` (o `apps/api/.env` já carregado) e chama `httpConfig()` direto.

## Nos testes

O Vitest define `DATABASE_URL`, `SMTP_URL`, `MAIL_FROM`, `EMAIL_VERIFICATION_URL`, `PASSWORD_RESET_URL`, `ORGANIZATION_INVITATION_URL` (`https://app.example.com/accept-invitation`), `ORGANIZATION_URL` (`https://app.example.com/organizations`) e as variáveis `S3_*`, apontadas para `http://127.0.0.1:1`, onde nada escuta, com valores fixos, no campo `env` de `apps/api/vitest.config.ts`, que vencem os do shell e os do `apps/api/.env`. Ele também fixa `CORS_ORIGINS`, `OPENAPI_ENABLED` e `TRUST_PROXY` nos padrões. Assim os testes rodam sem `apps/api/.env`, não dependem do ambiente de quem os roda e nunca alcançam o banco, o servidor de email nem o bucket de desenvolvimento. Os projetos de teste herdam essa configuração. Como o env é lido uma vez por processo, um teste que precisa de outro valor troca o namespace (`overrideProvider(httpConfig.KEY)` e `overrideProvider(storageConfig.KEY)`, como faz o `createTestApp`) em vez de mudar a variável depois de carregar a aplicação. O banco que cada camada usa está em [Testes](testes.md).

## Restrições

- `process.env` só é lido em `apps/api/src/config/env.schema.ts`, por `loadEnv()`. O resto do código injeta um namespace. O `pnpm lint` reprova a leitura em outro arquivo; veja [Regras do oxlint](arquitetura.md#regras-do-oxlint). A exceção é `apps/api/drizzle.config.ts`, na raiz do app e fora do lint: o Drizzle Kit roda fora do Nest e lê `DATABASE_URL` direto do ambiente.
- Não use `ConfigService.get()`: ele devolve o valor bruto do ambiente, como string e sem os padrões do schema. Só os namespaces têm os valores convertidos.
- Um namespace obtém os valores com `loadEnv()`. Um comando que roda sem o Nest, como o `db:migrate:release`, chama `loadEnv()` direto. Toda variável chega ao `process.env` como string, então o schema tem que converter a partir de string (`z.coerce.number()`, `z.stringbool()`, `.transform()` para listas).

Para acrescentar uma variável, veja [Adicionar uma variável de ambiente](../how-to/adicionar-variavel-de-ambiente.md). O motivo de usar Zod está no [ADR 0013](../../adr/0013-validar-tudo-com-zod-imposto-pela-revisao.md).
