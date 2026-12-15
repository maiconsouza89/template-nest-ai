# Relatório de `05-web-area`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `a46774cd98274e3ecbd8bd08453a8a8fedbb87a6`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-12 | As abas por papel | `test/e2e/organization-detail.e2e-spec.ts` › CA-12: the tabs by role (e o clique entre abas, CA-06 nas quatro abas) | atendido | `evidence/CA-12.md` |
| CA-13 | Renomear na aba Geral | `test/e2e/organization-rename.e2e-spec.ts` › CA-13: renames in the tab General; `rename/actions.spec.ts`; `organization-notice.spec.tsx` | atendido | `evidence/CA-13.md` |
| CA-14 | A aba Geral para um member | `test/e2e/organization-detail.e2e-spec.ts` › CA-14: the tab General for a member; `detail/organization-general.spec.tsx` | atendido | `evidence/CA-14.md` |
| CA-32 | A área sem JavaScript | `test/e2e/organization-detail.e2e-spec.ts` › without JavaScript › CA-32: the area without JavaScript | atendido | `evidence/CA-32.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Da raiz da worktree, com `E2E_WEB_PORT=3915` e `E2E_FAKE_API_PORT=4915`, depois de apagar `apps/web/.next`:

- `pnpm lint`: 0. Também sem o cache do Turborepo (`pnpm exec turbo run lint check-types lint:arch --force`): 0.
- `pnpm exec turbo run build --force`: 0.
- `pnpm test`: 0 (web 685, api 135).
- `pnpm test:int`: 0 (88).
- `pnpm test:e2e`: 0 (api 222, web 306).

Os quatro cenários também foram exercitados por fora dos testes, no build standalone contra a API falsa, com as capturas em `evidence/`.

## Desvios do contrato ou do plano

- **Contrato:** nenhum desvio.
- **Plano:** `actionRefusedPath(…, 'forbidden')` sempre vai para a aba Geral, e o `redirectIfForbidden()` não recebe a aba de quem o chama, como o plano dizia. O motivo: depois de um `forbidden` o papel mudou, e a aba de origem pode ter sumido.
- **Plano:** o avatar do cabeçalho usa `className="size-10"`, e não `size="lg"`. O resultado visual é o do frame.

## Observações de convenção

- **O axe com erro de campo.** Os `violationsOf` de CA-09 e CA-10 de `organization-rename` foram para os testes de acessibilidade a 1440 e a 390px. Lá, o erro de campo vem do servidor, e não da validação do navegador.
- **A borda do botão outline.** **Ver suas organizações** usa `buttonVariants({ variant: 'outline' })` sem `cn()`, e no tema claro o botão fica sem borda. O mesmo padrão já existe em `features/tasks/detail/edit-task-link.tsx`.
- **Detalhes de forma.** Em `rename-organization-form.tsx`, o import troca `NAME_LIMITS` e `NAME_LABELS` de ordem. Em `rename/actions.ts`, uma linha do comentário passa da largura das outras.

## Pendências

Para a fase `integrate` documentar:

- Sem JavaScript, a página "Organização não encontrada" sai em branco (Ações ⚠️ previstas).
- A página não encontrada de uma aba responde HTTP 200, com `noindex`.
- O `forbidden` sempre volta para a aba Geral.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, aceita sem correção (`reviews/round-01.md`).
