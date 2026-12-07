# PR 2: documento OpenAPI versionado

Parte da [spec do web](README.md) (decisão 5). A API passa a gravar o documento OpenAPI em `apps/api/openapi.json`, versionado, sem subir o servidor HTTP. O CI falha quando o arquivo commitado diverge do gerado. É o contrato de onde o PR 3 gera os tipos do cliente da API. Ele vale mesmo sem o web: um front em outro repositório consome o mesmo arquivo.

Título: `feat(http): write the OpenAPI document to apps/api/openapi.json`. O [ADR 0019](../../../adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md) passa a `accepted` neste PR.

## Mudanças

**Código**

- **`apps/api/src/http/openapi.ts`:** a montagem do documento sai de `setupOpenApi` para uma função exportada, `createOpenApiDocument(app)`. Ela leva o `DocumentBuilder`, o `operationIdFactory` e o `ProblemDetails`, e `setupOpenApi` passa a chamá-la. Uma fonte só para o documento servido e para o gravado.
- **`apps/api/src/configure-app.ts`:** o prefixo global (`api`, sem `health` e `ready`) e o versionamento por URI saem para uma função exportada, por exemplo `configureRouting(app)`. O `configureApp` e o script novo chamam a mesma função, e os caminhos do documento gravado ficam iguais aos servidos.
- **`apps/api/src/http/openapi.cli.ts` (novo):**
  - cria o app sem `listen` e sem conectar ao banco nem ao SMTP;
  - aplica `configureRouting`;
  - grava `createOpenApiDocument(app)` em `openapi.json`, na raiz do app, com `JSON.stringify(document, null, 2)` e uma quebra de linha no fim;
  - fecha o app.

  O boot vai por `NestFactory.create(AppModule, { preview: true })`, que monta o grafo de módulos sem instanciar providers. Se o `SwaggerModule` não enxergar os controllers nesse modo, cai no plano B da tabela de riscos da [spec](README.md#riscos-e-verificações). O critério de aceite é o mesmo nos dois caminhos.
- **`apps/api/package.json`:** script `openapi`: `node dist/http/openapi.cli.js`.
- **`apps/api/.dependency-cruiser.cjs`:** as regras já têm uma exceção para `\.cli\.ts$`. Só muda se alguma regra ainda recusar o `openapi.cli.ts`, e nesse caso a exceção é estendida, não duplicada.

**Turborepo, formatação e CI**

- **`turbo.json`:** task `openapi`, com `dependsOn: ["build"]`, `outputs: ["openapi.json"]` e cache.
- **`package.json` da raiz:** script `openapi`: `turbo run openapi`.
- **`.prettierignore`:** `apps/api/openapi.json`. O arquivo é gerado, e o formato vem do `JSON.stringify`.
- **`.github/workflows/ci.yml`, job `checks`:** depois de `Build`, o passo "OpenAPI document is up to date" roda `pnpm turbo run openapi` e `git diff --exit-code -- apps/api/openapi.json`, com uma mensagem que diz para rodar `pnpm openapi` e commitar. O PR 3 acrescenta os tipos do web ao mesmo passo.

**Testes**

- **`apps/api/test/openapi.e2e-spec.ts`:** caso novo, "the committed openapi.json is the document served at /docs-json". Ele lê o arquivo e compara com `toEqual` o corpo de `GET /docs-json`. É a garantia de que o documento gravado sem servidor é o mesmo servido.

**Documentação**

- **`docs/api/reference/pipeline-http.md#openapi`:** o arquivo, o comando, quando regenerar (toda mudança de rota, schema ou `@Api*`) e o check do CI.
- **`docs/api/how-to/criar-uma-feature.md`:** passo "regenere o documento OpenAPI" antes do commit.
- **`docs/reference/monorepo.md`:** a task `openapi` na tabela de tasks e o `pnpm openapi` nos comandos da raiz.
- **`docs/reference/entrega.md`:** o passo novo do job `checks`.
- **`AGENTS.md` da raiz:** `pnpm openapi` na seção Comandos, com o comentário "regrava apps/api/openapi.json; rode após mudar uma rota".
- **`docs/glossario.md`:** entra **Documento OpenAPI versionado**.
- **`docs/CHANGELOG.md`:** entrada.
- **ADR 0019:** `accepted`, com o índice regenerado pela skill `adr-writer`.

## Critérios de aceite

- [ ] Com o `docker compose` parado e sem `apps/api/.env`, `pnpm openapi` grava `apps/api/openapi.json` e termina com 0, sem abrir porta. Durante a execução, nenhum processo escuta na 4000.
- [ ] O e2e "the committed openapi.json is the document served at /docs-json" passa.
- [ ] Os `operationId` do arquivo são os de hoje (por exemplo `TasksController_create_api_v1`), e os caminhos têm o prefixo `/api/v1`, com `/health` e `/ready` na raiz.
- [ ] Rodar `pnpm openapi` duas vezes seguidas sem mudança no código não altera o arquivo, e a segunda execução vem do cache do turbo.
- [ ] Mudar a descrição de uma rota sem regenerar o arquivo faz o passo do CI falhar (conferido localmente com o mesmo comando do passo).
- [ ] `pnpm format:check` não acusa o `openapi.json`.
- [ ] Swagger UI em `/docs` e `/docs-json` continuam como antes. Os e2e de OpenAPI que já existem passam sem mudança.
- [ ] O ADR 0019 está `accepted`, e `node .claude/skills/adr-writer/scripts/audit.mjs docs/adr` sai sem erro.
- [ ] `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test`, `pnpm test:int` e `pnpm test:e2e` passam.
