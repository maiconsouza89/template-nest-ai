# Organizações

Referência da feature `organizations`: as rotas, os papéis, os convites, as tabelas, os erros e o que cada camada faz. Uma organização é um grupo de usuários que trabalham juntos na aplicação; quem se cadastra com `organizationName` ganha uma, como `owner`, e entra nas outras por [convite](#convites). Quem se cadastra a partir de um convite não tem organização própria: entra só na do convite. Veja [Cadastro](autenticacao.md#cadastro). Depois do cadastro, qualquer usuário com o email verificado [cria outra](#criar-uma-organização), de que também é `owner`. Os termos estão no [Glossário](../../glossario.md).

## Papéis

Um usuário pode ser membro de várias organizações, com um papel na organização em cada uma.

| Papel | O que pode |
|---|---|
| `owner` | Tudo o que o `admin` pode, mais convidar como `admin`, mudar o papel de qualquer membro (inclusive o próprio) e remover qualquer membro. |
| `admin` | Renomear a organização, convidar como `member`, listar e cancelar convites e remover membros com o papel `member`. |
| `member` | Ver a organização e os membros, e sair dela. |

- O papel do sistema (`users.role`: `user`/`admin`) não dá nada dentro de uma organização: um `admin` do sistema só alcança as organizações de que é membro, com o papel que tem nelas.
- Uma organização tem sempre ao menos um `owner`. Veja [O último owner](#o-último-owner).

## Rotas

Ficam sob `/api/v1`. Todas exigem a sessão, salvo o preview do convite, que é público; as marcadas com "sim" exigem também o email verificado.

| Rota | Body | Quem pode | Verificado | Resposta | Erros |
|---|---|---|---|---|---|
| `POST /organizations` | `{ name }` | Qualquer usuário | sim | 201 com a organização, com `role: "owner"` | 400 `validation_error`, 429 `too_many_requests` |
| `GET /organizations` | `?limit=&cursor=` | Qualquer usuário | não | 200 com `{ items, nextCursor }` das organizações de que é membro | 400 `validation_error` |
| `GET /organizations/:organizationId` | | Qualquer membro | não | 200 com a organização | 400 `validation_error`, 404 `organization_not_found` |
| `PATCH /organizations/:organizationId` | `{ name }` | `owner`, `admin` | sim | 200 com a organização | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found` |
| `GET /organizations/:organizationId/members` | `?limit=&cursor=` | Qualquer membro | não | 200 com `{ items, nextCursor }` dos membros | 400 `validation_error`, 404 `organization_not_found` |
| `PATCH /organizations/:organizationId/members/:userId` | `{ role }` | `owner` | sim | 200 com o membro | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found` ou `member_not_found`, 409 `last_owner` |
| `DELETE /organizations/:organizationId/members/:userId` | | `owner` remove qualquer membro; `admin`, só `member`s | sim | 204, sem corpo | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found` ou `member_not_found`, 409 `last_owner` |
| `DELETE /organizations/:organizationId/membership` | | Qualquer membro sai | não | 204, sem corpo | 400 `validation_error`, 404 `organization_not_found`, 409 `last_owner` |
| `POST /organizations/:organizationId/invitations` | `{ email, role }` | `owner` convida como `admin` ou `member`; `admin`, só como `member` | sim | 201 com o convite | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found`, 409 `already_member`, 429 `too_many_requests`, 503 `email_delivery_failed` |
| `GET /organizations/:organizationId/invitations` | `?limit=&cursor=` | `owner`, `admin` | não | 200 com `{ items, nextCursor }` dos convites pendentes | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found` |
| `DELETE /organizations/:organizationId/invitations/:invitationId` | | `owner`, `admin` | sim | 204, sem corpo | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found` ou `invitation_not_found` |
| `POST /organizations/invitations/preview` | `{ token }` | Qualquer um, sem login | não | 200 com `{ organizationName, email, role, expiresAt }`; o convite continua pendente | 400 `validation_error`, 422 `invalid_invitation_token`, 429 `too_many_requests` |
| `POST /organizations/invitations/accept` | `{ token }` | Qualquer usuário, com a conta do email convidado | não | 200 com a organização, com o papel do convidado | 400 `validation_error`, 403 `invitation_email_mismatch`, 422 `invalid_invitation_token` |

Todas respondem também 401 sem token. As rotas com email verificado respondem 403 `email_unverified` enquanto a conta não verifica o email.

Uma organização, em todas as respostas, com o papel de quem chama:

```json
{
  "id": "0198c0de-0000-7000-8000-000000000010",
  "name": "Acme",
  "role": "owner",
  "createdAt": "2026-12-01T12:00:00.000Z",
  "updatedAt": "2026-12-01T12:00:00.000Z"
}
```

Um membro:

```json
{
  "userId": "0198c0de-0000-7000-8000-000000000001",
  "email": "ana@example.com",
  "role": "admin",
  "joinedAt": "2026-12-01T12:00:00.000Z"
}
```

- As respostas são montadas por `toOrganizationResponse` e `toMemberResponse`, de `apps/api/src/organizations/organizations.mapper.ts`, que listam os campos um a um.
- Os formatos vêm de `organizationResponseSchema` e `memberResponseSchema`, schemas Zod do mesmo arquivo, com um `example` cada, que o documento OpenAPI mostra como os componentes `OrganizationResponse` e `MemberResponse`. Os tipos `OrganizationResponse` e `MemberResponse` são inferidos deles, e o controller os declara no [OpenAPI](pipeline-http.md#o-que-entra-no-documento) com `@ApiOkResponse({ standardSchema })`, ou `@ApiCreatedResponse`, na criação; as listas, com `pageResponseSchema(item)`. As datas saem como texto ISO 8601.
- `joinedAt` é quando o usuário entrou na organização, não quando criou a conta.

Um convite, na criação e na lista:

```json
{
  "id": "0198c0de-0000-7000-8000-000000000020",
  "email": "bia@example.com",
  "role": "member",
  "invitedBy": "0198c0de-0000-7000-8000-000000000001",
  "expiresAt": "2026-12-08T12:00:00.000Z"
}
```

- `invitedBy` é o `id` da conta que convidou. O token do convite nunca sai numa resposta: só no email.
- Vem de `toInvitationResponse` e de `invitationResponseSchema` (componente `InvitationResponse` do OpenAPI), no mesmo mapper.

## Campos

| Campo | Regra |
|---|---|
| `name` | Na criação e no rename, texto de 1 a 100 caracteres, sem contar os espaços das pontas, que são removidos. Não é único. A regra é uma só, o `organizationNameSchema` de `organizations.schemas.ts`; o `organizationName` do cadastro, em `auth.schemas.ts`, repete a mesma. |
| `role` | Na mudança de papel, `owner`, `admin` ou `member`. No convite, `admin` ou `member`: `owner` responde 400 `validation_error` para qualquer um. |
| `email` | No convite, um endereço de até 254 caracteres. É guardado em minúsculas. |
| `token` | No preview e no aceite, o token do link, de 1 a 512 caracteres. |

- Qualquer outro campo do body é ignorado.
- `:organizationId`, `:userId` e `:invitationId` que não são UUID respondem 400 `validation_error`.

### Listas

- `GET /organizations` lista as organizações em ordem de `id` (a de criação); `GET /organizations/:organizationId/members`, os membros em ordem de `userId` (a de cadastro da conta, não a de entrada na organização). Veja [Paginação](banco-de-dados.md#paginação).
- O `nextCursor` da lista de membros é o `userId` do último membro da página.
- `GET /organizations/:organizationId/invitations` lista os convites pendentes que não venceram, em ordem de `id` (a de criação ou da última substituição).

## Quem pode chamar

A organização é encontrada pelo vínculo de quem chama. A ordem das respostas é sempre a mesma:

1. Quem não é membro, e um `:organizationId` que não existe, recebem o mesmo 404 `organization_not_found`: a resposta não diz se a organização existe.
2. Na remoção, o membro alvo é carregado em seguida: quem não é membro recebe 404 `member_not_found`.
3. A habilidade da `OrganizationsPolicy` decide pelo papel de quem chama: negada, 403 `forbidden`.
4. Na mudança de papel, o membro alvo é carregado depois da policy: 404 `member_not_found`.
5. A regra do [último owner](#o-último-owner): 409 `last_owner`.

- O controller declara `@Can.Anyone()`: a policy é conferida no service, com `AuthorizationService.authorize()`, depois de carregar o vínculo. Veja [Autorização](autorizacao.md#recursos-de-uma-organização).
- O email verificado é exigido por `@Authenticate({ verifiedEmail: true })` nas rotas que mudam a organização, os membros ou os convites. Sair dela não exige: uma conta não verificada sai de uma organização. Aceitar um convite também não: o aceite prova o email.
- O preview e o aceite não passam por esses passos: a organização vem do convite, e não do vínculo de quem chama. Veja [Ver o convite](#ver-o-convite) e [Aceitar](#aceitar).
- A criação também não: a organização ainda não existe, e não há vínculo nem habilidade a conferir. Veja [Criar uma organização](#criar-uma-organização).

## Criar uma organização

`POST /organizations` recebe `{ name }` e cria uma organização de que quem chama é `owner`. Qualquer usuário com o email verificado chama, seja ou não membro de outra: é como quem saiu da única organização que tinha, ou entrou só por convite, volta a ter uma.

| Situação | Resposta |
|---|---|
| Criada | 201 com a organização, com o nome sem os espaços das pontas e `role: "owner"`. |
| Sem sessão | 401. |
| Email não verificado | 403 `email_unverified`; nada é gravado. |
| 11ª criação da conta em 10 minutos | 429 `too_many_requests`, com `Retry-After: 600`. |
| `name` ausente, vazio, só de espaços ou com mais de 100 caracteres | 400 `validation_error`, com o erro em `name`; nada é gravado. |

- A organização e o vínculo `owner` são gravados num único `@Transactional()` (`OrganizationsService.create`): se o vínculo falha, a organização não fica. Uma organização sem `owner` não seria vista nem apagada por ninguém.
- O cadastro grava pelo mesmo método: `createWithOwner` cria a conta e chama `create`, que entra na transação já aberta.
- Não há trava: a organização é nova, e a de [O último owner](#o-último-owner) não se aplica.
- O nome não é único: duas criações com o mesmo nome criam duas organizações.
- O limite é de 10 criações a cada 10 minutos por usuário. Nada apaga uma organização ainda, e o limite contém o que uma conta acumula. Não há teto de organizações por conta. Veja [Limites](pipeline-http.md#limites).
- A policy não tem habilidade para a criação: o controller declara `@Can.Anyone()`, e o email verificado é a única exigência.

## Convites

Um `owner` ou `admin` convida um email para a organização, com um papel. O convidado recebe um link e vira membro ao aceitar, logado com uma conta daquele email. Quem ainda não tem conta se cadastra pelo link: o [cadastro a convite](autenticacao.md#cadastro-a-convite) cria a conta e aceita o convite numa transação só.

### Convidar

1. `POST /organizations/:organizationId/invitations` confere o vínculo (404), a habilidade `invite` (403) e se o email já é de um membro (409 `already_member`), dentro de um `@Transactional()` que trava a organização, como as mudanças de membros.
2. O convite é gravado com o SHA-256 de um token aleatório de 32 bytes e vence em 7 dias. O token fica só no email.
3. Depois do commit, o email `organization-invitation` sai para o endereço, com o link `ORGANIZATION_INVITATION_URL?token=<token>`. Veja [Email](email.md#templates).
4. Se o envio falha (depois das tentativas do `Mailer`), o convite é apagado e a resposta é 503 `email_delivery_failed`: quem convidou tenta de novo.

- Há no máximo um convite pendente por organização e email. Convidar de novo o mesmo email substitui o convite: id, token, papel, quem convidou e vencimento novos. O link e o id antigos param de funcionar, e vale o papel do convite novo. A troca é um `INSERT ... ON CONFLICT DO UPDATE`, então dois convites simultâneos deixam um.
- Se o envio do convite novo falha, o antigo já foi substituído: não sobra nenhum.
- O limite é de 10 convites a cada 10 minutos por usuário. Veja [Limites](pipeline-http.md#limites).
- Se o envio do email falha e o apagar do convite também, a resposta continua sendo 503 `email_delivery_failed`; a falha do apagar vai para o log, e o convite que sobra tem um token que ninguém recebeu e sai no job de limpeza.
- Um convite vale enquanto quem o enviou pode convidar com aquele papel. Quando essa pessoa é removida ou sai da organização, os convites pendentes que ela enviou são apagados. Quando ela é rebaixada, saem os que o papel novo não permite: um `owner` rebaixado a `admin` perde os convites como `admin` e mantém os como `member`; rebaixado a `member`, perde todos. A conta apagada leva os convites que enviou, pela cascata. Os links desses convites respondem 422 `invalid_invitation_token`.

### Listar e cancelar

- A lista mostra os convites pendentes que não venceram, a `owner` e `admin` (habilidade `manageInvitations`).
- O cancelamento apaga o convite, e o link para de funcionar. Um `admin` cancela qualquer convite, inclusive um convite como `admin` feito por um `owner`. Um id que não é de um convite da organização responde 404 `invitation_not_found`. Um convite vencido que o job de limpeza ainda não apagou também é cancelado, com 204.

### Ver o convite

`POST /organizations/invitations/preview` recebe o token do link e responde o que o convite é, sem gastá-lo: o nome da organização, o email convidado, o papel e o vencimento. A página de `ORGANIZATION_INVITATION_URL` chama a rota antes de qualquer login, para mostrar de qual organização é o convite e preencher o email no login. Veja [Páginas de conta](../../web/reference/paginas-de-conta.md#aceitar-convite).

| Situação | Resposta |
|---|---|
| Convite pendente | 200 com `{ organizationName, email, role, expiresAt }`. O convite continua pendente. |
| Token desconhecido, vencido, cancelado, substituído ou já usado | 422 `invalid_invitation_token`, a mesma do aceite, sem distinguir os casos. |

- É pública (`@Public()`): quem abre o link ainda pode não ter entrado.
- É um `POST`, como o aceite: um leitor de links não a dispara.
- Tem limite próprio, de 10 por minuto por endereço IP: ela não gasta nada, e sem o limite alguém testaria tokens em massa. Veja [Limites](pipeline-http.md#limites).
- Responde o email convidado a quem tem o token: é o mesmo endereço para onde o link foi enviado.
- Uma consulta só lê o convite pendente do hash do token, com o nome da organização (`findPendingPreview`, do `OrganizationInvitationsRepository`).

### Aceitar

`POST /organizations/invitations/accept` recebe o token do link. Qualquer usuário logado chama, sem exigir email verificado. A página de `ORGANIZATION_INVITATION_URL` mostra o [preview](#ver-o-convite), faz o usuário entrar e chama a rota no clique em **Aceitar convite**. Como na verificação de email, a rota é um `POST`: um leitor de links não gasta o convite.

| Situação | Resposta |
|---|---|
| Aceito | 200 com a organização e o papel; o convite é gasto; o email da conta passa a ser verificado. |
| Token desconhecido, vencido, cancelado, substituído ou já usado | 422 `invalid_invitation_token`, a mesma para todos. |
| Logado com outro email | 403 `invitation_email_mismatch`; o convite **não** é gasto. |
| Já é membro | 200; o convite é gasto; o papel não muda. |

- O aceite roda num `@Transactional()`. Um único `DELETE ... RETURNING` gasta o convite, filtrando pelo hash do token, pelo email da conta e pelo vencimento; o vínculo entra com `INSERT ... ON CONFLICT DO NOTHING`. Dois aceites simultâneos do mesmo token criam um único vínculo: o segundo não acha mais o convite e recebe 422.
- Quando o `DELETE` não acha nada, uma consulta confere se o token é de um convite pendente: se é, o convite é de outro email (403); se não, 422.
- O email da conta é comparado em minúsculas com o do convite. Um usuário que trocou de email depois do convite precisa de um convite novo.
- O gasto do convite e as respostas 403 e 422 ficam em `consumeInvitation`, método privado do `OrganizationsService` que o aceite e o [cadastro a convite](autenticacao.md#cadastro-a-convite) (`createFromInvitation`) dividem.

### Vencimento

O convite vence 7 dias depois de criado ou substituído (`invitationTtlDays`, fixo no namespace `organizations`). Vencido, ele some da lista e o aceite responde 422. O [job de limpeza](autenticacao.md#job-de-limpeza) apaga os convites vencidos a cada hora.

## O último owner

Rebaixar ou remover o último `owner` de uma organização, ou o último `owner` sair dela, responde 409 `last_owner`. Para deixar de ser `owner`, o owner promove outro membro antes.

- A organização criada no cadastro não é especial: o owner sai dela como de qualquer outra, desde que fique outro owner.
- O rename, as mudanças de papel, as remoções, as saídas, os convites e os cancelamentos rodam num `@Transactional()` que começa travando a linha da organização (`SELECT ... FOR NO KEY UPDATE`). Duas mudanças na mesma organização acontecem uma depois da outra, e os papéis lidos depois da trava são os que valem quando a mudança é gravada: dois owners que se rebaixam ao mesmo tempo deixam um owner, e um `admin` rebaixado no meio de um rename não renomeia.
- Só um membro trava a organização: a query da trava junta o vínculo de quem chama. Quem não é membro recebe o 404 sem bloquear nada.
- A trava não bloqueia leituras nem a entrada de membros novos: a chave estrangeira de `organization_members` pede só `FOR KEY SHARE`, compatível com ela.

## Tabelas

Declaradas em `apps/api/src/organizations/organizations.table.ts`.

### `organizations`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | Chave primária, gerada pelo banco com `uuidv7()`. |
| `name` | `text` | Obrigatório. O limite de tamanho é do schema. |
| `created_at` | `timestamptz` | Obrigatório; hora do banco na criação. |
| `updated_at` | `timestamptz` | Obrigatório; hora do banco na criação e em toda atualização feita pelo repositório. |

### `organization_members`

| Coluna | Tipo | Regra |
|---|---|---|
| `organization_id` | `uuid` | Chave estrangeira para `organizations.id`, com `ON DELETE CASCADE`. |
| `user_id` | `uuid` | Chave estrangeira para `users.id`, com `ON DELETE CASCADE`: a conta apagada sai de todas as organizações. |
| `role` | `text` | `owner`, `admin` ou `member` (`organization_members_role_check`). |
| `created_at` | `timestamptz` | Obrigatório; quando o usuário entrou. É o `joinedAt` da resposta. |

- A chave primária é o par `(organization_id, user_id)`: um usuário é membro de uma organização uma vez só. Ela também atende a lista dos membros de uma organização.
- O índice `organization_members_user_id_organization_id_index`, em `(user_id, organization_id)`, atende a lista das organizações de um usuário.
### `organization_invitations`

Os convites ainda não aceitos. Aceitar, cancelar ou substituir um convite apaga a linha: toda linha é um convite pendente, talvez vencido.

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | Chave primária, gerada pelo banco com `uuidv7()`. Muda quando o convite é substituído. |
| `organization_id` | `uuid` | Chave estrangeira para `organizations.id`, com `ON DELETE CASCADE`. |
| `email` | `text` | Obrigatório, em minúsculas (`organization_invitations_email_lower_check`). |
| `role` | `text` | `admin` ou `member` (`organization_invitations_role_check`). |
| `invited_by` | `uuid` | Chave estrangeira para `users.id`, com `ON DELETE CASCADE`: a conta apagada leva os convites que enviou. |
| `token_hash` | `text` | SHA-256 do token, em hexadecimal. Único. |
| `created_at` | `timestamptz` | Obrigatório; hora do banco na criação ou na substituição. |
| `expires_at` | `timestamptz` | Obrigatório; vencimento, pelo relógio da aplicação, que também decide se ele passou. |

- `organization_invitations_organization_id_email_unique`, em `(organization_id, email)`: um convite pendente por organização e email.
- Os índices `organization_invitations_organization_id_id_index` (a lista de uma organização), `organization_invitations_invited_by_index` (a cascata da conta apagada) e `organization_invitations_expires_at_index` (o job de limpeza).
- O arquivo também exporta `ORGANIZATION_ROLES`, `OrganizationRole`, `INVITATION_ROLES`, `InvitationRole` e os tipos `Organization` e `Invitation`.

## Erros

Declarados em `apps/api/src/organizations/organizations.errors.ts`.

| Classe | Estende | `errorCode` | Status |
|---|---|---|---|
| `OrganizationNotFoundError` | `NotFoundException` | `organization_not_found` | 404 |
| `MemberNotFoundError` | `NotFoundException` | `member_not_found` | 404 |
| `LastOwnerError` | `ConflictException` | `last_owner` | 409 |
| `AlreadyMemberError` | `ConflictException` | `already_member` | 409 |
| `InvitationNotFoundError` | `NotFoundException` | `invitation_not_found` | 404 |
| `InvalidInvitationTokenError` | `UnprocessableEntityException` | `invalid_invitation_token` | 422 |
| `InvitationEmailMismatchError` | `ForbiddenException` | `invitation_email_mismatch` | 403 |
| `EmailDeliveryFailedError` | `ServiceUnavailableException` | `email_delivery_failed` | 503; leva o erro do envio em `cause`, que o filtro escreve no log |

O 403 é o `AuthorizationError` do `@nestjs/authorization`, que sai do handler como `/problems/forbidden`.

## `OrganizationsPolicy`

De `apps/api/src/organizations/organizations.policy.ts`. Cada habilidade recebe o usuário e o vínculo dele com a organização (`membership`), que o service carrega antes; não há `before()` que libere o `admin` do sistema.

| Habilidade | Argumentos | Permite |
|---|---|---|
| `rename` | `user, membership` | `owner` e `admin`. |
| `changeMemberRole` | `user, membership` | `owner`. |
| `removeMember` | `user, membership, member` | `owner`, qualquer `member`; `admin`, só um `member` com o papel `member`. |
| `invite` | `user, membership, role` | `owner`, com `role` `admin` ou `member`; `admin`, só com `member`. Os papéis vêm de `invitationRolesOf(role)`, exportada do mesmo arquivo, que o service também usa para saber que convites um membro rebaixado mantém. |
| `manageInvitations` | `user, membership` | `owner` e `admin`: listar e cancelar convites. |

Ver a organização, listar os membros e sair dela não têm habilidade: basta ser membro. Aceitar um convite também não: o convite decide. Criar uma organização também não: basta o email verificado.

## `OrganizationsService`

O `OrganizationsModule` exporta o service, usado pelo cadastro, pelo job de limpeza e pelas tarefas, e importa o `UsersModule`. Todo método de rota recebe o usuário autenticado como primeiro argumento. O service também injeta o `OrganizationInvitationMailer` e o namespace `organizations`.

| Método | Resultado | Erro |
|---|---|---|
| `createWithOwner(owner, name)` | `{ owner, organization }`: a conta, a organização e o vínculo `owner`, num `@Transactional()`. Cria a conta e chama `create`. Usado pelo cadastro. | `EmailAlreadyRegisteredError`. |
| `create(user, name)` | A organização nova, com `role: 'owner'`: a organização e o vínculo `owner` de `user`, num `@Transactional()`, sem trava. | |
| `list(user, { limit, cursor? })` | Uma página das organizações do usuário. | |
| `findOne(user, organizationId)` | A organização, com o papel do usuário. | `OrganizationNotFoundError`. |
| `membership(userId, organizationId)` | O membro (`{ userId, email, role, joinedAt }`). É o que outra feature chama antes de tocar em dados da organização, como as [tarefas](tarefas.md#quem-pode-chamar). | `OrganizationNotFoundError` quando `userId` não é membro, igual para uma organização que não existe. |
| `rename(user, organizationId, name)` | A organização renomeada. `@Transactional()`, com a trava. | `OrganizationNotFoundError`, `AuthorizationError`. |
| `listMembers(user, organizationId, page)` | Uma página dos membros. | `OrganizationNotFoundError`. |
| `changeMemberRole(user, organizationId, userId, role)` | O membro com o papel novo; apaga os convites que ele enviou e o papel novo não permite. `@Transactional()`, com a trava. | `OrganizationNotFoundError`, `AuthorizationError`, `MemberNotFoundError`, `LastOwnerError`. |
| `removeMember(user, organizationId, userId)` | Nada; apaga os convites que o membro enviou. `@Transactional()`, com a trava. | Os mesmos de `changeMemberRole`. |
| `leave(user, organizationId)` | Nada; apaga os convites que o usuário enviou. `@Transactional()`, com a trava. | `OrganizationNotFoundError`, `LastOwnerError`. |
| `invite(user, organizationId, email, role)` | O convite. Grava num `@Transactional()`, com a trava, e envia o email depois do commit. | `OrganizationNotFoundError`, `AuthorizationError`, `AlreadyMemberError`, `EmailDeliveryFailedError`. |
| `listInvitations(user, organizationId, page)` | Uma página dos convites pendentes. | `OrganizationNotFoundError`, `AuthorizationError`. |
| `cancelInvitation(user, organizationId, invitationId)` | Nada. `@Transactional()`, com a trava. | `OrganizationNotFoundError`, `AuthorizationError`, `InvitationNotFoundError`. |
| `acceptInvitation(user, token)` | A organização, com o papel do usuário. `@Transactional()`. | `InvalidInvitationTokenError`, `InvitationEmailMismatchError`. |
| `deleteExpiredInvitations(now)` | Nada. Chamado pelo job de limpeza. | |

## Repositório

O `OrganizationsRepository`, de `apps/api/src/organizations/organizations.repository.ts`, consulta por `txHost.tx`. Um usuário só alcança uma organização pelo vínculo: toda leitura para um usuário junta `organization_members`.

| Método | Comportamento |
|---|---|
| `create(name)` | `INSERT` da organização. |
| `addMember(organizationId, userId, role)` | `INSERT` do vínculo. |
| `findForMember(organizationId, userId)` | A organização com o papel do usuário, ou `undefined` quando ele não é membro. |
| `findPageForMember(userId, page)` | As organizações do usuário, por `organization_id`. |
| `rename(organizationId, name)` | `UPDATE ... RETURNING`. |
| `lock(organizationId, userId)` | `SELECT ... FOR NO KEY UPDATE OF organizations`, juntando o vínculo de `userId`: trava a organização só quando ele é membro, e devolve o nome dela (`undefined` para quem não é membro). Chamado dentro de `@Transactional()`, antes de ler os membros numa query própria. |
| `addMemberUnlessMember(organizationId, userId, role)` | `INSERT ... ON CONFLICT DO NOTHING` do vínculo: um membro mantém o papel. |
| `hasMemberWithEmail(organizationId, email)` | Se algum membro tem a conta com o email (em minúsculas). |
| `findMember(organizationId, userId)` | O membro, com o email da conta, ou `undefined`. |
| `findMemberPage(organizationId, page)` | Os membros, por `user_id`, com o email da conta. |
| `countOwners(organizationId)` | Quantos `owner`s a organização tem. |
| `setRole(organizationId, userId, role)` | `UPDATE ... RETURNING` do papel. Devolve `true` quando mudou uma linha. |
| `removeMember(organizationId, userId)` | `DELETE ... RETURNING` do vínculo. Devolve `true` quando apagou uma linha. |

O `OrganizationInvitationsRepository`, de `apps/api/src/organizations/organization-invitations.repository.ts`, tem as queries dos convites. Um convite está pendente até o instante em que vence.

| Método | Comportamento |
|---|---|
| `save(invitation)` | `INSERT ... ON CONFLICT (organization_id, email) DO UPDATE`: grava o convite no lugar do pendente para o email, com id e token novos. |
| `findPendingPage(organizationId, now, page)` | Os convites pendentes da organização, por `id`. |
| `delete(organizationId, id)` | `DELETE ... RETURNING`. Devolve `true` quando apagou uma linha. |
| `consume(tokenHash, email, now)` | `DELETE ... RETURNING` do convite pendente do token, se for para `email`. |
| `isPending(tokenHash, now)` | Se o token é de um convite pendente. |
| `deleteSentBy(organizationId, invitedBy, roles)` | Apaga os convites que `invitedBy` enviou à organização com um dos `roles`. |
| `deleteExpired(now)` | Apaga os convites vencidos. |

## Testes

| Arquivo | Camada | O que cobre |
|---|---|---|
| `apps/api/src/organizations/organizations.policy.spec.ts` | Unitário | Cada habilidade, com os papéis que permite e os que nega, inclusive `invite` e `manageInvitations`. |
| `apps/api/src/organizations/organizations.repository.int-spec.ts` | Integração | As duas listas paginadas, com o papel e com o email. |
| `apps/api/src/organizations/organization-invitations.repository.int-spec.ts` | Integração | O que o preview lê: o email, o papel e o vencimento do convite, com o nome da organização; nada para outro token nem depois do vencimento. |
| `apps/api/src/organizations/organizations.service.int-spec.ts` | Integração | O cadastro tudo ou nada (a falha de cada escrita, o email já usado), a criação tudo ou nada (a organização com o `owner`, e nenhuma organização quando o vínculo falha) e o último owner sob concorrência: dois owners que se rebaixam, se removem ou saem ao mesmo tempo. Na remoção mútua, o segundo, quando pega a trava, já não é membro e recebe `OrganizationNotFoundError`. Nos convites: dois convites simultâneos do mesmo email deixam um, e dois aceites simultâneos do mesmo token criam um único vínculo. |
| `apps/api/test/organizations.e2e-spec.ts` | E2E | De cada rota, o caso permitido e o negado de cada regra, o 404 igual para quem não é membro e para o ID que não existe, o `admin` do sistema, o 403 `email_unverified` e o 409 `last_owner`. Na criação: o 201 com o nome sem os espaços das pontas e quem chama como `owner`, a criação por quem saiu da única organização, o 400 do nome vazio e do longo, o 403 `email_unverified` e o 401, sem gravar nada nas recusas. As respostas passam nos schemas do mapper, e o documento OpenAPI traz o schema e o exemplo das respostas de sucesso. Nos convites: quem convida com cada papel, o `owner` recusado, o email do convite (assunto, papel, link), o 409 `already_member`, a substituição, o 503 com o convite apagado, a lista paginada sem os vencidos, o cancelamento, o preview (a resposta, o 422 do token desconhecido, vencido, cancelado, substituído e usado, e o convite que continua pendente), cada linha da tabela do aceite e os convites de quem é removido, sai ou é rebaixado. |
| `apps/api/test/auth.e2e-spec.ts` | E2E | O cadastro cria a organização e recusa o `organizationName` ausente, vazio ou longo. |
| `apps/api/test/http-pipeline.e2e-spec.ts` | E2E | O limite da criação: os headers de 10 em 600 segundos e o 429 na 11ª criação de uma conta. |

O teste de concorrência atrasa `countOwners` para que as duas mudanças contem os owners antes de qualquer uma gravar; sem a trava, ele falha.

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/src/organizations/organizations.module.ts` | `OrganizationsModule`: registra o controller, o service, a policy e o repositório; exporta o service. |
| `apps/api/src/organizations/organizations.controller.ts` | As doze rotas que exigem a sessão. |
| `apps/api/src/organizations/invitation-preview.controller.ts` | O preview do convite, a única rota pública, à parte: o `@ApiCookieAuth()` do outro controller vale para todas as rotas dele. |
| `apps/api/src/organizations/organizations.schemas.ts` | Schemas Zod dos IDs da rota, do nome (`organizationNameSchema`, da criação e do rename), do papel, do convite e do aceite. |
| `apps/api/src/organizations/organizations.mapper.ts` | Os schemas das respostas, com exemplo, e `toOrganizationResponse`, `toMemberResponse` e `toInvitationResponse`. |
| `apps/api/src/organizations/organizations.service.ts` | `OrganizationsService`. |
| `apps/api/src/organizations/organizations.policy.ts` | `OrganizationsPolicy`. |
| `apps/api/src/organizations/organizations.repository.ts` | `OrganizationsRepository`. |
| `apps/api/src/organizations/organization-invitations.repository.ts` | `OrganizationInvitationsRepository`. |
| `apps/api/src/organizations/organization-invitation.mailer.ts` | `OrganizationInvitationMailer`: monta o link e envia o template `organization-invitation`. |
| `apps/api/src/organizations/organizations.table.ts` | Tabelas `organizations`, `organization_members` e `organization_invitations`. |
| `apps/api/src/config/organizations.config.ts` | Namespace `organizations`: `invitationUrl` e `invitationTtlDays`. |
| `apps/api/src/organizations/organizations.errors.ts` | Erros de domínio. |
