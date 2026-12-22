# Relatório de `07-organizacao-e-conta`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `30393eadcd4f01963149af6497aa3b3148aa2820`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-09 | Abas sublinhadas | `apps/web/test/e2e/organization-account-layout.e2e-spec.ts`, "CA-09: the tab in sight is underlined…"; `link-tabs.spec.tsx` | atendido | `evidence/CA-09.md` |
| CA-14 | "Você" como selo na tabela de membros | `apps/web/test/e2e/organization-account-layout.e2e-spec.ts`, "CA-14: the row of the account shows its name and, by it, the badge \"Você\""; `member-table.spec.tsx`, `member-cards.spec.tsx` | atendido | `evidence/CA-14.md` |
| CA-18 | Segurança em cards | `apps/web/test/e2e/organization-account-layout.e2e-spec.ts`, "CA-18: the tab Security has the card \"Senha\" and the card \"Sessões ativas\"…"; `settings-card.spec.tsx` | atendido | `evidence/CA-18.md` |
| CA-19 | Geral da organização em cards | `apps/web/test/e2e/organization-account-layout.e2e-spec.ts`, "CA-19: the tab General has the card \"Nome\"…"; `organization-general.spec.tsx` | atendido | `evidence/CA-19.md` |
| CA-20 | Zona de perigo da organização numa caixa só | `apps/web/test/e2e/organization-account-layout.e2e-spec.ts`, "CA-20: the actions of the Danger zone are rows of one box…"; `danger-card.spec.tsx` | atendido | `evidence/CA-20.md` |
| CA-23 | Alvos de 44px no celular | `apps/web/test/e2e/mobile-targets.e2e-spec.ts`, "CA-23: the controls of the tasks and of the tab Members are at least 44px tall on a phone" (e os 3 testes vizinhos do arquivo) | atendido | `evidence/CA-23.md` |
| CA-73 | Enviar a foto pelo botão do avatar do cabeçalho | `apps/web/test/e2e/organization-account-layout.e2e-spec.ts`, "CA-73: \"Enviar foto\" over the corner of the avatar…"; `image-upload-block.spec.tsx` | atendido | `evidence/CA-73.md` |
| CA-74 | Trocar ou remover a foto pelo menu do avatar | `apps/web/test/e2e/organization-account-layout.e2e-spec.ts`, "CA-74: \"Alterar foto\" opens the menu…"; `image-upload-block.spec.tsx`; `account-photo.e2e-spec.ts` (CA-32, CA-33 da 006) | atendido | `evidence/CA-74.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador da raiz da worktree, com `apps/web/.next` apagado, as portas 3937/4937 livres e sem cache (`Cached: 0` em todos):

| Check | Resultado |
|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` + `pnpm exec prettier --check .` (o `pnpm lint`) | passou |
| `pnpm exec turbo run build --force` (o `pnpm build`) | passou |
| `pnpm exec turbo run test --force` (o `pnpm test`) | passou: api 223, web 1184 |
| `pnpm test:int` | passou: 108 |
| `E2E_WEB_PORT=3937 E2E_FAKE_API_PORT=4937 pnpm exec turbo run test:e2e --force` (o `pnpm test:e2e`) | passou: api 309, web 559, sem flaky |

## Desvios do contrato ou do plano

- Contrato: nenhum (a task não expõe contrato).
- Plano:
  - `AVATAR_CELL` e `LINE_CELL` ficam num arquivo novo, `apps/web/src/components/layout/area-header.tsx`, com o `AreaHeader` comum aos dois cabeçalhos, e não em `image-upload-block.tsx`, como o plano previa.
  - Vários e2e e unitários que o passo 9 do plano listava para ajuste não precisaram mudar, e passam como estão.
- Decisões do plano tomadas pela opção recomendada, para o relatório final:
  - cards sem descrição e sem dica;
  - CA-73 em `/account`;
  - "Convidar" no celular na linha de ações do alto;
  - barra do celular de 48px;
  - abas de 36px no computador;
  - "Encerrar as outras" no rodapé do card.

## Observações de convenção

- `apps/web/test/e2e/support.ts`: os helpers novos estão no fim. Mas o `field` existente mudou (`:not(section)`), e o `violationsOf` passou a chamar o helper novo `animationsEnd`: são edições no meio do arquivo, um ponto de conflito no merge.
- O comentário de `sidebar-toggle.tsx` tem uma linha acima de 80 colunas. O Prettier aceita.

## Pendências

Nenhuma.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

1 rodada (`reviews/round-01.md`): os oito cenários atendidos, sem correção.
