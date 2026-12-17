# Plano de 02-api-foto

## Desenho

**Fontes a carregar antes do código** (`.mass-spec/context.md`, Convenções, `apps/api`): as skills `nestjs`, `nestjs-feature` (endpoints, validação), `nestjs-data` (Drizzle, transações), `nestjs-testing` e `nestjs-production` (configuração), e a `drizzle`; no Context7, `/nestjs/docs.nestjs.com` (capítulos `application/file-storage` e `http/file-upload`) e `/lovell/sharp`.

**Ambiente local e testes**

- `docker-compose.yml`: serviço `rustfs` e o serviço de uso único `rustfs-setup` que cria o bucket e aplica a leitura pública, com os valores da seção RustFS abaixo. Portas em `127.0.0.1`, sobrescritas por `RUSTFS_PORT` e `RUSTFS_CONSOLE_PORT`, como as do PostgreSQL e do Mailpit; volume nomeado para os dados; `healthcheck`, para o `docker compose up -d --wait` só voltar com o bucket pronto.
- `apps/api/test/storage/rustfs-container.global-setup.ts` (novo): sobe o RustFS com o Testcontainers (`GenericContainer`, mesma imagem e versão do Compose), cria o bucket e a leitura pública pelo `rc` (seção RustFS), e fornece endpoint e bucket por `project.provide`, como o setup do PostgreSQL fornece `postgresUrl`. Entra no `withDatabase` do `apps/api/vitest.config.ts`, ao lado do do PostgreSQL.
- `apps/api/vitest.config.ts`: as variáveis `S3_*` de teste no `env`, com um endpoint inválido (`http://127.0.0.1:1`), como o `SMTP_URL`; os testes de integração e e2e trocam pelo do container.

**Configuração**

- `apps/api/src/config/env.schema.ts`: as sete variáveis do contrato, obrigatórias; `S3_ENDPOINT` e `S3_PUBLIC_URL` como URL `http(s)`, `S3_FORCE_PATH_STYLE` com `z.stringbool()`.
- `apps/api/src/config/storage.config.ts` (novo): namespace `storage`, com o `publicUrl` sem a barra do fim, como o `organizationUrl`.
- `apps/api/.env.example`: os valores do RustFS local, iguais aos do Compose.

**Feature nova `storage`** (`apps/api/src/storage/`), infraestrutura que nenhuma feature importa além dos arquivos públicos:

- `storage.module.ts`: `StorageModule.forRootAsync` do `@nestjs/storage` com um disco só, `images`, um `S3Disk` com `bucket`, `region`, `endpoint`, `forcePathStyle`, `credentials` (as duas variáveis) e `publicUrl`; exporta o service.
- `image.ts`: a regra da imagem, sem Nest: `processImage(buffer, kind)` com o `sharp` — lê o formato pelos bytes (`metadata().format`) e recusa o que não é `jpeg`, `png` nem `webp`; aplica a orientação do EXIF antes de descartá-lo; `resize(256, 256)` com `fit: 'cover'` (foto) ou `fit: 'contain'` e fundo transparente (logo); `webp()`, sem `keepMetadata`. Um limite de pixels de entrada (`limitInputPixels`) contra imagem que descomprime para gigabytes; o valor fica no código, com o motivo.
- `image-storage.service.ts`: `ImageStorageService`, com:
  - `replace(kind, buffer, saveKey)`: trata a imagem, grava `photos/<UUID>.webp` ou `logos/<UUID>.webp` com `contentType: 'image/webp'` e `cacheControl: 'public, max-age=31536000, immutable'`, chama `saveKey(novaChave)` (que a feature dona implementa dentro da transação dela e que devolve a chave antiga) e, depois de `saveKey` resolver, apaga a chave antiga. Se `saveKey` rejeita, apaga a nova e relança.
  - `remove(saveKey)`: chama `saveKey(null)` e apaga a chave antiga.
  - `url(key)`: a URL pública (`disk.url`), ou `null` sem chave.
  As falhas do bucket e a trava ficam para a `03-api-falhas`; esta task deixa o fluxo nesses três pontos, para a `03` completá-los sem mudar a assinatura.
- `storage.errors.ts`: `InvalidImageError`, `UnprocessableEntityException` com `errorCode: 'invalid_image'` e o `detail` do contrato.
- `image-upload.ts`: o `FileInterceptor('image')` do `@nestjs/platform-node` com o armazenamento em memória (`memoryStorage()`), `limits: { fileSize: 2 MiB, files: 1 }`, e a conversão do 413 do Multer (arquivo maior que o limite) em `InvalidImageError`, porque o `spec.md` dá 422 para o arquivo grande (CA-09); o schema OpenAPI do corpo `multipart/form-data` com `image` binário (`@ApiConsumes`, `@ApiBody`). As duas rotas de envio, a da foto e a do logo (`04-api-logo`), usam o mesmo decorator.

**Feature `users`**

- `users.table.ts`: coluna `photoKey: text('photo_key')`, anulável. `organizations.table.ts`: `logoKey: text('logo_key')`, anulável. Uma migration só: `pnpm db:generate --name=add_image_keys`.
- `users.repository.ts`: `setPhotoKey(id, key)`, que trava a linha (`SELECT ... FOR UPDATE`), lê a chave antiga, grava a nova e devolve a antiga.
- `users.service.ts`: `UserAccount` ganha `photoKey`; `setPhoto(id, buffer)` e `removePhoto(id)`, que chamam o `ImageStorageService` com um `saveKey` que roda `setPhotoKey` em `@Transactional()`; devolvem a conta.
- `users.mapper.ts`: `photoUrl: z.url().nullable()` no `userResponseSchema` e no schema da pessoa, com o exemplo do contrato; `toUserResponse` e `toPerson` recebem a URL pronta, montada pelo `ImageStorageService.url`.
- `users.controller.ts`: `@Put('me/photo')` com `@Authenticate({ verifiedEmail: true })`, `@Can.Anyone()`, o decorator de envio, `@Throttle` com o limite nomeado de envio (`breakdown.md`, Decisões transversais), `@ApiOkResponse` com o usuário; `@Delete('me/photo')` com `@HttpCode(204)` e o email verificado. Sem o arquivo, 400 `validation_error`, no formato dos outros 400 de validação.

**A pessoa e a organização nas respostas**

- `tasks` e `organizations`: as junções de `users` (autor, responsável, membros, quem convidou) selecionam `photoKey`; os mappers montam `photoUrl`; toda organização ganha `logoUrl: null` montado de `logoKey`, que ainda nunca é gravado.

**Web e API falsa**

- `pnpm generate` regrava `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`.
- `apps/web/test/fake-api.ts`: `"photoUrl": null` em toda pessoa e `"logoUrl": null` em toda organização, com uma linha `(02-api-foto)` no comentário do topo. Nenhuma tela muda.

**Fica para a `integrate`:** o ADR, `docs/api/reference/` (usuários, configuração, testes, catálogo e o documento da feature `storage`) e o how-to de produção.

### RustFS

Pesquisa do orquestrador na fase `plan`, conferida rodando a imagem localmente com o Docker e o `testcontainers@12.2.2` do repositório (repositório `rustfs/rustfs` na tag `1.0.7`, Docker Hub, `rustfs server --help`, docs.rustfs.com):

- **Imagem:** `rustfs/rustfs:1.0.7`, a última estável (26/11/2026). As tags `1.1.0-preview.*` são prévias e ficam de fora; `latest` existe, mas a versão é fixada.
- **Portas:** 9000, a API S3, e 9001, o console (`http://localhost:9001/rustfs/console/`).
- **Credenciais:** `RUSTFS_ACCESS_KEY` e `RUSTFS_SECRET_KEY`. O padrão `rustfsadmin` só gera um aviso, e a documentação pede para não usá-lo: o Compose e o `.env.example` usam `rustfs-dev` e `rustfs-dev-secret`.
- **Dados:** `/data`, sem comando nem argumento; o container roda como o usuário 10001. Um volume nomeado herda o dono certo; um bind mount ou um `tmpfs` sem `uid=10001,gid=10001` falha com "Permission denied".
- **Saúde:** `GET /health/ready` na porta 9000, sem autenticação, 200 em menos de 1 s; a imagem tem `curl`. É o `healthcheck` do Compose e a espera do Testcontainers (`Wait.forHttp('/health/ready', 9000)`). Com o log padrão, quase nada é impresso: espere pelo HTTP, não por uma linha de log.
- **Bucket e leitura pública:** pelo `rc`, o cliente que vem na própria imagem, configurado por `RC_HOST_local=http://<chave>:<segredo>@<host>:9000`: `rc bucket create local/<bucket> --ignore-existing` e `rc bucket anonymous set-json <arquivo> local/<bucket>`, os dois idempotentes. A política é só `s3:GetObject` para `"Principal": "*"` em `arn:aws:s3:::<bucket>/*`: o GET anônimo de um objeto dá 200, e a listagem e o PUT anônimos dão 403. **Não use** `rc bucket anonymous set download`, que libera também a listagem do bucket.
- **Serviço de uso único do Compose:** a mesma imagem, com `depends_on: { rustfs: { condition: service_healthy } }`, `restart: "no"`, `entrypoint: ["/bin/sh", "-ec"]` e o comando que cria o bucket, escreve a política em `/tmp` e a aplica. O `docker compose up -d --wait` espera os dois.
- **Endereçamento e região:** só path-style (`forcePathStyle: true`, `S3_FORCE_PATH_STYLE=true`); região `us-east-1`.
- **Cabeçalhos:** o GET anônimo devolve o `Content-Type` e o `Cache-Control` gravados no envio. Uma chave que não existe responde 404 ao GET anônimo (a AWS responde 403 sem `ListBucket`): o teste afirma 404 contra o RustFS, e a documentação de produção avisa da diferença.
- **Testcontainers:** não há módulo oficial; `GenericContainer` com `withExposedPorts(9000)`, as credenciais por `withEnvironment`, `RUSTFS_CONSOLE_ENABLE=false`, a espera pelo `/health/ready` e, depois do `start()`, `container.exec(['sh', '-ec', '<os dois comandos rc>'], { env: { RC_HOST_local, POLICY } })`, conferindo `exitCode === 0`. Sem volume: o volume anônimo da imagem já tem o dono certo.
- **Não conferido:** o comportamento num runner do GitHub Actions; o CI usa `ubuntu-latest` com Docker, como o PostgreSQL do Testcontainers.

## Passos

1. **Ambiente.** O RustFS no Compose e o global setup do Testcontainers. Ao fim: `docker compose up -d --wait` volta com o bucket criado, e um objeto gravado nele abre sem credencial (`curl -I`), com o `Content-Type` e o `Cache-Control` gravados.
2. **Aceitação, um teste por cenário, com o ID no nome**, em `apps/api/test/users-photo.e2e-spec.ts` (novo), contra o RustFS do global setup:
   - `CA-01` a `CA-11`: as imagens de entrada geradas no próprio teste com o `sharp` (o JPEG de 1024×1024, o PNG de 800×400 meio vermelho e meio azul, o JPEG com EXIF e GPS por `withExif`, o PNG de 2,5 MB com ruído para não comprimir), e o SVG, o GIF e o texto como `Buffer` literal. A imagem gravada é baixada do `photoUrl` por `fetch`, sem credencial, e lida com `sharp().metadata()` (formato, largura, altura, `exif`, `xmp`, `icc`) e `raw()` (os pixels do CA-04).
   - `CA-24` em `organizations.e2e-spec.ts` e `tasks.e2e-spec.ts`: o `photoUrl` de Ana no membro, no `author`, no `assignee` e no `invitedBy`.

   Ao fim: os testes falham pelo motivo certo (a rota que não existe, o campo que falta).
3. **Unitários** de `image.ts` (`image.spec.ts`): o formato pelos bytes, a recusa de SVG e GIF, o cover e o contain com fundo transparente, o WebP sem metadados, a orientação aplicada. E de `ImageStorageService` com o `InMemoryDisk`: a chave nova gravada, a antiga apagada depois de `saveKey`, a nova apagada quando `saveKey` rejeita.
4. **Implementação, na ordem:** a configuração; a feature `storage`; a tabela e a migration; `users`; as junções e os mappers de `tasks` e `organizations`. Ao fim: os passos 2 e 3 passam, menos o teste do OpenAPI.
5. **`pnpm generate`.** Ao fim, `test/openapi.e2e-spec.ts` passa, com o corpo `multipart/form-data` da rota no documento.
6. **Web:** a API falsa. Ao fim, `pnpm lint`, `pnpm test` e `pnpm test:e2e` do web passam, sem nenhuma tela mudar.
7. **CA-28**, num clone novo numa pasta temporária: `.env` do `.env.example`, `docker compose up -d --wait` (com as portas sobrescritas, se as padrão estiverem ocupadas), `pnpm db:migrate`, `pnpm start:dev`, uma conta verificada pelo `users` de teste ou pelo link do Mailpit, o envio por `curl -F image=@...` e o `photoUrl` baixado sem sessão. A saída de cada comando vai para `evidence/CA-28.md`.
8. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade).

## Convenções

- **Infraestrutura sem feature.** `src/storage/` é infraestrutura, como `src/mail/`: não importa feature; `users` e `organizations` a usam pelos arquivos públicos (`*.module.ts`, `*.service.ts`, `*.errors.ts`) (`docs/api/reference/arquitetura.md`, Regras do dependency-cruiser). Se a regra pedir que um arquivo novo, como `image-upload.ts`, seja público, o implementador acrescenta o sufixo à regra ou move o decorator para um arquivo público, e diz qual no retorno.
- **Nada de rede dentro da transação.** O envio ao bucket acontece antes de `saveKey`, e a remoção depois; `saveKey` só toca o banco (`docs/api/reference/banco-de-dados.md`, Transações).
- **Variável nova.** Entra em `env.schema.ts`, no `.env.example` e no namespace, e no `env` do `vitest.config.ts` (`docs/api/how-to/adicionar-variavel-de-ambiente.md`).
- **Limite próprio** com `@Throttle`, contado pelo usuário, como `POST /users/me/password` (`docs/api/how-to/limitar-requisicoes-de-uma-rota.md`). A soma entre a rota da foto e a do logo (CA-12, da `04-api-logo`) pede um contador com a mesma chave nas duas rotas; esta task cria o limite nomeado de forma que a `04` só o aplique.
- **Campos aditivos.** O commit é `feat(users):`, sem `!` (`CONTRIBUTING.md`, Mudanças incompatíveis).

## Ações ⚠️ previstas

- **Divergir da documentação do Nest em dois pontos**, que vão ao usuário no gate desta onda (`AGENTS.md`, Fontes de consulta):
  1. O envio usa o armazenamento em memória do Multer e grava depois do `sharp`, e não o `uploadToDisk()`, que a documentação do `@nestjs/storage` recomenda: o `uploadToDisk()` grava o arquivo como chegou, e o `spec.md` manda gravar só o WebP reprocessado. O custo é até 2 MB em memória por envio, contido pelo limite de 10 envios por minuto por conta.
  2. O arquivo maior que o limite responde 422 `invalid_image`, e não o 413 que o Nest dá por padrão (`spec.md`, CA-09).
