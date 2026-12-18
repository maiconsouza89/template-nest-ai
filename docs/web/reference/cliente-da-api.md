# Cliente da API

Referência do `fetch` tipado com que o web chama a API: de onde vêm os tipos, como o cliente é criado, o que ele devolve e o que ele lança. O porquê da escolha está no [ADR 0019](../../adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md).

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/openapi.json` | O [documento OpenAPI versionado](../../api/reference/pipeline-http.md#documento-versionado), gerado da API. |
| `apps/web/src/lib/api/schema.d.ts` | Os tipos gerados do documento pelo openapi-typescript. Versionado, e fora do ESLint e do Prettier. Não edite à mão. |
| `apps/web/src/lib/api/client.ts` | `createApiClient()`, com o openapi-fetch. O único lugar que conhece a URL da API. |
| `apps/web/src/lib/api/request-api.ts` | `getRequestApi()`, o cliente da requisição que o web está atendendo. |
| `apps/web/src/lib/api/answer.ts` | `ApiAnswer` e `answerOf()`, o resultado de uma chamada, sem exceção, que os arquivos de dados devolvem. |
| `apps/web/src/lib/api/problems.ts` | As mensagens em pt-BR dos erros da API; veja [Componentes](componentes.md#erros-de-formulário). |
| `apps/web/src/lib/api/image-body.ts` | `imageBody()`, o corpo `multipart/form-data` do envio de uma imagem; veja [Envio de arquivo](#envio-de-arquivo). |
| `apps/web/src/lib/api/storage-timeout.ts` | `STORAGE_CALL_TIMEOUT_MS`, o timeout das chamadas da foto e do logo; veja [Envio de arquivo](#envio-de-arquivo). |

## Gerar os tipos

```bash
pnpm generate
```

O comando roda, pelo turbo, a task `openapi` da API e depois a `generate` do web: regrava `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`. Rode depois de mudar uma rota, um schema ou um decorator `@Api*` da API, e commite os dois arquivos.

O passo `OpenAPI document is up to date` do [CI](../../reference/entrega.md#jobs) roda o mesmo comando e falha se um dos dois arquivos diferir do commitado.

## `getRequestApi()`

```ts
import { getRequestApi } from '@/lib/api/request-api';

const api = await getRequestApi();
const { data, error, response } = await api.GET('/health', {
  signal: AbortSignal.timeout(2_000),
});
```

- É o cliente para atender uma requisição do web: toda chamada dele repete o `X-Forwarded-For` e o `User-Agent` que o web recebeu; veja [Sessão](sessao.md#x-forwarded-for).
- `getRequestApi(sessionToken)` manda também a sessão, no header `Cookie: __Host-sid=<token>`, o cookie que a API lê. Uma feature não passa o token à mão: usa [`getAuthenticatedApi()`](sessao.md#srclibsession), que o tira do cookie do web.
- Nenhum outro header do navegador vai à API, em especial o `Origin`: a API recusaria a escrita com 403. Veja [Sessão](sessao.md#para-a-api).
- O cliente é criado a cada chamada e nunca guardado: os headers são de quem está pedindo.
- Ele lê os headers da requisição, então só roda dentro de uma: num Server Component dinâmico, numa Server Action ou num Route Handler.
- O módulo é `server-only`: só roda no servidor do Next.
- Só `src/features/` e `src/lib/session/` importam `src/lib/api/`; o `pnpm lint` reprova o resto. Numa feature, quem cria o cliente é a Server Action ou o Server Component, que o passa ao [arquivo de dados](arquitetura.md#a-divisão-dentro-de-uma-feature).
- O caminho, os parâmetros de rota e de query e o corpo são conferidos pelo TypeScript contra o documento. Uma rota que não está no `schema.d.ts` não compila.
- O cliente não tem timeout próprio: passe `signal: AbortSignal.timeout(ms)` em cada chamada.

## `createApiClient()`

`createApiClient(headers?)`, de `client.ts`, cria um cliente com `baseUrl: loadEnv().API_URL` e os headers dados. É o que `getRequestApi()` usa por baixo, e o que serve fora de uma requisição, como num teste de unidade. Nada no módulo lê o ambiente ao ser carregado.

## Erros

O openapi-fetch trata de dois jeitos o que dá errado:

| O que aconteceu | Como chega |
|---|---|
| A API respondeu 2xx | `data` com o corpo tipado; `error` é `undefined`. |
| A API respondeu 4xx ou 5xx | `error` com o corpo, um [problema RFC 9457](../../api/reference/pipeline-http.md#formato) tipado como `ProblemDetails`; `data` é `undefined`. Não lança. |
| Conexão recusada, DNS, timeout do `AbortSignal` | **Lança** uma exceção. |

Por isso toda chamada fica num `try/catch` **e** confere o `error`. O `type` do problema (`/problems/<código>`) é o identificador estável para distinguir os casos; o `response.status` dá o status HTTP.

O arquivo de dados da feature devolve um estado que a página mostra, e nenhuma exceção chega à página. O exemplo é `apps/web/src/features/health/get-health.api.ts`: a API fora do ar vira `{ api: 'down' }`, e o `/ready` com 503 vira `{ database: 'down' }`.

Um proxy na frente da API pode responder um erro que não é um problema, como um 502 em HTML. O `error` então não tem `type`: `problemCode()`, de `problems.ts`, devolve `undefined` nesse caso, e `problemMessage()`, a mensagem genérica.

## `ApiAnswer`

`answerOf(request)`, de `apps/web/src/lib/api/answer.ts`, recebe a chamada do openapi-fetch e devolve um `ApiAnswer`, sem lançar:

```ts
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

export const sendResetLink = (api: ApiClient, email: string) =>
  answerOf(
    api.POST('/api/v1/auth/password/forgot', {
      body: { email },
      signal: AbortSignal.timeout(10_000),
    }),
  );
```

| A chamada | O `ApiAnswer` |
|---|---|
| 2xx | `{ ok: true, status, data }`. Numa resposta sem corpo, como um 202, `data` é `undefined`. |
| 4xx ou 5xx | `{ ok: false, status, problem }`, com o corpo do problema. |
| Conexão recusada, DNS, timeout | `{ ok: false }`, sem `status`. |

Quem recebe o resultado decide pelo `ok` e pelo `status`, como o 401 de uma ação fechada, e passa o `problem` a `problemMessage()` ou `problemFieldErrors()`. Sem resposta, o `problem` é `undefined`, e a mensagem é a genérica.

## Envio de arquivo

As rotas da foto e do logo recebem o arquivo no campo `image` de um corpo `multipart/form-data`. O `schema.d.ts` tipa um campo binário como texto, e por isso `imageBody(image)`, de `apps/web/src/lib/api/image-body.ts`, devolve as duas opções da chamada: um `body` que só satisfaz o tipo e um `bodySerializer` que monta o `FormData` com o arquivo.

```ts
export const uploadPhoto = (api: ApiClient, image: Blob) =>
  answerOf(
    api.PUT('/api/v1/users/me/photo', {
      ...imageBody(image),
      signal: AbortSignal.timeout(STORAGE_CALL_TIMEOUT_MS),
    }),
  );
```

O envio e a remoção da foto e do logo esperam até 20 segundos, com `STORAGE_CALL_TIMEOUT_MS`, de `apps/web/src/lib/api/storage-timeout.ts`, mais que as outras chamadas. Com o bucket mudo, a API espera até 15 segundos, em 3 tentativas de 5, antes de responder: o envio com o 503 `storage_unavailable`, e a remoção com o 204, porque a imagem saiu do banco. Um timeout menor ou igual a esse cortaria a chamada antes da resposta e mostraria um erro genérico, ou um erro para uma remoção que valeu. Veja [Armazenamento](../../api/reference/armazenamento.md#falhas-do-bucket).

## Sem `client.use()`

O openapi-fetch aceita middlewares com `client.use()`. O web não os usa: com um middleware registrado, o openapi-fetch gera um id por requisição com `Math.random()`, e isso quebra a pré-renderização com Cache Components ([issue #2486](https://github.com/openapi-ts/openapi-typescript/issues/2486)).

O que um middleware faria, como mandar o `Authorization` em toda requisição, entra pelos `headers` de `createApiClient(headers)`: é o que `getRequestApi()` faz.

## Modo de manutenção

O openapi-typescript e o openapi-fetch estão em modo de manutenção desde 2026-09-19: não recebem versões novas, nem de segurança. Por isso:

- os dois têm versão exata no `apps/web/package.json`;
- o openapi-typescript 7.13 declara `typescript ^5.x` como peer e funciona com o TypeScript 6.0. O `pnpm-workspace.yaml` aceita essa combinação em `peerDependencyRules.allowedVersions`;
- o TypeScript do repositório fica na 6.0: o gerador quebra na 7.

Os gatilhos para trocar de gerador, e as alternativas, estão no [ADR 0019](../../adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md).
