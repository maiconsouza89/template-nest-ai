# Plano de 03-api-propriedade

## Desenho

**Configuração do link da transferência**

- `apps/api/src/config/env.schema.ts`: variável nova `ORGANIZATION_URL` (`pageUrl`), a página base das organizações no web, como `http://localhost:3000/organizations`. O link do e-mail é `<ORGANIZATION_URL>/<organizationId>`. As outras páginas que os e-mails abrem têm uma variável cada (`EMAIL_VERIFICATION_URL`, `PASSWORD_RESET_URL`, `ORGANIZATION_INVITATION_URL`), e esta segue o mesmo padrão.
- `apps/api/src/config/organizations.config.ts` ganha `organizationUrl`.
- A variável entra também em:
  - `apps/api/.env.example`;
  - `apps/api/vitest.config.ts`, com `https://app.example.com/organizations`;
  - `apps/api/src/config/env.schema.spec.ts`, no objeto válido e na lista de obrigatórias;
  - `apps/api/test/image/smoke.sh`.

**Feature `organizations`**

- `organizations.errors.ts`: `AlreadyOwnerError extends ConflictException`, com `errorCode: 'already_owner'` e o `detail` do contrato.
- `organizations.policy.ts`: as habilidades `transferOwnership(user, membership)` e `delete(user, membership)`, que permitem só `owner`. Cada uma tem um comentário de uma linha.
- `organizations.schemas.ts`: `transferOwnershipSchema = z.object({ userId: z.uuid() })`.
- `organizations.repository.ts`:
  - `delete(organizationId)` faz `DELETE ... RETURNING` e devolve `true` quando apagou uma linha;
  - `lock` já devolve o nome da organização, que os e-mails usam.
- `organization-membership.mailer.ts` (novo): `OrganizationMembershipMailer`, no molde do `OrganizationInvitationMailer`, com dois métodos:
  - `sendMemberRemoved({ to, organizationName, removedBy })`, com o template `organization-member-removed` e o assunto `Você foi removido da ${organizationName}`;
  - `sendOwnershipTransferred({ to, organizationId, organizationName, transferredBy })`, com o template `organization-ownership-transferred`, o assunto `Você agora é proprietário da ${organizationName}` e o `url` montado de `organizationUrl`.

  Registrado no `OrganizationsModule`.
- `apps/api/src/mail/templates/organization-member-removed.html` e `organization-ownership-transferred.html` (novos): no molde de `organization-invitation.html`, com os textos dos frames de e-mail aprovados na `01-design`. A transferência leva o botão "Abrir a organização" e o `{{> link-fallback}}`.
- `organizations.service.ts`:
  - `transferOwnership(user, organizationId, userId)`, público e fora de transação: chama um privado `@Transactional()`, `writeTransfer`, e, depois do commit, envia o e-mail pelo `notify` (abaixo). `writeTransfer` faz, na ordem:
    1. `lock`, que devolve o nome, e `membership`;
    2. `authorize(OrganizationsPolicy, 'transferOwnership', …)`;
    3. `member(organizationId, userId)`, com 404;
    4. alvo `owner` lança `AlreadyOwnerError`;
    5. `setRole(alvo, 'owner')` e depois `setRole(quem chama, 'admin')`. Nessa ordem, a organização nunca fica sem `owner`, nem no meio;
    6. `revokeInvitationsSentBy(organizationId, user.id, 'admin')`;
    7. devolve a organização lida de volta (`findForMember`), com o nome e o email do alvo.
  - `delete(user, organizationId)`, `@Transactional()`: `lockedMembership`, `authorize(…, 'delete', …)` e `organizations.delete`. Uma mudança que esperava a trava acha a organização apagada e recebe 404, pelo `lock`, que junta o vínculo.
  - `removeMember`: o `@Transactional()` de hoje passa a um privado, `writeRemoval`, que devolve o email do removido e o nome da organização; o público envia o e-mail depois, pelo `notify`. A regra de quem remove quem não muda. `leave` não envia e-mail.
  - `notify(send, context)`, privado: `await send()` num `try`. Uma falha vai para `this.logger.error({ err, ...context }, '<o que não foi enviado>')` e não propaga. Os ids do contexto entram no log; os emails, não.
- `organizations.controller.ts`:
  - `@Post(':organizationId/transfer')`, com `@Authenticate({ verifiedEmail: true })`, `@HttpCode(200)` e `@ApiOkResponse({ standardSchema: organizationResponseSchema })`.
    - Um `userId` igual ao de quem chama lança `new ValidationException([{ path: ['userId'], message: … }])`, de `apps/api/src/http/validation.pipe.ts`: o 400 `validation_error` de sempre, com o erro no campo. A comparação com o usuário autenticado é de HTTP, e por isso fica no controller.
  - `@Delete(':organizationId')`, com `@Authenticate({ verifiedEmail: true })` e `@HttpCode(204)`.
  - As duas rotas declaram os erros com `@Api*Response`, como as rotas vizinhas.

**Geração e web**

- `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts` saem do `pnpm generate`. No merge, depois da `02-api-listas`, eles são regenerados na integração (`breakdown.md`, Pontos de conflito).
- `apps/web/test/fake-api.ts`, nas duas rotas do contrato:
  - **transferir:** o 200 com `role: "admin"`, o 409 `already_owner`, o 403 para quem não é `owner` e o 404 para quem não é membro;
  - **excluir:** o 204, com a organização tirada do estado (membros, convites e tarefas), e o 403 para quem não é `owner`;
  - uma linha cada no comentário do topo.

**Fica para a `integrate`:** `docs/api/reference/organizacoes.md` (rotas, policy, service, a seção nova de transferir e excluir), `email.md` (os templates), `configuracao.md` (`ORGANIZATION_URL`) e `pipeline-http.md`, Catálogo (`already_owner`). O relatório lista esses itens.

## Passos

1. **Aceitação, em `apps/api/test/organizations.e2e-spec.ts`**, num `describe` por rota nova, um teste por cenário, com o ID no nome. Os e-mails são lidos por `mailbox(app)`, e a falha é forçada por `mailbox(app).failNext(...)`, como no 503 do convite.
   - `CA-01`: Ana e Bia `owner`, Caio `admin`. Ana transfere a Caio: 200 com `role: "admin"`, e a lista de membros mostra Caio e Bia `owner` e Ana `admin`.
   - `CA-02`: o alvo Bia já é `owner` → 409 `/problems/already_owner`, e os papéis não mudam.
   - `CA-03`: Caio, `admin`, chama → 403 `forbidden`, e os papéis não mudam.
   - `CA-04`: Caio recebe "Você agora é proprietário da Acme", com "ana@example.com" e `https://app.example.com/organizations/<id>`; Ana não recebe nada.
   - `CA-05`: com `failNext`, a transferência responde 200, e os papéis mudaram.
   - `CA-06`: com duas tarefas e um convite, `DELETE` → 204. Depois, `GET` responde 404 a Ana, Bia e Caio, e a consulta direta ao banco do teste não acha tarefas, vínculos nem convites da organização.
   - `CA-07`: Caio, `admin`, exclui → 403, e a organização continua.
   - `CA-08`: Ana remove Bia, e Bia recebe "Você foi removido da Acme" com "ana@example.com"; Caio sai pelo `DELETE …/membership` e não recebe e-mail.

   Ao fim, os oito falham com 404 nas rotas que não existem, ou pela falta do e-mail.
2. **No mesmo arquivo, os outros casos dos contratos:**
   - transferir a si mesmo → 400 com o erro em `userId`;
   - alvo que não é membro → 404 `member_not_found`;
   - quem não é membro → 404 `organization_not_found`;
   - `email_unverified` nas duas rotas;
   - 401 sem sessão;
   - os convites como `admin` que Ana enviou saem depois da transferência, e os como `member` ficam;
   - a remoção com o envio falhando responde 204, e o membro saiu.
3. **Unitários:** `organizations.policy.spec.ts` cobre `transferOwnership` e `delete` em cada papel.
4. **`organizations.service.int-spec.ts`, as corridas com a trava:**
   - dois `owner`s que se transferem a propriedade ao mesmo tempo deixam ao menos um `owner`, e nenhum vira `admin` de uma organização sem `owner`;
   - a exclusão e uma remoção simultâneas terminam com a organização apagada e a remoção em 404, ou a remoção feita e a organização apagada depois;
   - uma transferência e a saída do alvo ao mesmo tempo nunca deixam um `owner` que não é membro.
5. **Implementação, na ordem:**
   1. a configuração;
   2. `organizations.errors.ts`, `organizations.policy.ts` e `organizations.schemas.ts`;
   3. o repositório;
   4. o mailer e os templates;
   5. o service e o controller.

   Ao fim: os passos 1 a 4 passam, menos o teste do OpenAPI.
6. **`pnpm generate`.** Ao fim, `test/openapi.e2e-spec.ts` passa.
7. **`apps/web/test/fake-api.ts`** nas duas rotas novas. Ao fim: `pnpm lint` e `pnpm test` do web passam.
8. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade).

## Convenções

- **E-mail depois do commit.** O e-mail sai depois do commit, por um método público que chama o privado `@Transactional()`, como `invite` e `saveInvitation` em `apps/api/src/organizations/organizations.service.ts`. Uma falha de envio que não desfaz a mudança vai para o log, como em `apps/api/src/auth/password-changed.notifier.ts` (`docs/api/reference/banco-de-dados.md`, Transações: nada de email dentro da transação).
- **Mudanças sob a trava.** Toda mudança de papel ou de vínculo, e a exclusão, roda sob a trava da organização, com a ordem de respostas de [Quem pode chamar](../../../../docs/api/reference/organizacoes.md#quem-pode-chamar): 404 da organização, depois a policy (403), depois o membro alvo (404), depois a regra (409).
- **Template de e-mail.** Um template de e-mail novo é um arquivo de `apps/api/src/mail/templates/`, com o layout de `layout.html` e o partial `link-fallback` quando tem link (`docs/api/reference/email.md`).
- **Variável de ambiente nova.** Ela entra em `env.schema.ts`, em `.env.example` e no namespace que a expõe (o comentário do topo de `apps/api/src/config/env.schema.ts`; `docs/api/reference/configuracao.md`).
- **Commit.** É `feat(organizations):`, sem `!`: as rotas são novas, e nenhuma resposta muda de forma.

## Ações ⚠️ previstas

- **Variável de ambiente nova, `ORGANIZATION_URL`, obrigatória**, para o link do e-mail "propriedade transferida". Quem já roda a API precisa defini-la antes de subir a versão nova, e por isso ela vai para o `CHANGELOG` como mudança de configuração. A alternativa seria tirar o endereço da origem de `ORGANIZATION_INVITATION_URL`, mas isso esconde uma dependência que as outras páginas configuram uma a uma.
