# Relatório de `04-web-criar`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `684f67e39e26900c86f715abdfe900ad72f11909`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-17 | Criar com responsável e prazo sem hora | `apps/web/test/e2e/task-create.e2e-spec.ts`, "CA-17: creates with the assignee and a day with no time"; exercitado também por `evidence/support/exercise.mjs CA-17` | atendido | `evidence/CA-17.md` |
| CA-18 | Criar com prazo e hora | `apps/web/test/e2e/task-create.e2e-spec.ts`, "CA-18: creates with a day and a time"; `exercise.mjs CA-18` | atendido | `evidence/CA-18.md` |
| CA-19 | O seletor de responsável | `apps/web/test/e2e/task-create.e2e-spec.ts`, "CA-19: offers no assignee and each member, no assignee chosen"; `exercise.mjs CA-19` | atendido | `evidence/CA-19.md` |
| CA-20 | Nova tarefa sem JavaScript | `apps/web/test/e2e/task-create.e2e-spec.ts`, "without JavaScript › CA-20: asks for JavaScript"; `exercise.mjs CA-20` | atendido | `evidence/CA-20.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `684f67e`, com `apps/web/.next` apagado antes do build e as portas 3914/4914 livres:

| Comando | Resultado |
|---|---|
| `pnpm install --frozen-lockfile` | saída 0 |
| `pnpm exec turbo run lint check-types lint:arch --force`, `pnpm exec prettier --check .` | saída 0 e 0 |
| `pnpm lint` | saída 0 |
| `pnpm exec turbo run build --force` | saída 0 |
| `pnpm test` | saída 0: api 121 testes, web 571 |
| `pnpm test:int` | saída 0 |
| `E2E_WEB_PORT=3914 E2E_FAKE_API_PORT=4914 pnpm test:e2e` | saída 0: api 193, web 273 (os 17 de `task-create`, e o `task-edit` sem mudança) |

## Desvios do contrato ou do plano

- `apps/web/.dependency-cruiser.cjs`: a regra `flow-not-to-flow` passou a deixar um fluxo importar `features/<f>/form/`. O arquivo fica fora das Áreas da task, e a mudança não está nas Ações ⚠️ previstas. Sem ela, porém, a estrutura que o plano pede (`form/` importado por `create/` e pela `06`) não passa no `pnpm lint`. A exceção é estreita: `form/` continua sem poder importar um fluxo.
- `listAssignableMembers` devolve, na recusa, `{ ok: false, status, problem }`, e o contrato diz `{ ok: false, problem }`. É um superconjunto, e o gate usa o `status` para o 401. Sem a API, devolve `{ ok: false }`.

## Observações de convenção

- Comparado aos frames `new-task / date-picker-open / 1440` (`367:3069`), `assignee-open` (`367:2883`) e `no-javascript` (`367:3876`):
  - **Voltar às tarefas** fica abaixo do título e na cor do texto; no frame, acima do título e na cor primária. A ordem já era essa antes da task.
  - A barra do topo diz "Tarefas", e o frame "Nova tarefa". É o shell, fora da task.
  - A legenda do mês sai "dezembro 2026", e o frame tem "dezembro de 2026".
  - A Hora é o `<input type="time">` nativo, com o ícone à direita e "--:-- --".
  - A descrição da Hora quebra em duas linhas.
- `ui/select.tsx` e `ui/popover.tsx` ganharam a prop `container` à mão, com comentário; entram na tabela "O que o template mudou" de `docs/web/reference/componentes.md`.

## Pendências

- Na `integrate`, a documentação:
  - `docs/web/reference/tarefas.md`: Nova tarefa, Prazo, Sem JavaScript e Mensagens, com o 422 `assignee_not_member` no campo Responsável e a hora sem data recusada.
  - `arquitetura.md`: `/tasks/new` sai da lista de formulários fora do `<Suspense>`, e `form/` é parte da raiz da feature, com a exceção do dependency-cruiser.
  - `componentes.md`: os três campos e a prop `container` no Select e no Popover.
  - `testes.md`.
- Sem teste:
  - O formulário só com "Sem responsável" quando a API recusa os membros (ação ⚠️ prevista).
  - O estado `choose`, com o formulário atrás do modal. Falta um controle na API falsa.
- As diferenças visuais acima podem ir ao usuário, se o orquestrador as achar relevantes para "seguir os frames aprovados".

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, aceita sem correção.
