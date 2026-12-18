# Conta

Referência da feature `account`: as rotas com que a conta logada cuida da própria segurança, todas sob `/users/me`. Ela troca a senha, vê e encerra as sessões e exclui a conta. O nome e a foto da conta e `GET /users/me` são da feature `users`; veja [Usuários](usuarios.md). O login, o cadastro e a redefinição de senha por link estão em [Autenticação](autenticacao.md).

A feature não tem tabela nem repositório: usa os arquivos públicos de `auth`, `users` e `organizations`, o `ImageStorageService` de `storage` e os services do `@nestjs/authentication`. Nenhuma feature a importa.

## Rotas

Ficam sob `/api/v1` e exigem a sessão. Qualquer conta logada as chama, com o email verificado ou não (`@Can.Anyone()`): são da própria conta.

| Rota | Body | Resposta | Erros |
|---|---|---|---|
| `POST /users/me/password` | `{ currentPassword, newPassword }` | 204, sem corpo, com o cookie novo da sessão em `Set-Cookie` | 400 `validation_error`, 401, 422 `invalid_password`, 429 `too_many_requests` |
| `GET /users/me/sessions` | | 200 com `{ items }`, as sessões ativas da conta | 401 |
| `DELETE /users/me/sessions/:sessionId` | | 204, sem corpo | 400 `validation_error` ou `current_session`, 401, 404 `session_not_found` |
| `DELETE /users/me/sessions` | | 204, sem corpo | 401 |
| `GET /users/me/deletion` | | 200 com `{ blockingOrganizations, organizationsToDelete }` | 401 |
| `DELETE /users/me` | `{ password }` | 204, sem corpo, com o `Set-Cookie` que apaga o cookie | 400 `validation_error`, 401, 409 `sole_owner`, 422 `invalid_password`, 429 `too_many_requests` |

- Cada controller declara o seu caminho ao lado das rotas de `users` (`GET` e `PATCH /users/me`): os métodos e os caminhos são outros, e não colidem.
- As rotas de escrita passam pela [proteção contra CSRF](pipeline-http.md#proteção-contra-csrf), como as outras.
- As respostas de sucesso estão declaradas no [OpenAPI](pipeline-http.md#o-que-entra-no-documento): os componentes `SessionResponse`, `SessionListResponse` e `AccountDeletionPreviewResponse`, de `account.mapper.ts`, e `@ApiNoContentResponse` nas rotas sem corpo.

## Trocar a senha

`POST /users/me/password` troca a senha da conta logada.

```http
POST /api/v1/users/me/password
Cookie: __Host-sid=ZDAJLsyVBFLs9NJBYeKgqcyue0x1bC64z1gvvKVKvFo
Content-Type: application/json

{ "currentPassword": "correct horse battery", "newPassword": "a new and longer one" }
```

| Situação | Resposta |
|---|---|
| Trocada | 204. O `Set-Cookie` traz um token novo para a sessão da requisição, que continua; as outras sessões da conta terminam, e a conta recebe o email "Sua senha foi alterada". |
| `currentPassword` não é a senha da conta | 422 `invalid_password`. Nada muda: a senha, as sessões e o cookie ficam, e nenhum email sai. |
| `newPassword` com menos de 12 ou mais de 128 caracteres, ou um dos campos ausente | 400 `validation_error`. |
| Sem sessão | 401. |
| 11ª chamada da conta em 1 minuto | 429 `too_many_requests`, com `Retry-After`. |

- `newPassword` segue as regras do [cadastro](autenticacao.md#cadastro). `currentPassword` não tem regra, só o teto de 1024 caracteres, como no login: uma senha gravada sob regras antigas ainda prova a conta.
- A senha nova pode ser igual à atual.
- O cliente guarda o cookie novo: o antigo deixa de valer na requisição seguinte.
- A regra, a ordem dos passos e o que acontece quando duas trocas chegam juntas estão em [Troca de senha](autenticacao.md#troca-de-senha): a rota só chama `AuthService.changePassword`.

## Sessões

A conta vê onde está logada e encerra o que não reconhece.

Uma sessão, em `GET /users/me/sessions`:

```json
{
  "id": "n4bQgYhMfWWaL-qgxVrQFaO_TxsrC4Is0V1sFbDwCgg",
  "current": true,
  "browser": "Chrome",
  "os": "Windows",
  "createdAt": "2026-12-16T12:00:00.000Z",
  "lastActiveAt": "2026-12-16T12:30:00.000Z"
}
```

- `id` é o ID da sessão: o SHA-256 do token do cookie, em base64url, com 43 caracteres, como o `@nestjs/authentication` o grava em [`sessions.id`](autenticacao.md#tabela-sessions). Não é o token: quem tem o `id` não usa a sessão.
- `current` é `true` na sessão da requisição, a do cookie.
- `browser` e `os` são lidos do user agent que a sessão guarda; veja [Navegador e sistema](#navegador-e-sistema).
- `createdAt` é o login. `lastActiveAt` é a última atividade gravada, que a API atualiza no máximo uma vez por minuto; veja [Sessão](autenticacao.md#sessão).
- **A lista traz só as sessões que ainda valem**, pelo `SessionService.list` do pacote: a da requisição primeiro, depois as outras, da atividade mais recente para a mais antiga. Não tem página.
- **O user agent e o IP guardados nunca saem.** O mapper lista os campos um a um, e o `metadata` da sessão fica de fora.

Encerrar:

| Rota | Situação | Resposta |
|---|---|---|
| `DELETE /users/me/sessions/:sessionId` | Encerrada | 204. O cookie daquela sessão recebe 401 da requisição seguinte em diante. |
| | A sessão da própria requisição | 400 `current_session`. Encerrá-la é sair: o [logout](autenticacao.md#logout) faz isso e apaga o cookie. |
| | Sessão de outra conta, que já terminou ou que nunca existiu | 404 `session_not_found`. A resposta é a mesma nos três casos, e não diz qual. |
| | `sessionId` que não tem a forma de um ID de sessão | 400 `validation_error`. |
| `DELETE /users/me/sessions` | Sempre, com sessão | 204. Todas as sessões da conta terminam, menos a da requisição. Sem outra sessão, não faz nada. |

- Quem confere a conta dona da sessão é o `SessionService.revoke(sessionId, { userId })` do pacote; encerrar as outras é o `revokeAll(userId, { except })`. A feature não consulta a tabela `sessions`.
- O `sessionId` é validado por `sessionIdSchema`, de `account.schemas.ts`: 43 caracteres de base64url.
- As três rotas só têm o limite de requisições padrão.

### Navegador e sistema

`readUserAgent`, de `apps/api/src/account/user-agent.ts`, lê do user agent o nome do navegador e o do sistema, sem biblioteca: duas listas de expressões regulares, em que a primeira que casa vence.

| Campo | Valores |
|---|---|
| `browser` | `Edge`, `Opera`, `Firefox`, `Chrome` ou `Safari`. |
| `os` | `iPhone`, `iPad`, `Android`, `Windows`, `ChromeOS`, `macOS` ou `Linux`. |

- **A ordem importa.** O Edge e o Opera também dizem `Chrome/`, e o Chrome também diz `Safari/`; o Android também diz `Linux`, e o iPhone e o iPad, `Mac OS X`.
- O que a função não reconhece vem `null`, cada campo por si. Uma sessão sem user agent guardado, como as abertas antes de a API guardá-lo, vem com os dois `null`.
- Os nomes são lidos a cada resposta, e não gravados: uma regra nova vale para as sessões que já existem.
- **O user agent é o que o cliente declara.** Os nomes servem para a pessoa reconhecer as próprias sessões, e não provam nada. O que a sessão guarda está em [O que a sessão guarda](autenticacao.md#o-que-a-sessão-guarda).

## Exclusão da conta

A conta se exclui em dois passos: lê a prévia, para saber o que a exclusão faz, e confirma com a senha.

### A prévia

`GET /users/me/deletion` diz o que a exclusão faria com as organizações da conta, sem mudar nada:

```json
{
  "blockingOrganizations": [
    { "id": "0198c0de-0000-7000-8000-000000000010", "name": "Acme" }
  ],
  "organizationsToDelete": [
    { "id": "0198c0de-0000-7000-8000-000000000020", "name": "Solo" }
  ]
}
```

- `blockingOrganizations`: as organizações em que a conta é a única `owner` e há outros membros. Enquanto houver uma, a conta não é excluída: ela transfere a propriedade ou exclui cada uma antes.
- `organizationsToDelete`: as organizações em que a conta é a única integrante. São excluídas junto, com as tarefas.
- As organizações de que a conta só sai não aparecem. Uma conta sem organização recebe as duas listas vazias.
- **A prévia pode envelhecer.** Ela é uma leitura sem trava; a exclusão confere tudo de novo. A regra é de `organizations`; veja [Na exclusão de uma conta](organizacoes.md#na-exclusão-de-uma-conta).

### Excluir

`DELETE /users/me` recebe `{ password }` e apaga a conta de vez.

| Situação | Resposta |
|---|---|
| Excluída | 204, com o `Set-Cookie` que apaga o cookie da sessão, como no logout. Todas as sessões da conta terminam. |
| `password` não é a senha da conta | 422 `invalid_password`. Nada muda, e a sessão continua. |
| A conta é a única `owner` de uma organização com outros membros | 409 `sole_owner`, sem a lista das organizações. Nada muda. |
| `password` ausente | 400 `validation_error`. |
| Sem sessão | 401. |
| 11ª chamada da conta em 1 minuto | 429 `too_many_requests`, com `Retry-After`. |

O que a exclusão faz:

| Efeito | Detalhe |
|---|---|
| Exclui as organizações de uma integrante só | Com as tarefas e os convites delas, e o arquivo do logo de cada uma. |
| Tira a conta das outras organizações | A organização, as tarefas e os convites ficam. |
| Deixa as tarefas sem a pessoa | `author` fica `null` nas que a conta criou, e `assignee`, nas que ela fazia; veja [Tarefas](tarefas.md#quando-um-membro-sai). |
| Deixa os convites que a conta enviou | Com `invitedBy: null`; os links continuam valendo. Veja [Convidar](organizacoes.md#convidar). |
| Apaga a conta | O email fica livre para um cadastro novo. |
| Termina as sessões | Todas, de todos os navegadores. |
| Avisa por email | "Sua conta foi excluída", para o endereço que a conta tinha; veja [O email da exclusão](#o-email-da-exclusão). |
| Apaga os arquivos | A foto da conta e o logo de cada organização excluída junto saem do bucket; veja [Os arquivos da exclusão](#os-arquivos-da-exclusão). |

- **A senha é conferida antes de a transação abrir**, por `AuthService.confirmPassword`: o hash é lento, e a transação segura uma conexão enquanto está aberta.
- **Tudo ou nada.** A saída das organizações (`OrganizationsService.leaveAllForDeletion`), o `DELETE` da conta (`UsersService.delete`) e o fim das sessões (`SignInService.signOutEverywhere`) rodam num único `@Transactional()`, o `writeDeletion` do `AccountService`. O `DrizzleSessionStore` grava pela transação: as sessões terminam com a conta, ou ficam com ela.
- **A ordem é a do `UsersService.delete`:** as organizações primeiro. As chaves estrangeiras apagariam os vínculos da conta de qualquer jeito, mas sem conferir se ela é a única `owner` de alguma organização.
- **Duas exclusões simultâneas da mesma conta** apagam uma vez: a segunda não acha a conta, desfaz a transação e responde 401 `missing_credentials`, sem segundo email.
- **A exclusão é definitiva:** não há lixeira nem prazo para desfazer, e a API não guarda cópia da conta.
- A conta com o email não verificado também se exclui.
- O administrador do sistema se exclui como qualquer conta. Outro é criado promovendo uma conta que existe; veja [Usuários](usuarios.md#comando-userspromote).

### Os arquivos da exclusão

A transação da exclusão devolve as chaves que as linhas apagadas tinham: a da foto, lida da linha da conta excluída, e não da conta da sessão, que pode ser mais velha que uma foto enviada no meio, e a do logo de cada organização excluída junto (`DeletedOrganization`). Depois do commit e da tentativa de envio do email, o `AccountService` as entrega a `ImageStorageService.discard`, que apaga os arquivos ao mesmo tempo.

- **Os arquivos saem depois do email.** Um bucket que não responde atrasaria o aviso; ele só atrasa a resposta.
- **A falha ao apagar não muda nada.** O arquivo que o bucket não apaga vai para o log, com a chave, os outros saem, a conta continua excluída e a resposta é o 204. Veja [Armazenamento](armazenamento.md#falhas-do-bucket).

### O email da exclusão

O `AccountDeletedMailer`, de `apps/api/src/account/account-deleted.mailer.ts`, envia o template `account-deleted`, com o assunto `Sua conta foi excluída`, para o endereço que a conta tinha.

- Traz a data e a hora da exclusão, em UTC (`13/12/2026 15:42 (UTC)`), e, quando houve, os nomes das organizações excluídas junto.
- Não tem link. Diz que o email pode ser usado para uma conta nova e o que fazer se não foi a pessoa quem excluiu.
- **Sai depois do commit, nunca dentro da transação.** É um [email de aviso](organizacoes.md#emails-de-aviso): se o envio falha, depois das tentativas do `Mailer`, a falha vai para o log (`Could not mail that the account was deleted`, com o `userId` e sem o endereço), a conta continua excluída e a resposta é o 204.
- A rota só responde depois da tentativa de envio.
- Só a conta excluída recebe email: os outros membros das organizações de que ela saiu não são avisados.

## Erros

| Classe | Arquivo | Estende | `errorCode` | Status |
|---|---|---|---|---|
| `CurrentSessionError` | `apps/api/src/account/account.errors.ts` | `BadRequestException` | `current_session` | 400 |
| `SessionNotFoundError` | `apps/api/src/account/account.errors.ts` | `NotFoundException` | `session_not_found` | 404 |
| `InvalidPasswordError` | `apps/api/src/auth/auth.errors.ts` | `UnprocessableEntityException` | `invalid_password` | 422 |
| `SoleOwnerError` | `apps/api/src/organizations/organizations.errors.ts` | `ConflictException` | `sole_owner` | 409 |

O `InvalidPasswordError` mora em `auth`, que confere a senha, e o `SoleOwnerError`, em `organizations`, que decide o bloqueio: a feature `account` só os deixa passar.

## Limite de requisições

| Rota | Limite | Contado por |
|---|---|---|
| `POST /users/me/password` | 10 por minuto | usuário |
| `DELETE /users/me` | 10 por minuto | usuário |

Cada chamada custa um hash de senha e é uma tentativa de adivinhar a senha da conta. O limite conta pela conta, de qualquer endereço. As outras rotas da feature têm só o limite padrão. Veja [Limites](pipeline-http.md#limites).

## Testes

| Arquivo | Camada | O que cobre |
|---|---|---|
| `apps/api/src/account/user-agent.spec.ts` | Unitário | Cada navegador e cada sistema, a ordem das regras e o que não é reconhecido. |
| `apps/api/src/account/account-sessions.service.spec.ts` | Unitário | A ordem da lista, com a sessão da requisição primeiro, e os dois erros de encerrar. |
| `apps/api/src/account/account.service.spec.ts` | Unitário | A exclusão: o que ela chama, o email com os nomes das organizações e os arquivos da foto da linha excluída e dos logos; a senha errada e o bloqueio, que não gravam nem enviam nada; a falha do email no log, com o `userId` e sem o endereço. |
| `apps/api/src/auth/session-metadata.spec.ts` | Unitário | O user agent cortado em 512 caracteres e o que a requisição não traz. |
| `apps/api/src/auth/auth.service.spec.ts` | Unitário | A troca de senha: a ordem dos passos, a senha errada, a conta sem credenciais, o hash trocado por outra requisição e a sessão que terminou no meio; e o `confirmPassword`. |
| `apps/api/src/users/users.repository.int-spec.ts` | Integração | `replacePasswordHash`, com duas trocas em corrida, e `delete`. |
| `apps/api/src/organizations/organizations.service.int-spec.ts` | Integração | `leaveAllForDeletion`, com as corridas; veja [Organizações](organizacoes.md#testes). |
| `apps/api/test/account-password.e2e-spec.ts` | E2E | A troca: o cookie novo, as outras sessões encerradas, o email, o 422 que não muda nada, o 400, o 401 e o 429 na 11ª chamada, de endereços diferentes. |
| `apps/api/test/account-sessions.e2e-spec.ts` | E2E | A lista, com o navegador e o sistema; encerrar uma sessão e as outras; o 400 `current_session`, o 404 e o 400 do ID malformado; a sessão sem user agent guardado. |
| `apps/api/test/account-deletion.e2e-spec.ts` | E2E | A prévia; a exclusão, com o que fica e o que vai, inclusive os arquivos da foto e do logo da organização excluída junto, no RustFS do container; o 409 `sole_owner` e o 422, que não mudam nada; o email, com e sem organizações, e a falha do envio; as sessões encerradas; o email livre para um cadastro novo; o 429. |

Os e2e de limite sobem a aplicação com o `ThrottlerGuard` de verdade, que os outros testes desligam.

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/src/account/account.module.ts` | `AccountModule`: importa o `AuthModule`, o `OrganizationsModule`, o `UsersModule` e o `AppStorageModule`, e registra os três controllers, os dois services e o mailer. |
| `apps/api/src/account/account-password.controller.ts` | `POST /users/me/password`. |
| `apps/api/src/account/account-sessions.controller.ts` | As três rotas de `/users/me/sessions`. |
| `apps/api/src/account/account-deletion.controller.ts` | `GET /users/me/deletion` e `DELETE /users/me`. |
| `apps/api/src/account/account-sessions.service.ts` | `AccountSessionsService`: a lista ordenada e os encerramentos, pelo `SessionService` do pacote. |
| `apps/api/src/account/account.service.ts` | `AccountService`: a prévia e a exclusão da conta, com os arquivos dela. |
| `apps/api/src/account/account-deleted.mailer.ts` | `AccountDeletedMailer`: o email da exclusão. |
| `apps/api/src/account/account.schemas.ts` | `changePasswordSchema`, `deleteAccountSchema` e `sessionIdSchema`. |
| `apps/api/src/account/account.mapper.ts` | Os schemas das respostas, com exemplo, `toSessionResponse` e `toAccountDeletionPreviewResponse`. |
| `apps/api/src/account/account.errors.ts` | `CurrentSessionError` e `SessionNotFoundError`. |
| `apps/api/src/account/user-agent.ts` | `readUserAgent`. |
| `apps/api/src/auth/auth.service.ts` | `changePassword` e `confirmPassword`; veja [Troca de senha](autenticacao.md#troca-de-senha). |
| `apps/api/src/auth/session-metadata.ts` | O user agent e o IP que a sessão nova guarda. |
| `apps/api/src/organizations/organizations.service.ts` | `deletionPreview` e `leaveAllForDeletion`. |
| `apps/api/src/mail/templates/account-deleted.html` | O corpo do email da exclusão. |
