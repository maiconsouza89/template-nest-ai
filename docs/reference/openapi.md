# OpenAPI

Referência da documentação da API gerada pelo `@nestjs/swagger`: onde ela é servida, como é ligada e de onde sai o seu conteúdo.

## Rotas

| Rota | Conteúdo |
|---|---|
| `GET /docs` | Swagger UI, a página que mostra a API e permite chamá-la. Os arquivos da página ficam sob `/docs/`. |
| `GET /docs-json` | O documento OpenAPI 3.0, em JSON. |

As duas ficam fora de `/api/v1`. O documento não é servido em YAML. Ele é montado na primeira requisição a uma dessas rotas e reaproveitado nas seguintes.

## Ligar e desligar

A variável `OPENAPI_ENABLED` aceita `true` ou `false`.

| `OPENAPI_ENABLED` | `NODE_ENV` | Documentação |
|---|---|---|
| `true` | qualquer | ligada |
| `false` | qualquer | desligada |
| não definida | `development` ou `test` | ligada |
| não definida | `production` | desligada |

Desligada, `/docs` e `/docs-json` respondem 404, como qualquer URL inexistente [fora de `/api`](pipeline-http.md#prefixo-e-versão).

`NODE_ENV` tem `development` como padrão: um deploy que não define `NODE_ENV=production` nem `OPENAPI_ENABLED=false` publica a documentação.

## O que entra no documento

| Parte | Origem |
|---|---|
| Caminhos e métodos | Os controllers da aplicação. As rotas de negócio aparecem com o prefixo, como `/api/v1/tasks`. |
| Corpo, query e parâmetros de rota | O schema Zod de `@Body/@Query/@Param({ schema })`, o mesmo que valida a requisição. |
| Respostas de erro | Toda operação tem a resposta `default` em `application/problem+json`, com o schema `ProblemDetails`. |
| `operationId` | `<Controller>_<método>_api_v<versão>`, como `TasksController_create_api_v1`. |

- Um parâmetro sem `schema` não tem o formato descrito.
- Um schema com um tipo sem equivalente em JSON Schema (`z.date()`, `z.coerce.date()`, `z.bigint()`) impede a montagem do documento, e `/docs-json` responde 500. Use em `@Body/@Query/@Param` schemas que o JSON Schema representa, como `z.iso.datetime()` para uma data.
- As respostas de sucesso não são derivadas do código: declare-as no handler com os decorators do `@nestjs/swagger`, como `@ApiOkResponse()`. Uma resposta declarada no handler prevalece sobre a `default`.

## Schema `ProblemDetails`

O componente `ProblemDetails` descreve o corpo de toda resposta de erro. Ele é gerado de `problemDetailsSchema`, em `src/http/problem-details.schema.ts`, o mesmo schema que dá o tipo usado pelo filtro de erros, então o documento e as respostas não divergem. O schema é aberto: um problema pode trazer campos além dos listados. Os campos estão em [Erros](erros.md#formato).

## Segurança da página

O Swagger UI carrega só arquivos do próprio servidor, o que a `Content-Security-Policy` da aplicação permite. Veja [Segurança HTTP](seguranca-http.md#headers-de-segurança).

## Nos testes

Como `NODE_ENV` é `test`, a documentação fica ligada nos testes e2e. Para testar com ela desligada, use a opção `http` de `createTestApp`:

```ts
app = await createTestApp(
  { imports: [AppModule] },
  { http: { openapiEnabled: false } },
);
```

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/http/openapi.ts` | `setupOpenApi(app)`: monta o documento e registra as rotas. Chamado por `configureApp` quando a documentação está ligada. |
| `src/http/problem-details.schema.ts` | `problemDetailsSchema` e os tipos `ProblemDetails` e `ValidationIssue`. |
| `src/config/http.config.ts` | Campo `openapiEnabled` do namespace `http`. Veja [Configuração](configuracao.md). |
| `test/http-pipeline.e2e-spec.ts` | Testes e2e da documentação, ligada e desligada. |
