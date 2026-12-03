# Segurança HTTP

Referência das proteções aplicadas a toda requisição: headers de segurança, CORS, limite de tamanho do corpo e proxies confiáveis. As duas primeiras são ligadas por `configureApp` (`src/configure-app.ts`); o limite do corpo é o padrão do adaptador HTTP; os proxies confiáveis são definidos por `createHttpAdapter`, no mesmo arquivo. Valem igual em produção e nos testes e2e.

## Headers de segurança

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

São os padrões do `helmet`, com uma diferença: a `Content-Security-Policy` não traz a diretiva `upgrade-insecure-requests`. Com ela, o navegador pediria por HTTPS os arquivos do [Swagger UI](openapi.md), e a página `/docs` quebraria em HTTP fora de `localhost`. Num deploy em HTTPS, o `Strict-Transport-Security` já mantém o navegador em HTTPS.

Limitações:

- Uma requisição com URL malformada (`GET /%FF`) é recusada pelo roteador antes dos middlewares: a resposta 400 sai sem esses headers.
- `Cross-Origin-Resource-Policy: same-origin` vale mesmo para as origens liberadas no CORS: um site em outra origem não consegue carregar uma resposta da API em `<img>`, `<video>` ou `<script>`. Chamadas com `fetch` não são afetadas.

## CORS

A variável `CORS_ORIGINS` lista as origens de onde um navegador pode chamar a API, separadas por vírgula. O padrão é a lista vazia.

| `CORS_ORIGINS` | Comportamento |
|---|---|
| vazia (padrão) | CORS desligado: nenhuma resposta leva headers de CORS e um preflight (`OPTIONS`) responde 404. O navegador bloqueia toda chamada vinda de outra origem. |
| uma ou mais origens | Requisição de uma origem listada recebe `Access-Control-Allow-Origin` com essa origem; de outra origem, não recebe o header. O preflight responde 204. Toda resposta leva `Vary: Origin`. |

Com CORS ligado, `Access-Control-Expose-Headers` permite que o código do navegador leia o `X-Request-Id` ([request ID](pipeline-http.md#request-id)) de qualquer resposta, e o `Retry-After` e os `X-RateLimit-*` do [limite de requisições](limite-de-requisicoes.md#resposta).

Formato de cada origem: esquema `http` ou `https`, host e, se houver, porta, sem barra final nem caminho (`https://app.example.com`, `http://localhost:5173`). A comparação é exata, por texto, e o formato não é conferido no boot: um item com barra final, com caminho ou com curinga (`*`, `https://*.example.com`) é aceito e não casa com nenhuma origem. O CORS só restringe navegadores; clientes como `curl` não são afetados.

Para liberar uma origem, veja [Liberar uma origem no CORS](../how-to/liberar-origem-no-cors.md).

## Limite do corpo

O corpo de uma requisição, em JSON ou `application/x-www-form-urlencoded`, pode ter até 100 kB (102 400 bytes), medidos depois de descomprimido. Acima disso a resposta é 413, com o problema [`payload_too_large`](erros.md#catálogo). É o limite padrão do `NodeAdapter`; `configureApp` não o altera.

## Proxies confiáveis

Atrás de um load balancer ou proxy reverso, a conexão chega do proxy, e o endereço do cliente vem no header `X-Forwarded-For`. A variável `TRUST_PROXY` diz de quais proxies a aplicação aceita os headers `X-Forwarded-*`.

| `TRUST_PROXY` | Efeito |
|---|---|
| `false` (padrão) | Nenhum proxy é confiável. `req.ip` é o endereço da conexão e os headers `X-Forwarded-*` são ignorados. |
| lista separada por vírgula | Confia nos proxies listados. Cada item é `loopback`, `linklocal`, `uniquelocal`, um endereço IP ou uma sub-rede em CIDR (`10.0.0.0/8`). |
| `true` | Confia em qualquer endereço. |

Quando a requisição vem de um proxy confiável, `req.ip` e `req.ips` saem de `X-Forwarded-For`, `req.protocol` de `X-Forwarded-Proto` e `req.hostname` de `X-Forwarded-Host`.

- Prefira o endereço ou a sub-rede do proxy a `true`. Com `true`, `req.ip` é o primeiro valor de `X-Forwarded-For`, que o cliente escolhe; só é seguro quando o proxy sobrescreve o header e nada mais alcança a aplicação.
- O [limite de requisições](limite-de-requisicoes.md#atrás-de-um-proxy) conta os clientes anônimos por `req.ip`. Atrás de um proxy, com `TRUST_PROXY=false`, todos têm o endereço do proxy e dividem um limite só.
- Não há contagem de saltos: `TRUST_PROXY=1` é lido como um item da lista, não como um salto.
- Uma sub-rede `/0` é inválida: confiar em tudo se escreve `true`.
- O schema do ambiente não confere os itens da lista. Quem recusa um item inválido é o `NodeAdapter`, ao ser criado: o boot cai com a mensagem dele (`invalid IP address: ...`), que não cita a variável.

A opção pertence ao construtor do adaptador HTTP, por isso é aplicada em `createHttpAdapter` e não em `configureApp`. Veja [Inicialização da aplicação](inicializacao.md#adaptador-http).

## Nos testes

O Vitest fixa `CORS_ORIGINS` vazia e `TRUST_PROXY=false`. Para testar outro valor, passe-o na opção `http` de `createTestApp`, com os campos do namespace `http`:

```ts
app = await createTestApp(
  { imports: [AppModule] },
  { http: { corsOrigins: ['https://app.example.com'] } },
);
```

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/configure-app.ts` | `configureApp` liga `helmet` e o CORS; `createHttpAdapter` cria o adaptador com os proxies confiáveis. |
| `src/config/http.config.ts` | Namespace `http` (`corsOrigins`, `trustProxy`). Veja [Configuração](configuracao.md). |
| `test/http-pipeline.e2e-spec.ts` | Testes e2e dos headers de segurança e do CORS, ligado e desligado. |
