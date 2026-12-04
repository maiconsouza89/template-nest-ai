# Pipeline HTTP

Referência de como a aplicação sobe e do que toda requisição atravessa: [inicialização](#inicialização), [prefixo e versão](#prefixo-e-versão), [request ID](#request-id), [segurança](#segurança), [limite de requisições](#limite-de-requisições), [validação de entrada](#validação-de-entrada), [erros](#erros), [logs](#logs), [OpenAPI](#openapi) e o que muda [nos testes](#nos-testes). Quase tudo é aplicado por `configureApp` (`src/configure-app.ts`), então vale igual em produção e nos testes e2e.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/main.ts` | Cria a aplicação com o adaptador de `createHttpAdapter`, instala o logger, chama `configureApp`, liga os hooks de encerramento e escuta. |
| `src/configure-app.ts` | `createHttpAdapter(config)` cria o adaptador HTTP com os proxies confiáveis; `configureApp(app, config)` aplica a configuração global da aplicação. |
| `src/app.module.ts` | Módulo raiz. Importa o `RateLimitModule` depois do `AuthenticationModule`. |
| `src/config/http.config.ts` | Namespace `http` (`corsOrigins`, `openapiEnabled`, `trustProxy`). Veja [Configuração](configuracao.md). |
| `src/http/request-id.middleware.ts` | `requestIdMiddleware` e `ensureRequestId`. |
| `src/http/request-log.middleware.ts` | `requestLogMiddleware`, a linha de log por requisição. |
| `src/http/rate-limit.module.ts` | `RateLimitModule`: registra o `ThrottlerModule`, com o limite padrão e quem é o cliente (`getTracker`), e o guard global. |
| `src/auth/auth.controller.ts` | Os limites de `register`, `login`, `email/verification` e `password/forgot`, com `@Throttle()`. |
| `src/health/health.controller.ts` | `@SkipThrottle()` nas verificações de saúde. |
| `src/http/validation.pipe.ts` | `ValidationPipe` e `ValidationException`. |
| `src/http/problem-details.filter.ts` | `ProblemDetailsFilter`, o filtro global de erros. |
| `src/http/problem-details.schema.ts` | `problemDetailsSchema` e os tipos `ProblemDetails` e `ValidationIssue`. |
| `src/http/app-logger.ts` | `createAppLogger`: formato do log e chaves mascaradas. |
| `src/http/openapi.ts` | `setupOpenApi(app)`: monta o documento OpenAPI e registra as rotas da documentação. |
| `src/http/pagination.ts` | `pageQuerySchema`, a query string das rotas de lista. Veja [Banco de dados](banco-de-dados.md#listas-paginadas). |
| `test/create-test-app.ts` | `createTestApp`, a aplicação dos testes e2e. Veja [Nos testes](#nos-testes). |
| `test/http-pipeline.e2e-spec.ts` | Testes e2e do prefixo, do request ID, dos erros, da linha de log, dos headers de segurança, do CORS, do limite de requisições e da documentação. |

## Inicialização

### Ambiente

| Item | Valor | Onde está definido |
|---|---|---|
| Node.js | 26 ou mais novo | `.nvmrc` (`26`) e `engines.node` (`>=26`) no `package.json` |
| Tipos do Node | `@types/node` 26 | `package.json` |
| Módulos | ESM (`"type": "module"`) | `package.json` |
| Executor de testes | Vitest 5 | `package.json` |
| Licença | MIT | `LICENSE` e `license` no `package.json` |

O nome do pacote, a licença e os demais valores com a identidade do template mudam num projeto novo; veja [Começar um projeto a partir do template](../how-to/comecar-um-projeto-a-partir-do-template.md).

### Adaptador HTTP

A aplicação usa o `NodeAdapter`, do pacote `@nestjs/platform-node`, e o tipo da aplicação é `NestNodeApplication`. O pacote `@nestjs/platform-express` não está instalado.

```ts
function createHttpAdapter(config: HttpConfig): NodeAdapter
```

`createHttpAdapter` cria o adaptador com os [proxies confiáveis](#proxies-confiáveis) de `TRUST_PROXY`, uma opção que só o construtor do adaptador aceita; por isso ela fica aqui e não em `configureApp`. `main.ts` e os testes e2e criam o adaptador por ela. `HttpConfig` é o tipo do namespace `http`; veja [Configuração](configuracao.md#namespaces).

### Endereço e porta

| Parâmetro | Valor | Origem |
|---|---|---|
| Endereço | `0.0.0.0` | fixo em `src/main.ts` |
| Porta | `3000` por padrão | variável de ambiente `PORT`, lida do namespace `app` |

O ambiente é validado antes de a aplicação escutar: com uma variável inválida o processo termina com código 1. Veja [Configuração](configuracao.md).

A aplicação sobe sem se conectar ao banco e sem aplicar migrations. Veja [Banco de dados](banco-de-dados.md).

### `configureApp(app, config)`

```ts
function configureApp(app: NestNodeApplication, config: HttpConfig): void
```

Ponto único da configuração global da aplicação. É chamado em dois lugares:

- em `src/main.ts`, antes de `app.listen()`;
- nos testes e2e, antes de `app.init()`.

A aplicação de teste não executa `main.ts`, então o que for configurado fora de `configureApp` não existe nos testes e2e.

O que a função aplica, nesta ordem:

| Configuração | Efeito |
|---|---|
| Prefixo global `api`, sem `health` e `ready`, e versionamento por URI com a versão padrão `1` | [Prefixo e versão](#prefixo-e-versão). |
| `keepAliveTimeout` e `headersTimeout` do servidor | Conexões ociosas abertas por 65 segundos. Veja [Saúde e encerramento](saude.md#conexões-ociosas). |
| `requestIdMiddleware` | [Request ID](#request-id) em toda resposta. |
| `requestLogMiddleware` | Uma [linha de log por requisição](#linha-por-requisição). |
| `helmet` | [Headers de segurança](#headers-de-segurança) em toda resposta. |
| CORS, quando `CORS_ORIGINS` lista alguma origem | Libera as origens listadas. Veja [CORS](#cors). |
| `ValidationPipe` global | [Validação de entrada](#validação-de-entrada) dos parâmetros que declaram `schema`. |
| `ProblemDetailsFilter` global | [Erros](#erros) em `application/problem+json`. |
| `setupOpenApi`, quando a documentação está ligada | Swagger UI em `/docs` e documento em `/docs-json`. Veja [OpenAPI](#openapi). |

Ficam fora de `configureApp` o [limite do corpo](#limite-do-corpo), padrão do adaptador, os [proxies confiáveis](#proxies-confiáveis), opção do adaptador, e o [limite de requisições](#limite-de-requisições), um guard global registrado por módulo.

### Scripts

| Script | O que faz |
|---|---|
| `npm run build` | Compila para `dist/` e copia os templates de email. |
| `npm run start:dev` | Sobe a aplicação recompilando a cada mudança. |
| `npm run start:prod` | Roda `dist/main`. A imagem de produção roda o mesmo arquivo; veja [Entrega](entrega.md#imagem-de-produção). |

Os scripts de lint e formatação estão em [Arquitetura](arquitetura.md#comandos), os de banco em [Banco de dados](banco-de-dados.md#comandos) e os de teste em [Testes](testes.md).

## Prefixo e versão

As rotas de negócio ficam sob `/api/v1`. A aplicação tem o prefixo global `api`, do qual as rotas `health` e `ready` ficam de fora, e versionamento por URI com a versão padrão `1`.

| Declaração do controller | Caminho |
|---|---|
| `@Controller('users')` | `/api/v1/users` |
| `@Controller({ path: 'users', version: '2' })` | `/api/v2/users` |
| `@Controller({ path: 'status', version: VERSION_NEUTRAL })` | `/api/status` |
| O `HealthController`, neutro de versão e fora do prefixo | `/health` e `/ready` |

A documentação da API (`/docs` e `/docs-json`) também fica na raiz, fora do prefixo.

Uma URL que não é de nenhuma rota responde 404. Dentro de `/api`, a resposta é o problema [`not_found`](#catálogo). Fora de `/api`, o Nest não entrega a requisição ao filtro de erros: a resposta é a do adaptador, em `text/plain` (`Cannot GET /x`), ainda com o `X-Request-Id`, os headers de segurança e a linha de log.

## Request ID

Toda resposta tem o header `X-Request-Id`.

| Requisição | Valor devolvido |
|---|---|
| Traz `X-Request-Id` com 1 a 128 caracteres entre letras, dígitos, `_`, `.` e `-` | o mesmo valor |
| Não traz o header, ou o valor é inválido | um UUID novo |

O ID é atribuído por um middleware, antes de guards e pipes, então respostas recusadas por um guard também o têm. Quando a requisição falha antes do middleware (uma URL malformada, por exemplo), o filtro de erros atribui o ID. Nos [problemas](#formato) ele se repete no campo `requestId` do corpo, e na [linha de log](#linha-por-requisição), no campo `requestId`. `ensureRequestId(req, res)` devolve o ID da requisição.

## Segurança

### Headers de segurança

O middleware [`helmet`](https://helmetjs.github.io/) acrescenta estes headers a toda resposta, de sucesso ou de erro:

| Header | Valor |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; base-uri 'self'; font-src 'self' https: data:; form-action 'self'; frame-ancestors 'self'; img-src 'self' data:; object-src 'none'; script-src 'self'; script-src-attr 'none'; style-src 'self' https: 'unsafe-inline'` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Resource-Policy` | `same-origin` |
| `Origin-Agent-Cluster` | `?1` |
| `Referrer-Policy` | `no-referrer` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `X-Content-Type-Options` | `nosniff` |
| `X-DNS-Prefetch-Control` | `off` |
| `X-Download-Options` | `noopen` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `X-Permitted-Cross-Domain-Policies` | `none` |
| `X-XSS-Protection` | `0` |

O header `X-Powered-By` não é enviado.

São os padrões do `helmet`, com uma diferença: a `Content-Security-Policy` não traz a diretiva `upgrade-insecure-requests`. Com ela, o navegador pediria por HTTPS os arquivos do [Swagger UI](#openapi), e a página `/docs` quebraria em HTTP fora de `localhost`. Num deploy em HTTPS, o `Strict-Transport-Security` já mantém o navegador em HTTPS. O Swagger UI carrega só arquivos do próprio servidor, o que essa política permite.

Limitações:

- Uma requisição com URL malformada (`GET /%FF`) é recusada pelo roteador antes dos middlewares: a resposta 400 sai sem esses headers.
- `Cross-Origin-Resource-Policy: same-origin` vale mesmo para as origens liberadas no CORS: um site em outra origem não consegue carregar uma resposta da API em `<img>`, `<video>` ou `<script>`. Chamadas com `fetch` não são afetadas.

### CORS

A variável `CORS_ORIGINS` lista as origens de onde um navegador pode chamar a API, separadas por vírgula. O padrão é a lista vazia.

| `CORS_ORIGINS` | Comportamento |
|---|---|
| vazia (padrão) | CORS desligado: nenhuma resposta leva headers de CORS e um preflight (`OPTIONS`) responde 404. O navegador bloqueia toda chamada vinda de outra origem. |
| uma ou mais origens | Requisição de uma origem listada recebe `Access-Control-Allow-Origin` com essa origem; de outra origem, não recebe o header. O preflight responde 204. Toda resposta leva `Vary: Origin`. |

Com CORS ligado, `Access-Control-Expose-Headers` permite que o código do navegador leia o `X-Request-Id` ([request ID](#request-id)) de qualquer resposta, e o `Retry-After` e os `X-RateLimit-*` do [limite de requisições](#resposta-ao-limite).

Formato de cada origem: esquema `http` ou `https`, host e, se houver, porta, sem barra final nem caminho (`https://app.example.com`, `http://localhost:5173`). A comparação é exata, por texto, e o formato não é conferido no boot: um item com barra final, com caminho ou com curinga (`*`, `https://*.example.com`) é aceito e não casa com nenhuma origem. O CORS só restringe navegadores; clientes como `curl` não são afetados.

Para liberar uma origem, veja [Liberar uma origem no CORS](../how-to/liberar-origem-no-cors.md).

### Limite do corpo

O corpo de uma requisição, em JSON ou `application/x-www-form-urlencoded`, pode ter até 100 kB (102 400 bytes), medidos depois de descomprimido. Acima disso a resposta é 413, com o problema [`payload_too_large`](#catálogo). É o limite padrão do `NodeAdapter`; `configureApp` não o altera.

### Proxies confiáveis

Atrás de um load balancer ou proxy reverso, a conexão chega do proxy, e o endereço do cliente vem no header `X-Forwarded-For`. A variável `TRUST_PROXY` diz de quais proxies a aplicação aceita os headers `X-Forwarded-*`. A opção é aplicada em `createHttpAdapter`; veja [Adaptador HTTP](#adaptador-http).

| `TRUST_PROXY` | Efeito |
|---|---|
| `false` (padrão) | Nenhum proxy é confiável. `req.ip` é o endereço da conexão e os headers `X-Forwarded-*` são ignorados. |
| lista separada por vírgula | Confia nos proxies listados. Cada item é `loopback`, `linklocal`, `uniquelocal`, um endereço IP ou uma sub-rede em CIDR (`10.0.0.0/8`). |
| `true` | Confia em qualquer endereço. |

Quando a requisição vem de um proxy confiável, `req.ip` e `req.ips` saem de `X-Forwarded-For`, `req.protocol` de `X-Forwarded-Proto` e `req.hostname` de `X-Forwarded-Host`.

- Prefira o endereço ou a sub-rede do proxy a `true`. Com `true`, `req.ip` é o primeiro valor de `X-Forwarded-For`, que o cliente escolhe; só é seguro quando o proxy sobrescreve o header e nada mais alcança a aplicação.
- O [limite de requisições](#atrás-de-um-proxy) conta os clientes anônimos por `req.ip`.
- Não há contagem de saltos: `TRUST_PROXY=1` é lido como um item da lista, não como um salto.
- Uma sub-rede `/0` é inválida: confiar em tudo se escreve `true`.
- O schema do ambiente não confere os itens da lista. Quem recusa um item inválido é o `NodeAdapter`, ao ser criado: o boot cai com a mensagem dele (`invalid IP address: ...`), que não cita a variável.

## Limite de requisições

O limite usa o pacote `@nestjs/throttler`.

### Limites

| Onde vale | Limite | Contado por |
|---|---|---|
| Cada rota | 100 requisições por minuto | usuário autenticado, ou endereço IP quando a requisição não tem usuário |
| `POST /auth/register` | 10 por minuto | endereço IP |
| `POST /auth/login` | 10 por minuto | endereço IP |
| `POST /auth/email/verification` | 3 a cada 10 minutos | usuário |
| `POST /auth/password/forgot` | 5 a cada 10 minutos | endereço IP |
| `POST /organizations/:organizationId/invitations` | 10 a cada 10 minutos | usuário |
| `GET /health` e `GET /ready` | sem limite | |

- O contador é por rota e por cliente, o padrão do `@nestjs/throttler`: 100 chamadas a uma rota não gastam o limite de outra.
- Uma rota com limite próprio troca o limite padrão pelo dela.
- `/docs` e `/docs-json` não passam pelo limite.
- Os valores são constantes do código: o padrão está em `src/http/rate-limit.module.ts`, os das rotas de `auth` estão em `src/auth/auth.controller.ts`, e o do convite, em `src/organizations/organizations.controller.ts`. Não há variável de ambiente.

O cadastro e o login têm limite próprio porque cada chamada custa um hash de senha, cerca de 0,3 s e 128 MiB numa das 4 threads da threadpool do libuv. O reenvio do email de verificação e o pedido de redefinição de senha, porque cada chamada pode enviar um email: o login não exige email verificado, e sem o limite uma conta mandaria emails à vontade para um endereço que não é dela.

Para dar um limite próprio a uma rota, veja [Limitar as requisições de uma rota](../how-to/limitar-requisicoes-de-uma-rota.md).

### Quem é o cliente

| Requisição | Contador |
|---|---|
| Com usuário autenticado | O da conta (`user:<id>`), de qualquer endereço. Dois usuários atrás do mesmo endereço têm contadores separados. |
| Sem usuário | O do endereço (`ip:<endereço>`), `req.ip`. |

Numa rota pública (`@Public()`) a requisição nunca tem usuário, mesmo que traga um token válido: ela conta pelo endereço. Um usuário tem, portanto, dois contadores: o da conta, nas rotas fechadas, e o do endereço dele, nas públicas.

O guard do limite roda depois do guard de autenticação, e por isso já encontra o usuário na requisição. A ordem vem dos imports do `AppModule`: o `RateLimitModule` fica depois do `AuthenticationModule`.

Consequência da ordem: uma requisição recusada pela autenticação (401) não é contada. Conferir um token custa pouco; a proteção contra um volume grande dessas requisições fica com o proxy na frente da aplicação.

#### Atrás de um proxy

`req.ip` depende de [`TRUST_PROXY`](#proxies-confiáveis). Com o padrão (`false`) atrás de um load balancer, todo cliente anônimo tem o endereço do proxy: o mundo inteiro divide 100 requisições por minuto em cada rota e 10 logins por minuto. Configure `TRUST_PROXY` com o endereço ou a sub-rede do proxy antes de expor a aplicação.

- A aplicação não avisa quando sobe em produção com `TRUST_PROXY=false`: confira a variável ao pôr um proxy na frente.
- Com `TRUST_PROXY=true`, o endereço é o que o cliente manda em `X-Forwarded-For`: quem troca o header a cada requisição nunca chega ao limite. Use o endereço ou a sub-rede do proxy.

### Resposta ao limite

Uma requisição dentro do limite traz três headers:

| Header | Conteúdo |
|---|---|
| `X-RateLimit-Limit` | O limite que vale para a rota. |
| `X-RateLimit-Remaining` | Quantas requisições restam na janela. |
| `X-RateLimit-Reset` | Em quantos segundos a janela termina. |

Passado o limite, a resposta é 429 com o problema [`too_many_requests`](#catálogo) e o header `Retry-After`: os segundos até o cliente poder chamar de novo.

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 42
Content-Type: application/problem+json
```

```json
{
  "type": "/problems/too_many_requests",
  "title": "Too Many Requests",
  "status": 429,
  "detail": "Too many requests.",
  "instance": "/api/v1/auth/login",
  "requestId": "0b0f6f0e-6a55-4a3b-9d4c-3a1f0e6f9c11"
}
```

O cliente que passa do limite fica bloqueado pelo tempo de uma janela, contado da requisição que passou do limite: um minuto no limite padrão, dez minutos no reenvio de email. As requisições feitas durante o bloqueio não o prolongam.

O guard roda antes da autorização e da validação: uma requisição que seria recusada com 403 ou 400 também conta.

### Contadores em memória

Os contadores ficam na memória do processo.

- Com mais de uma instância, cada uma conta sozinha: com N instâncias, cada limite vale N vezes mais.
- Reiniciar a aplicação zera os contadores.
- Uma entrada some cerca de um minuto depois de a janela dela terminar.

Para um limite que valha entre instâncias, passe um armazenamento compartilhado (Redis) na opção `storage` do `ThrottlerModule.forRoot`, em `src/http/rate-limit.module.ts`. O template não traz esse armazenamento.

### O que o limite não cobre

- Tentativas de senha contra uma mesma conta a partir de muitos endereços: o limite do login é por endereço. Não há bloqueio de conta por tentativas.
- `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/email/verify` e `POST /auth/password/reset` só têm o limite padrão.
- Um cliente que espalha as chamadas por muitas rotas: não há um total por cliente para a API inteira.
- Um cliente IPv6 que troca de endereço dentro da própria sub-rede: cada endereço tem um contador.

## Validação de entrada

O `ValidationPipe` global valida os parâmetros que declaram um schema:

```ts
@Post()
create(@Body({ schema: createTaskSchema }) body: CreateTask) { ... }

@Get()
list(@Query({ schema: listTasksQuerySchema }) query: ListTasksQuery) { ... }
```

- Um parâmetro sem `schema` não é validado.
- O handler recebe a saída do schema (valores convertidos e com padrões aplicados).
- Entrada inválida responde 400 com o problema [`validation_error`](#catálogo), com um item em `errors` por falha.
- `path` é o caminho do campo, com pontos (`size.width`). Em `@Param('slug', { schema })` e `@Query('limit', { schema })`, o caminho começa pelo nome do parâmetro. Quando o body ou a query inteira é inválida (um body ausente, por exemplo), o caminho é `body` ou `query`.

O mesmo schema descreve o parâmetro no [documento OpenAPI](#o-que-entra-no-documento).

### ID na rota

O `:id` é validado como qualquer outra entrada, com um schema no `@Param`:

```ts
// tasks.schemas.ts
export const taskIdSchema = z.uuid();

// tasks.controller.ts
@Get(':id')
findOne(@Param('id', { schema: taskIdSchema }) id: string) { ... }
```

- Um `:id` que não é um UUID responde 400 `validation_error`, com `errors: [{ path: 'id', message }]`.
- Um UUID que não é de nenhum recurso de quem chama responde 404 com o erro de domínio da feature (`task_not_found`).
- O handler só recebe um UUID: um valor mal formado não chega à coluna `uuid` do banco, que o recusaria com um erro inesperado.

### Texto que chega ao banco

O PostgreSQL não guarda o caractere NUL (`\u0000`) num `text`. Uma string com ele, gravada numa coluna ou passada como parâmetro de uma consulta, faz a query falhar com `invalid byte sequence for encoding "UTF8": 0x00`, e a resposta é 500.

Os schemas do template não recusam o NUL num texto livre, como o `title` de uma tarefa: é um caso raro, que só afeta a requisição de quem o manda. Um projeto que precise do 400 acrescenta ao campo um `refine` que recuse `\u0000`. Um campo cujo formato já exclui o NUL (`z.email()`, `z.uuid()`, `z.enum()`) não precisa de nada.

## Erros

As respostas de erro saem do `ProblemDetailsFilter` e seguem a [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) (Problem Details for HTTP APIs).

### Formato

As respostas de erro têm `Content-Type: application/problem+json` e este corpo. A exceção é o 404 de uma URL fora de `/api`, que sai do adaptador em `text/plain`; veja [Prefixo e versão](#prefixo-e-versão).

| Campo | Tipo | Conteúdo |
|---|---|---|
| `type` | string | Identificador estável do problema: `/problems/<código>`. É o campo que o cliente deve usar para distinguir erros. |
| `title` | string | Nome do status HTTP (`Not Found`, `Conflict`). |
| `status` | number | Status HTTP da resposta. |
| `detail` | string | Explicação desta ocorrência, em inglês. Pode mudar; não serve para lógica do cliente. |
| `instance` | string | Caminho da requisição, sem a query string. |
| `requestId` | string | O mesmo valor do header `X-Request-Id`. |
| `errors` | array | Só em `validation_error`: itens `{ path, message }`, um por campo inválido. |

Exemplo de erro de validação:

```http
HTTP/1.1 400 Bad Request
Content-Type: application/problem+json
X-Request-Id: 0b0f6f0e-6a55-4a3b-9d4c-3a1f0e6f9c11

{
  "type": "/problems/validation_error",
  "title": "Bad Request",
  "status": 400,
  "detail": "The request is invalid.",
  "instance": "/api/v1/organizations/0198c0de-0000-7000-8000-000000000001/tasks",
  "requestId": "0b0f6f0e-6a55-4a3b-9d4c-3a1f0e6f9c11",
  "errors": [
    { "path": "title", "message": "Too small: expected string to have >=1 characters" }
  ]
}
```

O formato é publicado no documento OpenAPI como o [schema `ProblemDetails`](#schema-problemdetails), resposta `default` de toda operação.

### De onde vem cada resposta

| Exceção lançada | Status | Código do `type` |
|---|---|---|
| `ValidationException` (do `ValidationPipe`) | 400 | `validation_error` |
| Outra `HttpException` do Nest, inclusive um [erro de domínio](#erros-de-domínio) | o da exceção | o `errorCode` da exceção, quando ela tem um (`task_not_found`, `missing_credentials`); senão, o nome do status em minúsculas (`not_found`, `too_many_requests`) |
| Qualquer outra coisa | 500 | `internal_server_error` |

- Headers que quem lançou a exceção já pôs na resposta, como `WWW-Authenticate` e `Retry-After`, são mantidos.
- Num erro inesperado, o `detail` é sempre `An unexpected error occurred.`. A mensagem e a pilha originais vão só para o log.
- Toda resposta 5xx é registrada no log com o `requestId` e a exceção completa; veja [Erros 5xx](#erros-5xx).
- Se o erro acontece depois de a resposta já ter começado a ser enviada, a conexão é encerrada, porque o status e os headers não podem mais mudar.

### Erros de domínio

Um erro de domínio é uma exceção HTTP do Nest que a feature declara em `src/<feature>/<feature>.errors.ts`, com um `errorCode` estável:

```ts
export class TaskNotFoundError extends NotFoundException {
  constructor() {
    super('Task not found.', { errorCode: 'task_not_found' });
  }
}
```

| Exceção do Nest | Status | Quando usar |
|---|---|---|
| `NotFoundException` | 404 | O recurso não existe, ou quem chama não pode saber que existe. |
| `ConflictException` | 409 | A operação colide com o estado atual (um valor único já em uso). |
| `ForbiddenException` | 403 | Quem chama está identificado, mas não pode fazer a operação. |
| `UnprocessableEntityException` | 422 | A requisição é bem formada, mas quebra uma regra de negócio. |

- O `errorCode` é em snake_case e único na aplicação. Vira o `type` da resposta (`/problems/<errorCode>`) e é contrato com o cliente: não muda depois de publicado.
- A mensagem, em inglês, vira o `detail`.
- Uma exceção do Nest lançada sem `errorCode` responde com o código genérico do status (`not_found`), que não diz qual recurso faltou.

Para criar um, veja [Criar um erro de domínio](../how-to/criar-erro-de-dominio.md).

### Catálogo

Os problemas que a API pode responder hoje. Cada `errorCode` de erro de domínio novo entra nesta tabela.

| `type` | Status | Quando acontece |
|---|---|---|
| `/problems/validation_error` | 400 | Body, query ou parâmetro de rota não passa no schema, inclusive um `:id` que não é um UUID. Traz `errors`. |
| `/problems/bad_request` | 400 | Requisição mal formada, como um JSON que não fecha. |
| `/problems/missing_credentials` | 401 | A rota exige autenticação e a requisição veio sem token. Veja [Autenticação](autenticacao.md#respostas-401). |
| `/problems/unauthorized` | 401 | O token é inválido, venceu ou é de uma conta que não existe mais. |
| `/problems/invalid_credentials` | 401 | Login com email ou senha errados. |
| `/problems/invalid_refresh_token` | 401 | Refresh com token desconhecido, vencido, revogado ou já gasto. O cliente faz login de novo. |
| `/problems/forbidden` | 403 | O usuário autenticado não pode chamar a rota. Veja [Autorização](autorizacao.md#respostas). |
| `/problems/invitation_email_mismatch` | 403 | O convite é para outro email que o da conta logada; ele não é gasto. Veja [Aceitar](organizacoes.md#aceitar). |
| `/problems/email_unverified` | 403 | A rota exige email verificado e a conta ainda não confirmou o dela. Veja [Tarefas](tarefas.md#quem-pode-chamar). |
| `/problems/not_found` | 404 | A URL fica sob `/api` e não é de nenhuma rota. |
| `/problems/task_not_found` | 404 | A conta não tem tarefa com o ID. Veja [Tarefas](tarefas.md#tarefa-de-outra-conta). |
| `/problems/organization_not_found` | 404 | A conta não é membro da organização, ou ela não existe: a resposta não diz qual. Veja [Organizações](organizacoes.md#quem-pode-chamar). |
| `/problems/member_not_found` | 404 | O usuário da rota não é membro da organização. |
| `/problems/invitation_not_found` | 404 | A organização não tem convite pendente com o ID. |
| `/problems/user_not_found` | 404 | Nenhuma conta tem o email informado. Hoje só o comando `users:promote` lança o erro; nenhuma rota o responde. Veja [Usuários](usuarios.md#erros). |
| `/problems/email_already_registered` | 409 | O email já tem conta. |
| `/problems/task_title_taken` | 409 | A conta já tem uma tarefa com o título. |
| `/problems/already_member` | 409 | O email convidado já é de um membro da organização. |
| `/problems/last_owner` | 409 | A mudança deixaria a organização sem `owner`. Veja [Organizações](organizacoes.md#o-último-owner). |
| `/problems/payload_too_large` | 413 | O corpo da requisição passa do [limite do corpo](#limite-do-corpo). |
| `/problems/invalid_email_verification_token` | 422 | O token de verificação de email é desconhecido, já foi usado, venceu ou é de um endereço que a conta não tem mais. Veja [Autenticação](autenticacao.md#confirmar). |
| `/problems/invalid_password_reset_token` | 422 | O token de redefinição de senha é desconhecido, já foi usado, venceu ou é de uma conta que trocou de email ou de senha. Veja [Autenticação](autenticacao.md#trocar-a-senha). |
| `/problems/invalid_invitation_token` | 422 | O token do convite é desconhecido, venceu, foi cancelado, substituído ou já usado. Veja [Aceitar](organizacoes.md#aceitar). |
| `/problems/too_many_requests` | 429 | O cliente passou do limite de requisições. Traz o header `Retry-After`. Veja [Resposta ao limite](#resposta-ao-limite). |
| `/problems/internal_server_error` | 500 | Erro inesperado. |
| `/problems/email_delivery_failed` | 503 | O email do convite não saiu; o convite foi apagado e quem convidou tenta de novo. Veja [Convidar](organizacoes.md#convidar). |
| `/problems/service_unavailable` | 503 | `/health` ou `/ready` durante o encerramento, ou `/ready` com o banco fora do ar. Veja [Saúde e encerramento](saude.md). |

Outras exceções HTTP do Nest respondem com o código derivado do nome do status, conforme [De onde vem cada resposta](#de-onde-vem-cada-resposta).

## Logs

### Formato do log

| `NODE_ENV` | Saída |
|---|---|
| `production` | Um objeto JSON por linha. |
| `development` ou `test` | Texto legível do Nest, com cores. |

O nível `error` vai para stderr; os outros, para stdout. O processo não grava arquivos nem envia logs a outro destino: a plataforma coleta a saída.

Linha em JSON:

```json
{"level":"log","pid":4012,"timestamp":1796140371928,"message":"GET /api/v1/organizations/:organizationId/tasks/:id 200 3ms","context":"HTTP","method":"GET","route":"/api/v1/organizations/:organizationId/tasks/:id","status":200,"durationMs":3,"requestId":"09e498fa-4c07-4ca0-8b42-ae9a63042a5b"}
```

| Campo | Conteúdo |
|---|---|
| `level` | `log`, `warn`, `error`, `fatal`, `debug` ou `verbose`. |
| `pid` | ID do processo. |
| `timestamp` | Milissegundos desde 1970 (UTC). |
| `message` | A mensagem. |
| `context` | Nome passado a `new Logger(...)`, em geral a classe. |
| `error` | O erro logado, com `name`, `message`, `stack` e a cadeia de `cause`. |
| demais campos | Os campos do objeto passado depois da mensagem. |

Um campo com o nome de um campo da própria linha (`message`, `level`, `context`) é descartado.

O logger é criado por `createAppLogger`, em `src/http/app-logger.ts`, e instalado em `src/main.ts`. As linhas do boot ficam retidas até ele ser instalado. Uma falha anterior a isso, como uma variável de ambiente inválida, sai em texto mesmo em produção.

### Mascaramento

Estas chaves têm o valor trocado por `[REDACTED]`, em qualquer profundidade do objeto logado e sem diferenciar maiúsculas de minúsculas: `password`, `passwordHash`, `authorization`, `cookie`, `set-cookie`, `secret`, `accessToken`, `refreshToken` e `token`.

- A chave inteira tem que coincidir: `token` não cobre `resetToken`.
- O mascaramento vale para o objeto de campos e para objetos e erros logados. Não vale para a mensagem em string nem para o stack trace.

### Linha por requisição

O `requestLogMiddleware` escreve uma linha quando a resposta termina, com o contexto `HTTP`.

| Campo | Conteúdo |
|---|---|
| `method` | Método HTTP. |
| `route` | Padrão da rota (`/api/v1/organizations/:organizationId/tasks/:id`). Os arquivos estáticos do Swagger UI (CSS, `swagger-ui-bundle.js`, favicons), servidos sob `/docs` sem rota, saem como `/docs/*`, inclusive o 304 do navegador que revalida o cache; a página `/docs`, o `swagger-ui-init.js` e o `/docs-json` são rotas e saem com o próprio caminho. `unmatched` quando a requisição não chegou a um handler nem a um arquivo (URL desconhecida, inclusive um arquivo inexistente sob `/docs`, método errado, body ilegível). |
| `status` | Status da resposta. |
| `durationMs` | Milissegundos entre a chegada da requisição e o fim da resposta. |
| `requestId` | O mesmo valor do header `X-Request-Id`. |
| `userId` | ID do usuário autenticado (`req.user.id`). Ausente em requisição anônima. |

A mensagem repete os principais: `GET /api/v1/organizations/:organizationId/tasks/:id 200 3ms`.

- O nível é `error` para status 500 ou maior e `log` para os demais.
- A linha é escrita no evento `finish` da resposta. Uma requisição que o cliente abandona antes da resposta, ou uma resposta cortada no meio do envio, não gera a linha.
- O caminho da URL e a query string nunca são logados: só o padrão da rota. Um middleware montado num caminho que responde sozinho só deixa o caminho da montagem no log se ele estiver em `STATIC_MOUNTS`, de `src/http/request-log.middleware.ts`: o `req.baseUrl` é o trecho da URL que casou, e uma montagem com parâmetro (`files/:token`) levaria o valor dele. Acrescente lá só caminhos literais, como o de um `useStaticAssets` novo.
- Respostas recusadas por guards, pela validação ou por rota inexistente também geram a linha.
- Uma URL malformada, que o servidor recusa com 400 antes de qualquer middleware, não gera a linha.

### Erros 5xx

Uma resposta 5xx gera duas linhas de nível `error` com o mesmo `requestId`:

| Contexto | Conteúdo |
|---|---|
| `HTTP` | A linha da requisição. |
| `ProblemDetailsFilter` | `Request failed with <status>`, com `requestId`, `status` e o erro em `error`, incluindo a cadeia de `cause`. Um valor lançado que não é um `Error` vai no campo `thrown`. |

Isso vale para todo 503, inclusive o de uma verificação de saúde que falha e o das verificações durante o encerramento; veja [Saúde e encerramento](saude.md#resposta-de-falha).

### Escrever um log

```ts
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class ExampleService {
  private readonly logger = new Logger(ExampleService.name);

  capture(orderId: string, amount: number) {
    this.logger.log('Payment captured', { orderId, amount });
  }
}
```

- Os dados vão no objeto depois da mensagem, nunca interpolados nela: viram campos consultáveis e passam pelo mascaramento.
- Um erro vai inteiro: `this.logger.error('Charge failed', error, { orderId })`.

## OpenAPI

A documentação da API é gerada pelo `@nestjs/swagger`.

### Rotas da documentação

| Rota | Conteúdo |
|---|---|
| `GET /docs` | Swagger UI, a página que mostra a API e permite chamá-la. Os arquivos da página ficam sob `/docs/`. |
| `GET /docs-json` | O documento OpenAPI 3.0, em JSON. |

As duas ficam fora de `/api/v1`. O documento não é servido em YAML. Ele é montado na primeira requisição a uma dessas rotas e reaproveitado nas seguintes.

### Ligar e desligar

A variável `OPENAPI_ENABLED` aceita `true` ou `false`.

| `OPENAPI_ENABLED` | `NODE_ENV` | Documentação |
|---|---|---|
| `true` | qualquer | ligada |
| `false` | qualquer | desligada |
| não definida | `development` ou `test` | ligada |
| não definida | `production` | desligada |

Desligada, `/docs` e `/docs-json` respondem 404, como qualquer URL inexistente [fora de `/api`](#prefixo-e-versão).

`NODE_ENV` tem `development` como padrão: um deploy que não define `NODE_ENV=production` nem `OPENAPI_ENABLED=false` publica a documentação.

### O que entra no documento

| Parte | Origem |
|---|---|
| Caminhos e métodos | Os controllers da aplicação. As rotas de negócio aparecem com o prefixo, como `/api/v1/organizations/{organizationId}/tasks`. |
| Corpo, query e parâmetros de rota | O schema Zod de `@Body/@Query/@Param({ schema })`, o mesmo que valida a requisição. |
| Respostas de erro | Toda operação tem a resposta `default` em `application/problem+json`, com o schema `ProblemDetails`. |
| `operationId` | `<Controller>_<método>_api_v<versão>`, como `TasksController_create_api_v1`. |
| Autenticação | O esquema `bearer`, exigido nas operações marcadas com `@ApiBearerAuth()`. Veja [Autenticação no documento](#autenticação-no-documento). |

- Um parâmetro sem `schema` não tem o formato descrito.
- Um schema com um tipo sem equivalente em JSON Schema (`z.date()`, `z.coerce.date()`, `z.bigint()`) impede a montagem do documento, e `/docs-json` responde 500. Use em `@Body/@Query/@Param` schemas que o JSON Schema representa, como `z.iso.datetime()` para uma data.
- As respostas de sucesso não são derivadas do código: declare-as no handler com os decorators do `@nestjs/swagger`, como `@ApiOkResponse()`. Uma resposta declarada no handler prevalece sobre a `default`.
- Um schema Zod vira o corpo da resposta com `@ApiOkResponse({ description, standardSchema })`: o Nest o converte na variante `output`, sem configuração. O nome e o `example` vão no próprio schema, com `.meta({ id: 'OrganizationResponse', example })`: o schema vira um componente de `components.schemas`, que as rotas referenciam com `$ref`, e o exemplo aparece no Swagger UI; uma lista usa `pageResponseSchema(item)`, de `src/http/pagination.ts`. Uma resposta sem corpo leva `@ApiNoContentResponse({ description })`. Hoje só `organizations` declara as respostas assim; veja [Organizações](organizacoes.md#rotas).

### Autenticação no documento

O documento declara o esquema `bearer` (HTTP, `bearerFormat: JWT`), com `addBearerAuth()` em `src/http/openapi.ts`. Por isso o Swagger UI mostra o botão **Authorize**. Cole nele o `accessToken` de `POST /api/v1/auth/login`, sem o prefixo `Bearer`, e as chamadas feitas pela página passam a levar `Authorization: Bearer <token>`. O token vale 15 minutos.

O Swagger não lê o [guard global](autenticacao.md#rotas-fechadas-por-padrão). Uma rota fechada pede o token no documento com `@ApiBearerAuth()`, do `@nestjs/swagger`, no controller ou no método: a operação ganha `security: [{ bearer: [] }]`, e o Swagger UI mostra o cadeado nela. Num controller só de rotas fechadas, marque o controller, como em `tasks`, `users` e `organizations`. Num controller com rotas dos dois tipos, marque método por método, como em `auth` (`logout` e `email/verification`). Uma rota `@Public()` não leva o decorator.

O `test/openapi.e2e-spec.ts` chama cada operação do documento sem token e confere que as que pedem o token são exatamente as que o guard recusa, com o 401 `missing_credentials`. Uma rota fechada sem `@ApiBearerAuth()`, ou uma pública com ele, faz o teste falhar.

### Schema `ProblemDetails`

O componente `ProblemDetails` descreve o corpo de toda resposta de erro. Ele é gerado de `problemDetailsSchema`, em `src/http/problem-details.schema.ts`, o mesmo schema que dá o tipo usado pelo filtro de erros, então o documento e as respostas não divergem. O schema é aberto: um problema pode trazer campos além dos listados. Os campos estão em [Formato](#formato).

## Nos testes

Os testes e2e criam a aplicação com `createTestApp`, de `test/create-test-app.ts`, que usa o mesmo adaptador e a mesma configuração de `main.ts`:

```ts
import { createTestApp } from './create-test-app.js';

app = await createTestApp({ imports: [AppModule] });
```

A função recebe os metadados de um módulo de teste (`imports`, `controllers`, `providers`), cria a aplicação com `createHttpAdapter`, chama `configureApp` e `app.init()`. Sem um `NodeAdapter`, o Nest tenta carregar o Express, que não está instalado, e o teste falha. Feche a aplicação com `app.close()` ao fim da suíte.

O que muda em relação a `main.ts`:

| Peça | Nos testes |
|---|---|
| Logger | O padrão do Nest: os testes não passam por `main.ts`, onde o logger da aplicação é instalado. |
| Limite de requisições | Desligado, porque uma suíte faz, de um endereço só, mais requisições do que um cliente pode. |
| Transporte de email | Um em memória, lido com `mailbox(app)`. Veja [Email](email.md). |
| `PasswordHasher` | Um de custo baixo. Veja [Autenticação](autenticacao.md#nos-testes). |
| Banco | O do arquivo de teste, no lugar do de `DATABASE_URL`, sobrescrevendo o namespace `databaseConfig.KEY`. Veja [Testes](testes.md#banco-dos-testes-de-integração-e-e2e). |

O Vitest fixa `CORS_ORIGINS` vazia, `OPENAPI_ENABLED` não definida e `TRUST_PROXY=false`. Com `NODE_ENV` igual a `test`, o CORS fica desligado, a documentação ligada e nenhum proxy é confiável. Para testar outro valor, passe-o na opção `http` de `createTestApp`, com os campos do namespace `http`. O valor vale para o pipeline e para os providers que injetam o namespace:

```ts
app = await createTestApp(
  { imports: [AppModule] },
  { http: { corsOrigins: ['https://app.example.com'], openapiEnabled: false } },
);
```

Para testar com o limite de requisições ligado, passe `rateLimit: true`: `createTestApp({ imports: [AppModule] }, { rateLimit: true })`. É o que faz `test/http-pipeline.e2e-spec.ts`, que cobre o 429 com `Retry-After`, a contagem por usuário, o limite padrão e o de cada rota de `/auth` (pelos headers `X-RateLimit-Limit` e `X-RateLimit-Reset`) e as verificações de saúde sem limite. Os contadores duram enquanto a aplicação de teste existir, e todas as requisições de um arquivo saem do mesmo endereço: um teste que esgota um limite usa uma rota ou um usuário só dele.

## Decisões

- O uso do `NodeAdapter` no lugar do Express: [ADR 0002](../adr/0002-usar-nodeadapter-em-vez-de-express.md).
- O uso do logger do Nest: [ADR 0007](../adr/0007-usar-consolelogger-em-vez-de-pino.md).
- O formato de erro e as exceções com `errorCode`: [ADR 0011](../adr/0011-responder-erros-em-rfc-9457-com-excecoes-do-nest-e-errorcode.md).
