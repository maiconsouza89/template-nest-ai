# Antipatterns

Referência dos antipatterns e code smells de uma API NestJS, escritos para o stack do template: `NodeAdapter`, Zod, Drizzle com PostgreSQL, `@nestjs/authentication` e `@nestjs/authorization`, Vitest e ESM. O checklist que um revisor percorre a partir desta lista está no [`REVIEW.md`](../../REVIEW.md), que também lista os [casos aceitos](../../REVIEW.md#casos-aceitos): código que parece cair num antipattern daqui, mas foi avaliado e fica como está.

A coluna **Quem pega** diz o que barra o antipattern hoje:

| Valor | Significado |
|---|---|
| lint | Uma regra de `npm run lint` reprova o código; o nome da regra está entre parênteses. Veja [Regras de arquitetura](regras-de-arquitetura.md). |
| padrão | A infraestrutura do template já resolve, desde que a feature use o que existe em vez de fazer à mão. |
| teste | Uma camada de teste falha quando o antipattern aparece. |
| revisão | Nada automático barra: o revisor precisa olhar. |

As fontes são a documentação oficial do NestJS (https://docs.nestjs.com) e as skills oficiais do Nest (`npx @nestjs/skills`).

## Módulos e fronteiras

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Pastas por camada técnica (`controllers/`, `services/`) na raiz de `src/` | Uma pasta por feature, com módulo, controller, service, repositório, schemas, mapper, policy e testes. Veja [Criar uma feature](../how-to/criar-uma-feature.md). | revisão |
| Uma feature importar o repositório, o controller, a policy, os schemas ou o mapper de outra | Usar só os [arquivos públicos](regras-de-arquitetura.md#conceitos-que-as-regras-usam) dela. | lint (`feature-public-files-only`) |
| Módulo de infraestrutura que conhece uma feature | Os [módulos de infraestrutura](regras-de-arquitetura.md#conceitos-que-as-regras-usam) servem às features sem importá-las. | lint (`infra-not-to-feature`) |
| Dependência circular, resolvida com `forwardRef()` | Um ciclo indica fronteira errada. Para ler dados de outra feature, importe o `*.table.ts` dela no seu repositório; para rodar as regras dela, injete o service. | lint (`no-circular`) |
| Barrel file (`index.ts` que reexporta a feature) | Importar direto do arquivo. Barrels criam ciclos que aparecem como provider `undefined` no boot. | lint (`no-circular`) + revisão |
| `@Global()` num módulo de feature, ou um `SharedModule` que todos importam | Importar o módulo onde ele é usado. Globais só os módulos que os pacotes registram assim, como o `AppConfigModule` e o do Drizzle; nenhum módulo de feature. Função pura vai num arquivo; código com dependências vai num módulo de infraestrutura pequeno. | revisão |
| `exports` além do que outro módulo injeta | Exportar só o que é usado fora: o `TasksModule` não exporta nada, e o `UsersModule` exporta só o `UsersService`. | revisão |
| `AppModule` com controller ou service próprio | O `AppModule` só compõe módulos e as opções dos pacotes globais. | revisão |
| Arquitetura maior que o problema (CQRS, camadas de portas e adaptadores, repositório que embrulha repositório) | Começar com módulo, controller, service e repositório, como `src/tasks/`, e acrescentar estrutura quando uma feature precisar. | revisão |

## Camadas

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Controller com query ou regra de negócio | O controller lê os parâmetros, chama um método do service, passa o resultado pelo mapper e define o status. | lint (`controller-not-to-data`) + revisão |
| Service que conhece HTTP (`Request`, `Response`, `@Res()`, tipos de `@nestjs/platform-node`) | O service recebe valores e devolve valores; assim um comando CLI ou um job também o chamam. | lint (`service-not-to-http-or-driver`) |
| Service que usa o Drizzle direto | O service injeta a classe do repositório (`TasksRepository`), que é quem tem as queries. | lint (`service-not-to-http-or-driver`, `data-access-only-in-data-files`) |
| Regra de negócio em guard, interceptor, middleware ou decorator | Regra de negócio vai no service; quem pode chamar a rota, na [policy](autorizacao.md#policies). Um decorator carrega metadado ou extrai um parâmetro, e não consulta o banco. | revisão |
| "God service" (um service com login, perfil, cobrança e email) | Dividir o service que injeta colaboradores sem relação entre si ou cujos métodos não compartilham nada. | revisão |
| Herança entre services ou controllers | Compor: injetar o colaborador em vez de estender a classe. | revisão |
| Helper copiado entre features | Extrair uma vez, para um módulo de infraestrutura (`src/http/`, `src/database/`). | revisão |

## Injeção de dependência e ESM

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

## Validação de entrada

O template valida com Zod; `class-validator` e `class-transformer` são proibidos pelo lint (`no-class-validator`). Os antipatterns conhecidos do class-validator viram estes:

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| `@Body()`, `@Query()` ou `@Param()` sem `schema` | Todo parâmetro de entrada declara um schema: `@Body({ schema: createTaskSchema })`. Um parâmetro sem schema não é validado. Veja [Pipeline HTTP](pipeline-http.md#validação-de-entrada). | revisão |
| Gravar o objeto recebido inteiro (`values(body)`, `values({ ...input })`) | O `z.object()` já descarta chaves desconhecidas, e o repositório grava campos nomeados: `values({ ownerId, title: task.title, ... })`. As duas barreiras juntas impedem que um `ownerId` do body chegue a uma coluna. | padrão + revisão |
| `.nullable()` em campo que só pode ser omitido | `.optional()` aceita chave ausente e recusa `null`. Use `.nullable()` só quando `null` quer dizer "limpar o campo". No update, `.partial()` com um `refine` que exige ao menos um campo, como em `updateTaskSchema`. | revisão |
| Tipar `limit: number` e esperar que a query string chegue como número | Query e path chegam como string: converta no schema com `z.coerce.number()`, como o `pageQuerySchema`. | revisão |
| `:id` sem validação, ou validado à mão no handler | `@Param('id', { schema: taskIdSchema })`: um ID que não é UUID responde 400 `validation_error` e não chega à coluna `uuid`. Veja [ID na rota](pipeline-http.md#id-na-rota). | revisão |
| Lista sem limite, ou paginada por `OFFSET` | Estender o `pageQuerySchema` (`limit` até 100 e cursor). Veja [Paginação](paginacao.md). | revisão |
| Regra que depende do banco no schema ("email já cadastrado") | O schema valida forma, tamanho e formato; o que depende do banco fica no repositório ou no service. | revisão |

## Contrato HTTP

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Devolver a linha do Drizzle | Passar pelo mapper da feature (`toTaskResponse`), que lista os campos um a um: uma coluna nova, como um hash, só aparece na resposta depois de listada. | revisão |
| `@Post()` que não cria nada responder 201 | Login, ações e buscas declaram `@HttpCode(200)`; uma ação sem corpo de resposta, `@HttpCode(204)`; um pedido aceito para depois, `@HttpCode(202)`. | revisão + teste (e2e) |
| `@Res()` sem `{ passthrough: true }` | Devolver o valor do handler. Com `@Res()`, a rota perde os interceptors e o `@HttpCode()`, fica presa ao adaptador e trava se não responder. | revisão |
| Mudar em silêncio o formato de uma resposta publicada | As rotas estão em `/api/v1`. Uma mudança incompatível vai numa versão nova e no commit com `!`. Veja [Pipeline HTTP](pipeline-http.md#prefixo-e-versão). | revisão |
| `CacheInterceptor` numa rota que responde por usuário | O cache usa a URL como chave e entrega ao próximo usuário a resposta do primeiro. Sobrescrever `trackBy()` incluindo o usuário, ou não cachear a rota. O template ainda não usa cache. | revisão |

## Erros e logs

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Service que lança `NotFoundException` ou outra exceção do Nest sem `errorCode`, ou que devolve `null` para o controller traduzir | O service lança um [erro de domínio](erros.md#erros-de-domínio) de `<feature>.errors.ts`: uma exceção do Nest com `errorCode`, que dá ao problema um `type` próprio. Veja [Criar um erro de domínio](../how-to/criar-erro-de-dominio.md). | revisão |
| Service que devolve `null` ou um código de erro para o controller traduzir | Lançar o erro de domínio no service. | revisão |
| Converter um erro e perder o original | Passar `{ cause: error }` ao erro novo, como `TaskTitleTakenError`. O log de 5xx mostra a cadeia de `cause`. | revisão |
| Outro filtro com `@Catch()` sem argumento | O `ProblemDetailsFilter` já trata `HttpException`, erros de domínio e o resto. Um catch-all novo que responde 500 transforma todo 400, 401 e 404 em 500. | revisão |
| `catch` que só loga e relança | Deixar o erro subir: o filtro loga cada 5xx uma vez, com o request ID. Capture só para tratar (tentar de novo, converter em erro de domínio) ou para acrescentar contexto. | revisão |
| `console.log`, ou valor sensível interpolado na mensagem | `new Logger(NomeDaClasse.name)` com os valores como parâmetros estruturados: o [mascaramento](logs.md#mascaramento) só alcança parâmetros, não o texto da mensagem. Veja [Escrever um log](logs.md#escrever-um-log). | revisão |

## Banco de dados

O template usa Drizzle; os antipatterns conhecidos do TypeORM viram estes:

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Ler o registro e depois gravá-lo inteiro | Um `update().set().where(and(eq(id), eq(ownerId))).returning()`; nenhuma linha devolvida vira o erro de não encontrado. O mesmo vale para o `delete`. Ler antes de gravar ressuscita um registro apagado entre as duas operações. | revisão + teste (concorrência) |
| Consultar se o valor existe antes de inserir | Inserir e converter a violação com `isUniqueViolation(error, CONSTRAINT)` num erro de domínio que estende `ConflictException`, comparando pelo nome da constraint. Veja [Violação de unicidade](banco-de-dados.md#violação-de-unicidade). | revisão + teste (concorrência) |
| Query de recurso com dono sem filtrar por `ownerId`, ou o service lendo o registro para conferir o dono depois | Toda query filtra pelo [dono](autorizacao.md#recursos-com-dono); o registro de outra conta responde 404, inclusive para um `admin`. | revisão + teste (e2e) |
| Mudar o banco com `drizzle-kit push` | Gerar a migration com `npm run db:generate` e aplicar com `npm run db:migrate`, ou `db:migrate:release` em produção. Veja [Criar uma migration](../how-to/criar-migration.md). | revisão |
| Chamada HTTP, envio de email ou fila dentro de `db.transaction()` | Chamar antes ou depois da transação. Esperar um serviço externo dentro dela segura uma conexão do pool e os locks; um serviço lento esgota o pool. | revisão |
| Testar uma escrita que depende de estado só com chamadas em sequência | Uma corrida só aparece com chamadas simultâneas. Dispare as duas juntas no `*.int-spec.ts`, cujo pool tem várias conexões. Veja [Testar código que usa o banco](../how-to/testar-codigo-que-usa-o-banco.md#teste-de-uma-corrida). | revisão |

## Estado e desempenho

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Classe com `@Cron()` em provider com `Scope.REQUEST` | O `@nestjs/schedule` só registra o job de um provider singleton; num provider de escopo de requisição o job não roda, e só um aviso vai para o log. O job fica numa classe singleton, como o `ExpiredTokensJob`. | revisão |
| Dado da requisição num campo de um provider, ou `Scope.REQUEST` para tê-lo à mão | Providers são singletons sem estado: o usuário chega como argumento (`@CurrentUser('id') userId`) e segue como parâmetro até o repositório. Num campo, o dado de uma requisição vaza para outra; com `Scope.REQUEST`, o escopo se propaga para tudo que depende do provider, cria uma cadeia de instâncias por requisição e não roda os hooks de ciclo de vida. | revisão |
| Trabalho pesado de CPU no handler (imagem, PDF, JSON grande, `*Sync` de crypto, regex sobre entrada do usuário) | Usar as APIs assíncronas e levar o trabalho pesado para um worker ou uma fila. Um processo Node atende todas as requisições numa thread: um laço longo trava todas. | revisão |

## Autenticação e autorização

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Conferir senha com retorno antecipado (`if (!user) throw` antes do hash) | Sempre `passwordHasher.verify(password, user?.passwordHash)`: sem conta, o hash fictício iguala o tempo de resposta, e ninguém descobre quais emails existem. Veja [Login](autenticacao.md#login). | revisão |
| `@Public()` sem necessidade | Toda rota exige um usuário autenticado e uma declaração de quem pode chamá-la; uma rota sem `@Can()`, `@Can.Anyone()` ou `@Public()` é negada. Cada `@Public()` precisa de motivo. Veja [Autorização](autorizacao.md#negada-por-padrão). | padrão + revisão |
| Guard próprio para decidir permissão | Criar uma [policy](../how-to/restringir-rota-com-policy.md) e declará-la com `@Can()`. | revisão |

## Configuração

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| `process.env` fora de `src/config/env.schema.ts`, inclusive em `forRoot({ secret: process.env.X })` | Injetar o namespace (`@Inject(authConfig.KEY)`); um módulo se registra com `forRootAsync({ inject: [namespace.KEY], useFactory })`, como o `AuthenticationModule` no `AppModule`. Veja [Configuração](configuracao.md#restrições). | lint (`no-restricted-properties`, `no-restricted-imports`) |
| `ConfigService.get()` | Ler pelo namespace; veja [Configuração](configuracao.md#restrições). | revisão |
| Segredo no código ou num arquivo versionado | Segredo vem do ambiente, validado no boot; o `.env` não é versionado. Veja [Adicionar uma variável de ambiente](../how-to/adicionar-variavel-de-ambiente.md). | padrão + revisão |

## Testes

| Antipattern | O que fazer | Quem pega |
|---|---|---|
| Regra de negócio que só se testa por HTTP | A regra está no lugar errado: ela vai no service ou na policy, que têm teste unitário. | revisão |
| Feature que não sobe isolada num teste com as dependências trocadas | As fronteiras dela vazam: reveja o que o módulo importa e exporta. | revisão |
| Mudança sem o teste da camada que ela toca | Cada camada tem a sua suíte; veja [Testes](testes.md#camadas). | revisão |

## Fora do escopo do template

Estes antipatterns aparecem nas fontes, mas não se aplicam ao stack atual. Voltam a valer se a peça for adicionada.

| Antipattern | Por que não se aplica |
|---|---|
| Rota com parâmetro (`:id`) declarada antes de rota fixa (`/me`), e outras particularidades do Express e do Fastify | No Express, a primeira rota declarada vence. O [`NodeAdapter`](inicializacao.md#adaptador-http) escolhe a rota mais específica, independente da ordem. |
| `@OnEvent()` engolindo o erro do listener | O template não usa `@nestjs/event-emitter`. Ao adotá-lo, passe `{ suppressErrors: false }` onde quem emite precisa saber da falha. |
| Provider com `Scope.REQUEST` numa estratégia do Passport | O template não usa Passport. |
