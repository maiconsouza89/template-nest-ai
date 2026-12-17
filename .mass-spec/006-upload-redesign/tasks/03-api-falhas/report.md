# Relatório de `03-api-falhas`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `7214b58056907fbf2f95d57e6b636e323d62c67e`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-13 | Bucket fora do ar no envio | `apps/api/test/users-photo.e2e-spec.ts` "CA-13: …"; `apps/api/src/storage/image-storage.service.spec.ts` (put que rejeita); `evidence/support/bucket-down.sh` (imagem de produção, RustFS pausado) | atendido | `evidence/CA-13.md` |
| CA-14 | Remover com o bucket fora do ar | `apps/api/test/users-photo.e2e-spec.ts` "CA-14: …"; `apps/api/src/storage/image-storage.service.spec.ts` (`remove` loga a chave); `evidence/support/bucket-down.sh` (imagem de produção, RustFS pausado) | atendido | `evidence/CA-14.md` |
| CA-15 | Falha ao apagar a foto antiga não desfaz a troca | `apps/api/test/users-photo.e2e-spec.ts` "CA-15: …"; `apps/api/src/storage/image-storage.service.spec.ts` (`replace` loga a chave antiga) | atendido | `evidence/CA-15.md` |
| CA-16 | Falha no banco depois do upload apaga o arquivo novo | `apps/api/test/users-photo.e2e-spec.ts` "CA-16: …"; `apps/api/src/storage/image-storage.service.spec.ts` (`saveKey` e a limpeza falhando) | atendido | `evidence/CA-16.md` |
| CA-17 | Envios simultâneos deixam uma foto só | `apps/api/test/users-photo.e2e-spec.ts` "CA-17: …" | atendido | `evidence/CA-17.md` |
| CA-18 | A prontidão ignora o bucket | `apps/api/test/health.e2e-spec.ts` "CA-18: …"; `evidence/support/bucket-down.sh` (imagem de produção, RustFS pausado) | atendido | `evidence/CA-18.md` |
| CA-29 | A imagem de produção trata a imagem | `apps/api/test/image/smoke.sh`, passo 5, depois do `docker build --file apps/api/Dockerfile` | atendido | `evidence/CA-29.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree da task, no commit `7214b58`, todos com saída 0:

| Check | Resultado |
|---|---|
| `pnpm lint` | 0 |
| `pnpm build` | 0 |
| `pnpm test` | 0 |
| `pnpm test:int` | 0 |
| `pnpm test:e2e` | 0 (API: 11 arquivos, 296 testes; web: 421 testes) |
| `docker build --file apps/api/Dockerfile` + `bash apps/api/test/image/smoke.sh` (CA-29) | 0, com o passo 5 do envio |

## Desvios do contrato ou do plano

- Contrato: nenhum. O contexto da linha de log é `ImageStorageService`, que o contrato deixa para o plano e o plano fixa.
- Plano: o 503 está declarado no decorator `@ImageUpload()` (`apps/api/src/storage/image-upload.ts`), e não no `users.controller.ts`, para a rota do logo da `04-api-logo` herdá-lo; `PROBLEM_DETAILS_CONTENT` foi extraído de `src/http/openapi.ts` para esse uso; `createTestApp` ganhou a opção `storage` (usada pelo CA-18); o comentário do job `image` do `.github/workflows/ci.yml` cita o envio. Nenhum viola regra; o `Dockerfile` não mudou.

## Observações de convenção

- A corrida do CA-17 está no e2e, como o plano aprovado manda, e não num `*.int-spec.ts` (`docs/api/reference/testes.md`); a trava de `setPhotoKey`, da `02-api-foto`, segue sem teste de corrida próprio na integração. A `04-api-logo` pode cobrir `setLogoKey` lá.
- CA-13 a CA-16 testados no unitário e no e2e (aceitação), uma duplicação aceitável.
- O commit `feat(storage):` também toca `src/health/` (só descrição e comentário).

## Pendências

- Da fase `integrate`, como o plano registra: o `storage_unavailable` no catálogo de `docs/api/reference/pipeline-http.md`, `saude.md` (o bucket fora da prontidão) e o documento da feature `storage`, com o timeout de 5 s e as 3 tentativas do `S3Disk`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 01 (`reviews/round-01.md`): todos os cenários atendidos na primeira verificação; nenhuma correção.
