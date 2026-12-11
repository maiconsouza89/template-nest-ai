# Relatório de `01-organizacao-ativa`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `27ccb2ada79ff1073affac35f6f0173ab07ffb28`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-01 | Login com uma organização a torna ativa | `apps/web/test/e2e/active-organization.e2e-spec.ts`, "CA-01: with one organization, it is the active one after the login"; a decisão em `apps/web/src/lib/session/active-organization-choice.spec.ts` | atendido | `evidence/CA-01.md` |
| CA-02 | Login com várias organizações abre o modal | `apps/web/test/e2e/active-organization.e2e-spec.ts`, "CA-02: with several organizations, the login opens the dialog to choose one" | atendido | `evidence/CA-02.md` |
| CA-03 | O modal não fecha sem escolha | `apps/web/test/e2e/active-organization.e2e-spec.ts`, "CA-03: the dialog does not close without a choice" | atendido | `evidence/CA-03.md` |
| CA-05 | Login sem organização | `apps/web/test/e2e/active-organization.e2e-spec.ts`, "CA-05: with no organization, the header shows none and no dialog opens" | atendido | `evidence/CA-05.md` |
| CA-12 | Menu Tarefas no cabeçalho | `apps/web/test/e2e/active-organization.e2e-spec.ts`, "CA-12: the header links to the tasks, only with a session" | atendido | `evidence/CA-12.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados da raiz da worktree, no commit `27ccb2a`, todos com saída 0:

- `pnpm lint`: passou (cache do Turborepo, mesmas entradas).
- `pnpm build`: passou (cache do Turborepo).
- `pnpm test`: passou (cache do Turborepo); os 14 testes de `active-organization-choice.spec.ts` também passaram rodados à parte (`evidence/CA-01.md`).
- `pnpm test:int`: passou.
- `E2E_WEB_PORT=3911 E2E_FAKE_API_PORT=4911 pnpm test:e2e`: passou; o e2e do web rodou de fato, 180 testes; o da API veio do cache.

Um e2e antigo é instável (veja Pendências): falhou em execuções extras, não na do check.

## Desvios do contrato ou do plano

- O `Set-Cookie` traz também `Expires`, que o exemplo do contrato não mostra: o Next o acrescenta a todo cookie com `maxAge`. Os atributos do contrato estão todos lá.
- O diálogo usa `open` fixo, sem o `onOpenChange` que o plano previa; Esc e o clique fora não o fecham (conferido por fora do teste, com esperas).
- `'/tasks' as Route` em `user-menu.tsx`, até a `03-listar-tarefas` criar a página.
- Dois arquivos fora das áreas da task no `breakdown.md`: `apps/web/test/e2e/support.ts` (o `signIn()` escolhe a primeira organização quando a conta tem várias) e `apps/web/turbo.json` (`E2E_*` no `passThroughEnv` do `test:e2e`). As duas mudanças são necessárias à entrega.
- O e2e de CA-05 entra pelo cadastro (`signUp()`), como o plano previa, e não pelo login; o login de uma conta sem organização foi conferido por fora.

## Observações de convenção

Nenhuma regra das listas foi violada. As observações completas estão em `reviews/round-01.md`.

## Pendências

- `apps/web/test/e2e/organization-members.e2e-spec.ts:48` ("CA-16: asks before removing") é instável, com `document-title` no axe: 1 falha em 120 no commit base `cc0d6ec` e 2 em cerca de 41 execuções nesta unidade. O defeito é anterior à unidade; a amostra não diz se ela piorou a taxa. Pode derrubar o `pnpm test:e2e` na integração.
- No merge com a `03-listar-tarefas`, conferir `apps/web/test/e2e/support.ts`: a mudança do `signIn()` fica no meio do arquivo.
- O cookie da organização só é apagado no `logout()` do menu; `endRefusedSession()` e os outros usos de `signOut()` o deixam. O login ainda não o grava nem troca: é da `02-acompanhar-mudancas`.
- `syncActiveOrganization()` ainda não tem quem a chame: só a decisão pura dela foi testada.
- A primeira execução de `evidence/CA-01.md` tem saída 1: o comando rodou a suíte inteira por engano e pegou o e2e instável acima; as execuções seguintes do cenário passam.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, aceita sem correção.
