# Rodada 01 de 06-ver-e-editar

## Veredito

- CA-27: atendido
- CA-28: atendido
- CA-29: atendido
- CA-30: atendido
- CA-31: atendido

## Achados

Nenhum. Commit avaliado: `bd661ef87cdd2aa5c41dcb31eabadcb6a7a1132c`, que era o `HEAD` durante toda a verificação.

O que foi executado:

- **Cenários (itens 1 a 3).** Cada um tem um teste com o ID no nome em `apps/web/test/e2e/task-edit.e2e-spec.ts`, que monta o Dado pela API falsa, faz o Quando pela tela e afirma cada Então (em CA-29, CA-30 e CA-31, também o que a API falsa gravou ou recebeu, por `readTasks()` e `requestsTo()`). Os cinco passaram rodados um a um (execução 1 de cada `evidence/CA-NN.md`). Fora do teste, um script ad hoc dirigiu o Chromium contra o build servido com `TZ=Asia/Tokyo` e a API falsa e conferiu os mesmos resultados (execução 2 e a captura de tela de cada cenário): o prazo saiu `2026-12-24T09:00` e "Criada em 01/12/2026 09:00" com o servidor fora do fuso de Brasília; a tarefa da Globex deu "Tarefa não encontrada" sem vazar o título; o salvar gravou o título novo e `done` com um `PATCH`; o título repetido deixou "B" na API; esvaziar descrição e prazo deu as duas mensagens e nenhum `PATCH`. O arquivo inteiro (14 testes) também passou contra esse servidor em `Asia/Tokyo`.
- **Contrato (item 4).** `task-fields.ts` e `task-problems.ts` estão nos caminhos do contrato, com os nomes, rótulos, limites (`maxlength` 200 e 2000, conferidos na tela), o `<textarea>`, o `<select>` nativo com os três rótulos e o `datetime-local`; as mensagens batem texto a texto. Os exemplos de `toDueAt()`, `toLocalInput()` e `problemMessage()` são testes de `task-fields.spec.ts` e `task-problems.spec.ts`, que passaram. A página mostra o `h1`, o formulário, o botão "Salvar tarefa", "Criada em …", "Voltar às tarefas" → `/tasks` e, para a tarefa de outra organização, "Tarefa não encontrada" com "Ver as tarefas" → `/tasks`. O aviso da query string é lido em `detail/task-notice.tsx`, com o mapa vazio. O contrato não aponta arquivo em formato de máquina.
- **Limites (item 5).** O diff só acrescenta testes: nenhum teste existente mudou, e não há `skip`, `only` nem `fixme`. `apps/api/`, `openapi.json`, `schema.d.ts`, `apps/web/package.json`, `pnpm-lock.yaml`, `test/fake-api.ts` e `test/e2e/support.ts` não mudaram. As duas ações ⚠️ do diff (componentes shadcn `textarea` e `native-select`; `components/form/` e `use-field-checks.ts`) estão em **Ações ⚠️ previstas**. As chamadas à API saem de `*.api.ts` com `server-only`; o `detail` da API não vai para a tela. Em `list/task-list.tsx` mudou só a linha do import.
- **Convenções (item 6).** Nenhuma violação das regras listadas no `context.md` e no plano; o `lint:arch` (dependency-cruiser) passou.
- **Checks (item 7).** Da raiz da worktree, todos com saída 0: `pnpm lint`; `pnpm build --force`, depois de apagar `apps/web/.next`; `pnpm test --force` (web: 64 arquivos, 417 testes; API: 97); `pnpm test:int` (61); `E2E_WEB_PORT=3916 E2E_FAKE_API_PORT=4916 pnpm test:e2e` (API: 172; web: todos, com os 14 de `task-edit`).

## Observações de convenção

- `find-task.api.ts` ficou na raiz da feature, e não em `detail/` como o Desenho do plano previa. O fluxo `edit/` também o usa (a ação lê a tarefa antes do `PATCH`), e um fluxo não importa outro: a mudança segue a regra do `context.md`. O teste dele (`find-task.api.spec.ts`) foi junto.
- `edit/actions.spec.ts` testa a Server Action no Vitest, com `next/cache`, `next/navigation` e a sessão trocados por mocks. `docs/web/reference/testes.md` (Unidade) diz que as Server Actions são cobertas pelo e2e; o repositório já tem o mesmo molde em `features/organizations/{create,rename,leave,invite}/actions.spec.ts`, e os cenários continuam cobertos pelo e2e.
- `useFieldChecks()` ganhou a opção `optional` (campos que o formulário pode mandar vazios), que o plano não nomeia; o padrão mantém `required` em todos os campos, e os formulários que já existiam não mudaram (os e2e deles passaram).
- A página de "Tarefa não encontrada" responde HTTP 200: o `notFound()` roda dentro do `<Suspense>`, depois de a resposta começar. É o mesmo molde da página da organização; o cenário só pede o texto e o link.
- O `/code-review` e o `/simplify` do implementador e a documentação em `docs/` não foram conferidos aqui: a documentação cai na fase `integrate` (`breakdown.md`, Plano de integração).
