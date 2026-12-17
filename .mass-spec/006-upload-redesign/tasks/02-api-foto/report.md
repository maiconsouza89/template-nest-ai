# Relatório de `02-api-foto`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `71ef0b5a519e21a51b5dbff91c3abcfce45d3b7d`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-01 | Enviar a foto | `users-photo.e2e-spec.ts` › CA-01 | atendido | `evidence/CA-01.md` |
| CA-02 | A foto gravada é um WebP de 256×256 público | `users-photo.e2e-spec.ts` › CA-02 | atendido | `evidence/CA-02.md` |
| CA-03 | A foto gravada não tem metadados | `users-photo.e2e-spec.ts` › CA-03 | atendido | `evidence/CA-03.md` |
| CA-04 | Foto que não é quadrada é cortada no centro | `users-photo.e2e-spec.ts` › CA-04 | atendido | `evidence/CA-04.md` |
| CA-05 | Trocar a foto apaga a anterior | `users-photo.e2e-spec.ts` › CA-05 | atendido | `evidence/CA-05.md` |
| CA-06 | Remover a foto | `users-photo.e2e-spec.ts` › CA-06 | atendido | `evidence/CA-06.md` |
| CA-07 | Remover sem foto | `users-photo.e2e-spec.ts` › CA-07 | atendido | `evidence/CA-07.md` |
| CA-08 | Arquivo que não é JPEG, PNG nem WebP é recusado | `users-photo.e2e-spec.ts` › CA-08 (SVG, GIF, texto `foto.png`) | atendido | `evidence/CA-08.md` |
| CA-09 | Arquivo maior que 2 MB é recusado | `users-photo.e2e-spec.ts` › CA-09 | atendido | `evidence/CA-09.md` |
| CA-10 | Envio sem o campo image | `users-photo.e2e-spec.ts` › CA-10 | atendido | `evidence/CA-10.md` |
| CA-11 | Conta sem email verificado não envia nem remove | `users-photo.e2e-spec.ts` › CA-11 | atendido | `evidence/CA-11.md` |
| CA-24 | A foto aparece em toda pessoa | `organizations.e2e-spec.ts` › CA-24 e `tasks.e2e-spec.ts` › CA-24 | atendido | `evidence/CA-24.md` |
| CA-28 | O ambiente local fica pronto pelo Compose | manual: clone novo, Compose, `db:migrate`, `start:dev`, `curl -F` (`ca28.sh`) | atendido | `evidence/CA-28.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador no commit `71ef0b5`, sem o cache do Turborepo (`TURBO_FORCE=true`), todos com saída 0:

| Check | Resultado |
|---|---|
| `pnpm lint` | 0 (oxlint, tsc, dependency-cruiser, Prettier) |
| `pnpm build` | 0 |
| `pnpm test` | 0: API 214, web 950 |
| `pnpm test:int` | 0: 103 |
| `pnpm test:e2e` | 0: API 290, web 421 (Playwright) |

`pnpm generate` não muda `apps/api/openapi.json` nem `apps/web/src/lib/api/schema.d.ts`.

## Desvios do contrato ou do plano

- Contrato: nenhum. O exemplo de `UserResponse` mantém o `updatedAt` de antes (`2026-12-01…`, o contrato traz `2026-12-18…`); o `photoUrl` bate.
- Plano: `rustfs-setup` cria o bucket e a política a cada `up`, mas fica de pé com `healthcheck` em vez de `restart: "no"`, porque `docker compose up --wait` falha num serviço que sai (declarado pelo implementador). As duas ações ⚠️ (Multer em memória; 422 em vez de 413) estão nas Ações ⚠️ previstas do plano.

## Observações de convenção

- `image-upload.ts` acrescenta `fields: 5`, `fieldSize: 1024` e `parts: 6` aos limites do Multer: mais de cinco campos de texto dão 400. Fora do contrato e do `spec.md`; documentar na `integrate`.
- `tasks.repository.ts` reexporta `Person` entre as linhas de `import`.
- O spec diz "serviço de uso único" para o setup do bucket; o `rustfs-setup` fica rodando (ver Desvios). Vale levar ao usuário.

## Pendências

- Da `integrate`: o ADR do armazenamento, `docs/api/reference/` (usuários, configuração, testes, catálogo com `invalid_image`, a feature `storage`) e o how-to de produção, como o plano prevê.
- Não conferido: o RustFS do Testcontainers num runner do GitHub Actions (plano, RustFS, "Não conferido").

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 1 (`71ef0b5`): todos os cenários atendidos; nenhuma correção. As execuções 1 e 2 de `evidence/CA-28.md` falharam pelo ambiente do verificador (porta 55432 reservada no WSL; o script não guardava o cookie da sessão); a 3 passou.
