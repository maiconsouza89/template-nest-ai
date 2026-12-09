# Criar uma feature

Como criar um recurso novo da API copiando `apps/api/src/tasks/`, a feature de referência. O exemplo cria `notes`: anotações com `title` e `body`, cada uma de uma organização.

A cópia já traz as decisões do template: camadas, validação, erros, dados de uma organização, paginação, unicidade e testes. O trabalho é trocar os nomes e os campos. O que cada peça de `tasks` faz está em [Tarefas](../reference/tarefas.md).

Antes de começar, o banco local precisa estar no ar (`docker compose up -d --wait`) e o `apps/api/.env` precisa ter `DATABASE_URL`.

## Nomes

A pasta, a rota e a tabela levam o nome do recurso no plural, em inglês e em minúsculas; classes e tipos, o singular ou o plural que `tasks` usa na mesma posição.

| Em `tasks` | Em `notes` |
|---|---|
| `apps/api/src/tasks/`, `tasks.*.ts`, `apps/api/test/tasks.e2e-spec.ts` | `apps/api/src/notes/`, `notes.*.ts`, `apps/api/test/notes.e2e-spec.ts` |
| `TasksModule`, `TasksController`, `TasksService`, `TasksRepository` | `NotesModule`, `NotesController`, `NotesService`, `NotesRepository` |
| `tasks` (tabela), `Task`, `NewTask`, `TaskChanges`, `TaskPageParams` | `notes`, `Note`, `NewNote`, `NoteChanges`, `NotePageParams` |
| `taskIdSchema`, `createTaskSchema`, `updateTaskSchema`, `listTasksQuerySchema` | `noteIdSchema`, `createNoteSchema`, `updateNoteSchema`, `listNotesQuerySchema` |
| `taskResponseSchema` (componente `TaskResponse` do OpenAPI), `TaskResponse`, `toTaskResponse` | `noteResponseSchema` (componente `NoteResponse`), `NoteResponse`, `toNoteResponse` |
| `TaskNotFoundError` (`task_not_found`), `TaskTitleTakenError` (`task_title_taken`) | `NoteNotFoundError` (`note_not_found`), `NoteTitleTakenError` (`note_title_taken`) |
| `@Controller('organizations/:organizationId/tasks')` | `@Controller('organizations/:organizationId/notes')` |

Um recurso com nome composto usa kebab-case na pasta, nos arquivos e na rota (`apps/api/src/blog-posts/`, `blog-posts.service.ts`, `/blog-posts`) e snake_case na tabela, nas colunas e nos `errorCode` (`blog_posts`, `blog_post_not_found`).

## Passos

1. Copie a pasta e o teste e2e, e renomeie os arquivos:

   ```bash
   cp -r apps/api/src/tasks apps/api/src/notes
   cp apps/api/test/tasks.e2e-spec.ts apps/api/test/notes.e2e-spec.ts
   for f in apps/api/src/notes/tasks.*; do mv "$f" "${f/tasks./notes.}"; done
   ```

2. Troque os nomes dentro dos arquivos copiados, conforme a tabela de [Nomes](#nomes), o plural antes do singular. A troca alcança também os comentários, as mensagens dos erros e os nomes dos testes:

   ```bash
   sed -i 's/Tasks/Notes/g; s/Task/Note/g; s/TASKS/NOTES/g; s/TASK/NOTE/g; s/tasks/notes/g; s/task/note/g' \
     apps/api/src/notes/* apps/api/test/notes.e2e-spec.ts
   ```

   Um nome mais longo que `task` quebra a formatação, que o `pnpm lint` verifica; ao terminar os passos seguintes, formate só os arquivos da feature:

   ```bash
   pnpm exec prettier --write apps/api/src/notes apps/api/test/notes.e2e-spec.ts
   ```

3. Ajuste a tabela em `notes.table.ts`:

   - Mantenha `id`, `organizationId`, `createdBy`, `createdAt`, `updatedAt` e os índices por organização e `id` e por `createdBy` como estão.
   - Troque as colunas de negócio pelas do recurso, na ordem em que a especificação lista os campos; schemas, `NewNote` e mapper seguem a mesma ordem. Coluna em snake_case, propriedade em camelCase. O tipo de cada coluna está em [Tipos de campo](#tipos-de-campo).
   - Campo obrigatório leva `.notNull()`. Um valor padrão fica também na coluna (`.default(...)`), além do schema.
   - Sem um campo de valores fixos, apague `TASK_STATUSES`, `TaskStatus`, `taskStatusSchema` e o `check`, e os imports deles na tabela, no repositório, nos schemas e no mapper.
   - Renomeie as constraints e o índice: começam pelo nome da tabela (`notes_organization_id_title_unique`, `notes_organization_id_id_index`, `notes_created_by_index`). Se o campo único não for `title`, veja [Quando o recurso difere de `tasks`](#quando-o-recurso-difere-de-tasks).

4. Gere a migration, leia o SQL e aplique; veja [Criar uma migration](criar-migration.md):

   ```bash
   pnpm db:generate --name=create_notes
   pnpm db:migrate
   ```

5. Ajuste os schemas em `notes.schemas.ts`: um item de `noteFields` por campo que o cliente manda, com os limites do campo.

   - O validador de cada campo está em [Tipos de campo](#tipos-de-campo).
   - No schema de criação, campo obrigatório entra direto, opcional com `.optional()`, e com valor padrão com `.default(...)`.
   - O schema de alteração não muda: `.partial()` sobre os campos, recusando `null` e o body vazio.
   - O schema da lista estende `pageQuerySchema` com um campo opcional por filtro. O filtro por um campo de valores fixos reaproveita o campo do body; o de um booleano ou de um número tem validador próprio, porque a query string só traz texto (veja [Tipos de campo](#tipos-de-campo)). Sem filtro, use `pageQuerySchema` direto no controller, com o tipo `PageQuery`, e apague `listNotesQuerySchema` e `NotePageParams` (o repositório recebe `PageParams`).

6. Ajuste os erros em `notes.errors.ts`: o `errorCode` e a mensagem, em inglês. Para um erro além dos dois copiados, veja [Criar um erro de domínio](criar-erro-de-dominio.md).

7. Ajuste o repositório em `notes.repository.ts`:

   - `NewNote` lista os campos de negócio; `create` e `update` passam cada um pelo nome para `.values()` e `.set()`.
   - `NotePageParams` declara um campo opcional por filtro da lista, e `findPage` leva um `eq` por filtro. Compare o filtro com `undefined`, e não pela verdade do valor, quando ele pode ser `false` ou `0`: `favorite === undefined ? undefined : eq(notes.favorite, favorite)`.
   - Toda query continua filtrando por `organizationId`.

8. O service não muda além dos nomes. Todo método continua chamando `this.organizations.membership(userId, organizationId)` antes de tocar no repositório: é o que responde 404 `organization_not_found` a quem não é membro. Uma regra de negócio nova entra nele e lança um erro de `notes.errors.ts`.

9. Ajuste o mapper em `notes.mapper.ts`. A organização fica de fora da resposta: é a do caminho.

   - `noteResponseSchema` lista, um a um, os campos que a API mostra, com o schema de resposta de cada um (veja [Tipos de campo](#tipos-de-campo)). O `.meta({ id: 'NoteResponse', example })` dá o nome do componente no [documento OpenAPI](../reference/pipeline-http.md#o-que-entra-no-documento) e o exemplo que o Swagger UI mostra. O exemplo traz todos os campos, com valores plausíveis: o `pnpm test:e2e` confere que ele passa no schema.
   - O tipo `NoteResponse` é o `z.infer` do schema: não o escreva à mão.
   - `toNoteResponse` monta o objeto campo a campo, com as datas em `toISOString()`.

10. O controller não muda além dos nomes e dos tipos dos schemas. Cada rota já declara a sua resposta para o OpenAPI (`@ApiCreatedResponse`, `@ApiOkResponse`, `@ApiNoContentResponse`, com `noteResponseSchema` ou `pageResponseSchema(noteResponseSchema)`); uma rota nova declara a dela também, ou o `pnpm test:e2e` reprova. Ele usa `@Can.Anyone()`: toda conta autenticada chama as rotas, o service atende só os membros da organização do caminho, e as queries limitam cada uma aos registros dela. O `@ApiCookieAuth()` da classe marca todas as rotas dele como fechadas no documento OpenAPI. Se o controller ganhar uma rota `@Public()`, troque-o por um `@ApiCookieAuth()` em cada método fechado (veja [Abrir uma rota](abrir-rota-e-ler-o-usuario-autenticado.md#abrir-uma-rota)).

11. Registre o módulo no `AppModule`, em `apps/api/src/app.module.ts`, depois de `TasksModule`:

    ```ts
    imports: [
      // ...
      TasksModule,
      NotesModule,
    ],
    ```

12. Ajuste os três testes copiados aos campos novos. Cada arquivo mantém os casos que tem; os de uma constraint ou de um filtro que não existe mais saem, e uma regra nova ganha um caso na camada mais barata que a prova (veja [Testes](../reference/testes.md#o-que-testar-em-cada-camada)). Os registros de exemplo e os helpers que criam registros passam a mandar todos os campos obrigatórios, com um valor diferente a cada chamada no campo único:

    | Arquivo | O que ajustar |
    |---|---|
    | `notes.service.spec.ts` | O registro de exemplo. O teste troca o repositório e o `OrganizationsService` com `{ provide, useValue }`. |
    | `notes.repository.int-spec.ts` | Os campos gravados, o filtro da lista, a organização e a constraint única, com as duas criações simultâneas do mesmo valor. |
    | `apps/api/test/notes.e2e-spec.ts` | As rotas, os corpos (o da resposta inteiro, o que prova os campos do mapper) e os `type` dos problemas. No bloco `OpenAPI`, os campos do exemplo conferidos passam a ser os do `example` de `noteResponseSchema`. |

13. Regenere o documento OpenAPI e commite o `apps/api/openapi.json` junto com a feature. As rotas novas mudam o contrato, e o CI e o `pnpm test:e2e` reprovam o arquivo desatualizado; veja [Documento versionado](../reference/pipeline-http.md#documento-versionado):

    ```bash
    pnpm openapi
    ```

14. Rode as verificações:

    ```bash
    pnpm lint
    pnpm build
    pnpm test
    pnpm test:int
    pnpm test:e2e
    ```

15. Documente a feature:

    - Crie `docs/api/reference/<recurso em português>.md` com as seções de [Tarefas](../reference/tarefas.md).
    - Acrescente os `errorCode` novos ao [catálogo de erros](../reference/pipeline-http.md#catálogo), a tabela a [Banco de dados](../reference/banco-de-dados.md#tabelas), as rotas a [Autorização](../reference/autorizacao.md#rotas-e-quem-pode-chamá-las) e a lista a [Paginação](../reference/banco-de-dados.md#listas-paginadas).
    - Regenere o diagrama com `pnpm --filter api arch:graph`.
    - Acrescente a entrada do `docs/CHANGELOG.md`, dizendo que há migration nova, e os termos novos ao [Glossário](../../glossario.md).

## Tipos de campo

| Campo | Coluna (`drizzle-orm/pg-core`) | Schema do body | Filtro na query |
|---|---|---|---|
| Texto livre | `text()`, sem tamanho: o limite fica no schema | `z.string().max(n)` | |
| Texto que dá nome ou identifica o registro | `text()` | `z.string().trim().min(1).max(n)` | |
| Valores fixos | Constante `as const`, `text({ enum })` e um `check`, como o `status` de `tasks` | `z.enum(CONSTANTE)` | O mesmo campo, `.optional()` |
| Data e hora | `timestamp('nome', { withTimezone: true })` | `z.iso.datetime({ offset: true }).transform((value) => new Date(value))` | |
| Booleano | `boolean()` | `z.boolean()` | `z.stringbool({ truthy: ['true'], falsy: ['false'], case: 'sensitive' }).optional()`: só `true` e `false` |
| Número inteiro | `integer()` | `z.int().min(a).max(b)` | `z.coerce.number().int().min(a).max(b).optional()` |
| URL | `text()` | `z.string().trim().max(2000).pipe(z.httpUrl())`: `http` ou `https` com nome de domínio | |

Um texto é gravado e comparado como chega, depois do `.trim()`: não há normalização de maiúsculas, nem de URL.

No schema da resposta, em `noteResponseSchema`, cada campo leva o tipo que sai no JSON, sem limites de tamanho nem `.trim()`, e `.nullable()` quando a coluna aceita `null`:

| Campo | Schema da resposta | No mapper |
|---|---|---|
| Texto | `z.string()` | O valor da coluna |
| Valores fixos | O schema do campo, exportado de `notes.schemas.ts`, como o `taskStatusSchema` de `tasks` | O valor da coluna |
| Data e hora | `z.iso.datetime()` | `note.campo.toISOString()`, ou `note.campo?.toISOString() ?? null` se a coluna aceita `null` |
| Booleano | `z.boolean()` | O valor da coluna |
| Número inteiro | `z.int()` | O valor da coluna |
| URL | `z.string()` | O valor da coluna |

## Quando o recurso difere de `tasks`

| O recurso | O que muda |
|---|---|
| Não tem campo único na organização | Em `tasks`, o título único é o exemplo de violação de unicidade que vira 409. Apague a constraint `unique`, a constante com o nome dela, `NoteTitleTakenError`, `mappingTitleTaken` (as escritas ficam diretas) e os testes do 409, inclusive o das duas criações simultâneas. |
| Tem outro campo único | A constraint `unique` é sobre `organizationId` e o campo. Renomeie pelo campo tudo o que leva `Title`: a constraint (`notes_organization_id_slug_unique`), a constante (`NOTES_ORGANIZATION_SLUG_UNIQUE`), o erro e o `errorCode` (`NoteSlugTakenError`, `note_slug_taken`), o método `mappingSlugTaken`, os comentários e os nomes dos testes. Uma sigla no nome de classe só tem a inicial maiúscula (`NoteUrlTakenError`). |
| Dispensa email verificado | Tire `@Authenticate({ verifiedEmail: true })` do controller e os testes do 403 `email_unverified`. |
| Não tem alteração, ou não tem exclusão | Apague a rota, o método do service e o do repositório, o schema de alteração e os testes. |
| Um campo opcional precisa ser apagável pelo `PATCH` | Declare o campo como `.nullable()` nos campos compartilhados e trate `null` como "apagar" no tipo `NoteChanges`. Os demais campos continuam recusando `null`. |
| É restrito a um papel | Crie uma policy e troque o `@Can.Anyone()` por `@Can(NotesPolicy, 'habilidade')`; veja [Restringir uma rota com uma policy](restringir-rota-com-policy.md). |
| Referencia outro recurso da mesma organização | A coluna referencia a tabela do outro recurso (`references(() => tasks.id, { onDelete: 'cascade' })`, importando o `*.table.ts`). O service confere que o registro referenciado é da organização, pelo service da outra feature, importando o módulo dela. |
| Depende do papel na organização | Mantenha a conferência de participação; passe o membro que `membership()` devolve a uma policy da feature com `AuthorizationService.authorize()`. Veja [Recursos de uma organização](../reference/autorizacao.md#recursos-de-uma-organização). |
| Pertence a uma conta, não a uma organização | Troque `organizationId` e `createdBy` por um `ownerId` que referencia `users.id` com `onDelete: 'cascade'`, tire o `:organizationId` da rota, a chamada a `membership()` e o import do `OrganizationsModule`, e filtre toda query por `ownerId`. Veja [Recursos com dono](../reference/autorizacao.md#recursos-com-dono). |

O que não muda em nenhum caso:

- O registro de outra organização, e a organização de que quem chama não é membro, respondem 404, também para um `admin` do sistema; o `:id` que não é UUID responde 400 `validation_error`.
- O controller só trata de HTTP, o service lança erros de domínio, e só o repositório importa `drizzle-orm`; `pnpm lint` reprova o contrário. Veja [Regras de arquitetura](../reference/arquitetura.md#regras-do-dependency-cruiser).
- A unicidade é decidida pela constraint do banco, e não por uma consulta antes da escrita.
- A lista pagina por cursor; veja [Paginar uma lista](paginar-uma-lista.md).
