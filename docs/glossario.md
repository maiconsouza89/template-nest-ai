# Glossário

Termos do template, em ordem alfabética.

- **Adaptador HTTP**: camada pela qual o Nest fala com o servidor HTTP. O template usa o `NodeAdapter`.
- **ADR**: registro de uma decisão de arquitetura ou tecnologia, em [`docs/adr/`](adr/index.md).
- **Arquivo público**: arquivo de uma feature que outra feature pode importar: `*.module.ts`, `*.service.ts`, `*.table.ts` e `*.errors.ts`. Veja [Regras de arquitetura](reference/regras-de-arquitetura.md).
- **Banco modelo**: banco de teste que recebe as migrations uma vez por execução e do qual cada arquivo de teste recebe uma cópia. Veja [Testes](reference/testes.md).
- **Caixa de teste**: transporte de email em memória que os testes usam no lugar do SMTP, lido com `mailbox(app)`. Veja [Email](reference/email.md).
- **Categoria de erro**: uma das quatro classes que um erro de domínio estende e que define o status HTTP da resposta: `NotFoundError`, `ConflictError`, `ForbiddenError` e `BusinessRuleError`.
- **CI**: o workflow do GitHub Actions que roda lint, regras de arquitetura, build e as quatro camadas de teste em todo pull request que não seja só de documentação. Sua verificação obrigatória é `CI passed`. Veja [Integração contínua](reference/integracao-continua.md).
- **`configureApp`**: função de `src/configure-app.ts` que aplica a configuração global da aplicação; chamada por `main.ts` e pelos testes e2e. Veja [Inicialização da aplicação](reference/inicializacao.md).
- **Dependabot**: serviço do GitHub que abre, toda semana, pull requests com as versões novas dos pacotes npm e das actions. Veja [Integração contínua](reference/integracao-continua.md#dependabot).
- **Encerramento**: sequência que a aplicação segue ao receber `SIGTERM`: falha as verificações, espera e fecha. Veja [Saúde e encerramento](reference/saude.md).
- **Erro de domínio**: exceção que um service lança quando uma expectativa de negócio é quebrada; estende uma categoria de erro e tem um `code`. Veja [Erros](reference/erros.md).
- **Feature**: pasta de `src/` com um módulo Nest de negócio (controller, service, repositório, schemas e testes juntos). Toda pasta de `src/` que não é módulo de infraestrutura.
- **Linha de requisição**: linha de log escrita ao fim de cada requisição, com método, rota, status, duração e request ID. Veja [Logs](reference/logs.md).
- **Mailpit**: servidor SMTP do ambiente local, que recebe os emails da aplicação e os mostra numa caixa de entrada web, sem entregá-los.
- **Mascaramento**: troca do valor de uma chave sensível (`password`, `token` e outras) por `[REDACTED]` nos logs.
- **Migration**: pasta de `drizzle/` com o SQL de uma mudança no esquema do banco, gerada por `npm run db:generate` e aplicada por `npm run db:migrate`. Veja [Banco de dados](reference/banco-de-dados.md).
- **Módulo de infraestrutura**: pasta de `src/` que serve às features sem conhecê-las: `config`, `database`, `http`, `mail` e `health`.
- **Namespace de configuração**: grupo de valores de configuração já convertidos, criado com `registerAs` e injetado pela `KEY`. Veja [Configuração](reference/configuracao.md).
- **`NodeAdapter`**: adaptador HTTP do pacote `@nestjs/platform-node`, que roda o Nest direto sobre o módulo `node:http`.
- **OpenAPI**: descrição da API em formato legível por máquina, gerada dos controllers e dos schemas Zod e servida em `/docs-json`; o Swagger UI a mostra em `/docs`. Veja [OpenAPI](reference/openapi.md).
- **Origem**: esquema, host e porta de onde uma página chama a API (`https://app.example.com`). As origens liberadas ficam em `CORS_ORIGINS`. Veja [Segurança HTTP](reference/seguranca-http.md).
- **PGlite**: PostgreSQL compilado para WebAssembly, que roda dentro do processo de teste, sem servidor e com uma conexão só. É o banco dos testes de integração e e2e.
- **Pool**: conjunto de conexões com o PostgreSQL que a aplicação mantém e reutiliza entre as queries.
- **Papel**: o que uma conta pode fazer na aplicação: `user` (padrão) ou `admin`. Veja [Usuários](reference/usuarios.md).
- **Problema**: resposta de erro no formato da RFC 9457 (`application/problem+json`), identificada pelo campo `type` (`/problems/<code>`).
- **Proxy confiável**: proxy do qual a aplicação aceita os headers `X-Forwarded-*`, definido em `TRUST_PROXY`. Veja [Segurança HTTP](reference/seguranca-http.md).
- **Regra de arquitetura**: restrição sobre imports verificada pelo dependency-cruiser em `npm run lint:arch`.
- **Repositório**: classe `*.repository.ts` com as queries de uma feature, atrás de uma interface que o service injeta por token.
- **Request ID**: identificador de uma requisição, devolvido no header `X-Request-Id` e no campo `requestId` das respostas de erro. Veja [Pipeline HTTP](reference/pipeline-http.md).
- **Squash**: forma de merge que junta todos os commits de um pull request num commit só na `main`, com o título do pull request. É a única aceita no repositório. Veja [Configurar o merge por squash](how-to/configurar-o-merge-por-squash.md).
- **Tabela**: declaração Drizzle de uma tabela do banco, num arquivo `*.table.ts` da feature.
- **Template de email**: arquivo HTML de `src/mail/templates/` que, com um contexto, vira o corpo de um email.
- **Teste de concorrência**: teste `*.concurrency-spec.ts` que dispara operações ao mesmo tempo contra um PostgreSQL real, em container.
- **Teste de integração**: teste `*.int-spec.ts` ao lado do código, que exercita um repositório, um store ou um service contra o banco.
- **Teste e2e**: teste `*.e2e-spec.ts` em `test/`, que sobe a aplicação inteira e a exercita por HTTP, como um cliente.
- **Teste unitário**: teste `*.spec.ts` ao lado do código, que exercita uma classe ou função isolada, sem banco.
- **Verificação de prontidão**: `GET /ready`, que diz se a aplicação pode atender requisições. Veja [Saúde e encerramento](reference/saude.md).
- **Verificação de vida**: `GET /health`, que diz se o processo está no ar.

<!-- throwaway: docs-only CI check -->
