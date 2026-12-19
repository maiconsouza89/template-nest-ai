# Relatório de `06-toasts`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `c9b6831ee6a1e963a16bacd30a70427110a00920`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-38 | Toast de sucesso com JavaScript | `apps/web/test/e2e/toasts.e2e-spec.ts`, "CA-38: tells the task created in a toast at the bottom right, and takes the notice out of the URL"; unitário `src/components/feedback/notice-toast.spec.tsx` | atendido | `evidence/CA-38.md` |
| CA-39 | O toast some sozinho | `apps/web/test/e2e/toasts.e2e-spec.ts`, "CA-39: the toast leaves by itself after 5 seconds" | atendido | `evidence/CA-39.md` |
| CA-40 | Recarregar não mostra o toast de novo | `apps/web/test/e2e/toasts.e2e-spec.ts`, "CA-40: a reload does not show the toast again"; unitário `notice-toast.spec.tsx` ("shows nothing when the URL no longer has the notice") | atendido | `evidence/CA-40.md` |
| CA-41 | Sem JavaScript, o aviso fica na página | `apps/web/test/e2e/toasts.e2e-spec.ts`, "without JavaScript › CA-41: the notice stays in the content of the page"; unitário `notice-toast.spec.tsx` (o alerta no `<noscript>`) | atendido | `evidence/CA-41.md` |
| CA-42 | Aviso que não é de sucesso fica na página | `apps/web/test/e2e/toasts.e2e-spec.ts`, "CA-42: a notice that is not a success stays in the content of the page" | atendido | `evidence/CA-42.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Todos rodados pelo verificador, da raiz da worktree, no commit `c9b6831`:

| Check | Resultado |
|---|---|
| `pnpm lint` (os passos do turbo também com `--force`) | passou: oxlint, eslint, tsc, dependency-cruiser e Prettier |
| `pnpm build --force`, com `apps/web/.next` apagado antes | passou |
| `pnpm test` (`--force`) | passou: API com 223 testes, web com 1056 |
| `pnpm test:int` (`--force`) | passou: 108 testes |
| `E2E_WEB_PORT=3936 E2E_FAKE_API_PORT=4936 pnpm test:e2e` (`--force`) | passou: API com 309 testes, web com 476 (os 12 de `toasts.e2e-spec.ts` entre eles) |

## Desvios do contrato ou do plano

- O `contract.md` e o CA-41 do `spec.md` falam em `/account/profile`, mas a aba Perfil fica em `/account` (`PROFILE_SAVED_PATH` é `/account?notice=profile-saved`). O teste e a implementação seguem o caminho real e a decisão Q-021 (3). O comportamento é o do contrato; só o caminho escrito no texto difere.
- Nenhum outro desvio. O plano listava `account-danger.e2e-spec.ts` entre os e2e a ajustar, mas ele não precisou mudar e passa.

## Observações de convenção

- O `sonner.tsx` ainda não tem as linhas dele em "O que o template mudou" (`docs/web/reference/componentes.md`). O `breakdown.md` leva isso para a fase `integrate`.
- Nos e2e ajustados, o `successToast` entrou fora da ordem alfabética nos imports de `./support`. O lint e o Prettier não reclamam.
- Em `task-delete.e2e-spec.ts`, "the notice goes away on a tab", a afirmação final agora já valeria antes de trocar de aba, porque com JavaScript o aviso não fica mais no conteúdo. Nenhuma afirmação foi tirada.

## Pendências

- Na fase `integrate`: documentar o `NoticeToast`, o `NoticeToaster` e as mudanças à mão no `sonner.tsx` em `docs/web/reference/componentes.md`, e alinhar `/account/profile` → `/account` no texto do CA-41 e do contrato.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 01 (`reviews/round-01.md`): todos os cenários atendidos, sem correção. Em `evidence/CA-40.md`, a execução 2 saiu com código 1 por causa do script de verificação (a API falsa já tinha a tarefa "Agendar reunião" de uma rodada anterior do script), e não do produto. A execução 3 repetiu com a API falsa reiniciada e passou.
