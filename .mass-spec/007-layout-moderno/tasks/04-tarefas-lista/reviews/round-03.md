# Rodada 03 de 04-tarefas-lista

## Veredito

- CA-07: atendido
- CA-10: atendido
- CA-11: atendido
- CA-12: atendido
- CA-13: atendido
- CA-24: atendido
- CA-25: atendido
- CA-26: atendido
- CA-36: atendido
- CA-37: atendido

## Achados

Nenhum. O achado da rodada 02 (CA-24: tocar o avatar do responsável no item do celular não abria a tarefa) está corrigido no `a6b6a756`:

- `src/features/tasks/list/task-author.tsx`: o invólucro do `TaskAssigneeAvatar`, que só o celular usa, ganhou `pointer-events-none`, com um comentário do porquê.
- `test/e2e/tasks-layout.e2e-spec.ts` › `CA-24`: depois do toque no meio da linha de baixo, o teste volta à lista e toca o meio do `[data-slot=avatar]` do item com `page.mouse.click` (`clickAt`), como um ponteiro de verdade, e espera a URL da tarefa. O teste ficou mais forte, sem perder nenhuma afirmação.
- `task-list-view.spec.tsx`: o unitário do item do celular confere que o avatar está dentro de um `.pointer-events-none`.

Fora dos testes, no build de produção a 390x844, a sonda `tap.probe.ts` (a mesma que falhou na rodada 02) agora passa nos três toques: badge, prazo e avatar abrem a tarefa (`evidence/CA-24.md`, execução da rodada 03, `avatar.opened: true`). Com `elementFromPoint` na linha de baixo, os quatro pontos (x=54, 195, 306 e 338, este sobre o avatar) caem no link esticado do título (anexo `phone-390-item.png`).

## Observações de convenção

Nada daqui reprova.

- **Checks (7), todos rodados por mim no `HEAD` `a6b6a756`, com `apps/web/.next` apagado antes.** `pnpm lint` com saída 0; como o cache respondeu, rodei também `pnpm exec turbo run lint check-types lint:arch --force` (6 tarefas, `Cached: 0`) e `pnpm exec prettier --check .`, as duas com saída 0. `pnpm build --force` com saída 0 (`Cached: 0`). `pnpm test --force` com saída 0: API 223 e web 1061 testes. `pnpm test:int --force` com saída 0: 108 testes. `E2E_WEB_PORT=3934 E2E_FAKE_API_PORT=4934 pnpm test:e2e --force` com saída 0: API 309/309 e web 477 passed, nenhum falho.
- **Cenários (1 a 3).** Cada cenário tem um e2e em `tasks-layout.e2e-spec.ts` com o ID no nome, que exercita o Dado/Quando/Então com cliques de ponteiro reais, medidas de layout e `aria-*`; todos passam rodados por mim (`evidence/CA-NN.md`, execuções da rodada 03). Fora dos testes, a sonda `list.probe.ts` no build de produção confirmou de novo: CA-07, tabela de 1110px e título inteiro; CA-10, chips com contagem em selo e "Todas" com `aria-current` e fundo da cor do texto (a sonda semeia 13 tarefas, por isso "Todas 13"; o e2e cobre os números do cenário); CA-11, o clique na célula Prazo abre a tarefa e a linha tem um único link; CA-12, "BL", `aria-label` "Autor: Bruno Lima" e o tooltip; CA-13, avatar tracejado e "Autor: Conta excluída"; CA-25, um só flutuante, fixo, a 16/16px, `href="/tasks/new"`; CA-26, chips numa linha (mesmo `top`) que rola, com o esmaecimento que some no fim; CA-36 e CA-37, primeiro uso com e sem "Convidar o time", sem chips, busca nem ordenação.
- **Execuções com saída 1 na evidência desta rodada.** Em cada `evidence/CA-NN.md` há uma execução da `list.probe.ts` com `Error: No tests found.`: foi o meu `--grep` com âncoras `^…$`, que não casa com o título completo do Playwright. A execução seguinte, com o mesmo filtro sem âncoras, tem saída 0. Não diz nada do código.
- **Na tabela do computador, os gatilhos de tooltip não abrem a tarefa** (já registrado na rodada 02). Clicar o nome ou o avatar do Responsável e o avatar do Autor não navega; o plano prevê o gatilho do Autor `relative z-10`, acima do link esticado, para o tooltip. O CA-11 pede a célula Prazo, que abre. Fica para o orquestrador, porque a Premissa do `spec.md` diz que "a linha inteira abre a tarefa".
- **Contrato (4):** a task não tem contrato.
- **Limites (5):** o diff da rodada 03 (`cd518719..a6b6a756`) muda `task-author.tsx` (uma classe e um comentário), um unitário e um e2e, só acrescentando afirmações, e o briefing de implementação. No diff inteiro da unidade (`90199ebc..a6b6a756`), os testes que saíram foram trocados pelos equivalentes dos chips (os de abas viraram de chips, com as mesmas afirmações sobre `aria-current`), nenhum foi pulado, e `src/components/ui/` e `apps/api` não mudaram. As ações ⚠️ são as de **Ações ⚠️ previstas** do plano.
- **Convenções (6):** portas 3934/4934; o link continua no título, sem segundo link nem `onClick` na linha; `canInvite` em `src/lib/`; `StatusChips` em `src/components/navigation/`; o `lint:arch` passa. `test/e2e/shell-layout.e2e-spec.ts` (da `02-shell`) mantém uma cópia local de `openTasks`, igual à do `support.ts`; pode ser unificada na fase `integrate`.
