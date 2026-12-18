# Organizações

Referência da feature `organizations`: as rotas, os papéis, os convites, as tabelas, os erros e o que cada camada faz. Uma organização é um grupo de usuários que trabalham juntos na aplicação; quem se cadastra com `organizationName` ganha uma, como `owner`, e entra nas outras por [convite](#convites). Quem se cadastra a partir de um convite não tem organização própria: entra só na do convite. Veja [Cadastro](autenticacao.md#cadastro). Depois do cadastro, qualquer usuário com o email verificado [cria outra](#criar-uma-organização), de que também é `owner`. Um `owner` [transfere a propriedade](#transferir-a-propriedade) a outro membro e [exclui a organização](#excluir-a-organização). Os termos estão no [Glossário](../../glossario.md).

## Papéis

Um usuário pode ser membro de várias organizações, com um papel na organização em cada uma.

| Papel | O que pode |
|---|---|
| `owner` | Tudo o que o `admin` pode, mais convidar como `admin`, mudar o papel de qualquer membro (inclusive o próprio), remover qualquer membro, transferir a propriedade e excluir a organização. |
| `admin` | Renomear a organização, enviar e remover o [logo](#logo-da-organização), convidar como `member`, listar e cancelar convites e remover membros com o papel `member`. |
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
| `PUT /organizations/:organizationId/logo` | `multipart/form-data`, com o arquivo em `image` | `owner`, `admin` | sim | 200 com a organização, já com o logo novo | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found`, 422 `invalid_image`, 429 `too_many_requests`, 503 `storage_unavailable` |
| `DELETE /organizations/:organizationId/logo` | | `owner`, `admin` | sim | 204, sem corpo, também quando não há logo | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found` |
| `DELETE /organizations/:organizationId` | | `owner` | sim | 204, sem corpo | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found` |
| `POST /organizations/:organizationId/transfer` | `{ userId }` | `owner` | sim | 200 com a organização, com `role: "admin"` | 400 `validation_error`, 403 `forbidden`, 404 `organization_not_found` ou `member_not_found`, 409 `already_owner` |
| `GET /organizations/:organizationId/members` | `?limit=&cursor=&q=` | Qualquer membro | não | 200 com `{ items, nextCursor }` dos membros | 400 `validation_error`, 404 `organization_not_found` |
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
  "logoUrl": null,
  "role": "owner",
  "memberCount": 3,
  "ownerCount": 2,
  "createdAt": "2026-12-01T12:00:00.000Z",
  "updatedAt": "2026-12-01T12:00:00.000Z"
}
```

- `memberCount` é quantos membros a organização tem, contando quem chama, e `ownerCount`, quantos deles são `owner`. Os dois vêm em toda resposta de uma organização: na lista, no detalhe, na criação, no rename, na transferência e no aceite de um convite.
- `logoUrl` é a URL pública do [logo da organização](#logo-da-organização), ou `null` sem logo. Vem em toda resposta de uma organização, como as contagens, e também no envio do logo.
- As contagens são lidas com a organização, numa subconsulta por linha sobre a chave primária de `organization_members`. A lista de membros é outra leitura: um membro que entra ou sai entre as duas faz a contagem e a lista discordarem por um instante.

Um membro:

```json
{
  "userId": "0198c0de-0000-7000-8000-000000000001",
  "email": "ana@example.com",
  "name": "Ana Souza",
  "photoUrl": "http://localhost:9000/template-nest-ai-images/photos/0198c0de-7a1e-7000-8000-00000000f070.webp",
  "role": "admin",
  "joinedAt": "2026-12-01T12:00:00.000Z"
}
```

- As respostas são montadas por `toOrganizationResponse` e `toMemberResponse`, de `apps/api/src/organizations/organizations.mapper.ts`, que listam os campos um a um.
- Os formatos vêm de `organizationResponseSchema` e `memberResponseSchema`, schemas Zod do mesmo arquivo, com um `example` cada, que o documento OpenAPI mostra como os componentes `OrganizationResponse` e `MemberResponse`. Os tipos `OrganizationResponse` e `MemberResponse` são inferidos deles, e o controller os declara no [OpenAPI](pipeline-http.md#o-que-entra-no-documento) com `@ApiOkResponse({ standardSchema })`, ou `@ApiCreatedResponse`, na criação; as listas, com `pageResponseSchema(item)`. As datas saem como texto ISO 8601.
- `joinedAt` é quando o usuário entrou na organização, não quando criou a conta.
- `name` é o [nome da conta](usuarios.md#nome-da-conta), `null` na conta sem nome, e `photoUrl`, a URL da [foto da conta](usuarios.md#foto-da-conta), `null` sem foto.

Um convite, na criação e na lista:

```json
{
  "id": "0198c0de-0000-7000-8000-000000000020",
  "email": "eva@example.com",
  "role": "member",
  "invitedBy": {
    "id": "0198c0de-0000-7000-8000-000000000001",
    "email": "ana@example.com",
    "name": "Ana Souza",
    "photoUrl": "http://localhost:9000/template-nest-ai-images/photos/0198c0de-7a1e-7000-8000-00000000f070.webp"
  },
  "expiresAt": "2026-12-22T12:00:00.000Z"
}
```

- `invitedBy` é a conta que convidou, com o `id`, o email, o nome e a foto, no formato da [pessoa nas respostas](usuarios.md#a-pessoa-nas-respostas). É `null` quando a conta que convidou foi excluída: o convite continua valendo. O token do convite nunca sai numa resposta: só no email.
- Vem de `toInvitationResponse` e de `invitationResponseSchema` (componente `InvitationResponse` do OpenAPI), no mesmo mapper.

## Campos

| Campo | Regra |
|---|---|
| `name` | Na criação e no rename, texto de 1 a 100 caracteres, sem contar os espaços das pontas, que são removidos. Não é único. A regra é uma só, o `organizationNameSchema` de `organizations.schemas.ts`; o `organizationName` do cadastro, em `auth.schemas.ts`, repete a mesma. |
| `role` | Na mudança de papel, `owner`, `admin` ou `member`. No convite, `admin` ou `member`: `owner` responde 400 `validation_error` para qualquer um. |
| `email` | No convite, um endereço de até 254 caracteres. É guardado em minúsculas. |
| `token` | No preview e no aceite, o token do link, de 1 a 512 caracteres. |
| `userId` | Na transferência, o UUID de outro membro. O `id` de quem chama responde 400 `validation_error`, com o erro em `userId`. |
| `q` | Na lista de membros, uma parte do email, de até 200 caracteres, sem contar os espaços das pontas. Veja [Listas](#listas). |

- Qualquer outro campo do body é ignorado.
- `:organizationId`, `:userId` e `:invitationId` que não são UUID respondem 400 `validation_error`.

### Listas

- `GET /organizations` lista as organizações em ordem de `id` (a de criação). Veja [Paginação](banco-de-dados.md#paginação).
- `GET /organizations/:organizationId/invitations` lista os convites pendentes que não venceram, em ordem de `id` (a de criação ou da última substituição), sem busca.

`GET /organizations/:organizationId/members` lista os membros pela entrada na organização (`joinedAt`), do mais antigo ao mais novo, e não pelo cadastro da conta. O `userId` desempata os que entraram no mesmo instante: seguir o `nextCursor` até o fim não repete nem pula ninguém.

| Parâmetro | Regra | Padrão |
|---|---|---|
| `q` | Uma parte do email, de até 200 caracteres, sem contar os espaços das pontas. | sem busca |
| `limit` | Inteiro de 1 a 100. | 20 |
| `cursor` | O `nextCursor` da página anterior. | primeira página |

- `q` procura por "contém", sem diferença entre maiúsculas e minúsculas: `?q=BIA` acha `bianca@example.com`. Os emails são guardados em minúsculas.
- `%`, `_` e `\` valem por si mesmos, e não como curingas: o repositório monta o padrão com [`containsPattern`](banco-de-dados.md#busca-em-texto).
- Um `q` vazio, ou só de espaços, é o mesmo que não buscar; com mais de 200 caracteres, responde 400 `validation_error`.
- A regra é a da [busca das tarefas](tarefas.md#busca): as duas rotas usam o `searchQuerySchema`, de `apps/api/src/http/pagination.ts`.
- O `nextCursor` é um texto opaco: o JSON `{ v, id }` em base64url, em que `v` é o instante da entrada do último membro da página, em UTC e com os microssegundos que a coluna guarda, e `id`, o `userId` dele. Quem o monta e o lê é `encodeMemberCursor` e `decodeMemberCursor`, de `apps/api/src/organizations/member-cursor.ts`. Um `Date` do JavaScript guarda só milissegundos, e um cursor cortado neles devolveria de novo o último membro da página.
- Um `cursor` que nenhuma página devolveu, como um `userId`, responde 400 `validation_error`, com `path: "cursor"`.
- O `q` não vai no cursor: mande o mesmo da página anterior.
- O índice `organization_members_organization_id_created_at_user_id_index` atende a ordem. A busca usa `ILIKE` sem índice próprio: percorre os membros da organização.

## Quem pode chamar

A organização é encontrada pelo vínculo de quem chama. A ordem das respostas é sempre a mesma:

1. Quem não é membro, e um `:organizationId` que não existe, recebem o mesmo 404 `organization_not_found`: a resposta não diz se a organização existe.
2. Na remoção, o membro alvo é carregado em seguida: quem não é membro recebe 404 `member_not_found`.
3. A habilidade da `OrganizationsPolicy` decide pelo papel de quem chama: negada, 403 `forbidden`.
4. Na mudança de papel e na transferência, o membro alvo é carregado depois da policy: 404 `member_not_found`.
5. Na transferência, o alvo que já é `owner`: 409 `already_owner`.
6. A regra do [último owner](#o-último-owner): 409 `last_owner`.

- O controller declara `@Can.Anyone()`: a policy é conferida no service, com `AuthorizationService.authorize()`, depois de carregar o vínculo. Veja [Autorização](autorizacao.md#recursos-de-uma-organização).
- Na transferência, o `userId` de quem chama responde 400 antes desses passos: o controller o compara com a sessão, e o service não é chamado.
- O email verificado é exigido por `@Authenticate({ verifiedEmail: true })` nas rotas que mudam a organização, os membros ou os convites, inclusive a transferência e a exclusão. Sair dela não exige: uma conta não verificada sai de uma organização. Aceitar um convite também não: o aceite prova o email.
- O preview e o aceite não passam por esses passos: a organização vem do convite, e não do vínculo de quem chama. Veja [Ver o convite](#ver-o-convite) e [Aceitar](#aceitar).
- A criação também não: a organização ainda não existe, e não há vínculo nem habilidade a conferir. Veja [Criar uma organização](#criar-uma-organização).

## Criar uma organização

`POST /organizations` recebe `{ name }` e cria uma organização de que quem chama é `owner`. Qualquer usuário com o email verificado chama, seja ou não membro de outra: é como quem saiu da única organização que tinha, ou entrou só por convite, volta a ter uma.

| Situação | Resposta |
|---|---|
| Criada | 201 com a organização, com o nome sem os espaços das pontas, `role: "owner"`, `memberCount: 1` e `ownerCount: 1`. |
| Sem sessão | 401. |
| Email não verificado | 403 `email_unverified`; nada é gravado. |
| 11ª criação da conta em 10 minutos | 429 `too_many_requests`, com `Retry-After: 600`. |
| `name` ausente, vazio, só de espaços ou com mais de 100 caracteres | 400 `validation_error`, com o erro em `name`; nada é gravado. |

- A organização e o vínculo `owner` são gravados num único `@Transactional()` (`OrganizationsService.create`): se o vínculo falha, a organização não fica. Uma organização sem `owner` não seria vista nem apagada por ninguém.
- O cadastro grava pelo mesmo método: `createWithOwner` cria a conta e chama `create`, que entra na transação já aberta.
- Não há trava: a organização é nova, e a de [O último owner](#o-último-owner) não se aplica.
- O nome não é único: duas criações com o mesmo nome criam duas organizações.
- O limite é de 10 criações a cada 10 minutos por usuário, e contém o que uma conta acumula. Não há teto de organizações por conta. Veja [Limites](pipeline-http.md#limites).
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
- Um convite vale enquanto quem o enviou pode convidar com aquele papel. Quando essa pessoa é removida ou sai da organização, os convites pendentes que ela enviou são apagados. Quando ela é rebaixada, saem os que o papel novo não permite: um `owner` rebaixado a `admin` perde os convites como `admin` e mantém os como `member`; rebaixado a `member`, perde todos. Os links desses convites respondem 422 `invalid_invitation_token`.
- **A conta excluída não leva os convites que enviou.** O convite é da organização, não de quem o enviou: ele fica, com `invitedBy: null`, e o link continua valendo. Os convites de uma organização excluída junto com a conta vão com ela. Veja [Na exclusão de uma conta](#na-exclusão-de-uma-conta).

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

Rebaixar ou remover o último `owner` de uma organização, ou o último `owner` sair dela, responde 409 `last_owner`. Para deixar de ser `owner`, o owner promove outro membro antes, ou [transfere a propriedade](#transferir-a-propriedade). O último `owner` que não quer deixar ninguém no lugar [exclui a organização](#excluir-a-organização).

- A organização criada no cadastro não é especial: o owner sai dela como de qualquer outra, desde que fique outro owner.
- O rename, as mudanças de papel, as remoções, as saídas, os convites, os cancelamentos, a transferência e a exclusão rodam num `@Transactional()` que começa travando a linha da organização (`SELECT ... FOR NO KEY UPDATE`). Duas mudanças na mesma organização acontecem uma depois da outra, e os papéis lidos depois da trava são os que valem quando a mudança é gravada: dois owners que se rebaixam ao mesmo tempo deixam um owner, e um `admin` rebaixado no meio de um rename não renomeia.
- Só um membro trava a organização: a query da trava junta o vínculo de quem chama. Quem não é membro recebe o 404 sem bloquear nada.
- A trava não bloqueia leituras nem a entrada de membros novos: a chave estrangeira de `organization_members` pede só `FOR KEY SHARE`, compatível com ela.

## Transferir a propriedade

`POST /organizations/:organizationId/transfer` recebe `{ userId }`: quem chama passa o seu papel de `owner` ao membro de `userId` e vira `admin`, numa operação só. Só um `owner` chama, com o email verificado.

| Situação | Resposta |
|---|---|
| Transferida | 200 com a organização, com `role: "admin"`, o papel novo de quem chamou. O membro de `userId` é `owner`. |
| `userId` de quem chama, ou que não é UUID | 400 `validation_error`, com o erro em `userId`. |
| Quem chama é `admin` ou `member` | 403 `forbidden`; os papéis não mudam. |
| `userId` não é de um membro | 404 `member_not_found`. |
| O membro de `userId` já é `owner` | 409 `already_owner`; os papéis não mudam. |

- **Transferir não é promover.** Promover a `owner`, pela [mudança de papel](#rotas), soma um `owner`; transferir troca quem chama pelo membro. Os outros `owner`s não mudam: com Ana e Bia `owner`s e Caio `admin`, Ana transfere a Caio, e os `owner`s passam a ser Bia e Caio. O `ownerCount` fica igual.
- **"Já é `owner`" não é um caso de transferir.** Para deixar a propriedade com outro `owner`, quem chama se rebaixa pela mudança de papel. Por isso o alvo `owner` é recusado.
- **A organização nunca fica sem `owner`.** As duas escritas rodam num `@Transactional()` com a [trava](#o-último-owner) (`writeTransfer`), e o membro vira `owner` antes de quem chama virar `admin`.
- **Os convites como `admin` que quem chamou enviou são apagados**, pela regra de rebaixamento de [Convidar](#convidar); os como `member` ficam.
- **O novo `owner` é avisado por email**, depois do commit; veja [Emails de aviso](#emails-de-aviso).
- A rota não tem limite de requisições próprio.

## Logo da organização

O logo da organização é a imagem que um `owner` ou `admin` envia para o avatar da organização; não é o logo do produto. A API guarda o arquivo no bucket de imagens e, na organização, só a chave dele, na coluna `logo_key`; toda resposta leva a URL completa em `logoUrl`. O envio, o tratamento da imagem e as falhas do bucket estão em [Armazenamento](armazenamento.md).

| Rota | Comportamento |
|---|---|
| `PUT /organizations/:organizationId/logo` | Recebe o arquivo no campo `image` de um corpo `multipart/form-data`, grava o logo novo e apaga o arquivo do anterior depois do commit. Responde 200 com a organização, como o `PATCH` dela. |
| `DELETE /organizations/:organizationId/logo` | Grava a organização sem logo e apaga o arquivo depois do commit. Responde 204, também quando não havia logo. |

- Quem pode é quem pode renomear: a habilidade `rename` da `OrganizationsPolicy`, `owner` e `admin`. O `member` recebe 403 `forbidden`, e quem não é membro, 404 `organization_not_found`, na ordem de [Quem pode chamar](#quem-pode-chamar). As duas rotas exigem o email verificado.
- O `PUT` confere a habilidade antes de a imagem chegar ao bucket, e de novo, com a organização travada, na transação que grava a chave: o papel pode ter mudado no meio. Uma recusa nessa segunda conferência apaga o arquivo novo.
- O `PUT` sem o campo `image` responde 400 `validation_error`; um arquivo que não é JPEG, PNG ou WebP pelos bytes, ou maior que 2 MB, responde 422 `invalid_image`, e o logo fica.
- O logo é gravado como um WebP de 256×256: a imagem cabe inteira no quadrado, centralizada, com o fundo transparente. Um logo largo não é cortado.
- O `PUT` tem o limite de 10 envios por minuto por conta, somado ao da foto da conta; o `DELETE`, só o limite global. Veja [Limite de requisições](pipeline-http.md#limite-de-requisições).
- Dois envios ao mesmo tempo para a mesma organização terminam com um logo só: `OrganizationsRepository.setLogoKey` lê a chave antiga com a linha travada, o último a gravar vale, e o arquivo do outro sai do bucket.
- Excluir a organização apaga o arquivo do logo, também quando ela sai junto com a [exclusão de uma conta](#na-exclusão-de-uma-conta).

## Excluir a organização

`DELETE /organizations/:organizationId` apaga a organização e responde 204, sem corpo. Qualquer `owner` chama, com o email verificado, mesmo quando há outros `owner`s e sem a aprovação deles.

| Situação | Resposta |
|---|---|
| Excluída | 204. Depois, a organização responde 404 `organization_not_found` a todos os que eram membros. |
| Quem chama é `admin` ou `member` | 403 `forbidden`; a organização fica. |
| Quem chama não é membro, ou a organização já foi excluída | 404 `organization_not_found`. |

- **A exclusão é definitiva:** não há lixeira nem prazo para desfazer.
- **As tarefas, os vínculos e os convites vão junto**, pela cascata das chaves estrangeiras (`ON DELETE CASCADE`); veja [Tabelas](#tabelas) e [Tarefas](tarefas.md#tabela-tasks).
- **A API não pede o nome da organização.** A confirmação por nome é do web; veja [Organizações no web](../../web/reference/organizacoes.md#excluir-a-organização).
- **Ninguém é avisado por email.**
- **O arquivo do logo sai do bucket depois do commit.** Uma falha ao apagá-lo vai para o log, com a chave, e a resposta continua 204; veja [Armazenamento](armazenamento.md#falhas-do-bucket).
- `OrganizationsService.delete` grava num `@Transactional()` com a trava (`writeOrganizationDeletion`), confere a habilidade `delete` e apaga os convites da organização (`deleteAllOf`) antes da organização. Os convites saem primeiro, enquanto a trava ainda deixa um membro entrar: um aceite em andamento, que segura o convite dele, termina antes. Se a cascata os apagasse, a exclusão já teria travado a organização contra a entrada de membros, e as duas transações ficariam em deadlock.
- Uma mudança que esperava a trava encontra a organização excluída e responde 404 `organization_not_found`. Uma remoção simultânea acontece antes da exclusão ou recebe o 404.
- Uma tarefa criada enquanto a organização é excluída responde 404 `organization_not_found`; veja [Tarefas](tarefas.md#repositório).
- A rota não tem limite de requisições próprio.

## Na exclusão de uma conta

A exclusão da conta é uma rota da feature `account` (`DELETE /users/me`; veja [Conta](conta.md#exclusão-da-conta)), e o que ela faz com as organizações é regra daqui. Dois métodos do `OrganizationsService` a servem.

`deletionPreview(user)` diz o que a exclusão faria, sem trava:

| Organização da conta | Onde aparece | O que a exclusão faz |
|---|---|---|
| A conta é a única integrante | `toDelete` | A organização é excluída, com as tarefas e os convites dela. |
| A conta é a única `owner`, e há outros membros | `blocking` | Bloqueia: a conta não é excluída enquanto houver uma. |
| Qualquer outra | Em nenhuma | A conta sai; a organização, as tarefas e os convites ficam. |

`leaveAllForDeletion(user)` tira a conta de todas as organizações, e roda na transação que exclui a conta:

1. Lê as organizações da conta e as percorre por `id`, para duas exclusões simultâneas travarem na mesma ordem e não entrarem em deadlock.
2. Trava cada uma, com a [trava](#o-último-owner) das outras mudanças, e a lê de novo: a conta pode ter saído enquanto esperava.
3. Na organização de uma integrante só, apaga os convites (`deleteAllOf`), conta os membros de novo e só então a exclui, guardando a chave do logo dela. A trava não barra a entrada de membros: um aceite em andamento termina antes de os convites saírem, e a recontagem vê quem entrou.
4. Se a conta é a única `owner` de uma organização com outros membros, lança `SoleOwnerError` (409 `sole_owner`), e a transação desfaz tudo: nenhuma organização é excluída e a conta não sai de nenhuma.
5. Nas outras, remove o vínculo da conta.

- **A prévia pode envelhecer.** Entre a prévia e a exclusão, alguém pode entrar numa organização de uma integrante só, ou outro `owner` pode sair. Por isso a exclusão confere tudo de novo, sob a trava. Uma organização de uma integrante só em que alguém entrou no meio passa a bloquear, e a resposta é o 409.
- **O 409 `sole_owner` não traz a lista.** Quem chama lê as organizações que bloqueiam pela prévia.
- **`sole_owner` não é `last_owner`.** O `last_owner` fala de uma organização: a mudança deixaria aquela sem `owner`. O `sole_owner` fala da conta, que pode bloquear em várias.
- **Sair não é ser excluída.** Quem sai de uma organização, ou é removido dela, perde os convites que enviou a ela (veja [Convidar](#convidar)); a conta excluída os deixa, com `invitedBy: null`.
- Os arquivos dos logos das organizações excluídas saem do bucket depois do commit, junto com a foto da conta; veja [Conta](conta.md#exclusão-da-conta).
- Quem tem a conta excluída não recebe os [emails de aviso](#emails-de-aviso) de organizações, e os outros membros também não; a conta recebe o email da própria exclusão, que lista as organizações excluídas junto. Veja [Conta](conta.md#o-email-da-exclusão).

## Emails de aviso

Duas mudanças avisam por email quem as sofreu. Quem envia é o `OrganizationMembershipMailer`, de `apps/api/src/organizations/organization-membership.mailer.ts`.

| Email | Quando sai | Para quem | Assunto | Template |
|---|---|---|---|---|
| Removido da organização | Um `owner` ou `admin` remove um membro (`DELETE .../members/:userId`). | Quem foi removido. | `Você foi removido da <organização>` | `organization-member-removed` |
| Propriedade transferida | Um `owner` transfere a propriedade. | O novo `owner`. | `Você agora é proprietário da <organização>` | `organization-ownership-transferred` |

- Os dois trazem o nome da organização e quem fez a mudança, pelo `personLabel`: o nome com o email entre parênteses, ou só o email quando a conta não tem nome. O convite cita quem convidou do mesmo jeito. Veja [A pessoa nos emails](usuarios.md#a-pessoa-nos-emails). O da transferência traz também o link para a organização no web, `ORGANIZATION_URL/<id>`; veja [Configuração](configuracao.md).
- Quem sai por conta própria não recebe email. Quem transferiu também não, nem os membros de uma organização excluída.
- **O email é um aviso, e não parte da mudança.** Ele sai depois do commit, nunca dentro da transação. Se o envio falha, depois das tentativas do `Mailer`, a falha vai para o log, com o `organizationId` e o `userId` e sem endereço de email, e a mudança continua valendo, com a resposta de sucesso: 204 na remoção, 200 na transferência.
- É o contrário do [convite](#convidar), que é apagado e responde 503: um convite não serve sem o email, e uma remoção ou uma transferência sem ele continua certa.
- A rota só responde depois da tentativa de envio: com um servidor SMTP lento, a remoção e a transferência demoram o que as [tentativas](email.md#envio) demoram.

## Tabelas

Declaradas em `apps/api/src/organizations/organizations.table.ts`.

### `organizations`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | Chave primária, gerada pelo banco com `uuidv7()`. |
| `name` | `text` | Obrigatório. O limite de tamanho é do schema. |
| `logo_key` | `text` | Opcional. A chave do logo no bucket (`logos/<uuid>.webp`), ou `null` sem logo; as respostas levam a URL, e não a chave. Criada pela migration `20261217204024_add_image_keys`. |
| `created_at` | `timestamptz` | Obrigatório; hora do banco na criação. |
| `updated_at` | `timestamptz` | Obrigatório; hora do banco na criação e em toda atualização feita pelo repositório. |

### `organization_members`

| Coluna | Tipo | Regra |
|---|---|---|
| `organization_id` | `uuid` | Chave estrangeira para `organizations.id`, com `ON DELETE CASCADE`. |
| `user_id` | `uuid` | Chave estrangeira para `users.id`, com `ON DELETE CASCADE`: a conta apagada sai de todas as organizações. |
| `role` | `text` | `owner`, `admin` ou `member` (`organization_members_role_check`). |
| `created_at` | `timestamptz` | Obrigatório; quando o usuário entrou. É o `joinedAt` da resposta. |

- A chave primária é o par `(organization_id, user_id)`: um usuário é membro de uma organização uma vez só. Ela também atende a leitura de um vínculo e as contagens de membros e de `owner`s.
- O índice `organization_members_organization_id_created_at_user_id_index`, em `(organization_id, created_at, user_id)`, atende a lista dos membros na ordem de entrada. Entrou com a migration `order_members_by_join`.
- O índice `organization_members_user_id_organization_id_index`, em `(user_id, organization_id)`, atende a lista das organizações de um usuário.

### `organization_invitations`

Os convites ainda não aceitos. Aceitar, cancelar ou substituir um convite apaga a linha: toda linha é um convite pendente, talvez vencido.

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | Chave primária, gerada pelo banco com `uuidv7()`. Muda quando o convite é substituído. |
| `organization_id` | `uuid` | Chave estrangeira para `organizations.id`, com `ON DELETE CASCADE`. |
| `email` | `text` | Obrigatório, em minúsculas (`organization_invitations_email_lower_check`). |
| `role` | `text` | `admin` ou `member` (`organization_invitations_role_check`). |
| `invited_by` | `uuid` | Opcional. Chave estrangeira para `users.id`, com `ON DELETE SET NULL`: quando a conta que convidou é excluída, o convite fica, sem remetente. A migration é a `20261216172111_keep_invitations_of_deleted_accounts`. |
| `token_hash` | `text` | SHA-256 do token, em hexadecimal. Único. |
| `created_at` | `timestamptz` | Obrigatório; hora do banco na criação ou na substituição. |
| `expires_at` | `timestamptz` | Obrigatório; vencimento, pelo relógio da aplicação, que também decide se ele passou. |

- `organization_invitations_organization_id_email_unique`, em `(organization_id, email)`: um convite pendente por organização e email.
- Os índices `organization_invitations_organization_id_id_index` (a lista de uma organização), `organization_invitations_invited_by_index` (o `SET NULL` da conta excluída) e `organization_invitations_expires_at_index` (o job de limpeza).
- O arquivo também exporta `ORGANIZATION_ROLES`, `OrganizationRole`, `INVITATION_ROLES`, `InvitationRole` e os tipos `Organization` e `Invitation`.

## Erros

Declarados em `apps/api/src/organizations/organizations.errors.ts`.

| Classe | Estende | `errorCode` | Status |
|---|---|---|---|
| `OrganizationNotFoundError` | `NotFoundException` | `organization_not_found` | 404 |
| `MemberNotFoundError` | `NotFoundException` | `member_not_found` | 404 |
| `LastOwnerError` | `ConflictException` | `last_owner` | 409 |
| `SoleOwnerError` | `ConflictException` | `sole_owner` | 409 |
| `AlreadyOwnerError` | `ConflictException` | `already_owner` | 409 |
| `AlreadyMemberError` | `ConflictException` | `already_member` | 409 |
| `InvitationNotFoundError` | `NotFoundException` | `invitation_not_found` | 404 |
| `InvalidInvitationTokenError` | `UnprocessableEntityException` | `invalid_invitation_token` | 422 |
| `InvitationEmailMismatchError` | `ForbiddenException` | `invitation_email_mismatch` | 403 |
| `EmailDeliveryFailedError` | `ServiceUnavailableException` | `email_delivery_failed` | 503; leva o erro do envio em `cause`, que o filtro escreve no log |

O 403 é o `AuthorizationError` do `@nestjs/authorization`, que sai do handler como `/problems/forbidden`.

O `OrganizationNotFoundError` aceita o erro de origem em `cause`: é como as [tarefas](tarefas.md#repositório) o lançam quando a organização é excluída no meio de uma escrita.

## `OrganizationsPolicy`

De `apps/api/src/organizations/organizations.policy.ts`. Cada habilidade recebe o usuário e o vínculo dele com a organização (`membership`), que o service carrega antes; não há `before()` que libere o `admin` do sistema.

| Habilidade | Argumentos | Permite |
|---|---|---|
| `rename` | `user, membership` | `owner` e `admin`. |
| `changeMemberRole` | `user, membership` | `owner`. |
| `removeMember` | `user, membership, member` | `owner`, qualquer `member`; `admin`, só um `member` com o papel `member`. |
| `invite` | `user, membership, role` | `owner`, com `role` `admin` ou `member`; `admin`, só com `member`. Os papéis vêm de `invitationRolesOf(role)`, exportada do mesmo arquivo, que o service também usa para saber que convites um membro rebaixado mantém. |
| `manageInvitations` | `user, membership` | `owner` e `admin`: listar e cancelar convites. |
| `transferOwnership` | `user, membership` | `owner`. |
| `delete` | `user, membership` | `owner`, sem a aprovação dos outros `owner`s. |

Ver a organização, listar os membros e sair dela não têm habilidade: basta ser membro. Aceitar um convite também não: o convite decide. Criar uma organização também não: basta o email verificado.

## `OrganizationsService`

O `OrganizationsModule` exporta o service, usado pelo cadastro, pelo job de limpeza, pelas tarefas e pela exclusão da conta, e importa o `UsersModule`. Todo método de rota recebe o usuário autenticado como primeiro argumento. O service também injeta o `OrganizationInvitationMailer`, o `OrganizationMembershipMailer`, o `ImageStorageService` e o namespace `organizations`.

| Método | Resultado | Erro |
|---|---|---|
| `createWithOwner(owner, name)` | `{ owner, organization }`: a conta, a organização e o vínculo `owner`, num `@Transactional()`. Cria a conta e chama `create`. Usado pelo cadastro. | `EmailAlreadyRegisteredError`. |
| `create(user, name)` | A organização nova, com `role: 'owner'` e as duas contagens em 1: a organização e o vínculo `owner` de `user`, num `@Transactional()`, sem trava. | |
| `list(user, { limit, cursor? })` | Uma página das organizações do usuário. | |
| `findOne(user, organizationId)` | A organização, com o papel do usuário e as contagens. | `OrganizationNotFoundError`. |
| `membership(userId, organizationId)` | O membro (`{ userId, email, name, photoKey, role, joinedAt }`). É o que outra feature chama antes de tocar em dados da organização, como as [tarefas](tarefas.md#quem-pode-chamar). | `OrganizationNotFoundError` quando `userId` não é membro, igual para uma organização que não existe. |
| `rename(user, organizationId, name)` | A organização renomeada. `@Transactional()`, com a trava. | `OrganizationNotFoundError`, `AuthorizationError`. |
| `listMembers(user, organizationId, { limit, q?, after? })` | Uma página dos membros que a busca acha, na ordem de entrada. `after` é o cursor já decodificado (`MemberCursor`): quem decodifica o texto de `?cursor=` é o schema da query. | `OrganizationNotFoundError`. |
| `changeMemberRole(user, organizationId, userId, role)` | O membro com o papel novo; apaga os convites que ele enviou e o papel novo não permite. `@Transactional()`, com a trava. | `OrganizationNotFoundError`, `AuthorizationError`, `MemberNotFoundError`, `LastOwnerError`. |
| `removeMember(user, organizationId, userId)` | Nada; apaga os convites que o membro enviou, num `@Transactional()` com a trava (`writeRemoval`), e envia o [aviso](#emails-de-aviso) a quem foi removido depois do commit. | Os mesmos de `changeMemberRole`. |
| `transferOwnership(user, organizationId, userId)` | A organização, com o papel novo de quem chamou, `admin`. Grava num `@Transactional()` com a trava (`writeTransfer`) e envia o aviso ao novo `owner` depois do commit. | `OrganizationNotFoundError`, `AuthorizationError`, `MemberNotFoundError`, `AlreadyOwnerError`. |
| `setLogo(user, organizationId, image)` | A organização, com o logo novo. Confere a habilidade, trata a imagem, grava o arquivo e grava a chave num `@Transactional()` com a trava (`writeLogoKey`), conferindo a habilidade de novo; depois apaga o arquivo do logo anterior. | `OrganizationNotFoundError`, `AuthorizationError`, `InvalidImageError`, `StorageUnavailableError`. |
| `removeLogo(user, organizationId)` | A organização, sem logo. Grava a chave `null` do mesmo jeito e apaga o arquivo do logo anterior, se havia. | `OrganizationNotFoundError`, `AuthorizationError`. |
| `delete(user, organizationId)` | Nada; apaga os convites e a organização, com o que a cascata leva, num `@Transactional()` com a trava (`writeOrganizationDeletion`), e o arquivo do logo depois do commit. | `OrganizationNotFoundError`, `AuthorizationError`. |
| `leave(user, organizationId)` | Nada; apaga os convites que o usuário enviou. `@Transactional()`, com a trava. | `OrganizationNotFoundError`, `LastOwnerError`. |
| `invite(user, organizationId, email, role)` | O convite, com quem convidou (`inviter`). Grava num `@Transactional()`, com a trava, e envia o email depois do commit. | `OrganizationNotFoundError`, `AuthorizationError`, `AlreadyMemberError`, `EmailDeliveryFailedError`. |
| `listInvitations(user, organizationId, page)` | Uma página dos convites pendentes, cada um com quem convidou. | `OrganizationNotFoundError`, `AuthorizationError`. |
| `cancelInvitation(user, organizationId, invitationId)` | Nada. `@Transactional()`, com a trava. | `OrganizationNotFoundError`, `AuthorizationError`, `InvitationNotFoundError`. |
| `acceptInvitation(user, token)` | A organização, com o papel do usuário. `@Transactional()`. | `InvalidInvitationTokenError`, `InvitationEmailMismatchError`. |
| `deleteExpiredInvitations(now)` | Nada. Chamado pelo job de limpeza. | |
| `deletionPreview(user)` | `{ blocking, toDelete }`, cada uma com o `id` e o nome das organizações. Uma leitura, sem trava. Veja [Na exclusão de uma conta](#na-exclusão-de-uma-conta). | |
| `leaveAllForDeletion(user)` | As organizações excluídas, cada uma com o nome e a chave do logo (`DeletedOrganization`): quem chama apaga os arquivos com `ImageStorageService.discard` depois do commit. `@Transactional()`, com a trava de cada organização; chamado na transação que exclui a conta. | `SoleOwnerError`. |

## Repositório

O `OrganizationsRepository`, de `apps/api/src/organizations/organizations.repository.ts`, consulta por `txHost.tx`. Um usuário só alcança uma organização pelo vínculo: toda leitura para um usuário junta `organization_members`.

| Método | Comportamento |
|---|---|
| `create(name)` | `INSERT` da organização. |
| `addMember(organizationId, userId, role)` | `INSERT` do vínculo. |
| `findForMember(organizationId, userId)` | A organização com o papel do usuário e as contagens de membros e de `owner`s, ou `undefined` quando ele não é membro. |
| `findPageForMember(userId, page)` | As organizações do usuário, por `organization_id`, com o papel e as contagens. |
| `findAllForMember(userId)` | Todas as organizações do usuário, por `organization_id`, com o papel e as contagens, sem página. É o que a exclusão da conta lê. |
| `rename(organizationId, name)` | `UPDATE`, sem devolver a linha: o service relê a organização com `findForMember`, sob a trava. |
| `lock(organizationId, userId)` | `SELECT ... FOR NO KEY UPDATE OF organizations`, juntando o vínculo de `userId`: trava a organização só quando ele é membro, e devolve o nome dela (`undefined` para quem não é membro). Chamado dentro de `@Transactional()`, antes de ler os membros numa query própria. |
| `addMemberUnlessMember(organizationId, userId, role)` | `INSERT ... ON CONFLICT DO NOTHING` do vínculo: um membro mantém o papel. |
| `hasMemberWithEmail(organizationId, email)` | Se algum membro tem a conta com o email (em minúsculas). |
| `findMember(organizationId, userId)` | O membro, com o email e o nome da conta, ou `undefined`. |
| `findMemberPage(organizationId, { limit, q?, after? })` | Os membros cujo email contém `q`, por `(created_at, user_id)`, depois do cursor, com o email e o nome da conta e uma linha a mais que o `limit`. O `nextCursor` é o `encodeMemberCursor` da última linha da página. |
| `countOwners(organizationId)` | Quantos `owner`s a organização tem. |
| `setRole(organizationId, userId, role)` | `UPDATE ... RETURNING` do papel. Devolve `true` quando mudou uma linha. |
| `removeMember(organizationId, userId)` | `DELETE ... RETURNING` do vínculo. Devolve `true` quando apagou uma linha. |
| `setLogoKey(organizationId, logoKey)` | `SELECT ... FOR NO KEY UPDATE` da chave atual e `UPDATE ... RETURNING`. Devolve `{ previousKey, organization }`, ou `undefined` quando a organização não existe. A linha fica travada até o fim da transação: de duas escritas, a segunda lê a chave que a primeira gravou. A trava é a mesma de `lock`, que não impede a entrada de membros. |
| `delete(organizationId)` | `DELETE ... RETURNING` da organização: os vínculos, as tarefas e os convites vão pela cascata. Devolve `{ logoKey }` da linha apagada, ou `undefined` quando nenhuma foi apagada. |

O `OrganizationInvitationsRepository`, de `apps/api/src/organizations/organization-invitations.repository.ts`, tem as queries dos convites. Um convite está pendente até o instante em que vence.

| Método | Comportamento |
|---|---|
| `save(invitation)` | `INSERT ... ON CONFLICT (organization_id, email) DO UPDATE`: grava o convite no lugar do pendente para o email, com id e token novos. |
| `findPendingPage(organizationId, now, page)` | Os convites pendentes da organização, por `id`, cada um com `inviter`, o `id`, o email, o nome e a chave da foto de quem convidou, por um `LEFT JOIN` em `users`: `inviter` é `null` no convite de uma conta excluída. |
| `delete(organizationId, id)` | `DELETE ... RETURNING`. Devolve `true` quando apagou uma linha. |
| `consume(tokenHash, email, now)` | `DELETE ... RETURNING` do convite pendente do token, se for para `email`. |
| `isPending(tokenHash, now)` | Se o token é de um convite pendente. |
| `deleteSentBy(organizationId, invitedBy, roles)` | Apaga os convites que `invitedBy` enviou à organização com um dos `roles`. |
| `deleteAllOf(organizationId)` | Apaga todos os convites da organização, antes da [exclusão](#excluir-a-organização) dela. |
| `deleteExpired(now)` | Apaga os convites vencidos. |

## Testes

| Arquivo | Camada | O que cobre |
|---|---|---|
| `apps/api/src/organizations/organizations.policy.spec.ts` | Unitário | Cada habilidade, com os papéis que permite e os que nega, inclusive `invite`, `manageInvitations`, `transferOwnership` e `delete`. |
| `apps/api/src/organizations/member-cursor.spec.ts` | Unitário | O cursor dos membros: a ida e a volta, com os microssegundos, o texto que cabe numa URL e o que nenhuma página devolveu, como um UUID. |
| `apps/api/src/organizations/organizations.repository.int-spec.ts` | Integração | As duas listas paginadas, com o papel e com o email; as contagens de membros e de `owner`s, só da própria organização; a caminhada dos membros pela entrada, e não pelo cadastro da conta, com entradas no mesmo instante; e a busca, sem diferença de caixa e com `%` valendo por si. |
| `apps/api/src/organizations/organization-invitations.repository.int-spec.ts` | Integração | O que o preview lê: o email, o papel e o vencimento do convite, com o nome da organização; nada para outro token nem depois do vencimento. Na lista, quem enviou cada convite, com o email. |
| `apps/api/src/organizations/organizations.service.int-spec.ts` | Integração | O cadastro tudo ou nada (a falha de cada escrita, o email já usado), a criação tudo ou nada (a organização com o `owner`, e nenhuma organização quando o vínculo falha) e o último owner sob concorrência: dois owners que se rebaixam, se removem ou saem ao mesmo tempo. Na remoção mútua, o segundo, quando pega a trava, já não é membro e recebe `OrganizationNotFoundError`. Nos convites: dois convites simultâneos do mesmo email deixam um, e dois aceites simultâneos do mesmo token criam um único vínculo. Na transferência e na exclusão, sob a trava: de dois `owner`s que transferem ao mesmo membro ao mesmo tempo, uma transferência vale e a outra o encontra já `owner`; o alvo que sai ao mesmo tempo nunca deixa um `owner` que não é membro, nem a organização sem `owner`; a exclusão durante um aceite de convite termina sem deadlock, e uma remoção simultânea à exclusão acontece antes ou encontra a organização excluída. |
| `apps/api/test/organizations.e2e-spec.ts` | E2E | De cada rota, o caso permitido e o negado de cada regra, o 404 igual para quem não é membro e para o ID que não existe, o `admin` do sistema, o 403 `email_unverified` e o 409 `last_owner`. Na criação: o 201 com o nome sem os espaços das pontas e quem chama como `owner`, a criação por quem saiu da única organização, o 400 do nome vazio e do longo, o 403 `email_unverified` e o 401, sem gravar nada nas recusas. As respostas passam nos schemas do mapper, e o documento OpenAPI traz o schema e o exemplo das respostas de sucesso. Nos convites: quem convida com cada papel, o `owner` recusado, o email do convite (assunto, papel, link), o 409 `already_member`, a substituição, o 503 com o convite apagado, a lista paginada sem os vencidos, o cancelamento, o preview (a resposta, o 422 do token desconhecido, vencido, cancelado, substituído e usado, e o convite que continua pendente), cada linha da tabela do aceite e os convites de quem é removido, sai ou é rebaixado. Nas listas: a busca de membros, a caminhada pela entrada, o 400 da busca longa e do cursor que nenhuma página devolveu, as contagens em toda resposta de uma organização e `invitedBy` com o email. Na transferência e na exclusão: cada linha das tabelas das duas, o 401, o 403 `email_unverified`, os convites como `admin` apagados, e as tarefas, os vínculos e os convites que somem do banco. Nos emails de aviso: o do novo `owner`, com o link, o de quem é removido, nenhum para quem sai, e a mudança que vale quando o envio falha. |
| `apps/api/test/organizations-logo.e2e-spec.ts` | E2E | As duas rotas do logo contra o RustFS do container: o envio como `admin`, com o `logoUrl` sob `S3_PUBLIC_URL`; o logo largo inteiro no quadrado, com o fundo transparente; o `member` recusado e quem não é membro com 404, sem nada chegar ao bucket; a remoção, também sem logo; a troca, que apaga o arquivo anterior; o mesmo `logoUrl` na lista e no detalhe; a exclusão da organização, que apaga o arquivo; o 422 `invalid_image`; e o 429 no 11º envio de uma conta num minuto, somando a foto e o logo. |
| `apps/api/test/auth.e2e-spec.ts` | E2E | O cadastro cria a organização, com o nome enviado ou "Minha organização", e recusa o `organizationName` vazio ou longo. |
| `apps/api/test/account-deletion.e2e-spec.ts` | E2E | A exclusão da conta pelas rotas de `account`: o que ela faz com as organizações, os convites que ficam e o 409 `sole_owner`. Veja [Conta](conta.md#testes). |
| `apps/api/test/http-pipeline.e2e-spec.ts` | E2E | O limite da criação: os headers de 10 em 600 segundos e o 429 na 11ª criação de uma conta. |

O `organizations.service.int-spec.ts` também cobre o `leaveAllForDeletion`: a entrada de um membro numa organização de uma integrante só no meio da exclusão, com o aceite segurado e em corrida; o bloqueio, que não grava nada; e dois `owner`s que excluem a conta ao mesmo tempo.

O teste de concorrência atrasa `countOwners` para que as duas mudanças contem os owners antes de qualquer uma gravar; sem a trava, ele falha.

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/src/organizations/organizations.module.ts` | `OrganizationsModule`: registra o controller, o service, a policy e o repositório; exporta o service. |
| `apps/api/src/organizations/organizations.controller.ts` | As dezesseis rotas que exigem a sessão. |
| `apps/api/src/organizations/invitation-preview.controller.ts` | O preview do convite, a única rota pública, à parte: o `@ApiCookieAuth()` do outro controller vale para todas as rotas dele. |
| `apps/api/src/organizations/organizations.schemas.ts` | Schemas Zod dos IDs da rota, do nome (`organizationNameSchema`, da criação e do rename), do papel, da query da lista de membros (`listMembersQuerySchema`), da transferência, do convite e do aceite. |
| `apps/api/src/organizations/member-cursor.ts` | O cursor da lista de membros: `MemberCursor`, `encodeMemberCursor` e `decodeMemberCursor`. |
| `apps/api/src/organizations/organizations.mapper.ts` | Os schemas das respostas, com exemplo, e `toOrganizationResponse`, `toMemberResponse` e `toInvitationResponse`. |
| `apps/api/src/organizations/organizations.service.ts` | `OrganizationsService`. |
| `apps/api/src/organizations/organizations.policy.ts` | `OrganizationsPolicy`. |
| `apps/api/src/organizations/organizations.repository.ts` | `OrganizationsRepository`. |
| `apps/api/src/organizations/organization-invitations.repository.ts` | `OrganizationInvitationsRepository`. |
| `apps/api/src/organizations/organization-invitation.mailer.ts` | `OrganizationInvitationMailer`: monta o link e envia o template `organization-invitation`. |
| `apps/api/src/organizations/organization-membership.mailer.ts` | `OrganizationMembershipMailer`: envia os [emails de aviso](#emails-de-aviso), `organization-member-removed` e `organization-ownership-transferred`. |
| `apps/api/src/organizations/organizations.table.ts` | Tabelas `organizations`, `organization_members` e `organization_invitations`. |
| `apps/api/src/config/organizations.config.ts` | Namespace `organizations`: `invitationUrl`, `organizationUrl` e `invitationTtlDays`. |
| `apps/api/src/organizations/organizations.errors.ts` | Erros de domínio. |
