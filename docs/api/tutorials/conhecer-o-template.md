# Conhecer o template: do clone à primeira mudança

Neste tutorial, você sobe a API na sua máquina, usa a feature de referência como um cliente usaria e faz uma mudança completa nela: um campo novo, com migration, testes e todas as verificações da entrega passando. No fim, desfaz tudo e volta ao template limpo.

Ao terminar, você terá visto, funcionando, as peças que todo projeto feito a partir do template usa: a autenticação, o formato dos erros, o isolamento por organização, a linha de log de cada requisição, as três camadas de teste e as regras de arquitetura do lint.

O tutorial supõe que você já conhece NestJS. Ele mostra *como* as coisas funcionam aqui; o *porquê* está nos documentos de [explicação](../../explanation/), linkados ao longo do caminho.

**Você vai precisar de:** Node.js 26, pnpm 12.26.0 ([como instalar](../../how-to/comecar-um-projeto-a-partir-do-template.md#instalar-o-pnpm)), Docker, `git`, `curl` e `openssl`. Leva cerca de 40 minutos.

## 1. Subir o ambiente

1. Clone o repositório e instale as dependências:

   ```bash
   git clone https://github.com/maiconsouza89/template-nest-ai.git
   cd template-nest-ai
   pnpm install
   ```

2. Crie o `apps/api/.env` a partir do exemplo:

   ```bash
   cp apps/api/.env.example apps/api/.env
   ```

   As variáveis do exemplo já servem para o ambiente local.

3. Suba o PostgreSQL, o Mailpit e o RustFS, que guarda as imagens, e crie as tabelas:

   ```bash
   docker compose up -d --wait
   pnpm db:migrate
   ```

4. Suba a API em modo watch, e deixe esse terminal aberto:

   ```bash
   pnpm start:dev
   ```

5. Em outro terminal, confira que ela está no ar:

   ```bash
   curl http://localhost:4000/health
   ```

   Você deve ver:

   ```json
   {"status":"ok","info":{},"error":{},"details":{}}
   ```

Daqui em diante, os comandos rodam nesse segundo terminal. Para encurtá-los, guarde o endereço da API:

```bash
API=http://localhost:4000/api/v1
```

## 2. Criar uma conta

1. Cadastre uma conta:

   ```bash
   curl -X POST $API/auth/register \
     -H 'Content-Type: application/json' \
     -d '{"name":"Seu Nome","email":"voce@example.com","password":"correct horse battery","organizationName":"Minha empresa"}'
   ```

   Você deve ver a conta criada, com `"emailVerified":false` e `"role":"user"`. O cadastro também criou a organização `Minha empresa`, da qual a conta é `owner`.

2. Faça login:

   ```bash
   curl -i -X POST $API/auth/login \
     -H 'Content-Type: application/json' \
     -d '{"email":"voce@example.com","password":"correct horse battery"}'
   ```

   A resposta traz a conta no corpo e, no header `Set-Cookie`, o cookie da sessão: `__Host-sid=...; Max-Age=604800; Path=/; HttpOnly; Secure; SameSite=Lax`. A sessão vive no banco da API, e o cookie só a identifica. Guarde o nome e o valor, até o primeiro `;`:

   ```bash
   SID='__Host-sid=<o valor do cookie>'
   ```

3. As tarefas pertencem a uma organização, e as rotas delas ficam sob a organização. Liste as suas:

   ```bash
   curl $API/organizations -H "Cookie: $SID"
   ```

   Você deve ver a `Minha empresa`, com `"role":"owner"`. Guarde o endereço das tarefas dela:

   ```bash
   TASKS=$API/organizations/<o id da organização>/tasks
   ```

4. Tente criar uma tarefa:

   ```bash
   curl -i -X POST $TASKS \
     -H "Cookie: $SID" \
     -H 'Content-Type: application/json' \
     -d '{"title":"Ler o tutorial"}'
   ```

   Você deve ver um `403 Forbidden` com `Content-Type: application/problem+json`:

   ```json
   {
     "type": "/problems/email_unverified",
     "title": "Forbidden",
     "status": 403,
     "detail": "Email address not verified",
     "instance": "/api/v1/organizations/01a23c0f-.../tasks",
     "requestId": "cf78249e-..."
   }
   ```

   A conta existe e o token vale, mas as rotas de tarefas exigem o email verificado. Todo erro da API tem esse formato; o `type` é o que o cliente usa para decidir o que fazer.

## 3. Confirmar o email

O cadastro enviou um email, que o Mailpit segurou.

1. Abra http://localhost:8025 e o email **Confirme o seu email**.
2. O link tem a forma `http://localhost:3000/verify-email?token=...` e aponta para a página do web que confirma o email num clique. Este tutorial segue só pela API: não abra o link, e copie só o valor depois de `token=`.
3. Mande o token para a API:

   ```bash
   curl -X POST $API/auth/email/verify \
     -H 'Content-Type: application/json' \
     -d '{"token":"<o token do email>"}'
   ```

   Você deve ver `{"emailVerified":true}`.

A mesma sessão já passa a valer para as tarefas: a API carrega a conta do banco a cada requisição.

## 4. Usar a feature de referência

`tasks` é a feature que todo recurso novo copia. Veja como ela se comporta.

1. Crie uma tarefa:

   ```bash
   curl -X POST $TASKS \
     -H "Cookie: $SID" \
     -H 'Content-Type: application/json' \
     -d '{"title":"Ler o tutorial"}'
   ```

   Você deve ver `201` com a tarefa, já com os padrões preenchidos, a sua conta em `author` e sem responsável (`assignee`):

   ```json
   {
     "id": "01a23c10-d0a9-739b-95ca-22fa63cfc68e",
     "title": "Ler o tutorial",
     "description": null,
     "status": "todo",
     "dueAt": null,
     "author": {
       "id": "01a23c0f-5b2e-7c41-8d3a-9f1e2b3c4d5e",
       "email": "voce@example.com"
     },
     "assignee": null,
     "createdAt": "2026-12-03T13:21:04.680Z",
     "updatedAt": "2026-12-03T13:21:04.680Z"
   }
   ```

   Guarde o `id`:

   ```bash
   ID=<o id da tarefa>
   ```

2. Repita exatamente o mesmo comando. Você deve ver `409` com `"type":"/problems/task_title_taken"`: o título é único na organização.

3. Mande um body inválido:

   ```bash
   curl -X POST $TASKS \
     -H "Cookie: $SID" \
     -H 'Content-Type: application/json' \
     -d '{"title":"","status":"archived"}'
   ```

   Você deve ver `400` com `"type":"/problems/validation_error"` e um item em `errors` para cada campo errado:

   ```json
   "errors": [
     { "path": "title", "message": "Too small: expected string to have >=1 characters" },
     { "path": "status", "message": "Invalid option: expected one of \"todo\"|\"doing\"|\"done\"" }
   ]
   ```

4. Crie uma segunda conta, `outra@example.com`, repetindo os passos [2](#2-criar-uma-conta) e [3](#3-confirmar-o-email) com esse email, e guarde o cookie da sessão dela em `OUTRA`, no mesmo formato de `SID`. Não troque o `TASKS`: ele continua apontando para a sua organização. Com ele, peça a tarefa da primeira conta:

   ```bash
   curl $TASKS/$ID -H "Cookie: $OUTRA"
   ```

   Você deve ver `404` com `"type":"/problems/organization_not_found"`. A outra conta ganhou uma organização própria no cadastro e não é membro da sua; a resposta é a mesma de uma organização que não existe, e ela não descobre nem que o ID existe. Quem é membro da sua organização, de qualquer papel, vê e altera todas as tarefas dela.

5. Volte ao terminal da API. Cada requisição que você fez deixou uma linha como esta:

   ```
   [10:42:07.311] INFO (4012): request completed
       reqId: "c6f86ca9-..."
       req: {
         "id": "c6f86ca9-...",
         "method": "POST",
         "url": "/api/v1/organizations/0198c0de-.../tasks",
         "headers": {
           "authorization": "[Redacted]",
           ...
         },
         ...
       }
       res: {
         "statusCode": 409,
         ...
       }
       responseTime: 6
   ```

   O `reqId` é o mesmo `requestId` do corpo do erro e do header `X-Request-Id`. É por ele que se acha no log a requisição de que um cliente reclama.

## 5. Fazer uma mudança: a prioridade das tarefas

Agora você vai acrescentar um campo `priority` às tarefas, com os valores `low`, `medium` e `high`, e `medium` como padrão. O caminho é o mesmo de qualquer campo novo: tabela, migration, schema, repositório, resposta e testes.

Trabalhe numa branch, para desfazer tudo no final:

```bash
git switch -c tutorial/prioridade
```

### A tabela e a migration

1. Em `apps/api/src/tasks/tasks.table.ts`, declare os valores ao lado de `TASK_STATUSES`:

   ```ts
   export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
   export type TaskPriority = (typeof TASK_PRIORITIES)[number];
   ```

2. No mesmo arquivo, acrescente a coluna antes de `dueAt`:

   ```ts
   priority: text({ enum: TASK_PRIORITIES }).notNull().default('medium'),
   ```

   E, na lista de constraints, depois do `check` de `status`, um `check` igual para a prioridade:

   ```ts
   check(
     'tasks_priority_check',
     sql`${table.priority} in (${sql.raw(TASK_PRIORITIES.map((priority) => `'${priority}'`).join(', '))})`,
   ),
   ```

3. Gere a migration:

   ```bash
   pnpm db:generate --name=add_task_priority
   ```

   Abra o `migration.sql` que o comando criou em `apps/api/drizzle/`. Você deve ver:

   ```sql
   ALTER TABLE "tasks" ADD COLUMN "priority" text DEFAULT 'medium' NOT NULL;--> statement-breakpoint
   ALTER TABLE "tasks" ADD CONSTRAINT "tasks_priority_check" CHECK ("priority" in ('low', 'medium', 'high'));
   ```

4. Aplique ao banco local:

   ```bash
   pnpm db:migrate
   ```

### O schema, o repositório e a resposta

1. Em `apps/api/src/tasks/tasks.schemas.ts`, importe `TASK_PRIORITIES` junto com `TASK_STATUSES`, declare o schema do campo depois de `taskStatusSchema` e acrescente o campo a `taskFields`, depois de `status`:

   ```ts
   export const taskPrioritySchema = z.enum(TASK_PRIORITIES);
   ```

   ```ts
   priority: taskPrioritySchema,
   ```

   No `createTaskSchema`, depois de `status`, o campo com o padrão:

   ```ts
   priority: taskFields.priority.default('medium'),
   ```

   O `updateTaskSchema` não muda: ele já aceita qualquer campo de `taskFields`.

2. Em `apps/api/src/tasks/tasks.repository.ts`, importe o tipo `TaskPriority` e acrescente `priority?: TaskPriority;` a `NewTask`. Depois passe o campo pelo nome no `create` e no `update`, cada um depois de `status`:

   ```ts
   priority: task.priority,     // em .values(), no create
   priority: changes.priority,  // em .set(), no update
   ```

   As leituras listam as colunas uma a uma, para juntar o autor e o responsável. No mesmo arquivo, acrescente a coluna ao `select` de `selectWithPeople`, depois de `status`:

   ```ts
   priority: tasks.priority,
   ```

3. Em `apps/api/src/tasks/tasks.mapper.ts`, importe `taskPrioritySchema` junto com `taskStatusSchema` e acrescente o campo em três lugares, sempre depois de `status`:

   ```ts
   priority: taskPrioritySchema,  // em taskResponseSchema
   priority: 'high',              // no example do .meta()
   priority: task.priority,       // em toTaskResponse
   ```

   O tipo `TaskResponse` é inferido do schema e já tem o campo. O schema também descreve a resposta no [documento OpenAPI](../reference/pipeline-http.md#o-que-entra-no-documento), e o `example` é o que o Swagger UI mostra: um exemplo sem o campo reprova no `pnpm test:e2e`.

4. A API recarregou sozinha. Crie uma tarefa sem prioridade (`{"title":"Escrever a documentação"}`) e outra com `"priority":"high"`:

   ```bash
   curl -X POST $TASKS \
     -H "Cookie: $SID" \
     -H 'Content-Type: application/json' \
     -d '{"title":"Revisar o PR","priority":"high"}'
   ```

   Você deve ver `"priority":"medium"` na primeira e `"priority":"high"` na segunda. Peça também a tarefa que você criou antes da mudança (`curl $TASKS/$ID -H "Cookie: $SID"`): ela veio com `"priority":"medium"`, o padrão da coluna. E `"priority":"urgent"` responde `400`, com `path: "priority"` em `errors`.

### Os testes

O código funciona, mas a mudança ainda não está pronta. Rode o lint:

```bash
pnpm lint
```

Você deve ver o `tsc` reprovar o teste unitário do service:

```
src/tasks/tasks.service.spec.ts(11,7): error TS2741: Property 'priority' is missing in type ...
```

E os testes de integração:

```bash
pnpm test:int
```

Você deve ver uma falha em `creates the task of the organization, with the defaults of the database and its author`, com `+ "priority": "medium"` na diferença. Os testes comparam a tarefa inteira, então um campo novo não passa despercebido.

Acerte as três camadas:

1. Em `apps/api/src/tasks/tasks.service.spec.ts`, acrescente `priority: 'medium',` à tarefa de exemplo, depois de `status`.
2. Em `apps/api/src/tasks/tasks.repository.int-spec.ts`, acrescente `priority: 'medium',` depois de `status: 'todo',` no teste `creates the task of the organization, with the defaults of the database and its author`. É esse teste que prova o padrão da coluna.
3. Em `apps/api/test/tasks.e2e-spec.ts`:
   - no teste `answers 201 with the task, todo by default, the title trimmed and the caller as its author`, acrescente `priority: 'medium',` ao corpo esperado;
   - no teste `answers 400 for an invalid body, naming each field`, mande também `priority: 'urgent'` no body e espere `'priority'` entre `'status'` e `'dueAt'` na lista de `path`.

Formate os arquivos que você mexeu:

```bash
pnpm exec prettier --write apps/api/src/tasks apps/api/test/tasks.e2e-spec.ts
```

## 6. Passar pelas verificações da entrega

A resposta das rotas de tarefas mudou: ganhou o `priority`. Regrave o documento OpenAPI da API e os tipos que o web gera dele:

```bash
pnpm generate
```

Você deve ver `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts` modificados no `git status`, com o campo `priority`.

Rode as verificações que toda entrega passa, as mesmas do CI:

```bash
pnpm lint
pnpm build
pnpm test
pnpm test:int
pnpm test:e2e
pnpm test:journey
```

Você deve ver todas passarem. Os testes de integração e e2e e as [jornadas](../../web/reference/testes.md#jornadas) sobem um PostgreSQL próprio, em container, separado do banco em que você mexeu até agora.

Antes de seguir, veja o que o lint faz com uma mudança que fura a arquitetura. Acrescente esta linha no topo de `apps/api/src/users/users.service.ts`, como se `users` precisasse ler as tarefas direto do repositório delas:

```ts
import { TasksRepository } from '../tasks/tasks.repository.js';
```

E rode as regras de arquitetura:

```bash
pnpm --filter api lint:arch
```

Você deve ver:

```
error feature-public-files-only: src/users/users.service.ts → src/tasks/tasks.repository.ts
```

Uma feature só usa o que a outra exporta: o repositório de `tasks` é dela. Desfaça a linha:

```bash
git checkout apps/api/src/users/users.service.ts
```

Por fim, faça o commit da mudança na branch, como um pull request faria, com os dois arquivos gerados:

```bash
git add apps/api/src apps/api/test apps/api/drizzle apps/api/openapi.json apps/web/src/lib/api/schema.d.ts
git commit -m "feat(tasks): add a priority to the tasks"
```

## 7. Desfazer

A mudança foi só um exercício. Para voltar ao template limpo:

1. Pare a API com `Ctrl+C` no terminal dela.
2. Volte à `main` e apague a branch:

   ```bash
   git switch main
   git branch -D tutorial/prioridade
   ```

3. Recrie o banco local, que ainda tem a coluna `priority`. O `down -v` apaga os dados do banco local, inclusive as contas que você criou:

   ```bash
   docker compose down -v
   docker compose up -d --wait
   pnpm db:migrate
   ```

`git status` deve mostrar a árvore limpa.

## O que você fez

- Subiu a API, criou contas e viu a verificação de email barrar as tarefas até a confirmação.
- Viu os erros no formato `application/problem+json`, com um `type` por problema e o `requestId` que liga a resposta ao log.
- Viu a tarefa de outra conta responder 404, igual a uma que não existe.
- Acrescentou um campo à feature de referência, da tabela à resposta, e viu as três camadas de teste e o `tsc` cobrarem o campo novo.
- Viu o lint reprovar um import que fura a fronteira entre features.

## Próximos passos

- Para criar um recurso novo copiando `tasks`: [Criar uma feature](../how-to/criar-uma-feature.md).
- Para começar o seu projeto a partir do template: [Começar um projeto a partir do template](../../how-to/comecar-um-projeto-a-partir-do-template.md).
- Por que o template tem essa forma: [Desenvolvimento com IA](../../explanation/desenvolvimento-com-ia.md), [Arquitetura modular](../explanation/arquitetura-modular.md) e [Estratégia de testes](../explanation/estrategia-de-testes.md).
- Tudo sobre a feature que você mexeu: [Tarefas](../reference/tarefas.md).
