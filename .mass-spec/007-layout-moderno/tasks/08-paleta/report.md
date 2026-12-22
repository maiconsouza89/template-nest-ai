# Relatório de `08-paleta`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `5b642e680dd50c8754abdae554ddbff040169c41`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-43 | Abrir a paleta pelo teclado | `apps/web/test/e2e/command-palette.e2e-spec.ts`, "CA-43: Control+K or Meta+K opens the palette…" e "CA-43: the palette open passes axe" (claro e escuro); `command-palette.spec.tsx`, "opens by Control+K and closes by it…" | atendido | `evidence/CA-43.md` |
| CA-44 | Fechar a paleta devolve o foco | `apps/web/test/e2e/command-palette.e2e-spec.ts`, "CA-44: Esc closes the palette and gives the focus back to who opened it" | atendido | `evidence/CA-44.md` |
| CA-45 | A paleta sem texto | `apps/web/test/e2e/command-palette.e2e-spec.ts`, "CA-45: without text, the pages and the actions of an owner"; `palette-items.spec.ts` | atendido | `evidence/CA-45.md` |
| CA-46 | A paleta para quem não pode convidar | `apps/web/test/e2e/command-palette.e2e-spec.ts`, "CA-46: a member sees neither Convites nor Convidar pessoa"; `palette-items.spec.ts` | atendido | `evidence/CA-46.md` |
| CA-47 | Buscar tarefa na paleta | `apps/web/test/e2e/command-palette.e2e-spec.ts`, "CA-47: a search shows only the tasks with the text, and Enter opens one"; `command-palette.spec.tsx`; `tasks/search/*.spec.ts` | atendido | `evidence/CA-47.md` |
| CA-48 | No máximo cinco tarefas na paleta | `apps/web/test/e2e/command-palette.e2e-spec.ts`, "CA-48: at most five tasks"; `search-tasks.api.spec.ts` (`limit=5`) | atendido | `evidence/CA-48.md` |
| CA-49 | Trocar de organização pela paleta | `apps/web/test/e2e/command-palette.e2e-spec.ts`, os dois "CA-49: …" (troca a partir de `/` e de `/tasks/<id>`) | atendido | `evidence/CA-49.md` |
| CA-50 | Trocar o tema pela paleta | `apps/web/test/e2e/command-palette.e2e-spec.ts`, "CA-50: Tema: Escuro puts the dark theme on and keeps it" | atendido | `evidence/CA-50.md` |
| CA-51 | A paleta sem organização ativa | `apps/web/test/e2e/command-palette.e2e-spec.ts`, "CA-51: without an organization, no pages of one and no search of tasks" | atendido | `evidence/CA-51.md` |
| CA-52 | Atalho C cria tarefa | `apps/web/test/e2e/command-palette.e2e-spec.ts`, "CA-52: C opens a new task, but not with Control or Alt"; `shortcut-keys.spec.ts` | atendido | `evidence/CA-52.md` |
| CA-53 | Atalho C não dispara num campo | `apps/web/test/e2e/command-palette.e2e-spec.ts`, "CA-53: C and ? go into a field"; `shortcut-keys.spec.ts` | atendido | `evidence/CA-53.md` |
| CA-54 | Lista de atalhos | `apps/web/test/e2e/command-palette.e2e-spec.ts`, "CA-54: ? lists the shortcuts"; `shortcuts-dialog.spec.tsx` | atendido | `evidence/CA-54.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador no commit `5b642e68`, com `apps/web/.next` apagado e `E2E_WEB_PORT=3938 E2E_FAKE_API_PORT=4938`:

| Comando | Resultado |
|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` | 0 (`0 cached, 6 total`) |
| `pnpm exec prettier --check .` | 0 |
| `pnpm lint` | 0 |
| `pnpm exec turbo run build --force` | 0 |
| `pnpm exec turbo run test --force` | 0: API 223, web 1122 testes |
| `pnpm test:int` | 0 |
| `pnpm test:e2e` | 0: API 309, web 510 testes |

## Desvios do contrato ou do plano

Sem contrato. Desvios do plano, declarados pelo implementador e sem reprovar:

- `command.tsx` tem mais mudanças à mão que os padrões em pt-BR: o título e a descrição dentro do popup, a linha do campo de 56px no lugar do `InputGroup`, sem o check no fim de cada item, e a prop `finalFocus` no `CommandDialog`. Todas têm comentário.
- O movimento reduzido vale para os popups; a camada de fundo do `dialog.tsx` mantém o fade de opacidade de 100ms. O plano previa `motion-reduce` também nela.
- "Buscando tarefas…" e a linha de erro são `<div>`, e não `Command.Loading`.
- "Acme, ativa" vem por `aria-label` no item.
- Cada busca faz duas chamadas à API: a organização ativa e as tarefas.

## Observações de convenção

- O botão do menu lateral aberto, em 1440, mostra "Buscar ou execu…" cortado ao lado de "Ctrl+K". Falta conferir contra o `CommandTrigger` do Figma (`442:1453`).
- Os estados da busca não têm região viva: um leitor de tela não ouve "Buscando tarefas…" nem a falha.

## Pendências

Da fase `integrate`:

- As linhas de `command.tsx` e `kbd.tsx` na tabela "O que o template mudou" de `docs/web/reference/componentes.md`.
- O ADR da dependência `cmdk`.
- `tasks/search/actions.spec.ts` na lista "Hoje têm" de `docs/web/reference/testes.md`, seção Server Actions.
- Decidir se o fundo dos diálogos também para com o movimento reduzido.
- Conferir o texto do botão contra o frame `442:1453`.
- Exercitar os cenários contra a pilha real (API NestJS, PostgreSQL). Esta verificação usou a API falsa sobre o build de produção.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 1 (`5b642e68`): aceita, os 12 cenários atendidos e sem correção.
