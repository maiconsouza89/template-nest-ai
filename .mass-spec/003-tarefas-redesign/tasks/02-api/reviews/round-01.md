# Rodada 01 de 02-api

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido
- CA-06: atendido
- CA-07: atendido

## Achados

Nenhum. Commit avaliado: `60a782df659b23ae80afe7786f31e1689260c301` (o `HEAD` da worktree).

O que foi conferido, por item do briefing:

1. **Testes dos cenários.** Cada cenário tem um teste e2e com o ID no nome, em `apps/api/test/tasks.e2e-spec.ts`, e todos exercitam o Dado / Quando / Então inteiro:
   - CA-01 confere `author` e `assignee` `{ id, email }`, a falta de `createdBy` e o schema do mapper.
   - CA-02 cobre `POST` e `PATCH`, com a conta de outra organização e com um UUID inexistente. Confere o 422 em `application/problem+json`, o corpo e o `instance`, e mostra pelo `GET` que nada foi gravado (o `PATCH` levava também `status: 'done'`, que não entrou).
   - CA-03 compara a resposta inteira, com `assignee: null`.
   - CA-04 faz Bia sair pelo `DELETE …/membership` e confere as duas tarefas e o autor. A remoção pelo `DELETE …/members/:userId` tem um teste à parte.
   - CA-05 usa os títulos do cenário, com diferença de caixa.
   - CA-06 segue o `nextCursor` com `limit=2` e compara a ordem exata das 5 tarefas, sem repetir.
   - CA-07 manda também `status=doing` e recebe a contagem sem o filtro de status.

   O `tasks.repository.int-spec.ts` cobre a caminhada completa nas três ordenações, com páginas de tamanho 1, 2, 4 e 6, e a corrida entre a atribuição e a remoção do vínculo (`Promise.allSettled`, 10 rodadas).
2. **Os testes passam, rodados por mim.** Rodei os 41 testes de `tasks.e2e-spec.ts`, e depois cada cenário isolado por `-t "CA-NN"`. Cada um ficou em `evidence/CA-NN.md`, com saída 0.
3. **Por fora do teste.** Montei um PostgreSQL 19 e um Mailpit próprios, em containers isolados (portas 55432 e 11025/18025), apliquei as migrations e subi a API buildada (`node dist/main`, porta 4917). Um script (`/tmp/claude-1000/s/785899933515/scratchpad/verify/scenario.mjs`) refaz cada cenário pelo HTTP: cadastro, verificação do email pelo Mailpit, login, organização e convite aceito. Todos passaram e estão em `evidence/CA-NN.md`, com saída 0.
   - Algumas execuções do script falharam antes de chegar ao cenário: o limite de taxa de `POST /auth/register` respondeu 429. As execuções com `exit_code: 1` em `evidence/CA-03.md` a `CA-07.md` são essas falhas do roteiro. O script passou a reaproveitar as contas, e cada cenário foi rodado de novo com saída 0.
   - Também chamei à mão os erros do contrato, todos como previsto: `assigneeId: "abc"`, `q` com 201 caracteres, `sort=title` e o cursor UUID de antes respondem 400 `validation_error`, cada um com o `path` do campo. `/counts` sem sessão responde 401, e `/counts?status=doing` ignora o status. O 422 traz o corpo do contrato, com `instance` e `requestId`.
4. **Contrato.** Rodei `pnpm generate` e o `apps/api/openapi.json` e o `apps/web/src/lib/api/schema.d.ts` saíram idênticos aos do commit. No gerado:
   - o `TaskResponse` tem `author` e `assignee` `{ id, email }` que aceitam `null`, todos os campos obrigatórios, sem `createdBy`, e o exemplo é o do `contract.md`;
   - o `TaskCountsResponse` tem o exemplo `{ all: 2, todo: 1, doing: 0, done: 1 }`;
   - o `GET /tasks` aceita `q` (`maxLength: 200`) e `sort` (`newest | oldest | due`, padrão `newest`), e o `nextCursor` é `string`, sem `format: uuid`;
   - `/tasks/counts` aceita só `q`;
   - `assigneeId` é opcional no `POST`, e no `PATCH` é o único campo que aceita `null`.
5. **Limites.**
   - Nenhum teste foi pulado nem enfraquecido. Os três `it` que aparecem removidos no diff foram renomeados e estendidos:
     - o de `create` passou a conferir `author` e `assignee`;
     - o da exclusão da organização passou a ter tarefas atribuídas;
     - a caminhada em ordem de criação virou a caminhada nas três ordenações.
   - O teste e2e de paginação que já existia passou a `sort=oldest` e ao cursor opaco, como no plano, passo 8.
   - Não há `.skip` nem `.only`.
   - As ações ⚠️ estão todas previstas no plano: o cursor opaco; o `migration.sql` editado só na linha `ON DELETE SET NULL ("assignee_id")`, com comentário, resposta (a) da Q-02-001; e os dois e2e do web com cursor.
   - A resposta paginada continua `{ items, nextCursor }`, e as rotas de organizações não mudaram.
   - A regra "quem sai deixa de ser responsável" mora na FK composta, conferida no banco migrado: `tasks_assignee_membership_fkey … ON DELETE SET NULL (assignee_id)`.
6. **Convenções** (`context.md` `apps/api` e `apps/web`, e as do plano):
   - O 422 sai da violação da constraint, comparada pelo nome, e leva `cause`.
   - Só `assigneeId` do `PATCH` usa `.nullable()`.
   - O mapper lista os campos um a um, e os schemas levam `.meta({ id, example })`.
   - `@Get('counts')` vem antes de `@Get(':id')`.
   - `create` e `update` usam `@Transactional()`, sem `Promise.all`.
   - A rota nova está na API falsa, com uma linha no comentário do topo.
   - O commit é `feat(tasks)!:`, com o `BREAKING CHANGE:` cobrindo as três mudanças.
   - O `lint:arch` passa.
7. **Checks, todos rodados por mim da raiz da worktree.**
   - `pnpm lint`, `pnpm build` e `pnpm test` rodaram sem o cache do Turborepo (`TURBO_FORCE=true`):
     - `pnpm lint`: 0 erros, Prettier ok;
     - `pnpm build`: os dois apps;
     - `pnpm test`: API com 121 testes e web com 536, todos passando.
   - `pnpm test:int`: 77 testes passando.
   - `pnpm test:e2e`: 193 testes da API e 265 do Playwright do web, todos passando.

## Observações de convenção

- `apps/api/src/database/constraint-violation.ts` é novo, e o `unique-violation.ts` foi reescrito para usar a função dele. Os dois ficam fora do Desenho do plano: é uma extração de infraestrutura, provavelmente do `/simplify`, que não muda o comportamento, e o `isUniqueViolation` continua coberto pelos testes de antes. Não reprova.
- O código `assignee_not_member` ainda não está no Catálogo de `docs/api/reference/pipeline-http.md`. A convenção da área pede isso, mas o `context.md` (Passos de qualidade) e o plano ("Fica para a `integrate`") mandam a documentação para a fase `integrate`. É um item a cobrar lá, com `tarefas.md`, `banco-de-dados.md` (Paginação), `arquitetura.md` (Casos aceitos) e `testes.md`.
- `TasksRepository.create` usa `(await this.findById(...))!` para reler a tarefa na mesma transação. A asserção é segura porque o service abre a transação, mas o repositório só documenta isso num comentário ("call it inside a transaction").
