# Plano de 05-api-exclusao

## Desenho

A descoberta foi feita na integração com a `02-api-nome` e a `03-api-senha` já dentro. A regra das organizações fica em `organizations`, a conta e a transação ficam em `account`, e `users` e `auth` ganham só o que a exclusão pede.

**Feature `organizations`: o convite sem quem convidou e a saída da conta**

- `organizations.table.ts`: `invitedBy` perde o `.notNull()` e passa a `onDelete: 'set null'`; os dois comentários que falam da cascata mudam. A migration sai de `pnpm db:generate --name=keep_invitations_of_deleted_accounts` e traz só o `DROP NOT NULL` e a troca da chave estrangeira; o índice `organization_invitations_invited_by_index` fica.
- `organization-invitations.repository.ts`: em `findPendingPage`, o `innerJoin` em `users` vira `leftJoin`, e `InvitationWithInviter.inviter` passa a `… | null` (o molde é o `selectWithPeople` de `apps/api/src/tasks/tasks.repository.ts`).
- `organizations.mapper.ts`: `invitedBy` do `InvitationResponse` passa a `personSchema.nullable()`, com a descrição dizendo que `null` é a conta excluída, e o mapper devolve `null` sem `inviter`.
- `organizations.errors.ts`: `SoleOwnerError extends ConflictException`, `errorCode: 'sole_owner'`, com o `detail` do contrato. É outro erro, não o `last_owner`: aquele é de uma organização, este é da conta.
- `organizations.repository.ts`: `findAllForMember(userId)`, as organizações da conta sem paginar, por `id`, com `role`, `memberCount` e `ownerCount`, como o `findPageForMember`.
- `organizations.service.ts`, dois métodos públicos:
  - `deletionPreview(user)`: lê `findAllForMember` e separa `blocking` (`role` `owner`, `ownerCount` 1, `memberCount` maior que 1) de `toDelete` (`memberCount` 1), cada item `{ id, name }`. Só leitura, sem trava.
  - `leaveAllForDeletion(user)`, `@Transactional()`: resolve os nomes das organizações excluídas. Para cada organização de `findAllForMember`, **em ordem de `id`** (duas exclusões de conta ao mesmo tempo travam na mesma ordem):
    1. `lock(organizationId, user.id)`; sem vínculo, pula (a conta saiu no meio);
    2. relê a organização numa query própria, depois da trava (`findForMember`);
    3. com `memberCount` 1: apaga os convites dela (`invitations.deleteAllOf`), o que espera um aceite em andamento, e **conta os membros de novo**. Ainda 1: `organizations.delete` e guarda o nome. Mais de 1: segue para o item 4 com a contagem nova;
    4. `owner` com `ownerCount` 1 e outros membros: `SoleOwnerError`, e a transação desfaz tudo, inclusive os convites apagados no item 3;
    5. nos outros casos: `organizations.removeMember`, **sem** `revokeInvitationsSentBy`. Os convites que a conta enviou ficam (Q8), ao contrário de quando um membro sai.
  - A ordem do item 3 é a de `OrganizationsService.delete` (os convites antes da organização, pelo deadlock que o comentário dele explica). A recontagem é o que o CA-18 pede: a trava não barra a entrada de membros (`organizations.repository.ts`, `lock`), e um aceite que termina enquanto a exclusão espera os convites deixaria a organização com a Bia dentro ser apagada.

**Feature `users`**

- `users.repository.ts` e `users.service.ts`: `delete(id)`, um `DELETE … RETURNING`, que resolve `false` quando a conta já não existe. As tarefas ficam sem autor e os convites sem `invitedBy` pelas chaves estrangeiras.

**Feature `auth`**

- `auth.service.ts`: `confirmPassword(userId, password)`, que confere pelo `PasswordHasher`, mesmo sem credencial, e lança `InvalidPasswordError`. O `changePassword` passa a usar o mesmo trecho privado, sem mudar de comportamento.

**Feature `account`** (`apps/api/src/account/`)

- `account.schemas.ts`: `deleteAccountSchema = z.object({ password: z.string().max(1024) })`, como o `currentPassword` da troca.
- `account.mapper.ts`: `accountDeletionPreviewResponseSchema`, com `blockingOrganizations` e `organizationsToDelete`, cada item `{ id, name }`, `.meta({ id, example })` com o exemplo do contrato, e o mapper que lista os campos.
- `account.service.ts`, `AccountService`:
  - `deletionPreview(user)`: repassa a `OrganizationsService.deletionPreview`.
  - `delete(user, password)`: `auth.confirmPassword` **fora** da transação (o hash é lento e não segura conexão); depois `writeDeletion`; depois o email, num `try/catch` que manda a falha ao log com o `userId` e sem o email, no molde do `notify` de `organizations.service.ts`. O envio é esperado: o 204 sai depois da tentativa.
  - `writeDeletion(user)`, `@Transactional()` e privado, na ordem: `organizations.leaveAllForDeletion(user)`; `users.delete(user.id)`; `signInService.signOutEverywhere(user.id)`, que apaga todas as sessões pelo `DrizzleSessionStore` (que usa o `txHost`, então entra na transação) e apaga o cookie do navegador. Resolve os nomes das organizações excluídas, para o email.
- `account-deleted.mailer.ts`: `AccountDeletedMailer.send({ to, deletedOrganizations })`, assunto "Sua conta foi excluída", template `account-deleted`.
- `apps/api/src/mail/templates/account-deleted.html`: o texto dos frames `331:179` (padrão) e `408:133` (com organizações), lidos pelo MCP do Figma antes de escrever. A lista usa `{{#if}}` e `{{#each}}`, que o `FileTemplateEngine` aceita (`apps/api/node_modules/@nestjs/mail/dist/templates/file-template.engine.d.ts`).
- `account-deletion.controller.ts`: `@Controller('users/me')`, `@ApiCookieAuth()`, as duas rotas com `@Can.Anyone()`, como a troca de senha:
  - `@Get('deletion')`, com `@ApiOkResponse({ standardSchema })`;
  - `@Delete()`, `@HttpCode(204)`, `@Throttle({ default: { limit: 10, ttl: 60_000 } })`, `@Body({ schema: deleteAccountSchema })`, `@ApiNoContentResponse` e os erros 409 e 422 declarados como nas rotas vizinhas.
- `account.module.ts`: importa também `OrganizationsModule` e `UsersModule`, e registra o controller, o `AccountService` e o mailer. É o ponto de conflito com a `04-api-sessoes` (`breakdown.md`, Pontos de conflito): acrescente as suas linhas sem reordenar as que existem.

**Web: só compilar** (`task.md`, Limites)

- `pnpm generate`.
- `apps/web/src/features/organizations/invite/invitation-table.tsx` e `invitation-cards.tsx`: `<Person>` só quando `invitation.invitedBy` existe; sem ele, a célula fica vazia. "Conta excluída" é da `07-web-pessoas`.
- `apps/web/test/fake-api.ts`: as três entradas do contrato, num bloco `(05-api-exclusao)`, com uma linha cada no comentário do topo.

**Fica para a `integrate`:** o catálogo (`sole_owner`) e o limite em `pipeline-http.md`; em `organizacoes.md`, o `invitedBy` anulável, o `LEFT JOIN` e a regra "a conta apagada leva os convites", que deixa de valer; a exclusão em `autenticacao.md` e no documento da feature `account`; `email.md`; o CHANGELOG com a quebra e a migration.

## Passos

1. **Aceitação, em `apps/api/test/account-deletion.e2e-spec.ts`**, um teste por cenário, com o ID e `(005-conta-redesign)` no nome. Escreva antes da implementação e rode: ao fim deste passo, todos falham com 404 na rota que não existe.
   - `CA-14`: as três organizações do cenário; a resposta, validada pelo schema do mapper, traz só a "Acme" numa lista e só a "Solo" na outra. A "Beta" não aparece em nenhuma: é ela que separa "owner com outro owner" de "único owner".
   - `CA-15`: 204 sem corpo e com o `Set-Cookie` que apaga `__Host-sid`; o cookie antigo responde 401; pelo Caio, a "Beta" segue sem Ana nos membros, com a tarefa de `author` e `assignee` `null` e o convite da Eva com `invitedBy: null`; a "Solo" e a tarefa dela não existem no banco.
   - `CA-16`: 409 `/problems/sole_owner`, com o corpo do contrato; a sessão de Ana responde 200, e a "Acme" segue com os dois membros.
   - `CA-17`: 422 `/problems/invalid_password`; a sessão e o login de Ana continuam.
   - `CA-19`: com `mailbox(app).clear()` antes, um email só, para Ana, com o assunto do cenário e "Solo" no texto. O teste afirma as frases dos frames (`.mass-spec/context.md`, Lições, "Texto de um quadro do Figma…").
   - `CA-20`: com `mailbox(app).failNext(…)`, como o `failNextMail` de `organizations.e2e-spec.ts`: 204, e o login de Ana responde 401.
2. **`CA-18`, em `apps/api/src/organizations/organizations.service.int-spec.ts`**, ao lado de "deletes the organization while an invitation to it is being accepted": `leaveAllForDeletion(ana)` e `acceptInvitation(bia, token)` no mesmo `Promise.allSettled`, repetido algumas vezes. Afirma uma das duas saídas do cenário: o aceite resolve e a saída rejeita com `SoleOwnerError`, com a "Solo" e as duas dentro; ou a saída resolve, a "Solo" some e o aceite rejeita com `InvalidInvitationTokenError`. Nas duas, nenhuma organização com membros e sem `owner`, e nenhum deadlock. Ao fim: falha porque o método não existe.
3. **Os outros casos do contrato, no e2e:** `password` ausente → 400; sem sessão → 401 nas duas rotas; a 11ª chamada com a senha errada → 429 com `Retry-After`, num app com `rateLimit: true`; a prévia vazia para uma conta sem organizações; depois da exclusão, o cadastro com o mesmo email é aceito, e o link de um convite da "Solo" responde 422 `invalid_invitation_token`; a conta `member` de uma organização sai dela e os convites que enviou ficam.
4. **Integração e unitários:**
   - `organization-invitations.repository.int-spec.ts`: o convite cuja conta foi apagada continua na lista, com `inviter: null`. O teste que hoje afirma a cascata muda para isso: a regra mudou na spec (Q8).
   - `organizations.service.int-spec.ts`: `leaveAllForDeletion` com as três organizações do CA-14 não escreve nada quando uma bloqueia; duas contas que se excluem ao mesmo tempo, `owner`s da mesma organização, não deixam organização com membros e sem `owner`.
   - `users.repository.int-spec.ts`: `delete`.
   - `auth.service.spec.ts`: `confirmPassword`, com e sem credencial.
   - `account.service.spec.ts`, com os colaboradores falsos: senha errada não chama a escrita; a falha do email vai ao log e não rejeita; o email leva os nomes que a escrita devolveu.
5. **Implementação, na ordem:** a tabela e a migration (revise o SQL gerado); o repositório e o mapper dos convites; `SoleOwnerError`, `findAllForMember`, `deletionPreview` e `leaveAllForDeletion`; `users.delete`; `confirmPassword`; a feature `account` (schemas, mapper, mailer e template, service, controller, módulo). Ao fim: os passos 1 a 4 passam, menos o teste do OpenAPI.
6. **`pnpm generate`.** Ao fim, `test/openapi.e2e-spec.ts` passa, e o `schema.d.ts` só muda nas duas rotas novas e no `invitedBy`.
7. **Web.** As duas telas dos convites e a API falsa. Ao fim, `pnpm lint` e `pnpm test` do web passam, sem teste do web removido nem afirmando menos.
8. Checks e passos de qualidade (`.mass-spec/context.md`, Checks, Passos de qualidade e Lições), com `E2E_WEB_PORT=3925` e `E2E_FAKE_API_PORT=4925`.

## Convenções

- **Não formatar `apps/api/src/mail/templates/`.** O `.prettierignore` da raiz exclui a pasta; o template novo segue os vizinhos, com o estilo inline numa linha só, e os sete que existem ficam sem diff.
- **Nenhum email dentro da transação;** o aviso sai depois do commit e a falha vai ao log (`docs/api/reference/banco-de-dados.md`, Transações; `docs/api/reference/organizacoes.md`, Emails de aviso).
- **A trava primeiro, e os vínculos lidos depois dela, numa query própria** (`apps/api/src/organizations/organizations.repository.ts`, comentário de `lock`; `docs/api/reference/organizacoes.md`, O último owner).
- **Os convites saem antes da organização** (`docs/api/reference/organizacoes.md`, Excluir a organização).
- **`account` usa `organizations`, `users` e `auth` só pelo service, pelos erros e pelo mapper;** nenhum repositório de outra feature é injetado, e um schema de entrada dividido entre features não mora em `*.schemas.ts`, que é privado (`apps/api/.dependency-cruiser.cjs`; `breakdown.md`, Decisões transversais).
- **Conferir a senha pelo `PasswordHasher`, mesmo sem credencial** (`.claude/skills/nestjs-auth/SKILL.md`, Rules that matter).
- **Encerrar todas as sessões com `signInService.signOutEverywhere`** (`.claude/skills/nestjs-auth/references/authentication.md`, Sessions).
- **A migration é gerada sem prompt, com `--output json`** (`pnpm db:generate --name=keep_invitations_of_deleted_accounts --output json`), e o resultado se lê no envelope: `ok` traz o `migration_path`; `missing_hints` se resolve com `--hints`, nunca editando o SQL ou o snapshot à mão (`.claude/skills/drizzle/generate.md`, CLI form; `.claude/skills/drizzle/hints.md`).
- **Commit.** `feat(account)!:`, com o rodapé `BREAKING CHANGE:` dizendo que o `invitedBy` do convite pode ser `null` (`CONTRIBUTING.md`, Mudanças incompatíveis).

## Ações ⚠️ previstas

Nenhuma. A migration da chave estrangeira e o `invitedBy` anulável estão nas Premissas do `spec.md` (Excluir a conta (API)) e nos Limites do `task.md`.
