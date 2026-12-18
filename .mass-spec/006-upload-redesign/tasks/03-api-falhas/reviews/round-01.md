# Rodada 01 de 03-api-falhas

## Veredito

- CA-13: atendido
- CA-14: atendido
- CA-15: atendido
- CA-16: atendido
- CA-17: atendido
- CA-18: atendido
- CA-29: atendido

## Achados

Nenhum. Conferido no commit `7214b58`, na worktree da task:

- **Cenários.** Cada um tem um teste com o ID no nome que exercita o Dado / Quando / Então, rodado isolado com `-t 'CA-NN:'` (saída `1 passed`, e não só o código 0): CA-13 a CA-17 em `apps/api/test/users-photo.e2e-spec.ts`, contra o RustFS do global setup; CA-18 em `apps/api/test/health.e2e-spec.ts`, com o app apontado para uma porta em que nada escuta; CA-13 a CA-16 também nos unitários de `image-storage.service.spec.ts` (13 passed). CA-17 afirma que as duas chaves enviadas são diferentes e que só a do `photoUrl` ficou no bucket; CA-16 lê a chave do `put` real e confere `disk.exists` falso.
- **Por fora do teste.** CA-29: `docker build` da imagem de produção e `smoke.sh` saem com 0, com o passo 5 (conta verificada envia um JPEG, `photoUrl` baixa sem sessão como `webp 256x256`). CA-13, CA-14 e CA-18 na imagem de produção com um RustFS 1.0.7 real e o container dele pausado (`evidence/support/bucket-down.sh`): o `PUT` respondeu 503 com o corpo do contrato em 15 s (3 tentativas de 5 s), o `photoUrl` ficou o de antes e a foto antiga ainda baixa; o `DELETE` respondeu 204, o `photoUrl` virou `null` e o log tem a linha `level` 40, `context` `ImageStorageService`, `msg` do contrato, a `key` e o `err` `StorageServiceError` de timeout; `GET /ready` respondeu 200 com só `database`. Isso confere também que a falha real de rede do `S3Disk` é um `StorageServiceError`, a premissa do código.
- **Contrato.** O corpo do 503 bate campo a campo com o exemplo; a linha de log tem `level`, `msg`, `key` e `err`; o contexto é `ImageStorageService`, como o plano fixa. No `openapi.json`, só o `PUT /api/v1/users/me/photo` tem 503 (o `DELETE` não), e o `schema.d.ts` mudou só nisso e na descrição do `/ready`; `test/openapi.e2e-spec.ts` passa.
- **Limites.** Nenhum teste existente perdeu asserção: o CA-11 só trocou o `try/finally` pelo `vi.restoreAllMocks()` do `afterEach`, com as mesmas afirmações. O bucket continua fora da prontidão; nenhum campo de resposta mudou; o `Dockerfile` não mudou. Nenhuma ação ⚠️.
- **Checks**, rodados por mim, todos com saída 0: `pnpm lint`, `pnpm build`, `pnpm test`, `pnpm test:int`, `pnpm test:e2e` (API 296 testes, web 421).

## Observações de convenção

- **Corrida no `*.int-spec.ts`** (`docs/api/reference/testes.md`, Camadas): o CA-17 prova a corrida no e2e, como o plano aprovado e o `breakdown.md` mandam, porque o resultado é o que fica no bucket. A trava de `UsersRepository.setPhotoKey` (da `02-api-foto`) segue sem um teste de corrida próprio no `users.repository.int-spec.ts`; não é desta task, mas vale para a `04-api-logo` não repetir a lacuna em `setLogoKey`.
- **"Cada regra testada uma vez, na camada mais barata"**: CA-13 a CA-16 estão no unitário e no e2e. O e2e é o teste de aceitação do cenário pedido pelo plano; a duplicação é aceitável.
- **Desvios do plano, sem regra violada:** o 503 está declarado no `@ImageUpload()` e não no controller, o que faz a `04-api-logo` herdá-lo sem código (melhor para o Limite "a 04 herda sem reescrever"); `PROBLEM_DETAILS_CONTENT` saiu de `http/openapi.ts` para ser reutilizado (`storage` → `http`, infraestrutura → infraestrutura, o dependency-cruiser passa); `createTestApp` ganhou a opção `storage`; o comentário do job `image` no `ci.yml` ganhou o envio.
- **Escopo do commit:** `feat(storage):` toca também `src/health/` (só descrição e comentário). Aceitável: a mudança de comportamento é do `storage`.
- O catálogo de problemas (`docs/api/reference/pipeline-http.md`) ainda não tem o `storage_unavailable`: fica para a fase `integrate`, como o plano e o `breakdown.md` registram.
