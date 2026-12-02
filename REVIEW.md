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
- [ ] Números da query string convertidos no schema (`z.coerce`); texto que chega ao banco, gravado ou consultado, passa pelo `text()` de `src/http/text.ts`, salvo as [exceções](docs/reference/pipeline-http.md#texto-que-chega-ao-banco) (formato que já exclui o NUL, valor que o pacote confere antes).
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

## Casos aceitos

Código que parece violar um item acima, ou uma recomendação das fontes oficiais do [`AGENTS.md`](AGENTS.md#fontes-de-consulta), mas foi avaliado e aceito. Não reporte um caso desta lista enquanto o código for o que **Onde** descreve. Reporte quando o código mudar ou quando a condição de **Volta a ser problema se** acontecer. Um caso novo entra aqui com os mesmos quatro campos, e sai quando o código for corrigido.

### Stores de token gravam o record do pacote inteiro

- **Onde:** `saveEmailToken` em `src/auth/email-token.store.ts` e `saveRefreshToken` em `src/auth/refresh-token.store.ts`, com `values(record)`.
- **Item:** o repositório grava campos nomeados, nunca o objeto recebido inteiro.
- **Por que é aceito:** o record vem do `@nestjs/authentication`, não da requisição, e tem a forma da tabela. O Drizzle monta o insert pelas colunas da tabela e ignora as outras chaves, então nada além delas chega ao banco. A suíte de contrato do pacote confere o que o store grava e devolve.
- **Volta a ser problema se:** o store receber um objeto de outra origem, ou a tabela ganhar uma coluna que o record do pacote também tenha e que não deva vir dele.

### Reenvio da verificação de email em dois passos

- **Onde:** `resendEmailVerification` em `src/auth/auth.service.ts`: apaga os links pendentes e depois envia outro.
- **Item:** escrita que depende de estado tem teste de concorrência.
- **Por que é aceito:** pedidos simultâneos podem deixar mais de um link pendente, e a doc diz isso ([Verificação de email](docs/reference/verificacao-de-email.md#reenviar)). O limite de 3 pedidos a cada 10 minutos por conta, em cada instância da aplicação, segura o número de links, e cada link só confirma o endereço da própria conta.
- **Volta a ser problema se:** o limite da rota subir ou sair, ou um link pendente passar a valer mais do que a confirmação do endereço.

### Teto de links de redefinição sem teste de concorrência

- **Onde:** `send` em `src/auth/password-reset.handler.ts` (`MAX_PENDING_PASSWORD_RESETS`).
- **Item:** escrita que depende de estado tem teste de concorrência.
- **Por que é aceito:** o teto conta os links depois de o novo estar gravado, cada passo na sua própria instrução, fora de transação. Com pedidos simultâneos, o último a contar vê os links de todos os que contaram antes, e por isso no máximo 3 são enviados. O e2e de `test/password-reset.e2e-spec.ts` cobre os pedidos simultâneos, mas no PGlite, que roda uma conexão só.
- **Volta a ser problema se:** a contagem passar a rodar antes da gravação ou dentro de uma transação. Nesse caso, cubra o teto num `*.concurrency-spec.ts`.

### Redefinição de senha grava o hash sem condição

- **Onde:** `setPasswordHash` em `src/users/users.repository.ts`, chamado só pelo `updatePassword` de `src/auth/password-reset.handler.ts`. O login refaz o hash com `replacePasswordHash`, que é condicional.
- **Item:** update numa só operação condicional com `returning()`.
- **Por que é aceito:** o `updatePassword(userId, passwordHash)` é o contrato do `@nestjs/authentication`. O pacote confere a conta e o fingerprint do hash atual antes de chamá-lo, mas não passa ao handler o hash que leu, e sem ele não há condição a gravar. O que sobra são duas redefinições ao mesmo tempo, com links que só o dono da conta recebeu: vence a última.
- **Volta a ser problema se:** outro código chamar `setPasswordHash`, ou uma versão do pacote passar o hash lido ao `updatePassword`. Nesse caso, grave com `replacePasswordHash`.

### Login que refaz o hash invalida os links de redefinição pendentes

- **Onde:** `login` em `src/auth/auth.service.ts`, quando `needsRehash` e `replacePasswordHash` gravam o hash refeito.
- **Item:** fora do checklist. É uma interação com o `@nestjs/authentication`, que amarra cada link de redefinição à impressão (fingerprint) do hash da senha no momento do envio.
- **Por que é aceito:** refazer o hash muda o hash, mesmo com a senha igual, então os links de redefinição pendentes da conta passam a responder 422 `invalid_password_reset_token`. Só acontece no primeiro login de cada conta depois de uma troca do custo do hash e só afeta quem tem um link pendente, que vale 1 hora. Nesse caso, a pessoa entrou com a senha que tinha e pode pedir outro link.
- **Volta a ser problema se:** o custo do `PasswordHasher` mudar enquanto muitas contas têm links pendentes, ou a validade do link ficar longa. Nesse caso, faça o login deixar de refazer o hash enquanto a conta tiver link pendente (`countPendingEmailTokens` do `DrizzleEmailTokenStore`).

### Logout revoga o refresh token que receber

- **Onde:** `logout` em `src/auth/auth.controller.ts` e `src/auth/auth.service.ts`.
- **Item:** toda query de recurso com dono filtra por `ownerId`.
- **Por que é aceito:** o `TokenService.revoke()` do pacote recebe só o token. Quem tem o refresh token de outra conta já pode trocá-lo por um par de tokens; revogar a família dá menos do que isso.
- **Volta a ser problema se:** o logout passar a fazer mais do que revogar a família do token.

### Métodos de `UsersService` que devolvem `undefined`

- **Onde:** `findById` e `findCredentialsByEmail` em `src/users/users.service.ts`.
- **Item:** o service não devolve `null` para o controller traduzir.
- **Por que é aceito:** nenhum controller os chama. O `JwtAuthProvider` precisa de `null` para recusar o token de uma conta apagada. O login e o `findUser` do handler de redefinição precisam seguir sem conta, para conferir a senha contra o hash fictício e para não revelar quais emails existem.
- **Volta a ser problema se:** um controller chamar um deles e traduzir o `undefined` numa resposta.

### Classes que estendem as bases dos pacotes

- **Onde:** `MailEmailVerificationHandler`, `MailPasswordResetHandler`, `JwtAuthProvider` e `EmptySessionStore` em `src/auth/`, e `ValidationPipe` em `src/http/validation.pipe.ts`.
- **Item:** nenhuma herança entre services ou controllers.
- **Por que é aceito:** estender a classe base é a API do `@nestjs/authentication` (`EmailVerificationHandler`, `PasswordResetHandler`, `JwtBearerProvider`, `InMemorySessionStore`) e do `StandardSchemaValidationPipe` do `@nestjs/common`. A regra vale para herança entre classes do projeto.
- **Volta a ser problema se:** uma classe do projeto estender outra classe do projeto.

### Instâncias criadas com `new` fora da injeção

- **Onde:** `new IdParamPipe(...)` nos controllers, `new ValidationPipe()` e `new ProblemDetailsFilter()` em `src/configure-app.ts`, e `new Pool(...)` em `src/database/migrate.cli.ts`.
- **Item:** nenhum `new` de provider.
- **Por que é aceito:** nenhum deles é provider de um módulo. O pipe recebe a classe do erro da feature. O pipe e o filtro globais não têm dependências, e o `useGlobalPipes`/`useGlobalFilters` recebe instâncias. O `Pool` é do comando de migração, que roda sem a aplicação.
- **Volta a ser problema se:** o pipe ou o filtro global precisar injetar um provider. Nesse caso, registre-o como `APP_PIPE` ou `APP_FILTER` (skill `nestjs-feature`).

### `console` nos comandos de linha de comando

- **Onde:** `promote` em `src/users/users.cli.ts` e `migrateForRelease` em `src/database/migrate.cli.ts`.
- **Item:** `Logger` por classe com parâmetros estruturados.
- **Por que é aceito:** o texto é a saída do comando para quem o roda, junto com o código de saída, e não um log da aplicação. O `console` entra como parâmetro, e os testes o trocam.
- **Volta a ser problema se:** o código passar a rodar dentro da aplicação, numa requisição ou num job.

### Limite do login só por endereço

- **Onde:** `CREDENTIALS_RATE_LIMIT` em `src/auth/auth.controller.ts`, e a ordem `AuthenticationModule` antes do `RateLimitModule` em `src/app.module.ts`.
- **Item:** fora do checklist. A skill oficial `nestjs-auth` recomenda limitar o login por IP **e por conta**.
- **Por que é aceito:** decisão registrada em [Limite de requisições](docs/reference/limite-de-requisicoes.md): o login conta só por endereço, e uma requisição recusada com 401 não é contada. A proteção contra volume fica com o proxy na frente da aplicação.
- **Volta a ser problema se:** a aplicação for exposta sem um proxy que limite o volume, ou a conta precisar de bloqueio por tentativas.
