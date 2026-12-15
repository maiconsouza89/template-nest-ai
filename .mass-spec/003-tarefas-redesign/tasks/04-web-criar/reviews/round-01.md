# Rodada 01 de 04-web-criar

## Veredito

- CA-17: atendido
- CA-18: atendido
- CA-19: atendido
- CA-20: atendido

## Achados

Nenhum cenário reprovado e nenhuma falha nos itens 4 a 7. Commit avaliado: `684f67e39e26900c86f715abdfe900ad72f11909` (HEAD da worktree), diff contra `476968e`.

**Cenários (itens 1 a 3)**

| Cenário | Teste | Rodado por mim | Exercitado por fora do teste |
|---|---|---|---|
| CA-17 | `task-create.e2e-spec.ts`, "CA-17: creates with the assignee and a day with no time": escolhe Bia no Responsável e o dia 24 no Calendar, sem hora; confere na API falsa `assignee` da Bia (pelo id lido de `GET /members`), `dueAt` `2026-12-25T02:59:00.000Z`, a URL `/tasks/<id>?notice=task-created` e o aviso visível | passa (evidência, execução 1) | `evidence/support/exercise.mjs` contra o build de produção e a API falsa em 3914/4914: tarefa gravada com Bia e `2026-12-25T02:59:00.000Z`, página da tarefa com "Tarefa Escrever o relatório criada" (execução 2); captura do Calendar aberto no Escuro (execução 3) |
| CA-18 | "CA-18: creates with a day and a time": dia 24 e hora 09:00, `dueAt` `2026-12-24T12:00:00.000Z` | passa | mesmo script: `dueAt` `2026-12-24T12:00:00.000Z`; captura no Claro |
| CA-19 | "CA-19: offers no assignee and each member, no assignee chosen": o gatilho mostra "Sem responsável"; as opções são exatamente `Sem responsável`, `ana@example.com`, `bia@example.com`, com `aria-selected="true"` em "Sem responsável" | passa | mesmo script, mesmas três afirmações; captura com a lista aberta |
| CA-20 | "CA-20: asks for JavaScript", com `javaScriptEnabled: false`, login de Ana (Acme ativa) pelo formulário: a mensagem visível e nenhum botão "Criar tarefa" visível | passa | mesmo script com JavaScript desligado; captura da página só com a mensagem |

Nenhum teste é trivial ou desviado: os quatro dirigem a tela pelo papel e rótulo, e o resultado é lido do estado da API falsa, não da tela.

**Contrato (item 4)**: `StatusSelect`, `AssigneeSelect` e `DueField` com as props do contrato (mais `id`, previsto no plano); "Sem responsável" com valor `""`; `toDueAt`/`toDueInputs` com os seis exemplos do contrato em `task-fields.spec.ts`; `TASK_PROBLEMS.assignee_not_member` = "Escolha um membro da organização", no campo `assigneeId` (`task-problems.spec.ts` e o e2e "refuses an assignee that left the organization, on its field"); `listAssignableMembers` pede `limit: 100` e devolve `{ id: userId, email }` em ordem de email. Consome do `02-api` só `assigneeId` e o 422, do `schema.d.ts` existente, sem mudá-lo.

**Limites (item 5)**: os testes que existiam no `task-create.e2e-spec.ts` continuam, só sem os IDs da `001-tasks` no nome (pedido do plano), e afirmam o mesmo ou mais (`assignee: null`, o responsável e o prazo mantidos na recusa do título, nenhum formulário sem organização). `task-fields.spec.ts` e `task-problems.spec.ts` só ganharam casos. `edit/` e `fake-api.ts` não mudam; o `task-edit.e2e-spec.ts` passa sem mudança. As quatro ações ⚠️ do diff (as duas dependências, sem formulário em `none`/`unavailable`, membros recusados sem mensagem, hora sem data recusada) estão em Ações ⚠️ previstas.

**Convenções (item 6)**: cumpridas as da área `apps/web` e as do plano (portas 3914/4914; campos novos no `FieldFrame`; `container` no `SelectContent` e no `PopoverContent`, com comentário; `form/` não importa fluxo e `create/` não importa `edit/`; o formulário dentro do `<Suspense>`, como o plano decide; `await connection()` no gate; axe com o Responsável e o Calendar abertos, nos temas Claro e Escuro; `TaskValues`, `toLocalInput` e o `toDueAt` de um argumento marcados para sair na `06`).

**Checks (item 7)**, rodados da raiz da worktree, cada código de saída gravado à parte, com `apps/web/.next` apagado antes do build e as portas 3914/4914 livres:

| Comando | Saída |
|---|---|
| `pnpm install --frozen-lockfile` | 0 |
| `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm exec prettier --check .` | 0 e 0 |
| `pnpm lint` | 0 |
| `pnpm exec turbo run build --force` | 0 |
| `pnpm test` | 0 (api 121, web 571) |
| `pnpm test:int` | 0 |
| `E2E_WEB_PORT=3914 E2E_FAKE_API_PORT=4914 pnpm test:e2e` | 0 (api 193, web 273, os 17 de `task-create` inclusive) |

## Observações de convenção

1. **Regra do dependency-cruiser mudada, fora das áreas da task.** `apps/web/.dependency-cruiser.cjs`, regra `flow-not-to-flow`, ganhou `'^src/features/$1/form/'` no `pathNot`: um fluxo pode importar `form/`. O arquivo não está nas Áreas da `04` (`breakdown.md`), e a mudança não está em Ações ⚠️ previstas. Não reprova porque o plano manda `form/` como subpasta "na raiz da feature" importada por `create/` (e pela `06`), e a regra antes tratava toda subpasta como fluxo: sem a exceção, o `pnpm lint` falha. Conferi que a exceção é estreita: `form/` continua sem poder importar um fluxo. Na `integrate`, `docs/web/reference/arquitetura.md` (Fluxos de uma feature) precisa dizer que `form/` é parte da raiz, e o orquestrador pode querer levar a mudança ao usuário.
2. **Diferenças visuais pequenas do frame**, comparando o build com `new-task / date-picker-open / 1440` (`367:3069`), `assignee-open` (`367:2883`) e `no-javascript` (`367:3876`): no frame, **Voltar às tarefas** fica acima do título e na cor primária; na página, abaixo e na cor do texto (ordem que a página já tinha antes da task). A barra do topo diz "Tarefas", e o frame "Nova tarefa" (shell, fora da task). A legenda do mês sai "dezembro 2026", e o frame tem "dezembro de 2026". A Hora é o `<input type="time">` nativo, com o ícone do relógio à direita e "--:-- --", e o frame tem o ícone à esquerda e "--:--". A descrição da Hora quebra em duas linhas, e no frame cabe numa. Os textos, os campos, a disposição em duas colunas e os estados conferem.
3. **`listAssignableMembers` devolve na recusa `{ ok: false, status, problem }`** (o `ApiAnswer`), e o contrato diz `{ ok: false, problem }`. É um superconjunto: o `status` serve ao 401 do gate. Sem a API, devolve `{ ok: false }`, sem `problem`.
4. **Sem teste**: o formulário só com "Sem responsável" quando a API recusa os membros (ação ⚠️ prevista) e o estado `choose` com o formulário atrás do modal. O implementador diz que falta um controle na API falsa. Nenhum dos dois é cenário desta task.
5. **Componentes de `ui/` mudados à mão**: `select.tsx` e `popover.tsx` ganharam a prop `container`, com comentário. Vão para a tabela "O que o template mudou" de `docs/web/reference/componentes.md` na `integrate`. O `calendar.tsx` não tem marca de mudança manual.
6. Para a `integrate`, o que mudou de comportamento: `/tasks/new` precisa de JavaScript e mostra a mensagem do `<noscript>`. Sem organização ou com ela indisponível, a página não mostra o formulário. A hora sem data é recusada com "Informe um prazo válido". O 422 `assignee_not_member` aparece no campo Responsável e no alerta do topo.
