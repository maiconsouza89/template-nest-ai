# Checklist de revisão

O que olhar ao revisar uma mudança neste projeto. A lista traz só o que nenhuma verificação automática pega: o que o `npm run lint` reprova está em [Regras de arquitetura](docs/reference/regras-de-arquitetura.md), e o CI roda o lint, o build e as quatro camadas de teste ([Integração contínua](docs/reference/integracao-continua.md)).

Cada seção corresponde a uma seção de [Antipatterns](docs/reference/antipatterns.md), que explica o porquê e o que fazer em cada item.

## [Módulos e fronteiras](docs/reference/antipatterns.md#módulos-e-fronteiras)

- [ ] A feature tem a forma de `src/tasks/`, sem estrutura além do que precisa. → [Criar uma feature](docs/how-to/criar-uma-feature.md)
- [ ] Nenhum módulo de feature `@Global()`, nenhum `SharedModule`, nenhum barrel `index.ts`.
- [ ] Os `exports` têm só o que outro módulo injeta.

## [Camadas](docs/reference/antipatterns.md#camadas)

- [ ] O controller só lê parâmetros, chama o service e passa o resultado pelo mapper.
- [ ] Nenhuma regra de negócio em guard, interceptor, middleware ou decorator.
- [ ] Nenhum service com responsabilidades sem relação, nenhuma herança entre services ou controllers, nenhum helper copiado.

## [Injeção de dependência e ESM](docs/reference/antipatterns.md#injeção-de-dependência-e-esm)

- [ ] Nenhum `new` de provider.
- [ ] A classe injetada pelo tipo é importada como valor, não com `import type`.
- [ ] Interface e token só onde há segunda implementação ou troca nos testes.

## [Validação de entrada](docs/reference/antipatterns.md#validação-de-entrada)

- [ ] Todo `@Body()`, `@Query()` e `@Param()` declara `schema`; o `:id` usa o `IdParamPipe`. → [Pipeline HTTP](docs/reference/pipeline-http.md#validação-de-entrada)
- [ ] O repositório grava campos nomeados, nunca o objeto recebido inteiro.
- [ ] `.optional()` onde o campo pode faltar; `.nullable()` só onde `null` limpa o campo.
- [ ] Números da query string convertidos no schema (`z.coerce`); texto livre recusa o caractere NUL.
- [ ] Toda lista paginada pelo `pageQuerySchema`. → [Paginação](docs/reference/paginacao.md)

## [Contrato HTTP](docs/reference/antipatterns.md#contrato-http)

- [ ] A resposta passa pelo mapper; nenhuma linha do Drizzle sai direto.
- [ ] O status de cada rota nova é o certo (`200` num `POST` que não cria, `204` sem corpo, `202` para depois).
- [ ] Nenhum `@Res()` sem `{ passthrough: true }`, nenhum `CacheInterceptor` em rota por usuário.
- [ ] Mudança incompatível numa resposta vai numa versão nova e no commit com `!`. → [`CONTRIBUTING.md`](CONTRIBUTING.md)

## [Erros e logs](docs/reference/antipatterns.md#erros-e-logs)

- [ ] O service lança erros de domínio, não exceções HTTP, e não devolve `null` para o controller traduzir. → [Criar um erro de domínio](docs/how-to/criar-erro-de-dominio.md)
- [ ] Um erro convertido leva o original em `{ cause }`.
- [ ] Nenhum filtro novo com `@Catch()` sem argumento, nenhum `catch` que só loga e relança. → [Erros](docs/reference/erros.md)
- [ ] `Logger` por classe com parâmetros estruturados, nada sensível no texto. → [Logs](docs/reference/logs.md#escrever-um-log)

## [Banco de dados](docs/reference/antipatterns.md#banco-de-dados)

- [ ] Update e delete numa só operação condicional com `returning()`.
- [ ] Unicidade pela constraint, convertida com `isUniqueViolation`. → [Violação de unicidade](docs/reference/banco-de-dados.md#violação-de-unicidade)
- [ ] Toda query de recurso com dono filtra por `ownerId`. → [Recursos com dono](docs/reference/autorizacao.md#recursos-com-dono)
- [ ] Mudança de tabela vem com a migration. → [Criar uma migration](docs/how-to/criar-migration.md)
- [ ] Nenhuma chamada HTTP, email ou fila dentro de `db.transaction()`.
- [ ] Escrita que depende de estado tem teste de concorrência. → [Testar código que usa o banco](docs/how-to/testar-codigo-que-usa-o-banco.md#teste-de-concorrência)

## [Estado e desempenho](docs/reference/antipatterns.md#estado-e-desempenho)

- [ ] Nenhum dado da requisição em campo de provider, nenhum `Scope.REQUEST`.
- [ ] Nenhum trabalho pesado de CPU ou API `*Sync` no caminho de uma requisição.

## [Autenticação e autorização](docs/reference/antipatterns.md#autenticação-e-autorização)

- [ ] Cada `@Public()` novo tem motivo. → [Autorização](docs/reference/autorizacao.md#negada-por-padrão)
- [ ] Permissão de rota numa policy com `@Can()`, não num guard próprio. → [Restringir uma rota com uma policy](docs/how-to/restringir-rota-com-policy.md)
- [ ] Senha conferida só com `passwordHasher.verify(password, user?.passwordHash)`.

## [Configuração](docs/reference/antipatterns.md#configuração)

- [ ] Configuração nova lida pelo namespace, nunca por `ConfigService.get()`. → [Adicionar uma variável de ambiente](docs/how-to/adicionar-variavel-de-ambiente.md)

## [Testes](docs/reference/antipatterns.md#testes)

- [ ] As regras novas têm teste unitário no service ou na policy. → [Testes](docs/reference/testes.md)
- [ ] A mudança atualizou `docs/` e tem entrada no [`docs/CHANGELOG.md`](docs/CHANGELOG.md), como pede o [`AGENTS.md`](AGENTS.md#documentação).
