# Plano de 04-api-logo

## Desenho

**Fontes a carregar antes do código** (`.mass-spec/context.md`, Convenções, `apps/api`): as skills `nestjs`, `nestjs-feature`, `nestjs-data` (transações e travas), `nestjs-auth` (policy) e `nestjs-testing`, e a `drizzle`.

**O que já existe e esta task só usa** (`02-api-foto` e `03-api-falhas`, integradas): o `ImageStorageService` (`replace`, `remove`, `url`), com o 503, a remoção que só vai ao log e o arquivo novo apagado quando a gravação falha; `@ImageUpload()`, que já declara o corpo e o 503, e `@UploadedImage()`; o limite `IMAGE_UPLOAD_RATE_LIMIT`, com a chave que não inclui a rota; a regra `logo` do tratamento (`processImage(buffer, 'logo')`); a coluna `logo_key` e o `logoUrl` em toda organização, hoje sempre `null`. As rotas da foto em `users.controller.ts` e `users.service.ts` são o molde.

**Feature `organizations`**

- `organizations.repository.ts`: `setLogoKey(organizationId, key)`, como o `setPhotoKey` de `users`: lê a chave antiga com a linha travada, grava a nova e devolve a antiga com a organização.
- `organizations.service.ts`: `setLogo(user, organizationId, image)` e `removeLogo(user, organizationId)`.
  - **Quem pode é decidido antes de o arquivo ir ao bucket:** a participação e a policy são conferidas primeiro, com a mesma ação da policy que o `rename` usa, de modo que o `member` (403) e quem não é membro (404) não gravam nada (CA-21, CA-22).
  - Depois, `images.replace('logo', image, saveKey)` ou `images.remove(saveKey)`, com um `saveKey` que roda numa transação própria: trava a organização como o `rename` faz (`lockedOrganization`), confere a policy de novo, porque o papel pode ter mudado enquanto o arquivo subia, e chama `setLogoKey`. Uma recusa aqui faz o fluxo apagar o arquivo novo.
  - Devolvem a organização no formato do `rename`.
- `organizations.controller.ts`: `@Put(':organizationId/logo')` com `@Authenticate({ verifiedEmail: true })`, `@Throttle(IMAGE_UPLOAD_RATE_LIMIT)`, `@ImageUpload()` e a resposta do `PATCH`; `@Delete(':organizationId/logo')` com `@HttpCode(204)` e o email verificado. Os problemas de cada rota (403, 404, 422, 429) declarados como nas rotas vizinhas.

**As exclusões apagam os arquivos**

- `image-storage.service.ts` ganha um método público para descartar arquivos de chaves já sem dono, por exemplo `discard(keys)`: apaga cada um pelo `deleteFile` que só vai ao log, ignora `null` e nunca rejeita. É a única mudança na feature `storage`.
- **Excluir a organização** (`OrganizationsService.delete`, CA-27): a exclusão passa a devolver a chave do logo lida dentro da transação, e o arquivo sai depois do commit. Como o método público hoje é o próprio `@Transactional()`, a escrita vai para um método privado transacional, e o público chama `discard` depois dele, como `removeMember` faz com o email de aviso. A ordem das travas e a dos convites não mudam (`task.md`, Limites da task).
- **Excluir a conta** (`AccountService.delete`, CA-26): `leaveAllForDeletion` passa a devolver, de cada organização excluída junto, o nome e a chave do logo; `UsersService.delete` (ou o repositório dela) passa a devolver a chave da foto da linha apagada, lida na própria exclusão, e não a do `UserAccount` da sessão, que pode estar velha. `writeDeletion` devolve os nomes e as chaves, e `delete` chama `discard` depois do commit, independente do email de aviso: a falha de um não impede o outro. `account.module.ts` importa o `AppStorageModule`.

**Contrato**

- `pnpm generate` regrava `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts` com as duas rotas. No web, só o arquivo gerado muda: a API falsa e as telas do logo são da `07-web-logo`.

**Fica para a `integrate`:** `docs/api/reference/organizacoes.md` (o logo, as exclusões), `conta.md` e `pipeline-http.md` (o limite somado).

## Passos

1. **Aceitação, um teste por cenário, com o ID no nome**, contra o RustFS do global setup, com os helpers de imagem de `apps/api/test/storage/images.ts`:
   - Em `apps/api/test/organizations-logo.e2e-spec.ts` (novo):
     - `CA-19`: Caio, `admin` da Acme, envia um PNG quadrado → 200 com a organização no formato do `PATCH`, e o `logoUrl` começa com o `S3_PUBLIC_URL` do teste e termina em `.webp`.
     - `CA-20`: um `owner` envia um PNG opaco de 800×200 → a imagem baixada do `logoUrl` tem 256×256; os pixels da linha de cima e da de baixo têm alfa 0, e os da linha do meio, alfa 255 de ponta a ponta.
     - `CA-21`: Duda, `member`, no `PUT` e no `DELETE` → 403 `forbidden` nos dois; o `logoUrl` da Acme, que já tinha um logo, é o mesmo antes e depois, e o `put` do disco, espiado, não foi chamado.
     - `CA-22`: Eva, que não é membro, no `PUT` → 404 `organization_not_found`, e o `put` do disco não foi chamado.
     - `CA-23`: com logo, o `owner` chama o `DELETE` → 204, `GET /organizations/<id>` com `logoUrl` `null`, e a URL antiga responde 404. Um segundo `DELETE`, sem logo, também responde 204.
     - `CA-25`: com logo, um membro lista `GET /organizations` e abre `GET /organizations/<id>` → o mesmo `logoUrl`, não nulo, nas duas respostas.
     - `CA-27`: com logo, o `owner` exclui a Acme → a URL do logo responde 404. O teste afirma antes que ela respondia 200.
     - `CA-12`: a mesma conta faz 10 envios, alternando `PUT /users/me/photo` e `PUT /organizations/<id>/logo`, todos 200; o 11º, em qualquer uma das duas, responde 429 `too_many_requests` com `Retry-After`. Outra conta, no mesmo minuto, ainda envia: o limite é por conta.
   - Em `apps/api/test/account-deletion.e2e-spec.ts`:
     - `CA-26`: Ana tem uma foto e é a única integrante da Solo, que tem um logo; `DELETE /users/me` → as duas URLs, que respondiam 200, respondem 404.

   Ao fim: os testes falham pelo motivo certo (a rota que não existe; a URL que continua respondendo 200 nas exclusões).
2. **Integração e unitários:**
   - `organizations.repository.int-spec.ts`: `setLogoKey` devolve a chave antiga e grava a nova; duas gravações ao mesmo tempo, em transações diferentes, leem uma depois da outra, e a segunda recebe como antiga a chave da primeira. É o teste de corrida no nível do repositório que o verificador da `03-api-falhas` apontou faltar.
   - `image-storage.service.spec.ts`: `discard` apaga as chaves, ignora `null`, e uma remoção que falha vai ao `warn` sem rejeitar nem impedir as outras.
   - `account.service.spec.ts` e o spec da policy, onde as regras mudarem.
3. **Implementação, na ordem:** o repositório; o service e o controller do logo; `discard`; a exclusão da organização; a exclusão da conta. Ao fim: os passos 1 e 2 passam.
4. **`pnpm generate`.** Ao fim: `test/openapi.e2e-spec.ts` passa, com as duas rotas, o corpo `multipart/form-data` e o 503 do `PUT` no documento.
5. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade).

## Convenções

- **Quem pode chamar** segue a policy de organizações, e o `404` de quem não é membro vem antes do `403` (`docs/api/reference/organizacoes.md`, Quem pode chamar).
- **Nada de rede dentro da transação:** o envio antes do `saveKey`, toda remoção de arquivo depois do commit (`docs/api/reference/banco-de-dados.md`, Transações).
- **A ordem das travas da exclusão da conta não muda** (`docs/api/reference/conta.md`, Exclusão da conta).
- **A falha de um efeito depois do commit vai ao log e não muda a resposta** (`docs/api/reference/organizacoes.md`, Emails de aviso).
- **`storage` continua infraestrutura:** `account` e `organizations` a usam pelos arquivos públicos (`docs/api/reference/arquitetura.md`, Regras do dependency-cruiser).
- **Limite próprio por conta**, com o `@Throttle` do limite que a `02-api-foto` criou (`docs/api/how-to/limitar-requisicoes-de-uma-rota.md`).
- O commit é `feat(organizations):`, sem `!`: rotas e comportamento aditivos (`CONTRIBUTING.md`).

## Ações ⚠️ previstas

Nenhuma.
