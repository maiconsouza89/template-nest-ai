# Rodada 01 de 05-tarefa-detalhe

## Veredito

- CA-15: atendido
- CA-16: atendido
- CA-17: atendido

## Achados

Nenhum. Conferido no commit `4a03a1265bdb71d2b869889e1e56738b9e5cd9bc`:

1. **Testes dos cenários.** `apps/web/test/e2e/task-detail-layout.e2e-spec.ts` exercita os três cenários no build de produção contra a API falsa, com o ID no nome:
   - CA-15 (1440×900): "Criada por Ana Souza em 02/12/2026" exato, entre o `<h1>` e a descrição; a descrição com a mesma borda esquerda do título; o painel `[data-slot="task-properties"]` à direita da descrição, com o topo igual ao do `<h1>`; os termos exatos e em ordem Status, Responsável, Prazo, Autor e Criada em; nenhum `input`/`textarea`/`select`/`button` no painel; axe sem violações.
   - CA-16: "Sem descrição" exato no bloco da descrição, com a cor calculada igual à da linha "Criada por" (`muted-foreground`).
   - CA-17 (800×900): o painel abaixo da base da descrição, com a mesma borda esquerda; axe sem violações.

   No unitário (`task-summary.spec.tsx`), o CA-15 usa os dados do cenário (Bruno Lima, 2/12/2026) e afirma "Criada por Bruno Lima em 02/12/2026"; o CA-16, "Sem descrição". `task.spec.ts` cobre `formatDate()`, inclusive a virada de dia em Brasília.
2. **Os testes passam**, rodados por mim: os três e2e (um por cenário) e os unitários; saída 0 em `evidence/CA-15.md`, `CA-16.md` e `CA-17.md`.
3. **Fora do teste**: capturas do build de produção em 1440 (com e sem descrição), 800, 390 e `?edit=1`, anexadas em `evidence/`. Batem com os frames `454:16346`, `454:16519` e `454:16828` (as capturas da `01-design`): duas colunas com o painel de 320px à direita; "Sem descrição" em cinza; o painel embaixo em 800 e em 390. Com `?edit=1`, só o `<h1>` e o formulário, como no frame `480:70238`.
4. **Contrato**: a task não tem contrato (não expõe nada); consome o `PageBar`/`PageBody` da `02-shell` sem mudá-los.
5. **Limites**: os testes existentes continuam. Em `task-edit.e2e-spec.ts`, as três leituras do `<dd>` "Descrição" passam ao bloco `[data-slot="task-description"]` com o mesmo texto exato, e o "—" da tarefa sem descrição vira "Sem descrição". No unitário, as afirmações da descrição mudam do termo para o bloco, sem afirmar menos. As ações ⚠️ (tirar o termo "Descrição", trocar "—" por "Sem descrição", os textos "uma conta excluída" e "uma conta sem nome") estão todas em **Ações ⚠️ previstas** do plano. `task-notice.tsx`, `page-bar.tsx` e `person.tsx` não foram tocados (Q-021, item 2). Nada de API nem de `openapi.json`.
6. **Convenções** de `apps/web` e do plano: datas pelo `partsOf()` de `task.ts` (horário de Brasília); portas 3935/4935; imports `app` → `features` → `components`; dependency-cruiser passou. Nenhuma violação.
7. **Checks**, rodados por mim na worktree, depois de apagar `apps/web/.next`:
   - `pnpm exec turbo run lint check-types lint:arch --force`: 0 (6 tarefas, 0 do cache); `pnpm exec prettier --check .`: 0; `pnpm lint`: 0.
   - `pnpm exec turbo run build --force`: 0 (0 do cache).
   - `pnpm exec turbo run test --force`: 0 (API 223 testes, web 1053; 0 do cache).
   - `pnpm test:int`: 0 (108 testes; 0 do cache).
   - `E2E_WEB_PORT=3935 E2E_FAKE_API_PORT=4935 pnpm test:e2e`: 0 (API 309 testes, web 467; só o `web:build` veio do cache, que era o build forçado do mesmo commit, feito logo antes).

## Observações de convenção

- O CA-15 do e2e usa a autora "Ana Souza", não "Bruno Lima": o `createTask()` da API falsa só cria tarefas da ana, e o plano pede isso (passo 2). Os dados exatos do cenário ficam no unitário, que recebe a tarefa.
- `apps/web/test/e2e/support.ts` ganhou o helper `taskDescription`, numa seção própria da task, como as outras tasks fazem. O arquivo não está na tabela de arquivos do plano, mas é helper de teste e não muda nada do que existia.
- No painel, Responsável e Autor mostram o email sob o nome, onde o frame mostra só o nome: é a opção A da dúvida do plano, recomendada e mantida pela Q-021 (o `Person` é da `04-tarefas-lista`).
- No celular, Editar e Excluir ficam no topo do conteúdo, pelo `PageBar`, e não entre "Criada por" e a descrição, como no frame `464:2411`: é a opção A da outra dúvida do plano.
- Entre 900px e ~1100px, com o menu lateral aberto, a coluna da esquerda fica estreita, como o plano já previa.
