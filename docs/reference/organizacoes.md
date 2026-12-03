# Organizações

Referência da feature `organizations`: as rotas, os papéis, as tabelas, os erros e o que cada camada faz. Uma organização é um grupo de usuários que trabalham juntos na aplicação; todo usuário ganha uma no [cadastro](autenticacao.md#cadastro), como `owner`. Os termos estão no [Glossário](../glossario.md).

## Papéis

Um usuário pode ser membro de várias organizações, com um papel na organização em cada uma.

| Papel | O que pode |
|---|---|
| `owner` | Tudo o que o `admin` pode, mais mudar o papel de qualquer membro (inclusive o próprio) e remover qualquer membro. |
| `admin` | Renomear a organização e remover membros com o papel `member`. |
| `member` | Ver a organização e os membros, e sair dela. |

- O papel do sistema (`users.role`: `user`/`admin`) não dá nada dentro de uma organização: um `admin` do sistema só alcança as organizações de que é membro, com o papel que tem nelas.
- Uma organização tem sempre ao menos um `owner`. Veja [O último owner](#o-último-owner).

## Rotas

Ficam sob `/api/v1`. Todas exigem o access token; as marcadas com "sim" exigem também o email verificado.

| Rota | Body | Quem pode | Verificado | Resposta | Erros |
|---|---|---|---|---|---|
| `GET /organizations` | `?limit=&cursor=` | Qualquer usuário | não | 200 com `{ items, nextCursor }` das organizações de que é membro | 400 `validation_error` |
| `GET /organizations/:organizationId` | | Qualquer membro | não | 200 com a organização | 400 `validation_error`, 404 `organization_not_found` |
| `PATCH /organizations/:organizationId` | `{ name }` | `owner`, `admin` | sim | 200 com a organização | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found` |
| `GET /organizations/:organizationId/members` | `?limit=&cursor=` | Qualquer membro | não | 200 com `{ items, nextCursor }` dos membros | 400 `validation_error`, 404 `organization_not_found` |
| `PATCH /organizations/:organizationId/members/:userId` | `{ role }` | `owner` | sim | 200 com o membro | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found` ou `member_not_found`, 409 `last_owner` |
| `DELETE /organizations/:organizationId/members/:userId` | | `owner` remove qualquer membro; `admin`, só `member`s | sim | 204, sem corpo | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found` ou `member_not_found`, 409 `last_owner` |
| `DELETE /organizations/:organizationId/membership` | | Qualquer membro sai | não | 204, sem corpo | 400 `validation_error`, 404 `organization_not_found`, 409 `last_owner` |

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

- As respostas são montadas por `toOrganizationResponse` e `toMemberResponse`, de `src/organizations/organizations.mapper.ts`, que listam os campos um a um.
- Os formatos vêm de `organizationResponseSchema` e `memberResponseSchema`, schemas Zod do mesmo arquivo, com um `example` cada, que o documento OpenAPI mostra como os componentes `OrganizationResponse` e `MemberResponse`. Os tipos `OrganizationResponse` e `MemberResponse` são inferidos deles, e o controller os declara no [OpenAPI](pipeline-http.md#o-que-entra-no-documento) com `@ApiOkResponse({ standardSchema })`; as listas, com `pageResponseSchema(item)`. As datas saem como texto ISO 8601.
- `joinedAt` é quando o usuário entrou na organização, não quando criou a conta.

## Campos

| Campo | Regra |
|---|---|
| `name` | Texto de 1 a 100 caracteres, sem contar os espaços das pontas, que são removidos. Não é único. |
| `role` | `owner`, `admin` ou `member`. |

- Qualquer outro campo do body é ignorado.
- `:organizationId` e `:userId` que não são UUID respondem 400 `validation_error`.

### Listas

- `GET /organizations` lista as organizações em ordem de `id` (a de criação); `GET /organizations/:organizationId/members`, os membros em ordem de `userId` (a de cadastro da conta, não a de entrada na organização). Veja [Paginação](banco-de-dados.md#paginação).
- O `nextCursor` da lista de membros é o `userId` do último membro da página.

## Quem pode chamar

A organização é encontrada pelo vínculo de quem chama. A ordem das respostas é sempre a mesma:

1. Quem não é membro, e um `:organizationId` que não existe, recebem o mesmo 404 `organization_not_found`: a resposta não diz se a organização existe.
2. Na remoção, o membro alvo é carregado em seguida: quem não é membro recebe 404 `member_not_found`.
3. A habilidade da `OrganizationsPolicy` decide pelo papel de quem chama: negada, 403 `forbidden`.
4. Na mudança de papel, o membro alvo é carregado depois da policy: 404 `member_not_found`.
5. A regra do [último owner](#o-último-owner): 409 `last_owner`.

- O controller declara `@Can.Anyone()`: a policy é conferida no service, com `AuthorizationService.authorize()`, depois de carregar o vínculo. Veja [Autorização](autorizacao.md#recursos-de-uma-organização).
- O email verificado é exigido por `@Authenticate({ verifiedEmail: true })` nas rotas que mudam a organização ou os membros. Sair dela não exige: uma conta não verificada sai de uma organização.

## O último owner

Rebaixar ou remover o último `owner` de uma organização, ou o último `owner` sair dela, responde 409 `last_owner`. Para deixar de ser `owner`, o owner promove outro membro antes.

- A organização criada no cadastro não é especial: o owner sai dela como de qualquer outra, desde que fique outro owner.
- O rename, as mudanças de papel, as remoções e as saídas rodam num `@Transactional()` que começa travando a linha da organização (`SELECT ... FOR NO KEY UPDATE`). Duas mudanças na mesma organização acontecem uma depois da outra, e os papéis lidos depois da trava são os que valem quando a mudança é gravada: dois owners que se rebaixam ao mesmo tempo deixam um owner, e um `admin` rebaixado no meio de um rename não renomeia.
- Só um membro trava a organização: a query da trava junta o vínculo de quem chama. Quem não é membro recebe o 404 sem bloquear nada.
- A trava não bloqueia leituras nem a entrada de membros novos: a chave estrangeira de `organization_members` pede só `FOR KEY SHARE`, compatível com ela.

## Tabelas

Declaradas em `src/organizations/organizations.table.ts`.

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
- O arquivo também exporta `ORGANIZATION_ROLES`, `OrganizationRole` e o tipo `Organization`.

## Erros

Declarados em `src/organizations/organizations.errors.ts`.

| Classe | Estende | `errorCode` | Status |
|---|---|---|---|
| `OrganizationNotFoundError` | `NotFoundException` | `organization_not_found` | 404 |
| `MemberNotFoundError` | `NotFoundException` | `member_not_found` | 404 |
| `LastOwnerError` | `ConflictException` | `last_owner` | 409 |

O 403 é o `AuthorizationError` do `@nestjs/authorization`, que sai do handler como `/problems/forbidden`.

## `OrganizationsPolicy`

De `src/organizations/organizations.policy.ts`. Cada habilidade recebe o usuário e o vínculo dele com a organização (`membership`), que o service carrega antes; não há `before()` que libere o `admin` do sistema.

| Habilidade | Argumentos | Permite |
|---|---|---|
| `rename` | `user, membership` | `owner` e `admin`. |
| `changeMemberRole` | `user, membership` | `owner`. |
| `removeMember` | `user, membership, member` | `owner`, qualquer `member`; `admin`, só um `member` com o papel `member`. |

Ver a organização, listar os membros e sair dela não têm habilidade: basta ser membro.

## `OrganizationsService`

O `OrganizationsModule` exporta o service e importa o `UsersModule`. Todo método de rota recebe o usuário autenticado como primeiro argumento.

| Método | Resultado | Erro |
|---|---|---|
| `createWithOwner(owner, name)` | `{ owner, organization }`: a conta, a organização e o vínculo `owner`, num `@Transactional()`. Usado pelo cadastro. | `EmailAlreadyRegisteredError`. |
| `list(user, { limit, cursor? })` | Uma página das organizações do usuário. | |
| `findOne(user, organizationId)` | A organização, com o papel do usuário. | `OrganizationNotFoundError`. |
| `rename(user, organizationId, name)` | A organização renomeada. `@Transactional()`, com a trava. | `OrganizationNotFoundError`, `AuthorizationError`. |
| `listMembers(user, organizationId, page)` | Uma página dos membros. | `OrganizationNotFoundError`. |
| `changeMemberRole(user, organizationId, userId, role)` | O membro com o papel novo. `@Transactional()`, com a trava. | `OrganizationNotFoundError`, `AuthorizationError`, `MemberNotFoundError`, `LastOwnerError`. |
| `removeMember(user, organizationId, userId)` | Nada. `@Transactional()`, com a trava. | Os mesmos de `changeMemberRole`. |
| `leave(user, organizationId)` | Nada. `@Transactional()`, com a trava. | `OrganizationNotFoundError`, `LastOwnerError`. |

## Repositório

O `OrganizationsRepository`, de `src/organizations/organizations.repository.ts`, consulta por `txHost.tx`. Um usuário só alcança uma organização pelo vínculo: toda leitura para um usuário junta `organization_members`.

| Método | Comportamento |
|---|---|
| `create(name)` | `INSERT` da organização. |
| `addMember(organizationId, userId, role)` | `INSERT` do vínculo. |
| `findForMember(organizationId, userId)` | A organização com o papel do usuário, ou `undefined` quando ele não é membro. |
| `findPageForMember(userId, page)` | As organizações do usuário, por `organization_id`. |
| `rename(organizationId, name)` | `UPDATE ... RETURNING`. |
| `lock(organizationId, userId)` | `SELECT ... FOR NO KEY UPDATE OF organizations`, juntando o vínculo de `userId`: trava a organização só quando ele é membro. Chamado dentro de `@Transactional()`, antes de ler os membros numa query própria. |
| `findMember(organizationId, userId)` | O membro, com o email da conta, ou `undefined`. |
| `findMemberPage(organizationId, page)` | Os membros, por `user_id`, com o email da conta. |
| `countOwners(organizationId)` | Quantos `owner`s a organização tem. |
| `setRole(organizationId, userId, role)` | `UPDATE ... RETURNING` do papel. Devolve `true` quando mudou uma linha. |
| `removeMember(organizationId, userId)` | `DELETE ... RETURNING` do vínculo. Devolve `true` quando apagou uma linha. |

## Testes

| Arquivo | Camada | O que cobre |
|---|---|---|
| `src/organizations/organizations.policy.spec.ts` | Unitário | Cada habilidade, com os papéis que permite e os que nega. |
| `src/organizations/organizations.repository.int-spec.ts` | Integração | As duas listas paginadas, com o papel e com o email. |
| `src/organizations/organizations.service.int-spec.ts` | Integração | O cadastro tudo ou nada (a falha de cada escrita, o email já usado) e o último owner sob concorrência: dois owners que se rebaixam, se removem ou saem ao mesmo tempo. Na remoção mútua, o segundo, quando pega a trava, já não é membro e recebe `OrganizationNotFoundError`. |
| `test/organizations.e2e-spec.ts` | E2E | De cada rota, o caso permitido e o negado de cada regra, o 404 igual para quem não é membro e para o ID que não existe, o `admin` do sistema, o 403 `email_unverified` e o 409 `last_owner`. As respostas passam nos schemas do mapper, e o documento OpenAPI traz o schema e o exemplo das respostas de sucesso. |
| `test/auth.e2e-spec.ts` | E2E | O cadastro cria a organização e recusa o `organizationName` ausente, vazio ou longo. |

O teste de concorrência atrasa `countOwners` para que as duas mudanças contem os owners antes de qualquer uma gravar; sem a trava, ele falha.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/organizations/organizations.module.ts` | `OrganizationsModule`: registra o controller, o service, a policy e o repositório; exporta o service. |
| `src/organizations/organizations.controller.ts` | As sete rotas. |
| `src/organizations/organizations.schemas.ts` | Schemas Zod dos IDs da rota, do nome e do papel. |
| `src/organizations/organizations.mapper.ts` | Os schemas das respostas, com exemplo, e `toOrganizationResponse` e `toMemberResponse`. |
| `src/organizations/organizations.service.ts` | `OrganizationsService`. |
| `src/organizations/organizations.policy.ts` | `OrganizationsPolicy`. |
| `src/organizations/organizations.repository.ts` | `OrganizationsRepository`. |
| `src/organizations/organizations.table.ts` | Tabelas `organizations` e `organization_members`. |
| `src/organizations/organizations.errors.ts` | Erros de domínio. |
