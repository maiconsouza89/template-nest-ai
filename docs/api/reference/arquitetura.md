# Arquitetura

Referência da forma do código e de como ela é verificada: as regras que o `pnpm lint` aplica, a formatação, os antipatterns que só a revisão pega e os casos avaliados e aceitos. O checklist que o revisor percorre, o [`REVIEW.md`](../../../REVIEW.md), aponta para as seções daqui.

O código é modular por feature: cada feature é um módulo Nest em `apps/api/src/<feature>/`, com controller, service, repositório, schemas e testes juntos, e `apps/api/src/tasks/` é a feature de referência ([Criar uma feature](../how-to/criar-uma-feature.md)). O porquê dessa forma e de verificá-la no lint está em [Arquitetura modular](../explanation/arquitetura-modular.md). As fontes dos antipatterns são a documentação oficial do NestJS (https://docs.nestjs.com) e as skills oficiais do Nest (`pnpm dlx @nestjs/skills`).

## Diagrama

O [`arquitetura.mmd`](arquitetura.mmd) tem um nó por pasta de `apps/api/src/` e uma seta por dependência entre elas, sem os testes. Ele é gerado do grafo de imports por `pnpm --filter api arch:graph`, sem o Graphviz: rode o comando quando uma dependência entre pastas mudar.

## Comandos

| Comando | O que faz |
|---|---|
| `pnpm lint` | Roda pelo Turborepo as tasks `lint`, `check-types` e `lint:arch` do app, em paralelo, e depois o `prettier --check .` da raiz. Uma task que não mudou desde a última execução vem do [cache](../../reference/monorepo.md#cache). |
| `pnpm --filter api lint` | Roda o oxlint em `apps/api/src/` e `apps/api/test/`, com as [regras ligadas além do padrão](#regras-do-oxlint). |
| `pnpm --filter api check-types` | Verifica os tipos de `apps/api/src/` e `apps/api/test/` com `tsc --noEmit`. Um import que não resolve falha aqui. |
| `pnpm --filter api lint:arch` | Verifica `apps/api/src/` e `apps/api/test/` contra as [regras do dependency-cruiser](#regras-do-dependency-cruiser). |
| `pnpm format:check` | Verifica a [formatação](#formatação) com `prettier --check .`, sem alterar arquivos. |
| `pnpm format` | Formata os mesmos arquivos com `prettier --write .`. |
| `pnpm --filter api arch:graph` | Regenera o [diagrama](#diagrama). |

O CI roda as mesmas tasks; veja [Entrega](../../reference/entrega.md#jobs).

O `pnpm build` também verifica uma regra. Ele compila `apps/api/src/` sem os `*spec.ts`, com o `apps/api/tsconfig.build.json`, que só declara os tipos do Node (`"types": ["node"]`). Um global do Vitest (`vi`, `describe`, `expect`) esquecido em código de produção falha ali com `TS2304: Cannot find name 'vi'`. O `pnpm --filter api check-types` não pega esse caso: ele usa o `apps/api/tsconfig.json`, que declara `vitest/globals` para os testes. O dependency-cruiser também não, porque o global não é um import.

## Conceitos que as regras usam

| Conceito | Definição |
|---|---|
| Módulo de infraestrutura | Uma destas pastas de `apps/api/src/`: `config`, `database`, `http`, `mail`, `health`, `storage`. A lista é a constante `INFRA` do `apps/api/.dependency-cruiser.cjs`. |
| Feature | Qualquer outra pasta de `apps/api/src/`. |
| Arquivo público de uma feature | `*.module.ts`, `*.service.ts`, `*.table.ts`, `*.errors.ts` e `*.mapper.ts`. O mapper é público porque o formato de resposta de um recurso é um só: o cadastro, em `auth`, responde com o `toUserResponse` de `users`. Os schemas (`*.schemas.ts`) são privados; veja o caso aceito [Regra de entrada num mapper](#regra-de-entrada-num-mapper). |
| Código de teste | `*.spec.ts`, `*-spec.ts`, tudo em `apps/api/test/` e os `vitest.config.*`. |

As regras reconhecem a camada de um arquivo pelo sufixo do nome (`*.controller.ts`, `*.service.ts`, `*.repository.ts`): um arquivo com outro sufixo escapa das regras de camada. O `import type` também conta.

Uma pasta nova em `apps/api/src/` é tratada como feature. Se ela for infraestrutura, acrescente o nome à constante `INFRA`.

## Regras do dependency-cruiser

O [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) verifica os imports contra as regras de `apps/api/.dependency-cruiser.cjs`. Todas têm severidade `error`, e não existe lista de violações toleradas. Uma violação aparece com o nome da regra, o arquivo e o import:

```
error controller-not-to-data: apps/api/src/tasks/tasks.controller.ts → drizzle-orm
```

### Fronteiras

| Regra | Proíbe |
|---|---|
| `feature-public-files-only` | Uma feature importar de outra um arquivo que não seja público (repositório, controller, policy, schemas). |
| `infra-not-to-feature` | Um módulo de infraestrutura importar qualquer arquivo de uma feature. |

### Camadas

| Regra | Proíbe |
|---|---|
| `controller-not-to-data` | Controller importar `*.repository.ts`, `*.table.ts`, `drizzle-orm`, `pg`, `apps/api/src/database/database.ts` (os tipos do client) ou `@nestjs-cls/transactional`. |
| `service-not-to-http-or-driver` | Service importar controller, `drizzle-orm`, `pg`, `apps/api/src/database/database.ts` (os tipos do client) ou `@nestjs/platform-*`. |
| `repository-not-to-upper-layers` | Repositório importar service ou controller. |
| `data-access-only-in-data-files` | `drizzle-orm` e `pg` fora de `apps/api/src/database/`, `*.repository.ts`, `*.table.ts` e `*.store.ts` (e dos testes desses arquivos) e de `apps/api/test/database/`, que cria os bancos dos testes. |
| `database-client-only-in-database` | `@nestjs/drizzle` em `apps/api/src/` fora de `apps/api/src/database/`: só ali o client é injetado. Repositórios e stores injetam o `TransactionHost`. |

### Higiene

| Regra | Proíbe |
|---|---|
| `no-circular` | Dependência circular. |
| `no-orphans` | Arquivo que ninguém importa. Exceções: `apps/api/src/main.ts`, `*.cli.ts`, `*.d.ts`, arquivos de configuração e código de teste. |
| `not-to-dev-dep` | Código de produção importar um pacote de `devDependencies` (exceto `import type`): a imagem de produção é instalada sem elas. |
| `not-to-test-code` | Código de produção importar código de teste. |
| `no-non-package-json` | Import de pacote que não está no `apps/api/package.json`. |

O motivo de verificar as regras com o dependency-cruiser está no [ADR 0005](../../adr/0005-verificar-regras-de-arquitetura-com-dependency-cruiser.md).

## Regras do oxlint

O oxlint roda sobre `apps/api/src/` e `apps/api/test/`. Além das regras padrão dele, estas ficam ligadas como erro, em `apps/api/.oxlintrc.json`:

| Regra | Proíbe |
|---|---|
| `typescript/no-explicit-any` | O tipo `any`. Use `unknown` e estreite o tipo. |
| `typescript/no-floating-promises` | Promise sem `await`, sem `return` e sem tratamento: a rejeição escapa do filtro de exceção. |
| `no-restricted-properties` | Ler `process.env`, inclusive por desestruturação (`const { env } = process`), e usar `globalThis.process`, fora de `apps/api/src/config/env.schema.ts`. |
| `no-restricted-imports` | Importar de `node:process` ou `process`, fora de `apps/api/src/config/env.schema.ts`, o `env`, o default (`import proc from 'node:process'`) ou o namespace (`import * as proc`). Os outros imports nomeados (`import { argv, exitCode }`) continuam liberados. |

As duas últimas mantêm a leitura do ambiente num lugar só; veja [Configuração](configuracao.md#restrições). A exceção de `apps/api/src/config/env.schema.ts` fica no bloco `overrides` do `apps/api/.oxlintrc.json`.

Em `*.service.ts`, o `no-restricted-imports` proíbe também importar `TransactionHost`, `InjectTransactionHost` e `InjectTransaction` de `@nestjs-cls/transactional`: o service abre a transação com `@Transactional()`, que continua liberado, e só repositórios e stores chegam ao client. A lista fica noutro bloco de `overrides`, que repete as restrições de `process`. Uma violação aparece com a regra, a posição e a mensagem:

```
src/http/exemplo.ts:3:18: error eslint(no-restricted-properties): 'process.env' is restricted from being used.
```

## Formatação

O Prettier formata o repositório inteiro, com o estilo de `.prettierrc` (aspas simples e vírgula final). Código fora do estilo reprova o pull request: rode `pnpm format` antes do commit.

O `.prettierignore` lista o que os dois scripts não tocam, além do que o `.gitignore` já exclui:

| Caminho | Por quê |
|---|---|
| `*.md` | O Prettier alinha cada tabela pela célula mais larga e reformata os blocos de código; e um [pull request só de documentação](../../reference/entrega.md#pull-request-só-de-documentação) não roda o job de lint. |
| `pnpm-lock.yaml` | Gravado pelo pnpm. |
| `apps/api/drizzle/` | Gerado por `pnpm db:generate`. |
| `.claude/` | Skills instaladas, não são código deste repositório. |
| `apps/api/src/mail/templates/` | Os estilos inline dos templates de email ficam numa linha só. |

## Antipatterns

Formas de escrever código que parecem resolver o problema, mas causam outro, escritas para o stack do template: `NodeAdapter`, Zod, Drizzle com PostgreSQL, `@nestjs/authentication` e `@nestjs/authorization`, Vitest e ESM. A coluna **Quem pega** diz o que barra cada um hoje: `lint` (com a regra entre parênteses), `teste` (com a camada), `padrão` (a infraestrutura do template resolve, se a feature usar o que existe) ou `revisão` (nada automático barra).

### Módulos e fronteiras

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Pastas por camada técnica (`controllers/`, `services/`) na raiz de `apps/api/src/` | Uma pasta por feature, com módulo, controller, service, repositório, schemas, mapper, policy e testes. Veja [Criar uma feature](../how-to/criar-uma-feature.md). | revisão |
| Uma feature importar o repositório, o controller, a policy ou os schemas de outra | Usar só os [arquivos públicos](#conceitos-que-as-regras-usam) dela. | lint (`feature-public-files-only`) |
| Módulo de infraestrutura que conhece uma feature | Os módulos de infraestrutura servem às features sem importá-las. | lint (`infra-not-to-feature`) |
| Dependência circular, resolvida com `forwardRef()` | Um ciclo indica fronteira errada. Para ler dados de outra feature, importe o `*.table.ts` dela no seu repositório; para rodar as regras dela, injete o service. | lint (`no-circular`) |
| Barrel file (`index.ts` que reexporta a feature) | Importar direto do arquivo. Barrels criam ciclos que aparecem como provider `undefined` no boot. | lint (`no-circular`) + revisão |
| `@Global()` num módulo de feature, ou um `SharedModule` que todos importam | Importar o módulo onde ele é usado. Globais só os módulos que os pacotes registram assim, como o `AppConfigModule` e o do Drizzle; nenhum módulo de feature. Função pura vai num arquivo; código com dependências vai num módulo de infraestrutura pequeno. | revisão |
| `exports` além do que outro módulo injeta | Exportar só o que é usado fora: o `TasksModule` não exporta nada, e o `UsersModule` exporta só o `UsersService`. | revisão |
| `AppModule` com controller ou service próprio | O `AppModule` só compõe módulos e as opções dos pacotes globais. | revisão |
| Arquitetura maior que o problema (CQRS, camadas de portas e adaptadores, repositório que embrulha repositório) | Começar com módulo, controller, service e repositório, como `apps/api/src/tasks/`, e acrescentar estrutura quando uma feature precisar. | revisão |

### Controller, service e repositório

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Controller com query ou regra de negócio | O controller lê os parâmetros, chama um método do service, passa o resultado pelo mapper e define o status. | lint (`controller-not-to-data`) + revisão |
| Service que conhece HTTP (`Request`, `Response`, `@Res()`, tipos de `@nestjs/platform-node`) | O service recebe valores e devolve valores; assim um comando CLI ou um job também o chamam. | lint (`service-not-to-http-or-driver`) |
| Service que usa o Drizzle direto, ou que injeta o `TransactionHost` para consultar | O service injeta a classe do repositório (`TasksRepository`), que é quem tem as queries, e abre uma transação com `@Transactional()`. | lint (`service-not-to-http-or-driver`, `data-access-only-in-data-files`, `no-restricted-imports`) |
| Regra de negócio em guard, interceptor, middleware ou decorator | Regra de negócio vai no service; quem pode chamar a rota, na [policy](autorizacao.md#policies). Um decorator carrega metadado ou extrai um parâmetro, e não consulta o banco. | revisão |
| "God service" (um service com login, perfil, cobrança e email) | Dividir o service que injeta colaboradores sem relação entre si ou cujos métodos não compartilham nada. | revisão |
| Herança entre services ou controllers | Compor: injetar o colaborador em vez de estender a classe. | revisão |
| Helper copiado entre features | Extrair uma vez, para um módulo de infraestrutura (`apps/api/src/http/`, `apps/api/src/database/`). | revisão |

### Injeção de dependência e ESM

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| `new AlgumService()` dentro de um provider | Injetar pelo construtor. Instanciar à mão pula a DI: as dependências, os hooks de ciclo de vida e os overrides dos testes deixam de valer. | revisão |
| `import type` de uma classe injetada pelo tipo | Importar o valor: `import { TasksService } from './tasks.service.js'`. O `import type` apaga o metadado e o boot para com `Nest can't resolve dependencies`. Vale também para o repositório, que é injetado pela classe. Só tipos que não são injetados (`type Task`) podem ser `import type`. | teste (os e2e sobem a aplicação) |
| Rodar com `tsx` | Rodar com `nest start` ou o `tsc`. O `tsx` não emite metadado de decorator, e os providers injetados pelo tipo chegam `undefined`. | padrão |
| Import relativo sem `.js` | O projeto é ESM: `./tasks.service.js`. | lint (`tsc`) |
| `__dirname` ou `__filename` | `import.meta.dirname` e `import.meta.filename`. Os tipos do Node declaram `__dirname`, então o `tsc` aceita, e o erro só aparece ao carregar o módulo. | revisão |
| Interface e token para toda classe | Abstração por token só onde há uma segunda implementação. O repositório é uma classe concreta, injetada pelo tipo e trocada nos testes com `{ provide: TasksRepository, useValue }`. | revisão |
| `any` | Usar `unknown` e estreitar o tipo, ou declarar o tipo certo. | lint (`typescript/no-explicit-any`) |
| Promise sem `await` | Fazer `await` ou devolver a promise. Uma promise solta escapa do filtro de exceção e derruba o processo se rejeitar. | lint (`typescript/no-floating-promises`) |

### Validação de entrada

O template valida com Zod; `class-validator` e `class-transformer` não estão instalados, e nenhum check impede instalá-los: uma dependência nova no `apps/api/package.json` é coisa da revisão ([ADR 0013](../../adr/0013-validar-tudo-com-zod-imposto-pela-revisao.md)). Os antipatterns conhecidos do class-validator viram estes:

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| `@Body()`, `@Query()` ou `@Param()` sem `schema` | Todo parâmetro de entrada declara um schema: `@Body({ schema: createTaskSchema })`. Um parâmetro sem schema não é validado. Veja [Pipeline HTTP](pipeline-http.md#validação-de-entrada). | revisão |
| Gravar o objeto recebido inteiro (`values(body)`, `values({ ...input })`) | O `z.object()` já descarta chaves desconhecidas, e o repositório grava campos nomeados: `values({ organizationId, createdBy, title: task.title, ... })`. As duas barreiras juntas impedem que um `organizationId` do body chegue a uma coluna. | padrão + revisão |
| `.nullable()` em campo que só pode ser omitido | `.optional()` aceita chave ausente e recusa `null`. Use `.nullable()` só quando `null` quer dizer "limpar o campo". No update, `.partial()` com um `refine` que exige ao menos um campo, como em `updateTaskSchema`. | revisão |
| Tipar `limit: number` e esperar que a query string chegue como número | Query e path chegam como string: converta no schema com `z.coerce.number()`, como o `pageQuerySchema`. | revisão |
| `:id` sem validação, ou validado à mão no handler | `@Param('id', { schema: taskIdSchema })`: um ID que não é UUID responde 400 `validation_error` e não chega à coluna `uuid`. Veja [ID na rota](pipeline-http.md#id-na-rota). | revisão |
| Lista sem limite, ou paginada por `OFFSET` | Estender o `pageQuerySchema` (`limit` até 100 e cursor). Veja [Listas paginadas](banco-de-dados.md#listas-paginadas). | revisão |
| Regra que depende do banco no schema ("email já cadastrado") | O schema valida forma, tamanho e formato; o que depende do banco fica no repositório ou no service. | revisão |

### Contrato HTTP

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Devolver a linha do Drizzle | Passar pelo mapper da feature (`toTaskResponse`), que lista os campos um a um: uma coluna nova, como um hash, só aparece na resposta depois de listada. | revisão |
| `@Post()` que não cria nada responder 201 | Login, ações e buscas declaram `@HttpCode(200)`; uma ação sem corpo de resposta, `@HttpCode(204)`; um pedido aceito para depois, `@HttpCode(202)`. | revisão + teste (e2e) |
| `@Res()` sem `{ passthrough: true }` | Devolver o valor do handler. Com `@Res()`, a rota perde os interceptors e o `@HttpCode()`, fica presa ao adaptador e trava se não responder. | revisão |
| Mudar em silêncio o formato de uma resposta publicada | As rotas estão em `/api/v1`. Uma mudança incompatível vai numa versão nova e no commit com `!` ([`CONTRIBUTING.md`](../../../CONTRIBUTING.md)). Veja [Prefixo e versão](pipeline-http.md#prefixo-e-versão). | revisão |
| `CacheInterceptor` numa rota que responde por usuário | O cache usa a URL como chave e entrega ao próximo usuário a resposta do primeiro. Sobrescrever `trackBy()` incluindo o usuário, ou não cachear a rota. O template ainda não usa cache. | revisão |

### Erros e logs

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Service que lança uma exceção do Nest sem `errorCode`, ou que devolve `null` ou um código de erro para o controller traduzir | O service lança um [erro de domínio](pipeline-http.md#erros-de-domínio) de `<feature>.errors.ts`: uma exceção do Nest com `errorCode`, que dá ao problema um `type` próprio. Veja [Criar um erro de domínio](../how-to/criar-erro-de-dominio.md). | revisão |
| Converter um erro e perder o original | Passar `{ cause: error }` ao erro novo, como `TaskTitleTakenError`. O log de 5xx mostra a cadeia de `cause`. | revisão |
| Outro filtro com `@Catch()` sem argumento | O `ProblemDetailsFilter` já trata `HttpException`, erros de domínio e o resto. Um catch-all novo que responde 500 transforma todo 400, 401 e 404 em 500. | revisão |
| `catch` que só loga e relança | Deixar o erro subir: o filtro loga cada 5xx uma vez, com o request ID. Capture só para tratar (tentar de novo, converter em erro de domínio) ou para acrescentar contexto. | revisão |
| `console.log`, ou valor sensível interpolado na mensagem | `new Logger(NomeDaClasse.name)` com os valores como parâmetros estruturados: o [mascaramento](pipeline-http.md#mascaramento) só alcança parâmetros, não o texto da mensagem. Veja [Escrever um log](pipeline-http.md#escrever-um-log). | revisão |

### Banco de dados

O template usa Drizzle; os antipatterns conhecidos do TypeORM viram estes:

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Ler o registro e depois gravá-lo inteiro | Um `update().set().where(and(eq(organizationId), eq(id))).returning()`; nenhuma linha devolvida vira o erro de não encontrado. O mesmo vale para o `delete`. Ler antes de gravar ressuscita um registro apagado entre as duas operações. | revisão + teste (integração) |
| Consultar se o valor existe antes de inserir | Inserir e converter a violação com `isUniqueViolation(error, CONSTRAINT)` num erro de domínio que estende `ConflictException`, comparando pelo nome da constraint. Veja [Violação de unicidade](banco-de-dados.md#violação-de-unicidade). | revisão + teste (integração) |
| Query de recurso com dono sem filtrar por `ownerId`, ou de recurso de uma organização sem filtrar por `organizationId`, ou o service lendo o registro para conferir depois | Toda query filtra pelo [dono](autorizacao.md#recursos-com-dono) ou pela [organização](autorizacao.md#recursos-de-uma-organização), cuja participação o service confere antes; o registro de outra conta ou organização responde 404, inclusive para um `admin`. | revisão + teste (e2e) |
| Mudar o banco com `drizzle-kit push`, ou uma tabela sem migration | Gerar a migration com `pnpm db:generate` e aplicar com `pnpm db:migrate`, ou `db:migrate:release` em produção. Veja [Criar uma migration](../how-to/criar-migration.md). | revisão |
| Repositório ou store que injeta o client do Drizzle (`@InjectDrizzle()`) | Injetar `TransactionHost<DatabaseAdapter>` e consultar por `this.txHost.tx`. Com o client, a query sai por outra conexão do pool e fica fora da transação de quem chamou: a escrita persiste mesmo quando o resto é desfeito. Veja [Injeção](banco-de-dados.md#injeção). | lint (`database-client-only-in-database`) |
| `db.transaction()`, ou o `tx` passado como parâmetro entre providers | Marcar o método do service com `@Transactional()`; os repositórios chamados dentro dele já rodam na transação. Veja [Transações](banco-de-dados.md#transações). | lint (`service-not-to-http-or-driver`) + revisão |
| Chamada HTTP, envio de email ou fila dentro de `@Transactional()` | Chamar antes ou depois da transação. Esperar um serviço externo dentro dela segura uma conexão do pool e os locks; um serviço lento esgota o pool. | revisão |
| Capturar um erro do banco dentro de `@Transactional()` e seguir, ou chamar ali uma operação de token do `@nestjs/authentication` | Deixar o erro subir: a query que falhou já encerrou a transação, e o `COMMIT` vira `ROLLBACK` sem avisar. As operações de token ficam fora da transação, ou o token gasto antes de um erro volta a valer. Veja [Transações](banco-de-dados.md#transações). | revisão |
| Testar uma escrita que depende de estado só com chamadas em sequência | Uma corrida só aparece com chamadas simultâneas. Dispare as duas juntas no `*.int-spec.ts`, cujo pool tem várias conexões. Veja [Testar código que usa o banco](../how-to/testar-codigo-que-usa-o-banco.md#teste-de-uma-corrida). | revisão |

### Estado e desempenho

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Classe com `@Cron()` em provider com `Scope.REQUEST` | O `@nestjs/schedule` só registra o job de um provider singleton; num provider de escopo de requisição o job não roda, e só um aviso vai para o log. O job fica numa classe singleton, como o `ExpiredTokensJob`. | revisão |
| Dado da requisição num campo de um provider, ou `Scope.REQUEST` para tê-lo à mão | Providers são singletons sem estado: o usuário chega como argumento (`@CurrentUser('id') userId`) e segue como parâmetro até o repositório. Num campo, o dado de uma requisição vaza para outra; com `Scope.REQUEST`, o escopo se propaga para tudo que depende do provider, cria uma cadeia de instâncias por requisição e não roda os hooks de ciclo de vida. | revisão |
| Trabalho pesado de CPU no handler (imagem, PDF, JSON grande, `*Sync` de crypto, regex sobre entrada do usuário) | Usar as APIs assíncronas e levar o trabalho pesado para um worker ou uma fila. Um processo Node atende todas as requisições numa thread: um laço longo trava todas. | revisão |

### Autenticação e autorização

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Conferir senha com retorno antecipado (`if (!user) throw` antes do hash) | Sempre `passwordHasher.verify(password, user?.passwordHash)`: sem conta, o hash fictício iguala o tempo de resposta, e ninguém descobre quais emails existem. Veja [Login](autenticacao.md#login). | revisão |
| `@Public()` sem necessidade | Toda rota exige um usuário autenticado e uma declaração de quem pode chamá-la; uma rota sem `@Can()`, `@Can.Anyone()` ou `@Public()` é negada. Cada `@Public()` precisa de motivo. Veja [Autorização](autorizacao.md#negada-por-padrão). | padrão + revisão |
| Guard próprio para decidir permissão | Criar uma policy e declará-la com `@Can()`. Veja [Restringir uma rota com uma policy](../how-to/restringir-rota-com-policy.md). | revisão |

### Configuração

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| `process.env` fora de `apps/api/src/config/env.schema.ts`, inclusive em `forRoot({ secret: process.env.X })` | Injetar o namespace (`@Inject(authConfig.KEY)`); um módulo se registra com `forRootAsync({ inject: [namespace.KEY], useFactory })`, como o `AuthenticationModule` no `AppModule`. Veja [Configuração](configuracao.md#restrições). | lint (`no-restricted-properties`, `no-restricted-imports`) |
| `ConfigService.get()` | Ler pelo namespace. Veja [Adicionar uma variável de ambiente](../how-to/adicionar-variavel-de-ambiente.md). | revisão |
| Segredo no código ou num arquivo versionado | Segredo vem do ambiente, validado no boot; o `apps/api/.env` não é versionado. | padrão + revisão |

### Testes e documentação

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Regra de negócio que só se testa por HTTP | A regra está no lugar errado: ela vai no service ou na policy, que têm teste unitário. | revisão |
| Feature que não sobe isolada num teste com as dependências trocadas | As fronteiras dela vazam: reveja o que o módulo importa e exporta. | revisão |
| Global de teste (`vi.fn()`, `describe()`, `expect()`) em código de produção | Ele só existe quando o Vitest roda: em produção, vira `ReferenceError`. Leve o código para o `*.spec.ts` ou para `apps/api/test/`. | build (`apps/api/tsconfig.build.json`, veja [Comandos](#comandos)) |
| Mudança sem o teste da camada que ela toca | Cada regra é testada uma vez, na camada mais barata que a prova; veja [Testes](testes.md#o-que-testar-em-cada-camada). | revisão |
| Mudança sem a evolução em `docs/` | A doc de referência do módulo, o glossário, o ADR e o [`CHANGELOG`](../../CHANGELOG.md) mudam junto com o código, como pede o [`AGENTS.md`](../../../AGENTS.md#documentação). | revisão |

### Fora do escopo do template

Estes antipatterns aparecem nas fontes, mas não se aplicam ao stack atual. Voltam a valer se a peça for adicionada.

| Antipattern | Por que não se aplica |
|---|---|
| Rota com parâmetro (`:id`) declarada antes de rota fixa (`/me`), e outras particularidades do Express e do Fastify | No Express, a primeira rota declarada vence. O [`NodeAdapter`](pipeline-http.md#adaptador-http) escolhe a rota mais específica, independente da ordem. |
| `@OnEvent()` engolindo o erro do listener | O template não usa `@nestjs/event-emitter`. Ao adotá-lo, passe `{ suppressErrors: false }` onde quem emite precisa saber da falha. |
| Provider com `Scope.REQUEST` numa estratégia do Passport | O template não usa Passport. |

## Casos aceitos

Código que parece cair num antipattern acima, ou contrariar uma recomendação das fontes oficiais do [`AGENTS.md`](../../../AGENTS.md#fontes-de-consulta), mas foi avaliado e fica como está. Não reporte um caso desta lista enquanto o código for o que **Onde** descreve; reporte quando o código mudar ou quando a condição de **Volta a ser problema se** acontecer. Um caso novo entra aqui com os mesmos quatro campos, e sai quando o código for corrigido.

### Store de tokens de email grava o record do pacote inteiro

- **Onde:** `saveEmailToken` em `apps/api/src/auth/email-token.store.ts`, com `values(record)`.
- **Antipattern:** gravar o objeto recebido inteiro.
- **Por que é aceito:** o record vem do `@nestjs/authentication`, não da requisição, e tem a forma da tabela. O Drizzle monta o insert pelas colunas da tabela e ignora as outras chaves. A suíte de contrato do pacote confere o que o store grava e devolve.
- **Volta a ser problema se:** o store receber um objeto de outra origem, ou a tabela ganhar uma coluna que o record do pacote também tenha e que não deva vir dele.

### Reenvio da verificação de email em dois passos

- **Onde:** `resendEmailVerification` em `apps/api/src/auth/auth.service.ts`: apaga os links pendentes e depois envia outro.
- **Antipattern:** testar uma escrita que depende de estado só com chamadas em sequência.
- **Por que é aceito:** pedidos simultâneos podem deixar mais de um link pendente, e a doc diz isso ([Reenviar](autenticacao.md#reenviar)). O limite de 3 pedidos a cada 10 minutos por conta, em cada instância, segura o número de links, e cada link só confirma o endereço da própria conta.
- **Volta a ser problema se:** o limite da rota subir ou sair, ou um link pendente passar a valer mais do que a confirmação do endereço.

### Redefinição de senha grava o hash sem condição

- **Onde:** `setPasswordHash` em `apps/api/src/users/users.repository.ts`, chamado só pelo `updatePassword` de `apps/api/src/auth/password-reset.handler.ts`.
- **Antipattern:** ler o registro e depois gravá-lo inteiro.
- **Por que é aceito:** o `updatePassword(userId, passwordHash)` é o contrato do `@nestjs/authentication`. O pacote confere a conta e o fingerprint do hash atual antes de chamá-lo, mas não passa ao handler o hash que leu, e sem ele não há condição a gravar. O que sobra são duas redefinições ao mesmo tempo, com links que só o dono da conta recebeu: vence a última.
- **Volta a ser problema se:** outro código chamar `setPasswordHash`, ou uma versão do pacote passar o hash lido ao `updatePassword`. Nesse caso, grave com um `UPDATE` condicional ao hash lido.

### Participação conferida sem trava nas tarefas

- **Onde:** todo método de `TasksService`, em `apps/api/src/tasks/tasks.service.ts`: confere a participação com `OrganizationsService.membership()`, sem travá-la, e depois lê ou grava. `create` e `update` abrem uma transação (`@Transactional()`), mas só para a tarefa gravada ser lida de volta pela mesma conexão: ela não trava a participação de quem chama.
- **Antipattern:** testar uma escrita que depende de estado só com chamadas em sequência.
- **Por que é aceito:** um membro removido no mesmo instante em que grava uma tarefa ainda conclui essa escrita, como uma requisição que tivesse começado um pouco antes da remoção. Todo membro já podia gravar qualquer tarefa da organização, e a escrita seguinte dele recebe 404. Travar a organização (o `lockedMembership` das rotas de `/organizations`) em toda escrita de tarefa enfileiraria as tarefas de cada organização atrás das mudanças de membros.
- **O que não é aceito:** um [responsável](tarefas.md#responsável) que não é membro. Esse não depende da conferência: a chave estrangeira `tasks_assignee_membership_fkey` recusa a escrita e esvazia o responsável quando a participação acaba. Nem uma tarefa numa organização que não existe mais: quando a [organização é excluída](organizacoes.md#excluir-a-organização) depois da conferência, a chave estrangeira para ela recusa o `INSERT`, e a rota responde 404 `organization_not_found`.
- **Volta a ser problema se:** o acesso às tarefas passar a depender do papel na organização, ou se uma escrita de tarefa passar a valer mais do que o membro já podia fazer antes de sair.

### Métodos de `UsersService` que devolvem `undefined`

- **Onde:** `findById`, `findCredentialsByEmail` e `findCredentialsById` em `apps/api/src/users/users.service.ts`.
- **Antipattern:** service que devolve `null` para o controller traduzir.
- **Por que é aceito:** nenhum controller os chama. O `SessionAuthProvider` recusa a sessão de uma conta apagada quando não recebe conta. O login, a troca de senha e o `findUser` do handler de redefinição precisam seguir sem conta, para conferir a senha contra o hash fictício e para não revelar quais emails existem.
- **Volta a ser problema se:** um controller chamar um deles e traduzir o `undefined` numa resposta.

### Classes que estendem as bases dos pacotes

- **Onde:** `MailEmailVerificationHandler`, `MailPasswordResetHandler` e `SessionAuthProvider` em `apps/api/src/auth/`, e `ValidationPipe` em `apps/api/src/http/validation.pipe.ts`.
- **Antipattern:** herança entre services ou controllers.
- **Por que é aceito:** estender a classe base é a API do `@nestjs/authentication` (`EmailVerificationHandler`, `PasswordResetHandler`, `SessionCookieProvider`) e do `StandardSchemaValidationPipe` do `@nestjs/common`. A regra vale para herança entre classes do projeto.
- **Volta a ser problema se:** uma classe do projeto estender outra classe do projeto.

### Instâncias criadas com `new` fora da injeção

- **Onde:** `new ValidationPipe()` e `new ProblemDetailsFilter()` em `apps/api/src/configure-app.ts`, e `new Pool(...)` em `apps/api/src/database/migrate.cli.ts`.
- **Antipattern:** `new` de um provider.
- **Por que é aceito:** nenhum deles é provider de um módulo. O pipe e o filtro globais não têm dependências, e o `useGlobalPipes`/`useGlobalFilters` recebe instâncias. O `Pool` é do comando de migração, que roda sem a aplicação.
- **Volta a ser problema se:** o pipe ou o filtro global precisar injetar um provider. Nesse caso, registre-o como `APP_PIPE` ou `APP_FILTER` (skill `nestjs-feature`).

### `console` nos comandos de linha de comando

- **Onde:** `apps/api/src/users/users.cli.ts`, `apps/api/src/database/migrate.cli.ts` e `apps/api/src/openapi.cli.ts`.
- **Antipattern:** `console.log` no lugar do `Logger`.
- **Por que é aceito:** o texto é a saída do comando para quem o roda, junto com o código de saída, e não um log da aplicação.
- **Volta a ser problema se:** o código passar a rodar dentro da aplicação, numa requisição ou num job.

### Limite do login só por endereço

- **Onde:** `CREDENTIALS_RATE_LIMIT` em `apps/api/src/auth/auth.controller.ts`, e a ordem `AuthenticationModule` antes do `RateLimitModule` em `apps/api/src/app.module.ts`.
- **Antipattern:** nenhum desta lista. A skill oficial `nestjs-auth` recomenda limitar o login por IP **e por conta**.
- **Por que é aceito:** o login conta só por endereço, e uma requisição recusada com 401 não é contada ([Limite de requisições](pipeline-http.md#limite-de-requisições)). A proteção contra volume fica com o proxy na frente da aplicação.
- **Volta a ser problema se:** a aplicação for exposta sem um proxy que limite o volume, ou a conta precisar de bloqueio por tentativas.

### Regra de entrada num mapper

- **Onde:** `newPasswordSchema` em `apps/api/src/auth/auth.mapper.ts`, usado pelo `changePasswordSchema` de `apps/api/src/account/account.schemas.ts`; e `accountNameSchema` em `apps/api/src/users/users.mapper.ts`, usado pelo `registerSchema` de `apps/api/src/auth/auth.schemas.ts`.
- **Antipattern:** nenhum desta lista. A convenção põe no mapper o formato da **resposta**, e estes dois são regras de **entrada**.
- **Por que é aceito:** `*.schemas.ts` é privado da feature (`feature-public-files-only`), e a regra precisa ser uma só nas duas features: a senha nova da troca é a do cadastro, e o nome do cadastro é o do `PATCH /users/me`. O mapper é o arquivo público que já guarda schemas Zod. Repetir a regra em cada feature deixaria as duas divergirem.
- **Volta a ser problema se:** uma terceira regra de entrada precisar cruzar features. Nesse caso, crie um sufixo público próprio para as regras compartilhadas e inclua-o em `feature-public-files-only`, em vez de crescer os mappers.

### Organização vazia quando a conta cria uma no instante em que é excluída

- **Onde:** `AccountService.writeDeletion` em `apps/api/src/account/account.service.ts`, com `OrganizationsService.leaveAllForDeletion` e `create`, em `apps/api/src/organizations/organizations.service.ts`.
- **Antipattern:** testar uma escrita que depende de estado só com chamadas em sequência.
- **Por que é aceito:** a exclusão lê as organizações da conta e trava cada uma, mas não trava a linha da conta. Uma organização que a própria conta cria depois dessa leitura e antes do `DELETE` perde o vínculo pela cascata e fica sem nenhum membro. São duas requisições da mesma conta no mesmo instante, a organização vazia não é vista por ninguém, e a regra "nunca sem `owner`" protege organizações com membros. Travar a linha da conta mexeria também na criação de organização, fora da feature `account`.
- **Volta a ser problema se:** uma organização sem membros passar a aparecer para alguém (um painel de administração, uma cobrança por organização), ou a criação de organização passar a acontecer fora de uma requisição da própria conta.
