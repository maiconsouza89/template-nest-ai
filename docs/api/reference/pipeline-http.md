# Pipeline HTTP

Referência de como a aplicação sobe e do que toda requisição atravessa: [inicialização](#inicialização), [prefixo e versão](#prefixo-e-versão), [request ID](#request-id), [segurança](#segurança), [limite de requisições](#limite-de-requisições), [validação de entrada](#validação-de-entrada), [erros](#erros), [logs](#logs), [OpenAPI](#openapi) e o que muda [nos testes](#nos-testes). Quase tudo é aplicado por `configureApp` (`apps/api/src/configure-app.ts`), então vale igual em produção e nos testes e2e.

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/src/main.ts` | Cria a aplicação com o adaptador de `createHttpAdapter` e `bufferLogs`, chama `configureApp`, liga os hooks de encerramento e escuta. |
| `apps/api/src/configure-app.ts` | `createHttpAdapter(config)` cria o adaptador HTTP com os proxies confiáveis; `configureApp(app, config)` aplica a configuração global da aplicação. |
| `apps/api/src/app.module.ts` | Módulo raiz. Importa o `LoggingModule` antes dos módulos que registram middleware e o `RateLimitModule` depois do `AuthenticationModule`. |
| `apps/api/src/config/http.config.ts` | Namespace `http` (`corsOrigins`, `openapiEnabled`, `trustProxy`). Veja [Configuração](configuracao.md). |
| `apps/api/src/http/request-id.middleware.ts` | `requestIdMiddleware` e `ensureRequestId`. |
| `apps/api/src/http/logging.module.ts` | `LoggingModule`: o Pino, pelo `nestjs-pino`, com o mascaramento dos headers, as verificações de saúde fora da linha por requisição e o destino `LOG_DESTINATION`. |
| `apps/api/src/http/rate-limit.module.ts` | `RateLimitModule`: registra o `ThrottlerModule`, com o limite padrão e quem é o cliente (`getTracker`), e o guard global. |
| `apps/api/src/auth/auth.controller.ts` | Os limites de `register`, `login`, `email/verification` e `password/forgot`, com `@Throttle()`. |
| `apps/api/src/organizations/organizations.controller.ts` e `invitation-preview.controller.ts` | Os limites da criação de uma organização, do envio do logo, do convite e do preview dele, com `@Throttle()`. |
| `apps/api/src/users/users.controller.ts` | O limite do envio da foto da conta, com `@Throttle(IMAGE_UPLOAD_RATE_LIMIT)`. |
| `apps/api/src/storage/image-upload.ts` | `IMAGE_UPLOAD_RATE_LIMIT`, o limite dos envios de imagem, e `@ImageUpload()`, o corpo `multipart/form-data` com o limite do arquivo. Veja [Armazenamento](armazenamento.md#envio-da-imagem). |
| `apps/api/src/health/health.controller.ts` | `@SkipThrottle()` nas verificações de saúde. |
| `apps/api/src/http/validation.pipe.ts` | `ValidationPipe` e `ValidationException`. |
| `apps/api/src/http/problem-details.filter.ts` | `ProblemDetailsFilter`, o filtro global de erros. |
| `apps/api/src/http/problem-details.schema.ts` | `problemDetailsSchema` e os tipos `ProblemDetails` e `ValidationIssue`. |
| `apps/api/src/http/openapi.ts` | `setupOpenApi(app)`: monta o documento OpenAPI e registra as rotas da documentação. |
| `apps/api/src/http/pagination.ts` | `pageQuerySchema`, a query string das rotas de lista. Veja [Banco de dados](banco-de-dados.md#listas-paginadas). |
| `apps/api/test/create-test-app.ts` | `createTestApp`, a aplicação dos testes e2e, e `logs(app)`, as linhas de log dela. Veja [Nos testes](#nos-testes). |
| `apps/api/test/http-pipeline.e2e-spec.ts` | Testes e2e do prefixo, do request ID, dos erros, da linha de log, dos headers de segurança, do CORS, do limite de requisições e da documentação. |

## Inicialização

### Ambiente

| Item | Valor | Onde está definido |
|---|---|---|
| Node.js | 26 ou mais novo | `.nvmrc` (`26`) e `engines.node` (`>=26`) no `apps/api/package.json` |
| Tipos do Node | `@types/node` 26 | `apps/api/package.json` |
| Módulos | ESM (`"type": "module"`) | `apps/api/package.json` |
| Executor de testes | Vitest 5 | `apps/api/package.json` |
| Licença | MIT | `LICENSE` e `license` no `package.json` |

O nome do pacote, a licença e os demais valores com a identidade do template mudam num projeto novo; veja [Começar um projeto a partir do template](../../how-to/comecar-um-projeto-a-partir-do-template.md).

### Adaptador HTTP

A aplicação usa o `NodeAdapter`, do pacote `@nestjs/platform-node`, e o tipo da aplicação é `NestNodeApplication`. O pacote `@nestjs/platform-express` não está instalado.

```ts
function createHttpAdapter(config: HttpConfig): NodeAdapter
```

`createHttpAdapter` cria o adaptador com os [proxies confiáveis](#proxies-confiáveis) de `TRUST_PROXY`, uma opção que só o construtor do adaptador aceita; por isso ela fica aqui e não em `configureApp`. `main.ts` e os testes e2e criam o adaptador por ela. `HttpConfig` é o tipo do namespace `http`; veja [Configuração](configuracao.md#namespaces).

### Endereço e porta

| Parâmetro | Valor | Origem |
|---|---|---|
| Endereço | `0.0.0.0` | fixo em `apps/api/src/main.ts` |
| Porta | `4000` por padrão | variável de ambiente `PORT`, lida do namespace `app` |

O ambiente é validado antes de a aplicação escutar: com uma variável inválida o processo termina com código 1. Veja [Configuração](configuracao.md).

A aplicação sobe sem se conectar ao banco e sem aplicar migrations. Veja [Banco de dados](banco-de-dados.md).

### `configureApp(app, config)`

```ts
function configureApp(app: NestNodeApplication, config: HttpConfig): void
```

Ponto único da configuração global da aplicação. É chamado em dois lugares:

- em `apps/api/src/main.ts`, antes de `app.listen()`;
- nos testes e2e, antes de `app.init()`.

A aplicação de teste não executa `main.ts`, então o que for configurado fora de `configureApp` não existe nos testes e2e.

O que a função aplica, nesta ordem:

| Configuração | Efeito |
|---|---|
| `app.useLogger(app.get(Logger))`, do `nestjs-pino` | Instala o [logger](#logs) e solta as linhas do boot retidas por `bufferLogs`. |
| Prefixo global `api`, sem `health` e `ready`, e versionamento por URI com a versão padrão `1` | [Prefixo e versão](#prefixo-e-versão). |
| `keepAliveTimeout` e `headersTimeout` do servidor | Conexões ociosas abertas por 65 segundos. Veja [Saúde e encerramento](saude.md#conexões-ociosas). |
| `requestIdMiddleware` | [Request ID](#request-id) em toda resposta. |
| `helmet` | [Headers de segurança](#headers-de-segurança) em toda resposta. |
| `app.enableCsrfProtection()` | Recusa com 403 a escrita que um navegador manda de outra origem. Veja [Proteção contra CSRF](#proteção-contra-csrf). |
| CORS, quando `CORS_ORIGINS` lista alguma origem | Libera as origens listadas. Veja [CORS](#cors). |
| `ValidationPipe` global | [Validação de entrada](#validação-de-entrada) dos parâmetros que declaram `schema`. |
| `ProblemDetailsFilter` global | [Erros](#erros) em `application/problem+json`. |
| `setupOpenApi`, quando a documentação está ligada | Swagger UI em `/docs` e documento em `/docs-json`. Veja [OpenAPI](#openapi). |

Ficam fora de `configureApp` o [limite do corpo](#limite-do-corpo), padrão do adaptador, os [proxies confiáveis](#proxies-confiáveis), opção do adaptador, e o [limite de requisições](#limite-de-requisições), um guard global registrado por módulo.

### Scripts

| Script | O que faz |
|---|---|
| `pnpm build` | Compila para `dist/` e copia os templates de email. |
| `pnpm start:dev` | Sobe a aplicação recompilando a cada mudança, com o log legível pelo `pino-pretty`. |
| `pnpm --filter api start:prod` | Roda `dist/main`. A imagem de produção roda o mesmo arquivo; veja [Entrega](../../reference/entrega.md#imagem-de-produção). |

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

Uma URL que não é de nenhuma rota responde 404. Dentro de `/api`, a resposta é o problema [`not_found`](#catálogo). Fora de `/api`, o Nest não entrega a requisição ao filtro de erros: a resposta é a do adaptador, em `text/plain` (`Cannot GET /x`), ainda com o `X-Request-Id` e os headers de segurança, mas sem a [linha de log](#linha-por-requisição).

## Request ID

Toda resposta tem o header `X-Request-Id`.

| Requisição | Valor devolvido |
|---|---|
| Traz `X-Request-Id` com 1 a 128 caracteres entre letras, dígitos, `_`, `.` e `-` | o mesmo valor |
| Não traz o header, ou o valor é inválido | um UUID novo |

O ID é atribuído por um middleware, antes de guards e pipes, então respostas recusadas por um guard também o têm. Quando a requisição falha antes do middleware (uma URL malformada, por exemplo), o filtro de erros atribui o ID. Nos [problemas](#formato) ele se repete no campo `requestId` do corpo, e nos [logs](#logs), no campo `reqId` de toda linha escrita durante a requisição. `ensureRequestId(req, res)` devolve o ID da requisição; o middleware o grava em `req.id`, que o logger usa.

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

Uma origem de `CORS_ORIGINS` também passa pela [proteção contra CSRF](#proteção-contra-csrf), mas não faz login: a sessão é um cookie que só o servidor do web guarda. Veja [Outra origem](autenticacao.md#outra-origem).

### Proteção contra CSRF

`app.enableCsrfProtection({ trustedOrigins: corsOrigins })`, do `@nestjs/common`, roda antes de todo middleware, guard e handler. Ela recusa com 403, no [formato de erro](#erros), um `POST`, `PUT`, `PATCH` ou `DELETE` que o navegador declara vindo de outra origem, numa rota pública ou fechada.

| Requisição | Resultado |
|---|---|
| `GET`, `HEAD` ou `OPTIONS` | Passa. |
| Sem `Sec-Fetch-Site` nem `Origin`: o servidor do web, `curl`, um script | Passa. |
| `Sec-Fetch-Site: same-origin` ou `none`, ou `Origin` igual ao `Host` | Passa. |
| `Origin` listado em `CORS_ORIGINS` | Passa. |
| Outra, com `Sec-Fetch-Site` ou `Origin` de outro site | 403 `forbidden`. |

- É o que impede uma página de outro site de usar o cookie da sessão. O pacote de autenticação também ignora o cookie numa escrita de outra origem; veja [Outra origem](autenticacao.md#outra-origem).
- Um navegador só manda `Sec-Fetch-Site` para origens seguras (HTTPS ou `localhost`). Sem ele, o `Origin` é comparado com o `Host` que a API recebe, e não com o `X-Forwarded-Host`: atrás de um proxy que reescreve o `Host`, preserve o header ou liste a origem pública em `CORS_ORIGINS`. O servidor do web não é afetado, porque não manda nenhum dos dois.

### Limite do corpo

O corpo de uma requisição, em JSON ou `application/x-www-form-urlencoded`, pode ter até 100 kB (102 400 bytes), medidos depois de descomprimido. Acima disso a resposta é 413, com o problema [`payload_too_large`](#catálogo). É o limite padrão do `NodeAdapter`; `configureApp` não o altera.

Um corpo `multipart/form-data` não passa por esse limite: só as rotas com `@ImageUpload()` o aceitam, e o Multer delas, em memória, aceita um arquivo de até 2 MB no campo `image` e até 5 campos de texto pequenos (1 KB cada, 6 partes no total), que a rota ignora. O arquivo acima de 2 MB responde 422 [`invalid_image`](#catálogo), e não 413; mais de 5 campos de texto, 400. Veja [Armazenamento](armazenamento.md#envio-da-imagem).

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
| `POST /users/me/password` | 10 por minuto | usuário |
| `DELETE /users/me` | 10 por minuto | usuário |
| `POST /organizations` | 10 a cada 10 minutos | usuário |
| `POST /organizations/:organizationId/invitations` | 10 a cada 10 minutos | usuário |
| `POST /organizations/invitations/preview` | 10 por minuto | endereço IP |
| `PUT /users/me/photo` e `PUT /organizations/:organizationId/logo`, somados | 10 por minuto | usuário |
| `GET /health` e `GET /ready` | sem limite | |

- O contador é por rota e por cliente, o padrão do `@nestjs/throttler`: 100 chamadas a uma rota não gastam o limite de outra. A exceção são os dois envios de imagem, que dividem um contador por conta: a chave de `IMAGE_UPLOAD_RATE_LIMIT` (`image-upload:<cliente>`) deixa a rota de fora. Seis fotos e cinco logos num minuto dão 429 no 11º envio.
- Uma rota com limite próprio troca o limite padrão pelo dela.
- `/docs` e `/docs-json` não passam pelo limite.
- Os valores são constantes do código: o padrão está em `apps/api/src/http/rate-limit.module.ts`, os das rotas de `auth` estão em `apps/api/src/auth/auth.controller.ts`, o da troca de senha e o da exclusão da conta, em `apps/api/src/account/account-password.controller.ts` e `account-deletion.controller.ts`, os da criação de uma organização e do convite, em `apps/api/src/organizations/organizations.controller.ts`, o dos envios de imagem, em `apps/api/src/storage/image-upload.ts`, e o do preview, em `apps/api/src/organizations/invitation-preview.controller.ts`. Não há variável de ambiente.

O cadastro e o login têm limite próprio porque cada chamada custa um hash de senha, cerca de 0,3 s e 128 MiB numa das 4 threads da threadpool do libuv. A troca de senha e a exclusão da conta, pelo mesmo custo e porque cada chamada é uma tentativa de adivinhar a senha da conta: o limite conta pela conta, de qualquer endereço. O reenvio do email de verificação e o pedido de redefinição de senha, porque cada chamada pode enviar um email: o login não exige email verificado, e sem o limite uma conta mandaria emails à vontade para um endereço que não é dela. O preview do convite é público e não gasta nada: o limite impede alguém de testar tokens em massa. A [criação de uma organização](organizacoes.md#criar-uma-organização), para conter o que uma conta acumula. O envio de uma foto ou de um logo, porque cada chamada decodifica e reprocessa uma imagem e grava um arquivo no bucket; remover a imagem só tem o limite padrão. A transferência da propriedade e a exclusão de uma organização não têm limite próprio.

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

Para um limite que valha entre instâncias, passe um armazenamento compartilhado (Redis) na opção `storage` do `ThrottlerModule.forRoot`, em `apps/api/src/http/rate-limit.module.ts`. O template não traz esse armazenamento.

### O que o limite não cobre

- Tentativas de senha contra uma mesma conta a partir de muitos endereços: o limite do login é por endereço. Não há bloqueio de conta por tentativas.
- `POST /auth/logout`, `POST /auth/email/verify` e `POST /auth/password/reset` só têm o limite padrão.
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
- **Uma união** (`z.union`, `z.xor`) que nenhuma opção aceita responde com os erros da opção de que o valor chegou mais perto, e não com um erro só no body. A mais perto é a que pede menos campos que o valor não tem; no empate, a com menos erros. O cadastro com `organizationName` e uma senha curta recebe só o erro em `password`, e nenhum sobre o `invitationToken` da outra forma. Opções igualmente perto dão todos os erros delas, sem repetir: sem nenhum dos dois campos, o cadastro recebe um erro em cada. Uma `z.xor` que mais de uma opção aceita responde um erro só, com o caminho `body`. O `ValidationPipe` lê o valor para isso: a `exceptionFactory` só lança os erros do schema, e o `transform` monta a resposta.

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
| `ValidationException` (do `ValidationPipe`) | 400 | `validation_error`, o `errorCode` dela |
| Outra `HttpException` do Nest, inclusive um [erro de domínio](#erros-de-domínio) | o da exceção | o `errorCode` da exceção, quando ela tem um (`task_not_found`, `missing_credentials`); senão, o nome do status em minúsculas (`not_found`, `too_many_requests`) |
| Qualquer outra coisa | 500 | `internal_server_error` |

- Headers que quem lançou a exceção já pôs na resposta, como `WWW-Authenticate` e `Retry-After`, são mantidos.
- Num erro inesperado, o `detail` é sempre `An unexpected error occurred.`. A mensagem e a pilha originais vão só para o log.
- Toda resposta 5xx é registrada no log com o request ID e a exceção completa; veja [Erros 5xx](#erros-5xx).

### Erros de domínio

Um erro de domínio é uma exceção HTTP do Nest que a feature declara em `apps/api/src/<feature>/<feature>.errors.ts`, com um `errorCode` estável:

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
| `/problems/current_session` | 400 | A sessão a encerrar é a da própria requisição: encerrá-la é sair, o que o logout faz. Veja [Conta](conta.md#sessões). |
| `/problems/bad_request` | 400 | Requisição mal formada, como um JSON que não fecha. |
| `/problems/missing_credentials` | 401 | A rota exige autenticação e a requisição veio sem sessão válida: sem cookie, com um token desconhecido, de uma sessão vencida ou terminada, ou de uma conta que não existe mais. Veja [Autenticação](autenticacao.md#respostas-401). |
| `/problems/invalid_credentials` | 401 | Login com email ou senha errados. |
| `/problems/forbidden` | 403 | O usuário autenticado não pode chamar a rota (veja [Autorização](autorizacao.md#respostas)), ou um navegador mandou uma escrita de outra origem (veja [Proteção contra CSRF](#proteção-contra-csrf)). |
| `/problems/invitation_email_mismatch` | 403 | O convite é para outro email que o da conta logada; ele não é gasto. Veja [Aceitar](organizacoes.md#aceitar). |
| `/problems/email_unverified` | 403 | A rota exige email verificado e a conta ainda não confirmou o dela. Veja [Tarefas](tarefas.md#quem-pode-chamar). |
| `/problems/not_found` | 404 | A URL fica sob `/api` e não é de nenhuma rota. |
| `/problems/task_not_found` | 404 | A organização não tem tarefa com o ID. Veja [Tarefas](tarefas.md#tarefa-de-outra-organização). |
| `/problems/organization_not_found` | 404 | A conta não é membro da organização, ou ela não existe, por nunca ter existido ou por ter sido [excluída](organizacoes.md#excluir-a-organização): a resposta não diz qual. Veja [Organizações](organizacoes.md#quem-pode-chamar). |
| `/problems/member_not_found` | 404 | O usuário da rota, ou o `userId` de uma transferência de propriedade, não é membro da organização. |
| `/problems/session_not_found` | 404 | A sessão a encerrar é de outra conta, já terminou ou nunca existiu: a resposta não diz qual. Veja [Conta](conta.md#sessões). |
| `/problems/invitation_not_found` | 404 | A organização não tem convite pendente com o ID. |
| `/problems/user_not_found` | 404 | Nenhuma conta tem o email informado. Hoje só o comando `users:promote` lança o erro; nenhuma rota o responde. Veja [Usuários](usuarios.md#erros). |
| `/problems/email_already_registered` | 409 | O email já tem conta. |
| `/problems/task_title_taken` | 409 | A organização já tem uma tarefa com o título. |
| `/problems/already_member` | 409 | O email convidado já é de um membro da organização. |
| `/problems/already_owner` | 409 | O membro que receberia a propriedade da organização já é `owner` dela; os papéis não mudam. Veja [Transferir a propriedade](organizacoes.md#transferir-a-propriedade). |
| `/problems/last_owner` | 409 | A mudança deixaria a organização sem `owner`. Veja [O último owner](organizacoes.md#o-último-owner). |
| `/problems/sole_owner` | 409 | A conta a excluir é a única `owner` de uma organização com outros membros; nada muda. A resposta não lista as organizações: a prévia lista. Veja [Organizações](organizacoes.md#na-exclusão-de-uma-conta). |
| `/problems/payload_too_large` | 413 | O corpo da requisição passa do [limite do corpo](#limite-do-corpo). |
| `/problems/assignee_not_member` | 422 | O responsável de uma tarefa não é membro da organização dela, ou não é conta nenhuma; nada é gravado. Veja [Tarefas](tarefas.md#responsável). |
| `/problems/invalid_password` | 422 | A senha que confirma a troca de senha ou a exclusão da conta não é a da conta; nada muda. Veja [Conta](conta.md). |
| `/problems/invalid_email_verification_token` | 422 | O token de verificação de email é desconhecido, já foi usado, venceu ou é de um endereço que a conta não tem mais. Veja [Autenticação](autenticacao.md#confirmar). |
| `/problems/invalid_password_reset_token` | 422 | O token de redefinição de senha é desconhecido, já foi usado, venceu ou é de uma conta que trocou de email ou de senha. Veja [Autenticação](autenticacao.md#trocar-a-senha). |
| `/problems/invalid_image` | 422 | O arquivo enviado como foto ou logo não é JPEG, PNG nem WebP pelos bytes, não se decodifica, passa de 25 megapixels ou de 2 MB; nada muda. Veja [Armazenamento](armazenamento.md#tratamento-da-imagem). |
| `/problems/invalid_invitation_token` | 422 | O token do convite é desconhecido, venceu, foi cancelado, substituído ou já usado. Veja [Aceitar](organizacoes.md#aceitar). |
| `/problems/too_many_requests` | 429 | O cliente passou do limite de requisições. Traz o header `Retry-After`. Veja [Resposta ao limite](#resposta-ao-limite). |
| `/problems/internal_server_error` | 500 | Erro inesperado. |
| `/problems/email_delivery_failed` | 503 | O email do convite não saiu; o convite foi apagado e quem convidou tenta de novo. Veja [Convidar](organizacoes.md#convidar). |
| `/problems/storage_unavailable` | 503 | O bucket não guardou a foto ou o logo enviado; nada muda, e o cliente tenta de novo. Veja [Falhas do bucket](armazenamento.md#falhas-do-bucket). |
| `/problems/service_unavailable` | 503 | `/health` ou `/ready` durante o encerramento, ou `/ready` com o banco fora do ar. Veja [Saúde e encerramento](saude.md). |

Outras exceções HTTP do Nest respondem com o código derivado do nome do status, conforme [De onde vem cada resposta](#de-onde-vem-cada-resposta).

## Logs

O log é escrito pelo [Pino](https://github.com/pinojs/pino), por meio do `nestjs-pino`, configurado em `LoggingModule` (`apps/api/src/http/logging.module.ts`). O código das features só usa o `Logger` de `@nestjs/common`.

### Formato do log

Um objeto JSON por linha, em stdout, em qualquer `NODE_ENV`, com os campos padrão do Pino. O processo não grava arquivos nem envia logs a outro destino: a plataforma coleta a saída. Em desenvolvimento, `pnpm dev`, `pnpm start:dev` e `pnpm --filter api start:debug` passam a saída pelo `pino-pretty`, que a mostra como texto legível, uma linha por entrada, conforme `apps/api/.pino-prettyrc`:

```text
[14:02:11.318] INFO: [NestApplication] Nest application successfully started
[14:02:15.902] INFO: request completed POST /api/auth/login 200 12ms {"reqId":"09e498fa-4c07-4ca0-8b42-ae9a63042a5b"}
```

O `pino-pretty` só muda o que aparece no terminal: esconde `pid`, `hostname`, `req` e `res` (com os headers) e resume a [linha por requisição](#linha-por-requisição) em método, URL, status e duração. O JSON que o processo escreve continua completo. Para ver uma linha inteira, rode sem o `pino-pretty`: `pnpm --filter api exec nest start --watch`.

```json
{"level":50,"time":1796140371928,"pid":4012,"hostname":"api-1","reqId":"09e498fa-4c07-4ca0-8b42-ae9a63042a5b","context":"OrganizationsService","invitationId":"0198c0de-...","msg":"Could not delete an invitation whose email failed"}
```

| Campo | Conteúdo |
|---|---|
| `level` | Número: 10 `trace`, 20 `debug`, 30 `info`, 40 `warn`, 50 `error`, 60 `fatal`. `logger.log` escreve 30 e `logger.verbose`, 10. |
| `time` | Milissegundos desde 1970 (UTC). |
| `pid`, `hostname` | Processo e máquina. |
| `msg` | A mensagem. |
| `context` | Nome passado a `new Logger(...)`, em geral a classe. |
| `reqId` | O [request ID](#request-id), em toda linha escrita durante uma requisição. É o mesmo valor do `requestId` do corpo de erro. |
| `err` | O erro logado, com `type`, `message`, `stack` e as demais propriedades dele. A cadeia de `cause` entra na mensagem (`outer: inner`) e no stack (`caused by: ...`). |
| demais campos | Os campos do objeto passado antes da mensagem. |

As linhas do boot ficam retidas (`bufferLogs`) até `configureApp` instalar o logger. Uma falha anterior a isso, como uma variável de ambiente inválida, sai no texto do Nest.

### Mascaramento

O `redact` do Pino troca por `[Redacted]` o valor de três caminhos da linha de requisição: `req.headers.authorization`, `req.headers.cookie` e `res.headers["set-cookie"]`.

Nada mais é mascarado. O que a aplicação loga não passa por filtro: nunca passe ao logger um segredo (senha, token, hash), nem num campo nem na mensagem. Logue o id do que falhou e o `err`.

### Linha por requisição

O `pino-http` escreve uma linha quando a resposta termina, sem `context`, com os serializers padrão do Pino.

| Campo | Conteúdo |
|---|---|
| `msg` | `request completed`, ou `request errored` para status 500 ou maior. |
| `reqId` | O mesmo valor do header `X-Request-Id`. |
| `req` | `id`, `method`, `url` (com a query string), `query`, `params`, `headers` e `remoteAddress`/`remotePort`. |
| `res` | `statusCode` e `headers`. |
| `responseTime` | Milissegundos entre a chegada da requisição e o fim da resposta. |
| `err` | Só no 5xx: `failed with status code <status>`. A causa está na linha do filtro; veja [Erros 5xx](#erros-5xx). |

- O nível é sempre 30 (`info`), também no 5xx: um alerta de erro olha `res.statusCode` ou a linha do filtro.
- A `url` é a da requisição, com ids e query string. Nenhuma rota recebe segredo na URL: tokens vão no corpo.
- Respostas recusadas por guards, pela validação ou por rota inexistente sob `/api` também geram a linha.
- Não geram a linha:
  - `/health` e `/ready`, chamadas pelo orquestrador a cada poucos segundos (`autoLogging.ignore` do `LoggingModule`). As linhas escritas enquanto elas respondem, como a do filtro num 503, levam o `reqId`;
  - o que fica fora de `/api` e não é uma verificação de saúde: o Swagger UI (`/docs`, `/docs-json`) e uma URL desconhecida, que responde 404 em texto. O `nestjs-pino` monta o middleware sob o prefixo global e nos caminhos excluídos dele.
  - uma requisição que o cliente abandona antes da resposta;
  - uma URL malformada, que o servidor recusa com 400 antes de qualquer middleware.

### Erros 5xx

Uma resposta 5xx gera duas linhas com o mesmo `reqId`:

| Linha | Conteúdo |
|---|---|
| Do `ProblemDetailsFilter` | Nível 50 (`error`): `Request failed with <status>`, com `status` e o valor lançado em `err`. |
| De requisição | Nível 30: `request errored`, escrita depois. |

Isso vale para todo 503, exceto o das verificações de saúde, que não têm linha de requisição; veja [Saúde e encerramento](saude.md#resposta-de-falha).

### Escrever um log

```ts
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class ExampleService {
  private readonly logger = new Logger(ExampleService.name);

  capture(orderId: string, amount: number) {
    this.logger.log({ orderId, amount }, 'Payment captured');
  }
}
```

- Os dados vão num objeto **antes** da mensagem, no estilo do Pino, nunca interpolados nela: viram campos consultáveis. Um objeto depois da mensagem vira o `context` da linha, e os campos se perdem.
- Nada do que a aplicação loga é mascarado: nunca passe um segredo.
- Um erro vai no campo `err`: `this.logger.error({ err: error, orderId }, 'Charge failed')`.
- O `reqId` não precisa ser passado: ele vem da requisição em curso.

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
| Autenticação | O esquema `cookie`, o cookie `__Host-sid`, exigido nas operações marcadas com `@ApiCookieAuth()`. Veja [Autenticação no documento](#autenticação-no-documento). |

- Um parâmetro sem `schema` não tem o formato descrito.
- Um schema com um tipo sem equivalente em JSON Schema (`z.date()`, `z.coerce.date()`, `z.bigint()`) impede a montagem do documento, e `/docs-json` responde 500. Use em `@Body/@Query/@Param` schemas que o JSON Schema representa, como `z.iso.datetime()` para uma data.
- As respostas de sucesso não são derivadas do código: declare-as no handler com os decorators do `@nestjs/swagger`, como `@ApiOkResponse()`. Uma resposta declarada no handler prevalece sobre a `default`.
- Um schema Zod vira o corpo da resposta com `@ApiOkResponse({ description, standardSchema })`: o Nest o converte na variante `output`, sem configuração. O nome e o `example` vão no próprio schema, com `.meta({ id: 'OrganizationResponse', example })`: o schema vira um componente de `components.schemas`, que as rotas referenciam com `$ref`, e o exemplo aparece no Swagger UI; uma lista usa `pageResponseSchema(item)`, de `apps/api/src/http/pagination.ts`, com o schema do cursor no segundo argumento quando ele não é o `id` do último item, como na [lista de tarefas](banco-de-dados.md#lista-com-outra-ordenação). Uma resposta sem corpo leva `@ApiNoContentResponse({ description })`, ou `@ApiAcceptedResponse({ description })` num 202. Toda rota da aplicação declara a sua assim, inclusive `/health` e `/ready`; veja [Saúde](saude.md#resposta-de-sucesso).
- O schema da resposta fica no mapper da feature (num módulo de infraestrutura, num `*.schema.ts`, como `apps/api/src/health/health-check.schema.ts`), e o tipo que o mapper devolve é o `z.infer` dele: documento e código não divergem. As datas saem como texto ISO 8601, com `toISOString()` no mapper e `z.iso.datetime()` no schema.
- Um handler sem decorator de resposta não some do documento: o `@nestjs/swagger` põe nele um `200` (ou `201`, num `POST`) com descrição vazia e sem corpo.

O `apps/api/test/openapi.e2e-spec.ts` confere o documento inteiro:

- toda operação tem uma resposta 2xx com descrição, e um 200 ou 201 tem também o corpo. Um handler sem o decorator faz o teste falhar;
- todo componente com `example` tem um schema Zod de mesmo `id`, e o exemplo passa nele. Um campo obrigatório novo que não entrou no exemplo faz o teste falhar; um campo `.optional()` esquecido no exemplo passa.

O e2e de cada feature valida respostas reais com o schema do mapper (`taskResponseSchema.parse(res.body)`) e confere, numa rota, o `$ref` e o exemplo no `/docs-json`.

### Documento versionado

O mesmo documento fica gravado em `apps/api/openapi.json`, versionado no git. É o contrato da API para quem a consome: um cliente gera os tipos dele a partir do arquivo, sem subir a API, e o diff do arquivo mostra na revisão o que a mudança altera no contrato.

| Item | Valor |
|---|---|
| Arquivo | `apps/api/openapi.json`, com dois espaços de indentação. O Prettier não o formata (`.prettierignore`). |
| Comando | `pnpm openapi`, da raiz: a [task](../../reference/monorepo.md#tasks) `openapi`, que constrói a API e roda `node dist/openapi.cli.js`. |
| Quando regenerar | Em toda mudança de rota, de schema de `@Body/@Query/@Param`, de schema de resposta ou de decorator `@Api*`. Commite o arquivo junto com a mudança. |
| Verificação | O passo `OpenAPI document is up to date` do [CI](../../reference/entrega.md#jobs) regenera o arquivo e falha se ele diferir do commitado. |

- O comando não sobe o servidor HTTP e não precisa de `apps/api/.env`, de banco nem de SMTP. `apps/api/src/openapi.cli.ts` cria a aplicação no modo preview do Nest, que monta o grafo de módulos sem instanciar providers nem rodar os hooks de ciclo de vida.
- O documento gravado e o servido saem da mesma função, `createOpenApiDocument()`, em `apps/api/src/http/openapi.ts`, e os caminhos saem de `configureRouting()`, em `apps/api/src/configure-app.ts`. Mude o documento ou o prefixo nessas funções, e não no comando.
- O arquivo não depende de `OPENAPI_ENABLED`: a variável só liga e desliga as rotas `/docs` e `/docs-json`.
- O `apps/api/test/openapi.e2e-spec.ts` compara o arquivo commitado com o corpo de `GET /docs-json`: é o que garante que o documento gravado sem servidor é o servido. Com o arquivo desatualizado, esse teste também falha.

### Autenticação no documento

O documento declara o esquema `cookie` (`apiKey` em cookie, de nome `__Host-sid`), com `addCookieAuth(SESSION_COOKIE_NAME)` em `apps/api/src/http/openapi.ts`. O Swagger UI é servido pela própria API, na mesma origem: depois de um `POST /api/v1/auth/login` feito pela página, o navegador guarda o cookie e o manda nas chamadas seguintes, sem o botão **Authorize**. O cookie é `Secure`, então isso vale em `http://localhost` ou por HTTPS.

O Swagger não lê o [guard global](autenticacao.md#rotas-fechadas-por-padrão). Uma rota fechada pede o cookie no documento com `@ApiCookieAuth()`, do `@nestjs/swagger`, no controller ou no método: a operação ganha `security: [{ cookie: [] }]`, e o Swagger UI mostra o cadeado nela. Num controller só de rotas fechadas, marque o controller, como em `tasks`, `users` e `organizations`. Num controller com rotas dos dois tipos, marque método por método, como em `auth` (`logout` e `email/verification`). Uma rota `@Public()` não leva o decorator.

O `apps/api/test/openapi.e2e-spec.ts` chama cada operação do documento sem sessão e confere que as que pedem o cookie são exatamente as que o guard recusa, com o 401 `missing_credentials`. Uma rota fechada sem `@ApiCookieAuth()`, ou uma pública com ele, faz o teste falhar.

### Schema `ProblemDetails`

O componente `ProblemDetails` descreve o corpo de toda resposta de erro. Ele é gerado de `problemDetailsSchema`, em `apps/api/src/http/problem-details.schema.ts`, o mesmo schema que dá o tipo usado pelo filtro de erros, então o documento e as respostas não divergem. O schema é aberto: um problema pode trazer campos além dos listados. Os campos estão em [Formato](#formato).

## Nos testes

Os testes e2e criam a aplicação com `createTestApp`, de `apps/api/test/create-test-app.ts`, que usa o mesmo adaptador e a mesma configuração de `main.ts`:

```ts
import { createTestApp } from './create-test-app.js';

app = await createTestApp({ imports: [AppModule] });
```

A função recebe os metadados de um módulo de teste (`imports`, `controllers`, `providers`), cria a aplicação com `createHttpAdapter`, chama `configureApp` e `app.init()`. Sem um `NodeAdapter`, o Nest tenta carregar o Express, que não está instalado, e o teste falha. Feche a aplicação com `app.close()` ao fim da suíte.

O que muda em relação a `main.ts`:

| Peça | Nos testes |
|---|---|
| Destino do log | Um `LogCapture` em memória no lugar de stdout, lido com `logs(app)`; veja abaixo. |
| Limite de requisições | Desligado, porque uma suíte faz, de um endereço só, mais requisições do que um cliente pode. |
| Transporte de email | Um em memória, lido com `mailbox(app)`. Veja [Email](email.md). |
| Bucket das imagens | O RustFS do container da execução, no lugar do de `S3_*`, sobrescrevendo o namespace `storageConfig.KEY`; a opção `storage` troca campos dele. Veja [Testes](testes.md#bucket-dos-testes-e2e). |
| `PasswordHasher` | Um de custo baixo. Veja [Autenticação](autenticacao.md#nos-testes). |
| Banco | O do arquivo de teste, no lugar do de `DATABASE_URL`, sobrescrevendo o namespace `databaseConfig.KEY`. Veja [Testes](testes.md#banco-dos-testes-de-integração-e-e2e). |

O Vitest fixa `CORS_ORIGINS` vazia, `OPENAPI_ENABLED` não definida e `TRUST_PROXY=false`. Com `NODE_ENV` igual a `test`, o CORS fica desligado, a documentação ligada e nenhum proxy é confiável. Para testar outro valor, passe-o na opção `http` de `createTestApp`, com os campos do namespace `http`. O valor vale para o pipeline e para os providers que injetam o namespace:

```ts
app = await createTestApp(
  { imports: [AppModule] },
  { http: { corsOrigins: ['https://app.example.com'], openapiEnabled: false } },
);
```

Os testes leem o JSON que o Pino escreveria em stdout, já como objetos. O `nestjs-pino` cria o logger uma vez por processo, então as aplicações de um mesmo arquivo de teste escrevem no mesmo `LogCapture`: encontre as linhas pelo request ID. `logs(app).forRequest(id)` devolve as linhas de uma requisição, e `logs(app).waitForLine(id, match?)` espera a primeira que casa, por padrão a linha de requisição, escrita logo depois de o cliente receber a resposta:

```ts
await http().get('/api/v1/widgets/x').set('X-Request-Id', 'req-1');

const line = await logs(app).waitForLine('req-1');
expect(line).toMatchObject({ req: { url: '/api/v1/widgets/x' }, res: { statusCode: 200 } });
```

Para testar com o limite de requisições ligado, passe `rateLimit: true`: `createTestApp({ imports: [AppModule] }, { rateLimit: true })`. É o que faz `apps/api/test/http-pipeline.e2e-spec.ts`, que cobre o 429 com `Retry-After`, a contagem por usuário, o limite padrão, o de cada rota de `/auth` e o do envio da foto (pelos headers `X-RateLimit-Limit` e `X-RateLimit-Reset`) e as verificações de saúde sem limite. Os contadores duram enquanto a aplicação de teste existir, e todas as requisições de um arquivo saem do mesmo endereço: um teste que esgota um limite usa uma rota ou um usuário só dele.

## Decisões

- O uso do `NodeAdapter` no lugar do Express: [ADR 0002](../../adr/0002-usar-nodeadapter-em-vez-de-express.md).
- O uso do Pino pelo `nestjs-pino`: [ADR 0015](../../adr/0015-usar-pino-com-nestjs-pino-para-o-request-id-em-toda-linha.md), que substitui a [0007](../../adr/0007-usar-consolelogger-em-vez-de-pino.md).
- O formato de erro e as exceções com `errorCode`: [ADR 0011](../../adr/0011-responder-erros-em-rfc-9457-com-excecoes-do-nest-e-errorcode.md).
