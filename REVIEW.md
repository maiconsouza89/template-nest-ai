# Checklist de revisão

O que olhar no diff de uma mudança. A lista traz só o que nenhuma ferramenta verifica: o lint, o build e as camadas de teste rodam no CI. Cada item aponta para a seção de [Arquitetura](docs/api/reference/arquitetura.md) que explica o porquê e o que fazer; os itens resumem os [antipatterns](docs/api/reference/arquitetura.md#antipatterns) com `revisão` em **Quem pega**, e o revisor também confere o diff contra essa tabela (barrel `index.ts`, `CacheInterceptor` por usuário, `__dirname`, `@Cron()` com `Scope.REQUEST`, segredo no código, regra de banco no schema).

## Estrutura

- [ ] A feature tem a forma de `apps/api/src/tasks/`, sem estrutura além do que precisa, sem `@Global()` nem `SharedModule`, e exporta só o que outro módulo injeta. → [Módulos e fronteiras](docs/api/reference/arquitetura.md#módulos-e-fronteiras)
- [ ] O controller só lê parâmetros, chama o service e passa o resultado pelo mapper; nenhuma regra de negócio em guard, interceptor, middleware ou decorator. → [Controller, service e repositório](docs/api/reference/arquitetura.md#controller-service-e-repositório)
- [ ] Nenhum service com responsabilidades sem relação, nenhuma herança entre classes do projeto, nenhum helper copiado. → [Controller, service e repositório](docs/api/reference/arquitetura.md#controller-service-e-repositório)
- [ ] Dependência nova tem motivo e não repete o que o stack já faz (nada de `class-validator` ao lado do Zod). → [Validação de entrada](docs/api/reference/arquitetura.md#validação-de-entrada)
- [ ] Nenhum `new` de provider, nenhum token sem segunda implementação. → [Injeção de dependência e ESM](docs/api/reference/arquitetura.md#injeção-de-dependência-e-esm)

## Entrada, saída e erros

- [ ] Todo `@Body()`, `@Query()` e `@Param()` declara `schema`, inclusive o `:id` (`z.uuid()`). → [Validação de entrada](docs/api/reference/arquitetura.md#validação-de-entrada)
- [ ] `.optional()` onde o campo pode faltar, `.nullable()` só onde `null` limpa o campo, `z.coerce` para números da query; toda lista paginada pelo `pageQuerySchema`. → [Validação de entrada](docs/api/reference/arquitetura.md#validação-de-entrada)
- [ ] O repositório grava campos nomeados, nunca o objeto recebido inteiro. → [Validação de entrada](docs/api/reference/arquitetura.md#validação-de-entrada)
- [ ] A resposta passa pelo mapper, e o status de cada rota nova é o certo (`200` num `POST` que não cria, `204` sem corpo). → [Contrato HTTP](docs/api/reference/arquitetura.md#contrato-http)
- [ ] Nenhum `@Res()` sem `{ passthrough: true }`; mudança incompatível numa resposta vai numa versão nova e no commit com `!`. → [Contrato HTTP](docs/api/reference/arquitetura.md#contrato-http)
- [ ] O service lança um erro de domínio com `errorCode` e não devolve `null` para o controller traduzir. → [Erros e logs](docs/api/reference/arquitetura.md#erros-e-logs)
- [ ] Um erro convertido leva o original em `{ cause }`; nenhum `catch` só loga e relança; nenhum `@Catch()` sem argumento. → [Erros e logs](docs/api/reference/arquitetura.md#erros-e-logs)
- [ ] `Logger` por classe com parâmetros estruturados, nada sensível no texto da mensagem. → [Erros e logs](docs/api/reference/arquitetura.md#erros-e-logs)

## Banco de dados

- [ ] Update e delete numa só operação condicional com `returning()`; unicidade pela constraint, com `isUniqueViolation`. → [Banco de dados](docs/api/reference/arquitetura.md#banco-de-dados)
- [ ] Toda query de recurso com dono filtra por `ownerId`, e a de recurso de uma organização, por `organizationId`, depois de o service conferir a participação. → [Banco de dados](docs/api/reference/arquitetura.md#banco-de-dados)
- [ ] Mudança de tabela vem com a migration; nenhuma chamada externa, erro de banco capturado ou operação de token dentro de `@Transactional()`. → [Banco de dados](docs/api/reference/arquitetura.md#banco-de-dados)
- [ ] Escrita que depende de estado tem teste com chamadas simultâneas. → [Banco de dados](docs/api/reference/arquitetura.md#banco-de-dados)
- [ ] Nenhum dado da requisição em campo de provider, nenhum `Scope.REQUEST`, nenhuma API `*Sync` no caminho de uma requisição. → [Estado e desempenho](docs/api/reference/arquitetura.md#estado-e-desempenho)

## Acesso, configuração e testes

- [ ] Cada `@Public()` novo tem motivo; permissão de rota numa policy com `@Can()`, não num guard próprio. → [Autenticação e autorização](docs/api/reference/arquitetura.md#autenticação-e-autorização)
- [ ] Senha conferida só com `passwordHasher.verify(password, user?.passwordHash)`. → [Autenticação e autorização](docs/api/reference/arquitetura.md#autenticação-e-autorização)
- [ ] Configuração nova lida pelo namespace, nunca por `ConfigService.get()`. → [Configuração](docs/api/reference/arquitetura.md#configuração)
- [ ] Cada regra nova tem teste na camada mais barata que a prova. → [Testes e documentação](docs/api/reference/arquitetura.md#testes-e-documentação)
- [ ] A mudança atualizou `docs/` e tem entrada no `docs/CHANGELOG.md`. → [Testes e documentação](docs/api/reference/arquitetura.md#testes-e-documentação)

## Casos aceitos

Não reporte estes casos enquanto o código for o descrito; o motivo de cada um está em [Casos aceitos](docs/api/reference/arquitetura.md#casos-aceitos).

- `values(record)` em `saveEmailToken` (`apps/api/src/auth/email-token.store.ts`) e `saveRefreshToken` (`apps/api/src/auth/refresh-token.store.ts`), enquanto o record vier do pacote.
- `resendEmailVerification` (`apps/api/src/auth/auth.service.ts`) apaga e depois envia, enquanto o limite de 3 pedidos a cada 10 minutos ficar.
- `setPasswordHash` sem condição (`apps/api/src/users/users.repository.ts`), enquanto só o `updatePassword` de `apps/api/src/auth/password-reset.handler.ts` o chamar.
- `logout` (`apps/api/src/auth/auth.service.ts`) revoga o refresh token recebido sem conferir a conta, enquanto só revogar a família.
- `findById` e `findCredentialsByEmail` de `apps/api/src/users/users.service.ts` devolvem `undefined`, enquanto nenhum controller os chamar.
- `MailEmailVerificationHandler`, `MailPasswordResetHandler`, `JwtAuthProvider`, `EmptySessionStore` e `ValidationPipe` estendem classes dos pacotes; herança entre classes do projeto continua sendo reportada.
- `new ValidationPipe()` e `new ProblemDetailsFilter()` em `apps/api/src/configure-app.ts` e `new Pool()` em `apps/api/src/database/migrate.cli.ts`, enquanto não injetarem providers.
- `console` em `apps/api/src/users/users.cli.ts`, `apps/api/src/database/migrate.cli.ts` e `apps/api/src/openapi.cli.ts`, enquanto rodarem fora da aplicação.
- `CREDENTIALS_RATE_LIMIT` (`apps/api/src/auth/auth.controller.ts`) limita o login só por endereço, enquanto houver um proxy que limite o volume.
