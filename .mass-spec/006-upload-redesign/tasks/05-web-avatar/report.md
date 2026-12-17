# Relatório de `05-web-avatar`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `0b7b50ac046e0de4e0752231d2278bf829a4f96e`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-44 | Imagem que não carrega volta às iniciais | `apps/web/test/e2e/avatars.e2e-spec.ts`, "CA-44: the avatar of a photo that does not load shows the initials"; unitários `person-avatar.spec.tsx` e `organization-avatar.spec.tsx` | atendido | `evidence/CA-44.md` |
| CA-45 | Foto e logo nas listas do web | `apps/web/test/e2e/avatars.e2e-spec.ts`, "CA-45: the members and the list show the photo, the initials and the logo"; `list-members.api.spec.ts` e `list-organizations.api.spec.ts` (05-web-avatar) | atendido | `evidence/CA-45.md` |
| CA-46 | A imagem do avatar é decorativa | `apps/web/test/e2e/avatars.e2e-spec.ts`, "CA-46: the image of the avatar is decorative, and the name is read once" (com o axe); `person-avatar.spec.tsx` (aria-hidden) | atendido | `evidence/CA-46.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree da task, no commit `0b7b50a`, com `apps/web/.next` apagado e o build forçado. Lint e unitários foram rodados com `turbo --force`, para não serem replay de cache.

| Check | Resultado |
|---|---|
| `pnpm lint` | 0 |
| `pnpm build` | 0 |
| `pnpm test` | 0: API 214, web 959 |
| `pnpm test:int` | 0: 103 |
| `E2E_WEB_PORT=3925 E2E_FAKE_API_PORT=4925 pnpm test:e2e` | 0: API 290, web 425, entre eles os 4 de `avatars.e2e-spec.ts` |

## Desvios do contrato ou do plano

Nenhum em relação ao contrato. Do plano, o passo 5 (conferência contra os frames do Figma) não foi conferido nesta verificação: o briefing não pede essa conferência.

## Observações de convenção

- O logo usa `bg-muted` atrás da imagem, para um logo com transparência. É coerente com o fundo das iniciais.
- `AssigneeOption` e `TransferCandidate` herdam `photoUrl?` de `PersonAccount` sem usá-lo: as telas deles continuam só com texto, como decidido no gate da onda 2.

## Pendências

Nenhuma da task. A documentação (`docs/web/reference/componentes.md` e `testes.md`) cai na fase `integrate`, segundo o `breakdown.md`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, sem correção: `reviews/round-01.md`. Na evidência `CA-46.md`, a execução 2 (saída 1) foi um erro da checagem do script do verificador, que contou o nome no snapshot da linha inteira, onde o nome da linha repete o da célula. A execução 3, com a checagem corrigida, dá saída 0.
