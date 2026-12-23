# Armazenamento

Referência do módulo de infraestrutura `storage`: o bucket das imagens, o envio de uma imagem a uma rota, o tratamento que a API aplica, o ciclo de vida dos arquivos e o que acontece quando o bucket falha. Hoje ele guarda a [foto da conta](usuarios.md#foto-da-conta) e o [logo da organização](organizacoes.md#logo-da-organização). O porquê do S3 em todos os ambientes e do RustFS local está no [ADR 0025](../../adr/0025-guardar-as-imagens-num-bucket-s3-publico-com-rustfs-local.md).

## O bucket

A API guarda os arquivos num bucket compatível com S3, em todos os ambientes, pelo `@nestjs/storage` (versão exata 1.0.0) com o `S3Disk`.

| Ambiente | Servidor |
|---|---|
| Desenvolvimento | O RustFS do `docker-compose.yml`; veja [Ambiente local](#ambiente-local). |
| Testes e2e | Um RustFS em container, da mesma versão; veja [Testes](testes.md#bucket-dos-testes-e2e). |
| Testes unitários | Um `InMemoryDisk`, sem servidor. |
| Produção | Qualquer serviço compatível com S3: AWS S3, Cloudflare R2 ou o próprio RustFS. Veja [Configurar o armazenamento em produção](../how-to/configurar-o-armazenamento-em-producao.md). |

- **O bucket é de leitura pública e guarda só as imagens.** Qualquer um baixa um arquivo pela URL, sem sessão; ninguém lista nem grava sem as credenciais. Um arquivo privado de um projeto derivado vai para outro bucket.
- **A chave de cada arquivo tem um UUID aleatório**: `photos/<uuid>.webp` para a foto e `logos/<uuid>.webp` para o logo. Uma chave nunca é reutilizada: trocar a imagem gera uma chave nova.
- **O cache é eterno.** Todo arquivo é gravado com `Content-Type: image/webp` e `Cache-Control: public, max-age=31536000, immutable`: um navegador ou uma CDN guarda a cópia para sempre, porque o conteúdo de uma chave nunca muda.
- **O banco guarda a chave, e a resposta leva a URL.** A coluna (`users.photo_key`, `organizations.logo_key`) tem só a chave; `ImageStorageService.url(key)` monta `<S3_PUBLIC_URL>/<chave>` para `photoUrl` e `logoUrl`, e devolve `null` sem chave.
- **Quem tem a URL vê a imagem até ela ser trocada ou removida.** Por isso apagar o arquivo antigo faz parte da troca.

A configuração são as variáveis `S3_*`, todas obrigatórias, no namespace `storage`; veja [Configuração](configuracao.md#variáveis-de-ambiente). As credenciais vêm só de `S3_ACCESS_KEY_ID` e `S3_SECRET_ACCESS_KEY`, nunca das variáveis `AWS_*`.

## Módulo

`AppStorageModule`, em `apps/api/src/storage/storage.module.ts`, registra o `StorageModule` do `@nestjs/storage` com um disco só, `images` (a constante `IMAGES_DISK`), e exporta o `ImageStorageService`. Não é global: a feature que guarda uma imagem, ou que devolve a URL de uma, o importa. Hoje são `users`, `organizations`, `tasks`, `auth` e `account`.

| Opção do `S3Disk` | Valor | Por quê |
|---|---|---|
| `endpoint`, `region`, `bucket`, `forcePathStyle`, `publicUrl` | Do namespace `storage`. | |
| `credentials` | `{ accessKeyId, secretAccessKey }` do namespace `storage`. | Sem elas, o `S3Disk` leria as variáveis `AWS_*`. |
| `timeout` | `5s` por tentativa. | Um WebP de 256×256 tem poucos KB: uma tentativa mais longa é um bucket que não responde. |
| `retry` | `{ attempts: 3 }`. | Um bucket que não responde segura a requisição por cerca de 15 segundos, e não pelo prazo padrão do cliente HTTP. |

`storage` é um [módulo de infraestrutura](arquitetura.md#módulos-e-fronteiras): não importa nenhuma feature. O tipo da imagem, `ImageKind` (`'photo' | 'logo'`), é dele, e quem decide de quem é a imagem e quem pode trocá-la é a feature.

## Envio da imagem

Uma rota que recebe uma imagem usa dois decorators de `apps/api/src/storage/image-upload.ts`:

```ts
@Put('me/photo')
@Authenticate({ verifiedEmail: true })
@Can.Anyone()
@Throttle(IMAGE_UPLOAD_RATE_LIMIT)
@ImageUpload()
@ApiOkResponse({ description: '…', standardSchema: userResponseSchema })
async setPhoto(
  @CurrentUser() user: UserAccount,
  @UploadedImage() image: Buffer,
): Promise<UserResponse> { … }
```

| Peça | O que faz |
|---|---|
| `@ImageUpload()` | Lê o corpo `multipart/form-data` com o Multer, em memória, e declara no [OpenAPI](pipeline-http.md#o-que-entra-no-documento) o corpo, com o campo `image` em binário, e a resposta 503 `storage_unavailable`, com o schema `ProblemDetails`. |
| `@UploadedImage()` | Entrega os bytes do arquivo. Sem o campo `image`, a requisição responde 400 `validation_error`, com o erro em `image`. |
| `IMAGE_UPLOAD_RATE_LIMIT` | 10 envios por minuto por conta, com um contador que todas as rotas de envio dividem; veja [Limite de requisições](pipeline-http.md#limites). |

O Multer aceita:

| Limite | Valor | Acima dele |
|---|---|---|
| Arquivo | 1, de até 2 MB | 422 `invalid_image`, e não o 413 do Multer |
| Campos de texto | até 5, de até 1 KB cada | 400 |
| Partes do corpo | até 6 | 400 |

Os campos de texto são ignorados pela rota; os limites só contêm a memória que uma requisição ocupa. O arquivo fica em memória até ser tratado: só o resultado chega ao bucket, e a imagem recebida nunca é gravada.

## Tratamento da imagem

`processImage(input, kind)`, de `apps/api/src/storage/image.ts`, decodifica a imagem com o `sharp` e devolve o arquivo que vai ao bucket. A API não confia no arquivo que chega: o recorte do web não é garantia, porque qualquer cliente chama a rota.

| Regra | Detalhe |
|---|---|
| Formatos aceitos | JPEG, PNG e WebP, conferidos pelos bytes, e não pela extensão nem pelo tipo declarado. SVG e GIF são recusados de propósito: um SVG pode levar script, e um GIF, animação. |
| Tamanho da entrada | Até 2 MB (o Multer) e até 25 megapixels decodificados: um PNG de uma cor só comprime quase a nada e ainda decodificaria em gigabytes. |
| Orientação | A rotação da câmera é aplicada antes de o EXIF que a guarda sair. |
| Saída | WebP de 256×256, sem os metadados da original (EXIF, localização GPS, XMP, perfil ICC). A transparência de um PNG ou WebP fica. |
| Foto (`photo`) | A imagem cobre o quadrado, cortada no centro. |
| Logo (`logo`) | A imagem cabe inteira no quadrado, centralizada, com o fundo transparente. |

A imagem que chega quadrada, como a que o diálogo de recorte do web envia, é só reduzida. Qualquer recusa, inclusive um arquivo que o `sharp` não decodifica, lança `InvalidImageError` (422 `invalid_image`), e nada muda.

O `sharp` traz binários prontos para a imagem de produção. O [teste de fumaça](../../reference/entrega.md#teste-de-fumaça) da imagem da API envia uma foto e confere o WebP de 256×256 baixado do bucket.

## `ImageStorageService`

É o que o módulo exporta, em `apps/api/src/storage/image-storage.service.ts`. A feature dona da imagem passa uma função `SaveImageKey`, que grava a chave nova (ou `null`) na linha dela, numa transação própria, e devolve `{ previousKey, saved }`: a chave que a linha tinha e o que a rota responde. O service chama o bucket antes e depois dessa função, nunca dentro da transação.

| Método | O que faz | Erro |
|---|---|---|
| `replace(kind, image, saveKey)` | Trata a imagem, grava o arquivo sob uma chave nova, chama `saveKey(chave)` e, depois do commit, apaga o arquivo de `previousKey`. Devolve o `saved`. | `InvalidImageError`; `StorageUnavailableError` quando o bucket não grava; o erro de `saveKey`, depois de apagar o arquivo novo. |
| `remove(saveKey)` | Chama `saveKey(null)` e, depois do commit, apaga o arquivo de `previousKey`, se havia. Devolve o `saved`. | O erro de `saveKey`. |
| `discard(keys)` | Apaga os arquivos de chaves que nenhuma linha guarda mais, como as de uma conta ou organização excluída, ao mesmo tempo, e pula `null`. Chame depois do commit que as tirou. Nunca rejeita. | |
| `url(key)` | A URL pública do arquivo, ou `null` sem chave. É uma propriedade, e não um método: os mappers a recebem como função (`ImageUrl`). | |

Quem grava a chave trava a linha antes de ler a anterior: `UsersRepository.setPhotoKey` com `SELECT ... FOR UPDATE` e `OrganizationsRepository.setLogoKey` com `SELECT ... FOR NO KEY UPDATE`, a trava das outras mudanças da organização. Dois envios ao mesmo tempo para a mesma conta ou organização leem a chave um depois do outro: o último a gravar vale, e o arquivo do outro sai do bucket.

## Ciclo de vida dos arquivos

| Mudança | O que sai do bucket | Quando |
|---|---|---|
| Trocar a foto ou o logo | O arquivo anterior. | Depois do commit da chave nova. |
| Remover a foto ou o logo | O arquivo da imagem. | Depois do commit da chave `null`. |
| Excluir a conta | A foto dela e o logo de cada organização excluída junto. | Depois do commit e da tentativa do email; veja [Conta](conta.md#os-arquivos-da-exclusão). |
| Excluir a organização | O logo dela. | Depois do commit; veja [Excluir a organização](organizacoes.md#excluir-a-organização). |
| O banco falha depois do envio | O arquivo novo, que nenhuma linha guarda. | Antes de responder o erro. |

Não há rotina de limpeza: um arquivo que o bucket não apagou fica órfão. Ele não quebra nada, mas ocupa espaço e continua acessível pela URL. O log é o caminho para achá-lo.

## Falhas do bucket

O bucket não entra na verificação de prontidão: com ele fora do ar, `/ready` responde 200 e só o envio falha. Veja [Saúde e encerramento](saude.md#rotas).

| Situação | Resposta | O que fica |
|---|---|---|
| O bucket não grava o arquivo novo | 503 `storage_unavailable` (`StorageUnavailableError`), depois das 3 tentativas. | A imagem anterior; nada muda no banco. |
| O banco falha depois de o arquivo novo chegar ao bucket | O erro do banco. | O arquivo novo é apagado; se também isso falha, vai para o log. |
| O bucket não apaga o arquivo anterior, na troca ou na remoção | O sucesso: 200 ou 204. | A mudança vale; o arquivo fica órfão e vai para o log. |
| O bucket não apaga os arquivos de uma exclusão | 204. | A conta ou a organização continua excluída; cada arquivo que ficou vai para o log. |

A linha de log de um arquivo que ficou é de nível 40 (`warn`), do contexto `ImageStorageService`, com a mensagem `Could not delete a stored file`, a chave em `key` e o erro em `err`. É a regra dos [emails de aviso](organizacoes.md#emails-de-aviso): o efeito depois do commit não desfaz a mudança.

Só um `StorageServiceError` do `@nestjs/storage` vira o 503. Outro erro do `put` passa como veio, e o [filtro de erros](pipeline-http.md#erros) responde 500.

## Erros

Declarados em `apps/api/src/storage/storage.errors.ts`.

| Classe | Estende | `errorCode` | Status |
|---|---|---|---|
| `InvalidImageError` | `UnprocessableEntityException` | `invalid_image` | 422 |
| `StorageUnavailableError` | `ServiceUnavailableException` | `storage_unavailable` | 503 |

## Ambiente local

O `docker compose up -d --wait` sobe um serviço, e o bucket fica pronto sem passo manual.

| Serviço | O que faz |
|---|---|
| `rustfs` | O servidor S3, imagem `rustfs/rustfs:1.0.7`, com os dados no volume `rustfs-data` e as credenciais `rustfs-dev` e `rustfs-dev-secret`, as do `apps/api/.env.example`. Ao subir, o entrypoint da imagem cria o bucket `template-nest-ai-images` e aplica a leitura pública (só `s3:GetObject`), a partir de três arquivos que o Compose monta em `/etc/rustfs/bootstrap/` (`buckets.json`, `public-access-block.json` e a política do bucket); os passos podem se repetir a cada `up`. Fica saudável quando a leitura anônima de uma chave que não existe responde 404, isto é, com o bucket já público. |


| Parâmetro | Valor |
|---|---|
| S3 | `127.0.0.1:9000`, ou a porta de `RUSTFS_PORT` |
| Console (web) | `http://localhost:9001/rustfs/console/`, ou a porta de `RUSTFS_CONSOLE_PORT` |
| URLs correspondentes | `S3_ENDPOINT=http://localhost:9000` e `S3_PUBLIC_URL=http://localhost:9000/template-nest-ai-images` |

`RUSTFS_PORT` e `RUSTFS_CONSOLE_PORT` são lidas só pelo Docker Compose, como as portas do Mailpit; veja [Email](email.md#ambiente-local). Ao mudar a porta S3, use a mesma em `S3_ENDPOINT` e `S3_PUBLIC_URL`.

A versão do RustFS fica fixada em quatro lugares, que mudam juntos: o `docker-compose.yml`, o container dos testes (`apps/api/test/storage/rustfs-container.global-setup.ts`), o teste de fumaça (`apps/api/test/image/smoke.sh`) e as jornadas (`apps/web/test/journey/compose.yml`).

## Testes

| Arquivo | Camada | O que cobre |
|---|---|---|
| `apps/api/src/storage/image.spec.ts` | Unitário | O tratamento: JPEG, PNG e WebP gravados como WebP de 256×256; os arquivos recusados pelos bytes, inclusive o GIF; a foto cortada no centro e o logo inteiro com o fundo transparente; a transparência do PNG; o EXIF, o XMP e o perfil ICC descartados, com a orientação aplicada antes. |
| `apps/api/src/storage/image-storage.service.spec.ts` | Unitário | Sobre um `InMemoryDisk`: a troca, com uma chave nova a cada envio, e a remoção; o arquivo novo apagado quando `saveKey` falha, e o log quando também isso falha; o 503 quando o `put` falha; a imagem inválida, que não grava nada; o `discard`, com o log da chave que ficou; e a URL. |
| `apps/api/test/users-photo.e2e-spec.ts` | E2E | As rotas da foto contra o RustFS do container, inclusive o bucket fora do ar, a falha ao apagar, a falha do banco depois do envio e dois envios simultâneos. |
| `apps/api/test/organizations-logo.e2e-spec.ts` | E2E | As rotas do logo e o limite somado; veja [Organizações](organizacoes.md#testes). |
| `apps/api/test/health.e2e-spec.ts` | E2E | `/ready` com 200 com o bucket fora do ar. |
| `apps/api/test/image/smoke.sh` | Fumaça | A imagem de produção trata uma imagem com o `sharp` e a grava no RustFS. |

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/src/storage/storage.module.ts` | `AppStorageModule`: o disco `images`, com o prazo e as tentativas. |
| `apps/api/src/storage/image-storage.service.ts` | `ImageStorageService`, `IMAGES_DISK` e os tipos `SaveImageKey` e `SavedImageKey`. |
| `apps/api/src/storage/image-upload.ts` | `@ImageUpload()`, `@UploadedImage()` e `IMAGE_UPLOAD_RATE_LIMIT`. |
| `apps/api/src/storage/image.ts` | `processImage` e o tipo `ImageKind`. |
| `apps/api/src/storage/storage.errors.ts` | `InvalidImageError` e `StorageUnavailableError`. |
| `apps/api/src/config/storage.config.ts` | Namespace `storage`. |
| `apps/api/src/http/openapi.ts` | `PROBLEM_DETAILS_CONTENT`, o corpo de erro que o `@ImageUpload()` declara no 503. |
| `docker-compose.yml` | Serviço `rustfs` e os três `configs` do bucket. |
