# Rodada 01 de 02-api-foto

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido
- CA-06: atendido
- CA-07: atendido
- CA-08: atendido
- CA-09: atendido
- CA-10: atendido
- CA-11: atendido
- CA-24: atendido
- CA-28: atendido

## Achados

Nenhum. Para cada cenário:

1. **Teste.** `apps/api/test/users-photo.e2e-spec.ts` tem um teste por cenário, de CA-01 a CA-11, com o ID no nome, contra o RustFS do Testcontainers (`test/storage/rustfs-container.global-setup.ts`, a mesma `rustfs/rustfs:1.0.7` do Compose). Cada um exercita o Dado / Quando / Então inteiro: o arquivo é baixado do `photoUrl` por `fetch`, sem cookie, e lido pelo `sharp` (formato, 256×256, `exif`/`xmp`/`icc` ausentes depois de um JPEG com EXIF e GPS `WGS-84`, XMP e ICC conferidos na entrada; os pixels vermelho/azul à esquerda e à direita do centro em três linhas no CA-04, sem alfa); a URL antiga responde 404 (CA-05, CA-06); os três arquivos do CA-08 e o PNG de ~2,7 MB do CA-09 (ruído, `compressionLevel: 0`, conferido como PNG > 2,5 MiB) mantêm o `photoUrl` e o arquivo anterior; o CA-11 espia `put` e `delete` do disco (a mesma instância que o service injeta: `Storage.disk()` devolve o disco do `Map`) e afirma que nenhum foi chamado. O CA-24 está em `organizations.e2e-spec.ts` (membro e `invitedBy` de Ana, vistos por outra pessoa, e `GET /users/me` com o mesmo `photoUrl`) e em `tasks.e2e-spec.ts` (`author` e `assignee`, vistos por um membro). Nenhum teste enfraquecido nem desviado.
2. **Passa.** Cada cenário rodado isoladamente (`-t 'CA-NN:'`), saída 0, em `evidence/CA-NN.md`; as suítes inteiras também passam nos checks.
3. **Por fora do teste.** Num clone novo do commit em `/tmp/claude-1000/s/497402480842/scratchpad/ca28/clone`, com `apps/api/.env` copiado do `.env.example` (só as portas do PostgreSQL e do SMTP trocadas, ocupadas pelo Compose do repositório principal; as `S3_*` ficaram as do exemplo), `docker compose up -d --wait` voltou com os quatro serviços saudáveis, `pnpm db:migrate` aplicou, `pnpm start:dev` subiu, a conta foi verificada pelo link do Mailpit e o `curl -F image=@ana.jpg` respondeu 200; o `photoUrl` baixado sem cookie veio 200, `image/webp`, `public, max-age=31536000, immutable`, 256×256 (CA-28, execução 3; as execuções 1 e 2 falharam pelo ambiente: a porta 55432 é reservada pelo Windows no WSL, e o script não guardava o cookie da sessão). Contra o mesmo ambiente, `manual.sh` (gravado em CA-01, 05 a 11) mostrou: 422 com o corpo do contrato para SVG, GIF, texto `foto.png`/`image/png` e PNG de 2,7 MB, com o `photoUrl` mantido; 400 `validation_error` com `errors[0].path = "image"`; troca com a URL antiga em 404; `DELETE` 204 com e sem foto, `photoUrl` `null` e o arquivo em 404; 403 `email_unverified` no `PUT` e no `DELETE` da conta não verificada, e o bucket vazio no fim; GET anônimo da listagem do bucket e PUT anônimo de objeto, ambos 403.

Itens da unidade:

4. **Contrato.** `pnpm generate` rodado sobre o commit não muda `apps/api/openapi.json` nem `apps/web/src/lib/api/schema.d.ts`. `PUT` e `DELETE /api/v1/users/me/photo` estão no documento, o `PUT` com o corpo `multipart/form-data`, `image` binário e obrigatório, e 200 `UserResponse`; o `DELETE` com 204. `photoUrl` (`string | null`, `format: uri`) está em `UserResponse`, `MemberResponse`, `invitedBy`, `author` e `assignee`; `logoUrl` em `OrganizationResponse`. O exemplo de `photoUrl` é o do contrato. O 422 bate campo a campo com o exemplo (`type`, `title`, `status`, `detail`, `instance`); 400, 403 e 401 como na tabela. O arquivo gravado bate com o exemplo (`image/webp`, `Cache-Control`, 256×256, sem EXIF/XMP/ICC), a chave é `photos/<UUID>.webp`, um UUID novo a cada envio. As sete variáveis estão no `env.schema.ts`, obrigatórias, com os valores do contrato no `.env.example` e no Compose. A API falsa do web devolve `photoUrl: null` em toda pessoa e `logoUrl: null` em toda organização, com a linha `(02-api-foto)` no comentário do topo e nenhuma rota nova.
5. **Limites.** Os testes que existiam continuam, só com `photoUrl: null`/`logoUrl: null`/`photoKey: null` acrescentados nos objetos esperados; nenhum `.skip`, `.only` ou `.todo` novo. As duas ações ⚠️ do diff (armazenamento em memória do Multer em vez do `uploadToDisk()`, e 422 em vez de 413 para o arquivo grande) estão em **Ações ⚠️ previstas** do plano. A prontidão não olha o bucket (o `/ready` do CA-28 lista só `database`). Nenhum 🚫: SVG e GIF recusados pelos bytes; nada da imagem fora do bucket; a resposta traz a URL, não a chave; as credenciais vêm de `S3_ACCESS_KEY_ID`/`S3_SECRET_ACCESS_KEY`, passadas explícitas ao `S3Disk`. Uma migration só, `20261217204024_add_image_keys`, com `logo_key` e `photo_key`. `@nestjs/storage` 1.0.0 e `sharp` 0.35.6 são as versões mais recentes no npm; `rustfs/rustfs:1.0.7` é a última estável no Docker Hub (as mais novas são `1.1.0-preview.*`), igual no Compose e no global setup. Commit `feat(users):`, sem `!`.
6. **Convenções.** A rede fica fora da transação (`ImageStorageService.replace` grava antes e apaga depois de `saveKey`, e só `writePhotoKey` é `@Transactional()`); `setPhotoKey` trava a linha (`FOR UPDATE`) e atualiza com `returning()`; o erro novo fica em `storage.errors.ts` com `errorCode` e `cause`; o mapper lista os campos um a um; `process.env` só no `env.schema.ts`, com as variáveis no namespace `storage` e no `env` do `vitest.config.ts`; `@Throttle` com o limite nomeado de 10 por minuto, chave sem a rota (`image-upload:<tracker>`), para a `04-api-logo` aplicar; `storage` entrou como infraestrutura no dependency-cruiser e não importa feature. Nenhuma violação.
7. **Checks.** Todos rodados por mim, sem o cache do Turborepo (`TURBO_FORCE=true`): `pnpm lint` 0, `pnpm build` 0, `pnpm test` 0 (API 214, web 950), `pnpm test:int` 0 (103), `pnpm test:e2e` 0 (API 290; web 421, Playwright).

## Observações de convenção

- **`rustfs-setup` não é de uso único.** O plano pedia `restart: "no"`, e o `spec.md` (Premissas, Armazenamento) fala em "um serviço de uso único que cria o bucket". O serviço cria o bucket e aplica a política uma vez a cada `up`, como pedido, mas depois fica de pé (`sleep infinity`) com um `healthcheck`, porque, segundo o comentário, o `docker compose up --wait` falha num serviço que sai. O implementador declarou o desvio no retorno. Funciona (CA-28), mas é um container a mais rodando; vale levar ao usuário se ele quiser o serviço saindo com `service_completed_successfully`.
- **Limites extras do Multer.** `image-upload.ts` acrescenta `fields: 5`, `fieldSize: 1024` e `parts: 6`, além dos `fileSize` e `files` do plano; um multipart com mais de cinco campos de texto responde 400 (há um teste). Não conflita com o contrato, mas é comportamento não descrito nele nem no `spec.md`; a `integrate` deve documentá-lo.
- **Exemplo do contrato.** O exemplo de `UserResponse` mantém o `updatedAt` `2026-12-01T12:00:00.000Z` de antes, e o do contrato traz `2026-12-18T12:00:00.000Z`; o campo novo, `photoUrl`, bate. Diferença só ilustrativa.
- **`tasks.repository.ts`** reexporta `Person` (`export type { Person };`) entre as linhas de `import`, e o tipo passou a morar em `users.table.ts`; o lint passa, mas a reexportação no meio dos imports destoa dos vizinhos.
- **Fixtures do web.** Os specs do web ganharam `photoUrl: null`/`logoUrl: null` nos objetos que o `schema.d.ts` agora exige; nenhuma tela mudou.
