# Relatório de `10-web-zona-de-perigo`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `82e8ed4a356674598f66e00064338cc4414a7751`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-36 | A Zona de perigo bloqueada | `apps/web/test/e2e/account-danger.e2e-spec.ts` › `CA-36 (005-conta-redesign): the Danger zone blocked` | atendido | `evidence/CA-36.md` |
| CA-37 | Excluir a conta pelo web | `apps/web/test/e2e/account-danger.e2e-spec.ts` › `CA-37 (005-conta-redesign): deletes the account through the web` | atendido | `evidence/CA-37.md` |
| CA-38 | A senha errada no diálogo de exclusão | `apps/web/test/e2e/account-danger.e2e-spec.ts` › `CA-38 (005-conta-redesign): the wrong password in the dialog of the deletion` | atendido | `evidence/CA-38.md` |
| CA-40 | Acessibilidade da área da conta | `apps/web/test/e2e/account-a11y.e2e-spec.ts` › `CA-40 (005-conta-redesign): the area of the account has no violation` (dois temas). Complementam: `account-danger.e2e-spec.ts` › `the tab Danger zone has no violation` e `"Excluir conta" under the pointer keeps the contrast` (dois temas) | atendido | `evidence/CA-40.md` |

## Checks

Rodados pelo verificador no `HEAD` `82e8ed4`, com `apps/web/.next` apagado e `pnpm exec turbo run build --force` (saída 0):

| Check | Saída | Observação |
|---|---|---|
| `pnpm lint` | 0 | |
| `pnpm build` | 0 | |
| `pnpm test` | 0 | API 181, web 950 |
| `pnpm test:int` | 0 | |
| `pnpm test:e2e --env-mode=loose` (`E2E_WEB_PORT=3930`, `E2E_FAKE_API_PORT=4930`) | 0 | API 272, web 421 |

## Desvios do contrato ou do plano

- A task não tem contrato.
- A Q-10-002 aprovou uma ação ⚠️ fora do plano original: corrigir o hover escuro na variante `destructive` compartilhada de `src/components/ui/button.tsx`. A mudança também alcança os botões destrutivos de organizações e, pela Q-10-003, os de tarefas. Os e2e dessas áreas passam sem mudar asserção.
- `EndRefusedSession` foi extraído para `src/features/account/end-refused-session.tsx`, e `sessions/account-sessions.tsx` passou a usá-lo. O plano não previa isso, mas o comportamento não mudou.
- Os quadros foram lidos pelas capturas aprovadas da `01-design`, não pelo MCP do Figma. Conferi as telas com elas na rodada 01.

## Observações de convenção

- As sobrescritas locais do diálogo de excluir a conta (`bg-transparent` no rodapé e `dark:bg-destructive/10` no botão) ainda são necessárias. Sem elas, o botão em repouso no tema Escuro fica com 4,17:1 ou 3,79:1. Por isso ficaram, como a Q-10-002 permite.
- `button.tsx` foi editado à mão, com um comentário que avisa. Um `shadcn add --overwrite` desfaria a mudança, e isso não está em `docs/web/reference/componentes.md`.
- Depois da exclusão, só o cookie `__Host-Http-organization` fica, como no logout.
- A primeira linha do comentário de `danger-card.tsx` passa de 80 colunas. O Prettier não mexe em comentários.

## Pendências

- **Organizações, tema Escuro, já existia antes desta task:** no diálogo "Excluir a Acme?", com o nome digitado, o botão "Excluir" tem 3,79:1 em repouso e 4,46:1 em hover. O AA pede 4,5:1. A causa é o rodapé `bg-muted/50` com o `dark:bg-destructive/20` da variante. O `organization-a11y.e2e-spec.ts` não pega o caso porque roda o axe com o botão desabilitado. Fica para o usuário decidir, numa task de organizações ou na integração. Detalhes em `reviews/round-02.md`.
- Para a fase `integrate`, em `docs/web/reference/testes.md`, Acessibilidade: citar o `violationsOnHover()` e ajustar a frase "o hover dos botões também passa no contraste AA", que não vale para o diálogo acima. Em `docs/web/reference/componentes.md`: registrar que a variante `destructive` do `button.tsx` foi mudada à mão.
- Q-10-003: o usuário ainda precisa revisar a mudança do hover escuro do botão destrutivo de tarefas.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- **Rodada 01** (`0fffcfd`): CA-36, CA-37 e CA-38 atendidos e CA-40 não atendido. O `violationsOf()` afastava o ponteiro e escondia o hover do botão destrutivo no tema Escuro abaixo do AA: 3,48:1 no diálogo e 3,89:1 no cartão.
- **Rodada 02** (`82e8ed4`): o `page.mouse.move(0, 0)` saiu do `violationsOf()`. A variante `destructive` clareia o texto no hover escuro (Q-10-002 e Q-10-003). Entrou o `violationsOnHover()` em `support.ts`, com os testes do botão do cartão e do diálogo em hover nos dois temas, e o `tasks-a11y` passou a usá-lo. Os quatro cenários ficaram atendidos.
