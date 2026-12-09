# Relatório de `04-remover`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `f031bcda077bac62064d696f5036799c4c233229`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-16 | Remover pede confirmação | `apps/web/test/e2e/organization-members.e2e-spec.ts`, `CA-16: asks before removing` | atendido | `evidence/CA-16-01.md`, `evidence/CA-16-02.md`, `evidence/CA-16-03.md` |
| CA-17 | Remover um membro | `apps/web/test/e2e/organization-members.e2e-spec.ts`, `CA-17: removes a member`; `remove-member.api.spec.ts` | atendido | `evidence/CA-17-01.md`, `evidence/CA-17-02.md`, `evidence/CA-17-03.md` |
| CA-18 | Voltar da confirmação não muda nada | `apps/web/test/e2e/organization-members.e2e-spec.ts`, `CA-18: going back changes nothing` | atendido | `evidence/CA-18-01.md`, `evidence/CA-18-02.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador no commit `f031bcd`, da raiz da worktree, sem cache do Turborepo (`--force`):

- `pnpm lint`: passou. Inclui oxlint, tsc, `lint:arch` e prettier.
- `pnpm build`: passou.
- `pnpm test`: passou, com web 215 testes e api 97.
- `pnpm test:int`: passou, com api 59.
- `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e`: passou, com api 164 e web 135.
- `pnpm generate`: não muda nenhum arquivo (a API não mudou).

## Desvios do contrato ou do plano

- O `ConfirmCard` aparece na área de ações da linha, ao lado do email e do papel, e não substitui o item inteiro. O cenário é atendido.
- O implementador mudou duas coisas fora do desenho do plano, as duas com teste:
  - `problemMessage`, em `src/lib/api/problems.ts`, passa a ler só as chaves próprias do mapa.
  - A API falsa passa a recusar o cross-site em todo método que não seja GET ou HEAD.
- `organization-problems.ts` foi criado nesta task, no formato do contrato de `03-renomear` mais `member_not_found`, como o plano previa até o merge da 03. No merge da 03, o arquivo precisa ser reconciliado.

## Observações de convenção

- O link "Remover" e o "Voltar" mantêm só `membersCursor`. Quando `05-convidar` trouxer `invitationsCursor`, esse cursor se perde ao abrir ou fechar a confirmação.
- O e2e de CA-18 não confere a ausência de `role=alert` no `main`. A verificação por fora cobriu isso.
- Os detalhes estão em `reviews/round-01.md`.

## Pendências

- Q-04-001 vai ao gate final: o email dos avisos vem da query sem validação. As Decisões transversais aceitam isso. A revisão automática de segurança sugeriu três alternativas: validar o formato, assinar os parâmetros ou usar um cookie flash.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Houve uma rodada (`reviews/round-01.md`): os três cenários ficaram atendidos na primeira verificação, sem correção.
