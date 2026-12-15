# Rodada 01 de 06-web-tarefa

## Veredito

- CA-21: atendido
- CA-22: atendido
- CA-23: atendido
- CA-24: atendido
- CA-25: atendido
- CA-26: atendido

## Achados

Nenhum que reprove. Resumo do que foi conferido no commit `e36c0151a13f7c29385f82edea66638cca9b9274`:

- **Cenários (itens 1 a 3).** Cada cenário tem um e2e com o ID no nome que segue o Dado / Quando / Então: `task-edit.e2e-spec.ts` (CA-21 a CA-24), `task-delete.e2e-spec.ts` (CA-25) e `tasks-a11y.e2e-spec.ts` (CA-26, nos temas Claro e Escuro). Além deles, há unitários da view (`detail/task-summary.spec.tsx`, CA-21 com `now` fixo) e da Server Action (`edit/actions.spec.ts`, CA-24 com `assigneeId` vazio, que vira `null`). Todos passaram rodados por mim (`evidence/CA-21.md` a `CA-26.md`). Por fora dos testes, rodei o build de produção (standalone) contra a API falsa nas portas 3916 e 4916, com um roteiro próprio do Playwright fora do repositório. Resultados: a leitura sem `textbox` nem `combobox` no `main`; Editar, mudar o título e Cancelar voltam a `/tasks/<id>` e a API continua com "Escrever o relatório"; "Sem responsável" e Salvar vão a `/tasks/<id>?notice=task-saved`, com `assignee: null` na API; o diálogo, com "Não dá para desfazer.", leva a `/tasks?notice=task-deleted&title=…` e nenhuma das 13 navegações teve `delete=1`. As capturas estão anexadas às evidências.
- **Contrato (item 4).** A task não tem contrato (`contract.md`). Conferi também os contratos das tasks de que ela depende: `task-status-badge.tsx` e `task-due.tsx` são idênticos ao `breakdown.md`, Pontos de conflito, "Peças da raiz da onda 3". O diff não toca `schema.d.ts`, `openapi.json`, `fake-api.ts`, `package.json` nem `pnpm-lock.yaml`.
- **Limites (item 5).** Os testes de `task-edit` e `task-delete` continuam, com o ID antigo tirado do nome (CA-27 a CA-34 da `001-tasks`), como o plano manda. Os que afirmavam o formulário aberto ou o `?delete=1` passaram a afirmar a página nova, e entraram testes novos (`?delete=1` em leitura, o prazo vencido, manter o responsável, o responsável que saiu). As ações ⚠️ do diff estão todas em **Ações ⚠️ previstas**: `assigneeId` sempre enviado, o responsável de agora mantido entre as opções, "Salvar" no lugar de "Salvar tarefa", "Criada em" na leitura, `?delete=1` ignorado e a limpeza de `task-fields.ts` e `task-problems.ts`. O `ConfirmCard` continua.
- **Convenções (item 6).** O `pnpm lint` passou, sem cache, com o dependency-cruiser incluído: `detail/`, `edit/` e `delete/` não se importam entre si. O aviso `task-saved` está no grupo `/tasks` de `navigation.ts`. O `alert-dialog` bate com o registro `base-nova` do shadcn, salvo duas mudanças à mão, cada uma com o comentário do porquê: o rodapé sem `bg-muted/50` e o `dark:bg-destructive/10` na ação destrutiva. O axe roda com o diálogo aberto. Os e2e usam as portas 3916 e 4916.
- **Checks (item 7).** Todos passaram, rodados por mim: `pnpm lint` (0, e `turbo run lint check-types lint:arch --force` 0), `pnpm build` (0, depois de apagar `apps/web/.next` e de `turbo run build --force`), `pnpm test` (0; API 121 testes, web 611), `pnpm test:int` (0; 77 testes), `E2E_WEB_PORT=3916 E2E_FAKE_API_PORT=4916 pnpm test:e2e` (0; API 193 testes, web 286 passaram).

## Observações de convenção

1. `toDueInputs` (`task-fields.ts`, dono da `04-web-criar`) mudou de comportamento: passou a devolver a hora com os segundos quando o prazo os tem, o que antes fazia `toLocalInput`, para salvar não perder os segundos. O arquivo está nas ações ⚠️ previstas como "limpeza", mas a mudança vai além de tirar o que saiu. A mudança tem teste (`task-fields.spec.ts`) e não muda o caso comum (sem segundos). Vale registrar na `integrate` (`tarefas.md` ou `arquitetura.md`).
2. Em `task-delete.e2e-spec.ts` (CA-25 e "tells the task no longer exists"), o teste tira o ponteiro de cima de "Nova tarefa" (`page.mouse.move(0, 0)`) antes do axe, porque a cor de hover desse botão na lista seria lida pelo axe. Isso sugere que o hover de "Nova tarefa" tem contraste abaixo do AA. O botão é da lista (`03-web-lista`), não desta task; o caso vale ser conferido na integração.
3. Em `edit/actions.spec.ts`, "ends the session the API refused" passou a enviar `dueDate`. Com isso, o 401 vem do `PATCH`, e não mais do `findTask` que roda quando o prazo vem vazio. Esse caminho do 401 no `findTask` ficou sem teste unitário. Não enfraquece um cenário desta task.
4. `TaskActions` (`detail/task-actions.tsx`) é um arquivo novo que o plano não lista. É um componente do próprio fluxo `detail/` que esconde as ações no modo de edição, como o plano pede ("No modo de edição, só o link e o título").
5. Comparei os frames `368:3537` (leitura) e `368:4350` (diálogo) do Figma com a tela, e eles batem na estrutura, nos textos e na ordem dos termos. No frame, a trilha do topo diz "Tarefa"; na tela, "Tarefas". A trilha vem do shell, fora do diff desta task.
6. A lista a 390px do CA-26 ainda é a tabela nesta worktree, como o plano previu: a regressão do merge da `05` precisa rodar `tasks-a11y.e2e-spec.ts` de novo.
