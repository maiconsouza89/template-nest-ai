# Rodada 02 de 04-tarefas-lista

## Veredito

- CA-07: atendido
- CA-10: atendido
- CA-11: atendido
- CA-12: atendido
- CA-13: atendido
- CA-24: parcial
- CA-25: atendido
- CA-26: atendido
- CA-36: atendido
- CA-37: atendido

## Achados

### CA-24: tocar o avatar do responsável, na linha de baixo do item, não abre a tarefa

- **Esperado:** pelo CA-24, tocar a linha de baixo do item "Agendar reunião", fora do título, abre a tarefa. O título do cenário é "Item inteiro da lista no celular". O plano (Desenho, `task-cards.tsx`) diz que "o link do título é o link esticado sobre o item inteiro". A linha de baixo tem o badge, o prazo e, à direita, o avatar de 24px do responsável. No celular o avatar não tem tooltip nem ação própria.
- **Observado:** no build de produção contra a API falsa, a 390x844, tocar o badge ou o prazo abre a tarefa. **Tocar o avatar do responsável não abre: a página continua em `/tasks`.** Com `document.elementFromPoint` no meio da linha de baixo, os pontos x=54, 195 e 306 caem no `<a>` do título (o `::after` esticado). O ponto x=338, sobre o avatar, cai no `<span data-slot="avatar">`, fora do link.
- **Causa:** o `Avatar` do shadcn (`src/components/ui/avatar.tsx`, linha 21) tem `relative`. Um elemento posicionado que vem depois no DOM é pintado acima do `::after` `absolute` do link, que não tem `z-index`, e por isso recebe o toque. O `TaskAssigneeAvatar` (`src/features/tasks/list/task-author.tsx`, linha 91) e o `<span className="ml-auto">` de `src/features/tasks/list/task-cards.tsx` não desligam isso.
- **Correção sugerida:** pôr `pointer-events-none` no invólucro do avatar no item do celular: o `<span className="ml-auto">` de `task-cards.tsx`, ou o `<span className="flex shrink-0">` do `TaskAssigneeAvatar`, que só o celular usa. Assim o toque atravessa até o link esticado. No e2e `CA-24` de `test/e2e/tasks-layout.e2e-spec.ts`, acrescentar um segundo toque, no meio do `[data-slot=avatar]` do item, que também abra a tarefa. Hoje o teste toca só o meio horizontal da linha de baixo, que cai no vazio entre o prazo e o avatar.
- **Evidência:** `evidence/CA-24.md`, execução 4 (código de saída 1: "phone tap avatar", `Expected: "/tasks/<id>"`, `Received: "/tasks"`). A execução 5 (`CA-24-05-phone-390-item.png`) mostra o `elementFromPoint`. A execução 6 (`CA-24-06-tap.probe.ts`) é a fonte da sonda, para reproduzir: ela roda com um `playwright.config.ts` que sobe a API falsa e o standalone nas portas 4934/3934 e importa `apps/web/test/e2e/support.ts`. O e2e do próprio cenário passa (execução 3), mas exercita um ponto só da linha.

Os itens 4 a 7 não reprovam nada (veja abaixo).

## Observações de convenção

Nada daqui reprova. Conferi o seguinte:

- **Achado da rodada 01 corrigido.** `task-create.e2e-spec.ts` › "comes from the link of the list" agora cria uma tarefa antes e espera "Tarefas da Acme" (`openTasks`, movido para o fim de `test/e2e/support.ts`) antes de clicar "Nova tarefa". Assim o teste não depende mais do Skeleton. `tasks-a11y` e `tasks-filter` passaram a usar `openTasks` no lugar de `page.goto('/tasks')` onde o Skeleton atrapalhava: a espera ficou mais forte, e nenhuma afirmação saiu. Nos demais `page.goto('/tasks')` da suíte, a ação vem depois de esperar a lista ou não clica em link do Skeleton, e a suíte passou inteira.
- **Checks (7), todos rodados por mim no `HEAD` `cd518719`, com `apps/web/.next` apagado antes.** Resultado: `pnpm lint` com saída 0. Como o `--force` de `pnpm lint --force` vai para o `prettier`, rodei de novo `pnpm exec turbo run lint check-types lint:arch --force` (6 tarefas, `Cached: 0`) e `pnpm exec prettier --check .`, as duas com saída 0. `pnpm build --force` com saída 0 (`Cached: 0`). `pnpm test --force` com saída 0: API 223 e web 1061 testes. `pnpm test:int --force` com saída 0: 108 testes. `E2E_WEB_PORT=3934 E2E_FAKE_API_PORT=4934 pnpm test:e2e --force` com saída 0: API 309/309 e web **477 passed**, nenhum falho.
- **Cenários (1 a 3).** Cada cenário tem um e2e em `tasks-layout.e2e-spec.ts` com o ID no nome, e todos passam rodados por mim (`evidence/CA-NN.md`, execução da rodada 02). Fora dos testes, uma sonda de Playwright no build de produção (`list.probe.ts`, saída registrada em cada evidência, com capturas anexadas) confirmou: CA-07, tabela de 1110px e título inteiro; CA-10, chips com contagem e "Todas" com `aria-current` e fundo da cor do texto; CA-11, o clique na célula Prazo abre a tarefa e a linha tem um único link; CA-12, "BL", `aria-label` "Autor: Bruno Lima" e o tooltip; CA-13, avatar tracejado e "Autor: Conta excluída"; CA-25, um só flutuante, fixo, a 16/16px; CA-26, chips numa linha que rola, com o esmaecimento que some no fim; CA-36 e CA-37, primeiro uso com e sem "Convidar o time", sem chips, busca nem ordenação.
- **Na tabela do computador, os gatilhos de tooltip não abrem a tarefa.** Clicar no nome ou no avatar do Responsável e no avatar do Autor não navega. O badge de status e o vazio das células abrem. Para o Autor, o plano prevê isso: o gatilho fica `relative z-10`, acima do link esticado, "para o ponteiro chegar a ele". O Responsável é o `Person` com tooltip. O CA-11 pede a célula Prazo, que abre. Fica registrado para o orquestrador porque a Premissa do `spec.md` diz que "a linha inteira abre a tarefa"; não reprova, porque segue o plano aprovado.
- **Contrato (4):** a task não tem contrato.
- **Limites (5):** o diff da rodada 02 (`65d1c1d9..cd518719`) mexe só em `test/e2e/`. Nenhum teste foi removido ou pulado. As ações ⚠️ continuam as de **Ações ⚠️ previstas**, e `src/components/ui/` não mudou.
- **Convenções (6):** portas 3934/4934; `openTasks` no `support.ts` compartilhado. `test/e2e/shell-layout.e2e-spec.ts` (da `02-shell`) mantém uma cópia local igual de `openTasks`. A duplicação é pequena e pode ser unificada na fase `integrate`.
