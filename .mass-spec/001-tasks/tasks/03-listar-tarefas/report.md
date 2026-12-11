# Relatório de `03-listar-tarefas`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `4e874327684fe47c4d359ff9185ffa7ba1b40ab1`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-13 | Listar as tarefas da organização ativa | `apps/web/test/e2e/tasks-list.e2e-spec.ts`, "CA-13: lists the tasks of the active organization"; `task-list-view.spec.tsx`, `list-tasks.api.spec.ts` e `task.spec.ts` nos unitários | atendido | `evidence/CA-13.md` |
| CA-14 | Lista sem tarefas | `apps/web/test/e2e/tasks-list.e2e-spec.ts`, "CA-14: tells when the organization has no task"; `task-list-view.spec.tsx` | atendido | `evidence/CA-14.md` |
| CA-15 | Tarefas sem organização | `apps/web/test/e2e/tasks-list.e2e-spec.ts`, "CA-15: tells when the account has no organization" | atendido | `evidence/CA-15.md` |
| CA-20 | Lista com o email não verificado | `apps/web/test/e2e/tasks-list.e2e-spec.ts`, "CA-20: asks an account not verified to confirm its email"; `list-tasks.api.spec.ts` (403 `email_unverified`) | atendido | `evidence/CA-20.md` |
| CA-22 | Ir ao login e voltar | `apps/web/test/e2e/tasks-list.e2e-spec.ts`, "CA-22: goes to the login and comes back" | atendido | `evidence/CA-22.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na raiz da worktree, no commit avaliado, sem o cache do Turborepo (`--force`). Todos com saída 0.

| Check | Resultado |
|---|---|
| `pnpm lint` | passou: oxlint, `check-types`, `lint:arch` (web: 264 módulos, nenhuma violação) e Prettier |
| `pnpm build` | passou |
| `pnpm test` | passou: API 97 testes, web 348 testes em 56 arquivos |
| `pnpm test:int` | passou: 61 testes em 9 arquivos |
| `pnpm test:e2e` | passou: API 172 testes, web 178 testes (os 6 de `tasks-list.e2e-spec.ts` incluídos) |

## Desvios do contrato ou do plano

- Um `organizationId` que não é UUID responde 400 `validation_error` nas rotas de tarefas da API falsa, antes do 404 `organization_not_found` que a ordem do contrato poria primeiro. Segue `docs/api/reference/tarefas.md`, que o contrato cita como fonte; um UUID de organização desconhecida responde 404. Não reprovou; convém fixar a leitura no contrato.
- A linha da lista mostra o prazo como "Prazo: 24/12/2026 09:00"; o rótulo não está no plano.
- Os estados sem lista (sem organização, email não verificado, API fora do ar, `choose`) têm o `h1` "Tarefas"; o plano não o descreve.

## Observações de convenção

- As rotas `POST`, `GET :id`, `PATCH` e `DELETE` de tarefas da API falsa não têm teste automatizado no repositório; os arquivos de dados que as usam são das tasks seguintes. Foram conferidas pelo script `evidence/support/fake-api-contract.sh`.
- Para quem não é membro e manda um body inválido, a API falsa responde 404 (ordem do contrato) e a API real, 400 (validação antes do service). Sem efeito nos cenários.
- `list-tasks.api.ts` tem `import 'server-only'` sem ler cookie nem criar o cliente, como os outros arquivos `*.api.ts` de `features/`.
- As demais estão em `reviews/round-01.md`.

## Pendências

- `apps/web/src/lib/session/active-organization.ts` é um stub: no merge, o arquivo da `01-organizacao-ativa` o substitui inteiro (`breakdown.md`, Plano de integração). Até lá, a organização ativa é a primeira da conta, e o estado `choose` da página não é exercitado.
- O link **Nova tarefa** e o link de cada título apontam para `/tasks/new` e `/tasks/<id>`, rotas das tasks `05` e `06`, que ainda não existem.
- O estado de API fora do ar da lista (CA-21) está implementado, sem teste nesta task.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma. A rodada 01 foi aceita sem correção.
