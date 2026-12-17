# Plano de 03-api-falhas

## Desenho

**Fontes a carregar antes do código** (`.mass-spec/context.md`, Convenções, `apps/api`): as skills `nestjs`, `nestjs-testing` (spies e overrides no app de teste) e `nestjs-production` (logs, prontidão); no Context7, `/nestjs/docs.nestjs.com`, capítulo `application/file-storage` (erros, `retry` e `timeout` do `S3Disk`). O que o pacote instalado mostra, conferido pelo orquestrador em `node_modules/@nestjs/storage@1.0.0`:

- Uma falha do bucket (rede, timeout, acesso negado, bucket que não existe) é um `StorageServiceError`, sem `status` 4xx; os erros de quem chama (`StorageInvalidKeyError`, `StorageBodyLengthError`) são outras classes de `StorageError`.
- O `S3Disk` aceita `retry` (padrão 3 tentativas) e `timeout` por tentativa (padrão nenhum: valem os 300 s do undici). Sem `timeout`, um bucket que aceita a conexão e não responde segura a requisição por minutos.

**O que a `02-api-foto` já deixou** e esta task não refaz: a trava da linha em `UsersRepository.setPhotoKey` (`SELECT … FOR UPDATE`), o arquivo novo apagado quando `saveKey` rejeita e o arquivo antigo apagado depois de `saveKey`. Faltam o 503, o log no lugar do erro, o limite de tempo, os testes dos cenários e o teste da imagem de produção.

**Feature `storage`** (`apps/api/src/storage/`)

- `storage.errors.ts`: `StorageUnavailableError`, um `ServiceUnavailableException` com `errorCode: 'storage_unavailable'`, o `detail` do contrato e a falha em `cause`.
- `image-storage.service.ts`:
  - `replace`: a falha de `disk.put` vira `StorageUnavailableError`; nada foi gravado no banco, e `saveKey` não é chamado (CA-13). O `InvalidImageError` do tratamento continua 422, porque acontece antes do `put`.
  - A remoção de um arquivo nunca rejeita: `deleteFile` pega a falha e escreve a linha de log do contrato, com `logger.warn({ err, key }, 'Could not delete a stored file')` de um `Logger` da classe, uma linha por arquivo. Vale para o arquivo antigo depois do commit, em `replace` (CA-15) e em `remove` (CA-14), e para o arquivo novo quando `saveKey` rejeita (CA-16): nesse caso o erro que sobe é o de `saveKey`, e não o da limpeza.
  - Nenhuma assinatura pública muda: a `04-api-logo` herda tudo isso sem código.
- `storage.module.ts`: `timeout` por tentativa no `S3Disk`, e o `retry` deixado no padrão ou reduzido, de modo que o pior caso de um envio com o bucket mudo fique em poucas dezenas de segundos; os dois valores ficam em constantes com o motivo no comentário, sem variável de ambiente nova.
- O contexto da linha de log é o nome da classe (`ImageStorageService`), e não o `ImageStorage` ilustrativo do contrato, que o próprio contrato deixa para este plano.

**Rotas**

- `users.controller.ts`: `@ApiServiceUnavailableResponse` com o problema `storage_unavailable` no `PUT /users/me/photo`, do jeito que as outras rotas declaram os problemas delas. O `DELETE` não ganha 503.
- `pnpm generate` regrava `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`; no web, nada além do arquivo gerado muda.

**Prontidão**

- `health.controller.ts` não muda de comportamento: `GET /ready` (o `/health/ready` do `spec.md` é essa rota, `docs/api/reference/saude.md`) continua checando só o banco. A descrição da rota e um comentário dizem que o bucket fica de fora de propósito.

**Imagem de produção** (`apps/api/test/image/smoke.sh`)

- Sobe um RustFS na rede do teste, na mesma imagem e versão do `docker-compose.yml`, cria o bucket e a leitura pública com os mesmos comandos `rc` do Compose, e publica a porta dele em `127.0.0.1`; as `S3_*` do script passam a apontar para ele (`S3_ENDPOINT` pelo nome do container, `S3_PUBLIC_URL` pelo endereço publicado), no lugar do endereço em que nada escuta.
- Passo novo, depois de "The app boots": cadastra uma conta por `POST /api/v1/auth/register` (o cadastro vale mesmo sem SMTP: a falha do email só vai ao log, `auth.service.ts`), marca o email como verificado direto no PostgreSQL do teste (`UPDATE users SET email_verified = true …` por `docker exec … psql`), entra, envia um JPEG por `curl -F image=@…` e confere 200, o `photoUrl` baixado sem sessão e o arquivo como WebP de 256×256.
- O JPEG de entrada e a leitura do resultado saem da própria imagem de produção (`docker run --rm -i "$IMAGE" node -e …` com o `sharp`), para o script não depender de ferramenta de imagem no runner; se isso não for possível, um JPEG pequeno em base64 no script e a conferência dos bytes do cabeçalho WebP.
- O comentário do topo do script e o `cleanup` ganham o RustFS. O `Dockerfile` só muda se o `sharp` não carregar na imagem (`task.md`, Limites da task); nesse caso a mudança é a menor que o faz carregar, e vai descrita no retorno.

**Fica para a `integrate`:** `docs/api/reference/` (o catálogo com o `storage_unavailable`, a saúde, o documento da feature `storage`).

## Passos

1. **Aceitação, um teste por cenário, com o ID no nome**, em `apps/api/test/users-photo.e2e-spec.ts`, contra o RustFS do global setup. O bucket que falha é o disco do app (`app.get(Storage).disk('images')`) com `put` ou `delete` espiados para rejeitar com um `StorageServiceError`, restaurados no `finally`, como o CA-11 já faz; o log é o `Logger.prototype.warn` espiado, como `account.service.spec.ts` faz com o `error`.
   - `CA-13`: com foto, `put` rejeita → 503 com o corpo do contrato (`type`, `title`, `status`, `detail`, `instance`), e `GET /users/me` com o `photoUrl` de antes, que ainda baixa com 200.
   - `CA-14`: com foto, `delete` rejeita → `DELETE` 204, `photoUrl` `null`, e uma chamada de `warn` com a mensagem do contrato e a `key` da foto.
   - `CA-15`: com foto, `delete` rejeita e `put` passa → 200 com um `photoUrl` novo, diferente do antigo e que baixa com 200, e o `warn` com a `key` da foto antiga.
   - `CA-16`: `UsersRepository.setPhotoKey` espiado para rejeitar → 500, `photoUrl` de antes, e a chave que o `put` recebeu (lida do spy, que chama o original) não existe mais no bucket (`disk.exists`).
   - `CA-17`: sem foto, dois `PUT` com imagens diferentes em `Promise.all` → os dois 200; das duas chaves que o `put` recebeu, só uma existe no bucket, e é a do `photoUrl` de `GET /users/me`. O teste afirma que as duas chaves são diferentes, para a conferência não passar com um envio só.
   - `CA-18`, em `apps/api/test/health.e2e-spec.ts` (ou o arquivo que já testa `/ready`): um app com o `storage` apontado para um endereço em que nada escuta, e o banco de pé → `GET /ready` 200.

   Ao fim: CA-13, CA-14 e CA-15 falham pelo motivo certo (500 no lugar do 503, 500 no lugar do 204 e do 200); CA-16, CA-17 e CA-18 podem já passar com o código da `02`, e ficam como prova.
2. **Unitários** em `image-storage.service.spec.ts`, com o `InMemoryDisk`: `put` que rejeita vira `StorageUnavailableError` e `saveKey` não é chamado; `delete` que rejeita em `replace` e em `remove` resolve com o valor salvo e chama `warn` com a chave; `saveKey` que rejeita com o `delete` da limpeza também rejeitando relança o erro de `saveKey` e chama `warn` com a chave nova.
3. **Implementação:** os erros, o service, o módulo e o `@ApiServiceUnavailableResponse`. Ao fim: os passos 1 e 2 passam.
4. **`pnpm generate`.** Ao fim: `test/openapi.e2e-spec.ts` passa e o 503 está nas respostas do `PUT /users/me/photo` no documento.
5. **CA-29:** o `smoke.sh` com o RustFS e o envio. Ao fim: `docker build --file apps/api/Dockerfile --tag template-nest-ai-api .` e `bash apps/api/test/image/smoke.sh template-nest-ai-api`, da raiz, saem com 0, com o passo novo na saída; a saída dos dois comandos é o que o retorno cita para a evidência do CA-29.
6. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade).

## Convenções

- **Nada de rede dentro da transação.** O `put` continua antes de `saveKey`, e toda remoção, depois (`docs/api/reference/banco-de-dados.md`, Transações).
- **A falha de um efeito depois do commit vai ao log e não muda a resposta**, com os identificadores e sem dado pessoal, como os emails de aviso (`docs/api/reference/organizacoes.md`, Emails de aviso). Aqui o nível é `warn` e o campo é `key`, como o contrato desta task fixa.
- **Erro novo do catálogo:** uma exceção do Nest com `errorCode`, respondida pelo `ProblemDetailsFilter` (`docs/api/reference/pipeline-http.md`, catálogo de problemas).
- **`storage` continua infraestrutura**, sem importar feature (`docs/api/reference/arquitetura.md`, Regras do dependency-cruiser).
- **O 503 é aditivo:** o commit é `feat(storage):`, sem `!` (`CONTRIBUTING.md`, Mudanças incompatíveis).

## Ações ⚠️ previstas

Nenhuma. O bucket fica fora da prontidão, como o `spec.md` manda; pô-lo lá é a ação ⚠️ que esta task não faz.
