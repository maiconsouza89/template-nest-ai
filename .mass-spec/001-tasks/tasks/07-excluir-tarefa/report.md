# Relatório de `07-excluir-tarefa`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `21bcb17a3bbfb64b4e667d6714c72c00a8facaa7`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-32 | Excluir com confirmação | `apps/web/test/e2e/task-delete.e2e-spec.ts`, "CA-32: deletes the task, after the confirmation" | atendido | `evidence/CA-32.md` |
| CA-33 | Excluir uma tarefa que já não existe | `apps/web/test/e2e/task-delete.e2e-spec.ts`, "CA-33: tells the task no longer exists" | atendido | `evidence/CA-33.md` |
| CA-34 | Sem JavaScript | `apps/web/test/e2e/task-delete.e2e-spec.ts`, "without JavaScript › CA-34: asks for JavaScript" | atendido | `evidence/CA-34.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador, da raiz da worktree, no commit `21bcb17`:

- `pnpm lint`: passou (oxlint, tsc, dependency-cruiser sem violação, Prettier).
- `pnpm build --force`, depois de apagar `apps/web/.next`: passou.
- `pnpm test`: passou (API 97, web 465).
- `pnpm test:int`: passou (61, PostgreSQL em container).
- `E2E_WEB_PORT=3917 E2E_FAKE_API_PORT=4917 pnpm test:e2e`: passou (API 172, web 219).

## Desvios do contrato ou do plano

- Sem contrato. Do plano: o `action-refused` de `detail/task-notice.tsx` não tem o link **Ir para a conta** no `email_unverified`, e o e2e "asks for a verified email to delete" confere "Confirme seu email para ver as tarefas." (o erro da própria página, que também recebe o 403 no `GET`) em vez do "mudar as tarefas" do plano. Sem efeito visível hoje: a página não chega a mostrar o aviso nesse caso.

## Observações de convenção

- `detail/task-notice.tsx` e `navigation.ts` não ficaram só com acréscimos no fim: o `TaskNotice`, o import do `lucide-react` e o comentário "None yet" do grupo `/tasks` mudaram, nas mesmas linhas que a `05-criar-tarefa` muda. Conflito de merge previsto, de resolução simples.
- "Voltar" é link, não botão, como pede a Confirmação de `docs/web/reference/organizacoes.md`.

## Pendências

- Na integração com a `05-criar-tarefa`, resolver o conflito em `apps/web/src/lib/navigation.ts` (comentário do grupo `/tasks`) e em `apps/web/src/features/tasks/detail/task-notice.tsx` (imports), mantendo os casos das duas.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 01: aceita, sem correções (`reviews/round-01.md`).
