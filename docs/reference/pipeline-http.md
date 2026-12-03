# Pipeline HTTP

Referência do que toda requisição atravessa: prefixo e versão, request ID, log da requisição, proteções de segurança, validação de entrada e formato de erro. Tudo é aplicado por `configureApp` (`src/configure-app.ts`), então vale igual em produção e nos testes e2e.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/configure-app.ts` | Liga versão, middleware, proteções de segurança, pipe e filtro na aplicação. |
| `src/http/request-id.middleware.ts` | `requestIdMiddleware` e `ensureRequestId`. |
| `src/http/request-log.middleware.ts` | `requestLogMiddleware`, a linha de log por requisição. |
| `src/http/validation.pipe.ts` | `ValidationPipe` e `ValidationException`. |
| `src/http/problem-details.filter.ts` | `ProblemDetailsFilter`, o filtro global de erros. |
| `src/http/rate-limit.module.ts`, `src/http/rate-limit.ts` | O limite de requisições. Veja [Limite de requisições](limite-de-requisicoes.md). |
| `src/http/pagination.ts` | `pageQuerySchema`, a query string das rotas de lista. Veja [Paginação](paginacao.md). |
| `src/http/openapi.ts` | `setupOpenApi`, a documentação da API. Veja [OpenAPI](openapi.md). |

## Prefixo e versão

As rotas de negócio ficam sob `/api/v1`. A aplicação usa versionamento por URI com o prefixo `api/v` e a versão padrão `1`.

| Declaração do controller | Caminho |
|---|---|
| `@Controller('tasks')` | `/api/v1/tasks` |
| `@Controller({ path: 'tasks', version: '2' })` | `/api/v2/tasks` |
| `@Controller({ path: 'health', version: VERSION_NEUTRAL })` | `/health` |

Não há prefixo global (`setGlobalPrefix`). Com um prefixo global, o Nest só entrega ao filtro de erros as rotas inexistentes que estão dentro do prefixo; as de fora sairiam em `text/plain`. Como o `/api` faz parte da versão, um controller neutro de versão fica na raiz, sem `/api`. A documentação da API (`/docs` e `/docs-json`) também fica na raiz.

## Request ID

Toda resposta tem o header `X-Request-Id`.

| Requisição | Valor devolvido |
|---|---|
| Traz `X-Request-Id` com 1 a 128 caracteres entre letras, dígitos, `_`, `.` e `-` | o mesmo valor |
| Não traz o header, ou o valor é inválido | um UUID novo |

O ID é atribuído por um middleware, antes de guards e pipes, então respostas recusadas por um guard também o têm. Quando a requisição falha antes do middleware (uma URL malformada, por exemplo), o filtro de erros atribui o ID. Nas respostas de erro ele se repete no campo `requestId` do corpo. `ensureRequestId(req, res)` devolve o ID da requisição.

## Log da requisição

Cada requisição gera uma linha de log quando a resposta termina, com método, rota, status, duração, `requestId` e, quando autenticada, `userId`. Os campos estão em [Logs](logs.md#linha-por-requisição).

## Segurança

Depois do log, a requisição passa pelos headers de segurança (`helmet`), pelo CORS e pelo limite de 100 kB do corpo. Veja [Segurança HTTP](seguranca-http.md).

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
- Entrada inválida responde 400 com o problema [`validation_error`](erros.md#catálogo), com um item em `errors` por falha.
- `path` é o caminho do campo, com pontos (`size.width`). Em `@Param('slug', { schema })` e `@Query('limit', { schema })`, o caminho começa pelo nome do parâmetro. Quando o body ou a query inteira é inválida (um body ausente, por exemplo), o caminho é `body` ou `query`.
- A resposta lista no máximo 100 erros.

### Texto que chega ao banco

O PostgreSQL não guarda o caractere NUL (`\u0000`) num `text`. Uma string com ele, gravada numa coluna ou passada como parâmetro de uma consulta, faz a query falhar com `invalid byte sequence for encoding "UTF8": 0x00`, e a resposta é 500.

Os schemas do template não recusam o NUL num texto livre, como o `title` de uma tarefa: é um caso raro, que só afeta a requisição de quem o manda. Um projeto que precise do 400 acrescenta ao campo um `refine` que recuse `\u0000`. Um campo cujo formato já exclui o NUL (`z.email()`, `z.uuid()`, `z.enum()`) não precisa de nada.

## ID na rota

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

## Erros

Toda resposta de erro sai do `ProblemDetailsFilter`, em `application/problem+json`. O formato, o mapeamento de exceções e o catálogo de problemas estão em [Erros](erros.md).
