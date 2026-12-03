# Inicialização da aplicação

Referência de como a aplicação é criada, configurada e posta para escutar, e do ambiente que ela exige.

## Ambiente

| Item | Valor | Onde está definido |
|---|---|---|
| Node.js | 26 ou mais novo | `.nvmrc` (`26`) e `engines.node` (`>=26`) no `package.json` |
| Tipos do Node | `@types/node` 26 | `package.json` |
| Módulos | ESM (`"type": "module"`) | `package.json` |
| Executor de testes | Vitest 5 | `package.json` |
| Licença | MIT | `LICENSE` e `license` no `package.json` |

O nome do pacote, a licença e os demais valores com a identidade do template mudam num projeto novo; veja [Começar um projeto a partir do template](../how-to/comecar-um-projeto-a-partir-do-template.md).

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/main.ts` | Cria a aplicação com o adaptador de `createHttpAdapter`, instala o logger, chama `configureApp`, liga os hooks de encerramento e escuta. |
| `Dockerfile` | A imagem que roda `dist/main.js` em produção. Veja [Imagem de produção](imagem-docker.md). |
| `src/configure-app.ts` | Exporta `createHttpAdapter(config)`, que cria o adaptador HTTP, e `configureApp(app, config)`, que aplica a configuração global da aplicação. |
| `src/app.module.ts` | Módulo raiz, que importa os demais. |
| `src/config/` | Validação do ambiente e namespaces de configuração. Veja [Configuração](configuracao.md). |
| `src/http/` | Request ID, validação de entrada e formato de erro. Veja [Pipeline HTTP](pipeline-http.md) e [Segurança HTTP](seguranca-http.md). |
| `src/database/` | Conexão com o PostgreSQL. Veja [Banco de dados](banco-de-dados.md). |
| `src/mail/` | Envio de email e templates. Veja [Email](email.md). |
| `src/health/` | Rotas `/health` e `/ready` e a espera do encerramento. Veja [Saúde e encerramento](saude.md). |

## Adaptador HTTP

A aplicação usa o `NodeAdapter`, do pacote `@nestjs/platform-node`, e o tipo da aplicação é `NestNodeApplication`. O pacote `@nestjs/platform-express` não está instalado. O motivo da escolha está no [ADR 0002](../adr/0002-usar-nodeadapter-em-vez-de-express.md).

```ts
function createHttpAdapter(config: HttpConfig): NodeAdapter
```

`createHttpAdapter` cria o adaptador com os proxies confiáveis de `TRUST_PROXY`, uma opção que só o construtor do adaptador aceita. `main.ts` e os testes e2e criam o adaptador por ela. `HttpConfig` é o tipo do namespace `http`; veja [Configuração](configuracao.md#namespaces).

## Endereço e porta

| Parâmetro | Valor | Origem |
|---|---|---|
| Endereço | `0.0.0.0` | fixo em `src/main.ts` |
| Porta | `3000` por padrão | variável de ambiente `PORT`, lida do namespace `app` |

O ambiente é validado antes de a aplicação escutar: com uma variável inválida o processo termina com código 1. Veja [Configuração](configuracao.md).

A aplicação sobe sem se conectar ao banco e sem aplicar migrations. Veja [Banco de dados](banco-de-dados.md).

## `configureApp(app, config)`

```ts
function configureApp(app: NestNodeApplication, config: HttpConfig): void
```

Ponto único da configuração global da aplicação (prefixo, pipes, filtros, middleware). É chamado em dois lugares:

- em `src/main.ts`, antes de `app.listen()`;
- nos testes e2e, antes de `app.init()`.

A aplicação de teste não executa `main.ts`, então o que for configurado fora de `configureApp` não existe nos testes e2e.

O que a função aplica, nesta ordem:

| Configuração | Efeito |
|---|---|
| Versionamento por URI, prefixo `api/v`, versão padrão `1` | Rotas de negócio em `/api/v1`. |
| `keepAliveTimeout` e `headersTimeout` do servidor | Conexões ociosas abertas por `KEEP_ALIVE_TIMEOUT_MS`. Veja [Saúde e encerramento](saude.md#conexões-ociosas). |
| `requestIdMiddleware` | Header `X-Request-Id` em toda resposta. |
| `requestLogMiddleware` | Uma linha de log por requisição. Veja [Logs](logs.md). |
| `helmet` | Headers de segurança em toda resposta. Veja [Segurança HTTP](seguranca-http.md). |
| CORS, quando `CORS_ORIGINS` lista alguma origem | Libera as origens listadas. |
| Parsers de JSON e de formulário com limite de 100 kB | Corpo maior responde 413. |
| `ValidationPipe` global | Valida parâmetros que declaram `schema`. |
| `ProblemDetailsFilter` global | Toda resposta de erro em `application/problem+json`. |
| `setupOpenApi`, quando a documentação está ligada | Swagger UI em `/docs` e documento em `/docs-json`. Veja [OpenAPI](openapi.md). |

Os detalhes estão em [Pipeline HTTP](pipeline-http.md).

## Aplicação nos testes e2e

Os testes e2e criam a aplicação com `createTestApp`, de `test/create-test-app.ts`, que usa o mesmo adaptador e a mesma configuração de `main.ts`:

```ts
import { createTestApp } from './create-test-app.js';

app = await createTestApp({ imports: [AppModule] });
```

A função recebe os metadados de um módulo de teste (`imports`, `controllers`, `providers`), cria a aplicação com `createHttpAdapter`, chama `configureApp` e `app.init()`. Sem um `NodeAdapter`, o Nest tenta carregar o Express, que não está instalado, e o teste falha. Um segundo argumento opcional troca valores do namespace `http` (origens de CORS, proxies confiáveis, documentação ligada ou não) naquela aplicação; veja [Segurança HTTP](seguranca-http.md#nos-testes). Um terceiro, também opcional, recebe o `TestingModuleBuilder` e troca outros providers antes de o módulo compilar (`(builder) => builder.overrideProvider(X).useValue(y)`). A função também troca o transporte de email por um em memória, lido com `mailbox(app)`; veja [Email](email.md). Troca o `PasswordHasher` por um de custo baixo; veja [Autenticação](autenticacao.md#nos-testes). Desliga o limite de requisições, que `withRateLimit` religa; veja [Limite de requisições](limite-de-requisicoes.md#nos-testes). E conecta a aplicação no banco do arquivo de teste, no lugar do de `DATABASE_URL`, sobrescrevendo o namespace `databaseConfig.KEY`; veja [Testes](testes.md#banco-dos-testes-de-integração-e-e2e). Feche a aplicação com `app.close()` ao fim da suíte.

## Scripts

| Script | O que faz |
|---|---|
| `npm run build` | Compila para `dist/` e copia os templates de email. |
| `npm run start:dev` | Sobe a aplicação recompilando a cada mudança. |
| `npm run start:prod` | Roda `dist/main`. |
| `npm run lint` | Roda `lint:code`, `lint:types`, `lint:arch` e `format:check`, nessa ordem; para no primeiro que falha. |
| `npm run lint:code` | Roda o oxlint em `src/` e `test/`; as regras ligadas além do padrão estão em [Regras de arquitetura](regras-de-arquitetura.md#regras-do-oxlint). |
| `npm run lint:types` | Verifica os tipos de `src/` e `test/` com `tsc --noEmit`. |
| `npm run lint:arch` | Verifica as [regras de arquitetura](regras-de-arquitetura.md). |
| `npm run format:check` | Verifica a [formatação](#formatação) com `prettier --check .`, sem alterar arquivos. Sai com código 1 e lista os arquivos fora do estilo. |
| `npm run format` | Formata os mesmos arquivos com `prettier --write .`. |
| `npm run arch:graph` | Regenera o [diagrama da arquitetura](arquitetura.mmd). |
| `npm run db:generate` | Gera uma migration a partir das tabelas. Veja [Banco de dados](banco-de-dados.md). |
| `npm run db:migrate` | Aplica as migrations pendentes. |
| `npm run db:migrate:release` | Aplica as migrations pendentes com o código compilado, como passo de release. |
| `npm test` | Roda os testes unitários. |
| `npm run test:int` | Roda os testes de integração; precisa de Docker. |
| `npm run test:e2e` | Roda os testes e2e; precisa de Docker. |
| `npm run test:cov` | Roda as três camadas com relatório de cobertura; precisa de Docker. |

As camadas de teste estão em [Testes](testes.md). O CI roda os scripts de lint, o build e as quatro camadas de teste em todo pull request; veja [Integração contínua](integracao-continua.md).

### Formatação

O Prettier formata o repositório inteiro, com o estilo de `.prettierrc` (aspas simples e vírgula final). `npm run format:check` é o último passo de `npm run lint` e um passo próprio do CI, `Format`; veja [Integração contínua](integracao-continua.md). Código fora do estilo reprova o pull request: rode `npm run format` antes do commit.

O `.prettierignore` lista o que os dois scripts não tocam, além do que o `.gitignore` já exclui:

| Caminho | Por quê |
|---|---|
| `*.md` | O Prettier alinha cada tabela pela célula mais larga e reformata os blocos de código; e um [pull request só de documentação](integracao-continua.md#pull-request-só-de-documentação) não roda o job de lint. |
| `drizzle/` | Gerado por `npm run db:generate`. |
| `.claude/` | Skills instaladas, não são código deste repositório. |
| `src/mail/templates/` | Os estilos inline dos templates de email ficam numa linha só. |
