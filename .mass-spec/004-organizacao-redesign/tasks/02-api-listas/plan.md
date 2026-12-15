# Plano de 02-api-listas

## Desenho

**Banco**

- `apps/api/src/organizations/organizations.table.ts`: índice novo `organization_members_organization_id_created_at_user_id_index`, em `(organization_id, created_at, user_id)`, para a ordem de entrada e o cursor dela.
- `apps/api/drizzle/<ts>_order_members_by_join/`: gerada pelo `pnpm db:generate --name=order_members_by_join`, sem edição à mão.

**Contagens da organização**

- `organizations.repository.ts`:
  - `memberOrganizationColumns` ganha `memberCount` e `ownerCount`, como subconsultas escalares correlacionadas sobre `organization_members` da organização da linha. A chave primária `(organization_id, user_id)` as atende. Cada uma é `count(*)`, a segunda com `FILTER (WHERE role = 'owner')`, convertida a número com `.mapWith(Number)`.
  - `findForMember` e `findPageForMember` as trazem; `MemberOrganization` ganha os dois campos.
  - `create` não muda: quem devolve a organização nova é o service.
  - `rename` passa a devolver só a linha renomeada, e o service lê a organização de volta.
- `organizations.service.ts`:
  - `create` devolve `{ ...organization, role: 'owner', memberCount: 1, ownerCount: 1 }`: dentro da transação, os números são esses, sem outra consulta;
  - `rename` devolve `findForMember` depois de gravar, ainda sob a trava.
- `organizations.mapper.ts`: `organizationResponseSchema` e `toOrganizationResponse` ganham `memberCount` e `ownerCount` (`z.int().nonnegative()`), com o exemplo do contrato.

**Busca e ordem dos membros**

- `organizations/member-cursor.ts` (novo), puro, com spec, no molde de `apps/api/src/tasks/tasks.cursor.ts`:
  - `encodeMemberCursor({ joinedAt, userId })` monta o base64url de `{ "v": joinedAt em ISO, "id": userId }`;
  - `decodeMemberCursor(text)` devolve `{ joinedAt: Date, userId }` ou `undefined`.
- `organizations.schemas.ts`: `listMembersQuerySchema = pageQuerySchema.extend({ q, cursor })`.
  - `q` é a mesma regra de `apps/api/src/tasks/tasks.schemas.ts`: `trim`, até 200, vazio vira `undefined`. Se houver um schema exportável, reaproveitar; senão, repetir a regra com um comentário que aponta para as tarefas.
  - `cursor` é texto, decodificado num `transform`; o malformado dá erro em `cursor` e 400 `validation_error`.
- `organizations.repository.ts` `findMemberPage(organizationId, { limit, q?, after? })`:
  - o filtro `ilike(users.email, containsPattern(q))`, com `containsPattern` de `apps/api/src/database/like.ts`;
  - o keyset `(created_at, user_id) > (after.joinedAt, after.userId)`, escrito como `created_at > v OR (created_at = v AND user_id > id)`;
  - a ordem `created_at ASC, user_id ASC`;
  - a página sai por `toPage(rows, limit, encodeMemberCursor)`.
- `organizations.service.ts` `listMembers` repassa `q` e `after`.
- `organizations.controller.ts`: a rota de membros usa o schema novo e declara `pageResponseSchema(memberResponseSchema, z.string())`.

**Quem convidou**

- `organization-invitations.repository.ts` `findPendingPage` junta `users`, pelo `invited_by`, e devolve cada convite com `inviter: { id, email }`. Tipo novo `InvitationWithInviter`, exportado do repositório.
- `organizations.service.ts`:
  - `invite` devolve o convite com `inviter: { id: user.id, email: user.email }`: quem convida é quem chama, e não há outra consulta;
  - `listInvitations` devolve o tipo novo.
- `organizations.mapper.ts`: `invitationResponseSchema.invitedBy` passa a `z.object({ id: z.uuid(), email: z.email() })`, com o exemplo do contrato, e `toInvitationResponse` o monta de `inviter`.

**Geração e web**

- `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts` saem do `pnpm generate`.
- `apps/web/test/fake-api.ts`:
  - a organização ganha `memberCount` e `ownerCount`, contados do estado;
  - `GET …/members` aceita `q` e devolve a ordem de entrada, com o cursor opaco da mesma codificação da API e o 400 dela;
  - o convite traz `invitedBy { id, email }`;
  - exporta `memberCursor(member)` para os testes;
  - o comentário do topo ganha uma linha por mudança.
- Web: as fixtures de `invite/invite-answer.spec.ts` e `invite/organization-invitations-view.spec.tsx` passam ao formato novo de `invitedBy`. O e2e e o spec que montam o cursor de membros com o `userId` (`organization-members`, `detail/list-members.api.spec.ts`, se for o caso) passam a usar `memberCursor()`. Nada visível muda.

**Fica para a `integrate`:** `docs/api/reference/organizacoes.md` (Listas, a resposta da organização e do convite, Tabelas) e `banco-de-dados.md`, Paginação. O relatório da task lista esses itens.

## Passos

1. **Aceitação, em `apps/api/test/organizations.e2e-spec.ts`**, num `describe` novo, um teste por cenário, com o ID no nome:
   - `CA-09`: `?q=BIA` traz só "Bianca@example.com". Falha porque o `q` é descartado.
   - `CA-10`: três contas criadas em ordem diferente da ordem em que entraram na organização. Com `?limit=2`, seguindo o `nextCursor`, a ordem é a de entrada, sem repetir ninguém. Para separar as duas ordens, a conta do Zeca é criada por último e entra primeiro (Lições, "Cenário de ordenação ou filtro precisa de dados que separem os resultados"). Falha pela ordem de `userId`.
   - `CA-11`: o detalhe traz `memberCount: 3` e `ownerCount: 2`, e a lista de convites traz `invitedBy` com o email da Ana. Falha pela ausência dos campos.

   Ao fim, os três falham pelos motivos acima.
2. **No mesmo arquivo:**
   - `q` com 201 caracteres e cursor malformado → 400 com o erro no campo;
   - as contagens em `GET /organizations` (cada item), em `POST /organizations` (1 e 1) e em `PATCH` (o rename);
   - `invitedBy` com o email na resposta do `POST …/invitations`;
   - as respostas passam nos schemas do mapper.
3. **Unitários:** `organizations/member-cursor.spec.ts`, com a ida e a volta, o base64 inválido, o JSON sem `id` e a data inválida.
4. **`organizations.repository.int-spec.ts`:**
   - as contagens com um, dois e três membros e com dois `owner`s;
   - a caminhada pela ordem de entrada com duas entradas no mesmo instante, sem repetir nem pular;
   - `q` com `%` literal, sem diferença de caixa.
5. **`organization-invitations.repository.int-spec.ts`:** a lista traz o `inviter` com o email.
6. **Implementação, na ordem:**
   1. `organizations.table.ts` e `pnpm db:generate --name=order_members_by_join`;
   2. `member-cursor.ts` e `organizations.schemas.ts`;
   3. os dois repositórios;
   4. o service, o mapper e o controller.

   Antes de escrever a subconsulta correlacionada no `select` do Drizzle, consultar o Context7, porque o repositório ainda não usa essa forma. Ao fim: os passos 1 a 5 passam, menos o teste do OpenAPI.
7. **`pnpm generate`:** regrava `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`. Ao fim, `test/openapi.e2e-spec.ts` passa.
8. **Os testes que já existiam:**
   - a paginação de membros do e2e passa a seguir o cursor opaco;
   - as comparações de convite usam `invitedBy` com o email.

   Ao fim: `pnpm test:e2e` da API passa.
9. **`apps/web/test/fake-api.ts`** no contrato novo, como no Desenho; depois, as fixtures e os testes do web. Ao fim: `pnpm lint`, `pnpm test` e `pnpm test:e2e` do web passam, sem mudança visível.
10. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade).

## Convenções

- A busca segue a das tarefas: `ILIKE` com os curingas escapados por `containsPattern` (`docs/api/reference/tarefas.md`; `apps/api/src/database/like.ts`). O cursor opaco segue o de `apps/api/src/tasks/tasks.cursor.ts` (`docs/api/how-to/paginar-uma-lista.md`, Lista em outra ordem).
- A migration é gerada e lida antes de aplicar, sem edição (`docs/api/how-to/criar-migration.md`).
- O commit é `feat(organizations)!:`, com o rodapé `BREAKING CHANGE:` cobrindo duas mudanças: `invitedBy` passa de `id` a `{ id, email }`, e o cursor da lista de membros deixa de ser o `userId` (`CONTRIBUTING.md`, Mudanças incompatíveis).

## Ações ⚠️ previstas

- **O cursor de `GET /organizations/:id/members` passa a ser opaco.** É um base64url de `{ v, id }`, e não o `userId`, e o cursor UUID de hoje responde 400. Vem da ordem por entrada, que o `spec.md` pede, e segue o precedente das tarefas.
- **Mudar e2e e specs do web fora das áreas da task**, se montarem o cursor de membros com o `userId` ou a fixture de convite com o `invitedBy` antigo: `apps/web/test/e2e/organization-members.e2e-spec.ts` e os specs de `apps/web/src/features/organizations/invite/`.
