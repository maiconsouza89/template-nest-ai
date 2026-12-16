# Paginar uma lista

Como fazer uma rota de lista devolver páginas por cursor, do repositório ao controller. O exemplo é uma lista de relatórios; `GET /users` é a implementação de referência, e `GET /organizations/:organizationId/tasks`, a de uma lista com filtro, busca e ordenação escolhida pelo cliente. O contrato está em [Paginação](../reference/banco-de-dados.md#paginação).

A tabela precisa ter o `id` em UUID v7 gerado pelo banco (`DEFAULT uuidv7()`): a página é ordenada por ele.

1. No repositório, acrescente o método com a query. Peça `limit + 1` linhas em ordem de `id` e entregue-as a `toPage`:

   ```ts
   // apps/api/src/reports/reports.repository.ts
   import { asc, gt } from 'drizzle-orm';
   import { type Page, type PageParams, toPage } from '../database/page.js';

   async findPage({ limit, cursor }: PageParams): Promise<Page<Report>> {
     const rows = await this.txHost.tx
       .select()
       .from(reports)
       .where(cursor ? gt(reports.id, cursor) : undefined)
       .orderBy(asc(reports.id))
       .limit(limit + 1);
     return toPage(rows, limit);
   }
   ```

   Sem o `+ 1`, `nextCursor` sai sempre `null`. Para filtrar, junte as condições com `and(...)`; o filtro entra como um parâmetro a mais do método.

2. No service, repasse os parâmetros e converta os itens, se o tipo que a feature expõe for outro:

   ```ts
   async list(page: PageParams): Promise<Page<ReportSummary>> {
     return mapPage(await this.reports.findPage(page), toReportSummary);
   }
   ```

3. No controller, valide a query com `pageQuerySchema` e passe os itens pelo mapper de resposta:

   ```ts
   import { mapPage, type Page } from '../database/page.js';
   import { type PageQuery, pageQuerySchema } from '../http/pagination.js';

   @Get()
   @Can(ReportsPolicy, 'list')
   async list(
     @Query({ schema: pageQuerySchema }) query: PageQuery,
   ): Promise<Page<ReportResponse>> {
     return mapPage(await this.reports.list(query), toReportResponse);
   }
   ```

   Para uma lista com filtros na query string, estenda o schema no `<feature>.schemas.ts`: `pageQuerySchema.extend({ status: z.enum(STATUSES).optional() })`. Para uma busca por `?q=`, use o `searchQuerySchema`, do mesmo `pagination.ts`: `pageQuerySchema.extend({ q: searchQuerySchema })`. No repositório, monte o padrão do `ILIKE` com [`containsPattern`](../reference/banco-de-dados.md#busca-em-texto).

4. Teste o repositório num teste de integração: as páginas saem em ordem de criação, e a última tem `nextCursor: null`. Copie o caso de `findPage` em `apps/api/src/users/users.repository.int-spec.ts`.

5. Teste a rota num teste e2e: siga o `nextCursor` até `null` e confira que `limit=0` e `limit=101` respondem 400 `validation_error`.

## Lista em outra ordem

Os passos acima servem a uma lista em ordem de criação, em que o cursor é o `id` do último item. Uma lista ordenada por outra coluna, ou com a ordem escolhida pelo cliente, precisa de mais:

- a ordem termina no `id`, para duas linhas nunca empatarem;
- o cursor leva o valor da coluna da última linha, além do `id`, e a ordem para a qual foi feito;
- a condição da página seguinte compara os dois, e trata o valor nulo;
- o `toPage` recebe em `cursorOf` a função que monta o cursor, e o `pageResponseSchema`, o schema dele.

Copie de `tasks`: `apps/api/src/tasks/tasks.cursor.ts`, e `ORDER_BY` e `afterCursor()` em `tasks.repository.ts`. O que cada peça faz está em [Lista com outra ordenação](../reference/banco-de-dados.md#lista-com-outra-ordenação). Para uma lista numa ordem só, que não é a de criação, o exemplo mais curto é a lista de membros de uma organização: `apps/api/src/organizations/member-cursor.ts`, e `afterMember()` e `findMemberPage()` em `organizations.repository.ts`.
