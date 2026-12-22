# Relatório de `02-shell`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `ef3f871cf35ea3f634765b49b5ee20dbd83a008f`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-01 | Conteúdo num painel separado da moldura | `apps/web/test/e2e/shell-layout.e2e-spec.ts`, "CA-01 the content is in a panel apart from the frame" | atendido | `evidence/CA-01.md` |
| CA-02 | Breadcrumb da lista de tarefas | `apps/web/test/e2e/shell-layout.e2e-spec.ts`, "CA-02 the breadcrumb of the list of tasks"; `task-list-view.spec.tsx`, `page-bar.spec.tsx` | atendido | `evidence/CA-02.md` |
| CA-03 | Breadcrumb do detalhe da tarefa | `apps/web/test/e2e/shell-layout.e2e-spec.ts`, "CA-03 the breadcrumb of the page of a task"; `task-header.spec.tsx`, `page-bar.spec.tsx` | atendido | `evidence/CA-03.md` |
| CA-04 | Breadcrumb da área da organização | `apps/web/test/e2e/shell-layout.e2e-spec.ts`, "CA-04 the breadcrumb of the area of an organization"; `page-bar.spec.tsx` | atendido | `evidence/CA-04.md` |
| CA-05 | Breadcrumb da conta | `apps/web/test/e2e/shell-layout.e2e-spec.ts`, "CA-05 the breadcrumb of the account" | atendido | `evidence/CA-05.md` |
| CA-06 | Título longo no breadcrumb | `apps/web/test/e2e/shell-layout.e2e-spec.ts`, "CA-06 a long title in the breadcrumb"; `page-bar.spec.tsx` | atendido | `evidence/CA-06.md` |
| CA-08 | Formulário estreito no computador | `apps/web/test/e2e/shell-layout.e2e-spec.ts`, "CA-08 a narrow form on the computer"; `page-body.spec.tsx` | atendido | `evidence/CA-08.md` |
| CA-21 | Moldura e painel no tema escuro | `apps/web/test/e2e/shell-layout.e2e-spec.ts`, "CA-21 the frame and the panel in the theme Escuro" | atendido | `evidence/CA-21.md` |
| CA-22 | Moldura e painel no tema claro | `apps/web/test/e2e/shell-layout.e2e-spec.ts`, "CA-22 the frame and the panel in the theme Claro" | atendido | `evidence/CA-22.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `ef3f871c`, com `apps/web/.next` apagado antes e o Turborepo com `--force`:

| Check | Saída | Resultado |
|---|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm exec prettier --check .` | 0 | 6 tasks, 0 do cache |
| `pnpm lint` | 0 | |
| `pnpm exec turbo run build --force` | 0 | 0 do cache |
| `pnpm exec turbo run test --force` | 0 | API com 223 testes; web com 1040 |
| `pnpm test:int` | 0 | |
| `E2E_WEB_PORT=3932 E2E_FAKE_API_PORT=4932 pnpm test:e2e` | 0 | API com 309 testes; web com 453 |

## Desvios do contrato ou do plano

- Nenhum desvio do contrato.
- Um ponto fica fora do plano: os `layout.tsx` da área da organização e da conta saíram, e o cabeçalho e as abas passaram para o `OrganizationTab` e o `AccountTab`. A rota da organização continua bloqueante, com `instant = false` nas páginas das abas. Na fase `integrate`, a regra do `context.md` e `docs/web/reference` precisam dizer que a área não tem mais layout.

## Observações de convenção

- **O teto de 240px corta o nome de uma organização que caberia.** O item do meio do breadcrumb tem `max-w-60` (240px).
  - **Observado.** Um nome de 52 caracteres sai "Associação Brasileira de Desenvol…" a 1440, com a trilha de 994px quase vazia (`evidence/CA-04.md`, execução 7).
  - **O que diz a spec.** O `spec.md` diz que só o item que **não cabe** é cortado. Não reprova: o CA-04 usa "Acme Ltda", e nenhum frame nem regra escrita cobre nome longo.
  - **Sugestão.** Encolher o item só quando falta espaço, sem teto fixo, ou levar a decisão ao gate.
- Em `organization-members.e2e-spec.ts`, o teste das reticências passou para 900 de largura. Com a lista de 1240px, a 1440 os nomes já não são cortados.
- Em `shell-collapse.e2e-spec.ts`, o menu recolhido passou de 48 para 66px, com o inset, como o plano previa.
- `link-tabs.tsx` virou `'use client'`.
- As diferenças dentro do painel, contra os frames, são do conteúdo das páginas, que é das ondas 3 e 4.

## Pendências

- Na fase `integrate`, documentar em `docs/web/reference/shell.md`:
  - o `PageBar` e o `PageBody`;
  - os tokens `--shell-frame` e `--shell-panel`;
  - o fim do `SectionTitle` e dos layouts da organização e da conta.
- Decidir o teto do nome da organização no breadcrumb (veja Observações de convenção).

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Duas rodadas.

- **Rodada 01, commit `42014966`.** O CA-06 foi reprovado: o link "Tarefas" do breadcrumb também era cortado ("Ta…") com o título de 200 caracteres a 1280, e o frame `task-detail / long-title / 1280` corta só o título.
- **Rodada 02, commit `ef3f871c`.** Só o último item encolhe, a seção nunca encolhe e o item do meio tem teto de 240px. O e2e do CA-06 passou a afirmar que "Tarefas" não é cortado. Todos os cenários foram atendidos.
