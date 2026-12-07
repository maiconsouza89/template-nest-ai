# Cliente da API

Referência do `fetch` tipado com que o web chama a API: de onde vêm os tipos, como o cliente é criado, o que ele devolve e o que ele lança. O porquê da escolha está no [ADR 0019](../../adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md).

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/openapi.json` | O [documento OpenAPI versionado](../../api/reference/pipeline-http.md#documento-versionado), gerado da API. |
| `apps/web/src/lib/api/schema.d.ts` | Os tipos gerados do documento pelo openapi-typescript. Versionado, e fora do ESLint e do Prettier. Não edite à mão. |
| `apps/web/src/lib/api/client.ts` | `getApiClient()`, com o openapi-fetch. O único lugar que conhece a URL da API. |

## Gerar os tipos

```bash
pnpm generate
```

O comando roda, pelo turbo, a task `openapi` da API e depois a `generate` do web: regrava `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`. Rode depois de mudar uma rota, um schema ou um decorator `@Api*` da API, e commite os dois arquivos.

O passo `OpenAPI document is up to date` do [CI](../../reference/entrega.md#jobs) roda o mesmo comando e falha se um dos dois arquivos diferir do commitado.

## `getApiClient()`

```ts
import { getApiClient } from '@/lib/api/client';

const { data, error, response } = await getApiClient().GET('/health', {
  signal: AbortSignal.timeout(2_000),
});
```

- O cliente é criado na primeira chamada, com `baseUrl: loadEnv().API_URL`, e reaproveitado. Nada no módulo lê o ambiente ao ser carregado.
- O módulo é `server-only`: só roda no servidor do Next.
- Só `src/features/` o importa; o `pnpm lint` reprova o resto.
- O caminho, os parâmetros de rota e de query e o corpo são conferidos pelo TypeScript contra o documento. Uma rota que não está no `schema.d.ts` não compila.
- O cliente não tem timeout próprio: passe `signal: AbortSignal.timeout(ms)` em cada chamada.

## Erros

O openapi-fetch trata de dois jeitos o que dá errado:

| O que aconteceu | Como chega |
|---|---|
| A API respondeu 2xx | `data` com o corpo tipado; `error` é `undefined`. |
| A API respondeu 4xx ou 5xx | `error` com o corpo, um [problema RFC 9457](../../api/reference/pipeline-http.md#formato) tipado como `ProblemDetails`; `data` é `undefined`. Não lança. |
| Conexão recusada, DNS, timeout do `AbortSignal` | **Lança** uma exceção. |

Por isso toda chamada fica num `try/catch` **e** confere o `error`. O `type` do problema (`/problems/<código>`) é o identificador estável para distinguir os casos; o `response.status` dá o status HTTP.

A função da feature devolve um estado que a página mostra, e nenhuma exceção chega à página. O exemplo é `apps/web/src/features/health/get-health.ts`: a API fora do ar vira `{ api: 'down' }`, e o `/ready` com 503 vira `{ database: 'down' }`.

## Sem `client.use()`

O openapi-fetch aceita middlewares com `client.use()`. O web não os usa: com um middleware registrado, o openapi-fetch gera um id por requisição com `Math.random()`, e isso quebra a pré-renderização com Cache Components ([issue #2486](https://github.com/openapi-ts/openapi-typescript/issues/2486)).

O que um middleware faria, como mandar o `Authorization` em toda requisição, entra por um `fetch` próprio passado em `createClient({ fetch })`, em `client.ts`.

## Modo de manutenção

O openapi-typescript e o openapi-fetch estão em modo de manutenção desde 2026-09-19: não recebem versões novas, nem de segurança. Por isso:

- os dois têm versão exata no `apps/web/package.json`;
- o openapi-typescript 7.13 declara `typescript ^5.x` como peer e funciona com o TypeScript 6.0. O `pnpm-workspace.yaml` aceita essa combinação em `peerDependencyRules.allowedVersions`;
- o TypeScript do repositório fica na 6.0: o gerador quebra na 7.

Os gatilhos para trocar de gerador, e as alternativas, estão no [ADR 0019](../../adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md).
