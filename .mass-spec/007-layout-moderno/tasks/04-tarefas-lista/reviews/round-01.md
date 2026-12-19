# Rodada 01 de 04-tarefas-lista

## Veredito

- CA-07: atendido
- CA-10: atendido
- CA-11: atendido
- CA-12: atendido
- CA-13: atendido
- CA-24: atendido
- CA-25: atendido
- CA-26: atendido
- CA-36: não atendido
- CA-37: não atendido

## Achados

### Item 7, checks: `pnpm test:e2e` falha por um teste que a mudança do primeiro uso quebrou (afeta CA-36 e CA-37)

- **Esperado:** todos os comandos de Checks passam (`.mass-spec/context.md`, Checks). O passo 8 do `plan.md` manda corrigir, no mesmo commit, os testes que a mudança quebra, entre eles o primeiro uso ("Criar a primeira tarefa" no lugar de "Nova tarefa").
- **Observado:** `pnpm lint`, `pnpm build`, `pnpm test` e `pnpm test:int` passam (todos com `--force` e `Cached: 0`; `apps/web/.next` apagado antes do build). `pnpm test:e2e`, com `E2E_WEB_PORT=3934 E2E_FAKE_API_PORT=4934` e as portas livres, **sai com 1**: API 309/309; web 471 passaram, **1 falhou** e 5 não rodaram (o arquivo é `serial`, e o resto dele parou):

  ```text
  ✘ test/e2e/task-create.e2e-spec.ts:357:3 › the creation of a task › comes from the link of the list (30.1s)
  Error: locator.click: Test timeout of 30000ms exceeded.
    - waiting for getByRole('main').getByRole('link', { name: 'Nova tarefa' })
  > 361 |     await main(page).getByRole('link', { name: 'Nova tarefa' }).click();
  ```

- **Causa:** o teste entra em `/tasks` com a organização vazia (o `beforeEach` chama `resetAuth()`, que zera as tarefas da API falsa) e clica "Nova tarefa". Antes deste commit, o primeiro uso tinha o link "Nova tarefa"; agora tem "Criar a primeira tarefa" e "Convidar o time", e a barra não tem ações no primeiro uso (`task-list-view.tsx`, `actions={!firstUse && <NewTaskLink />}`). O teste não está no diff. Rodado sozinho (`playwright test task-create.e2e-spec.ts`), ele passa, mas só por uma corrida: clica o "Nova tarefa" do `TaskListSkeleton`, o fallback do `<Suspense>`, antes de a lista chegar por streaming. Uma sonda no build mostrou que, depois de carregada, a página vazia tem só os links "Criar a primeira tarefa" e "Convidar o time" no `<main>`. Na suíte inteira, a página já tinha carregado, e o teste falhou.
- **Correção sugerida:** em `apps/web/test/e2e/task-create.e2e-spec.ts`, no teste "comes from the link of the list", criar uma tarefa antes (`await createTask({ title: 'Escrever o relatório' })`; `createTask` já é importado no arquivo) e esperar o título "Tarefas da Acme" antes de clicar, para não clicar no Skeleton. A outra saída é clicar "Criar a primeira tarefa". Depois, rodar `pnpm test:e2e` inteiro de novo. Vale procurar outros `getByRole('link', { name: 'Nova tarefa' })` que dependam da mesma corrida: o resto da suíte passou nesta rodada.
- **Evidência:** `evidence/CA-36.md` e `evidence/CA-37.md` (anexo `e2e-failure-excerpt.txt`, o trecho da saída do `pnpm test:e2e`). Os testes dos próprios cenários passam (`evidence/CA-36.md`, execuções 1 e 2; `evidence/CA-37.md`, execução 1), e na tela o primeiro uso aparece como a spec pede (anexos dos dois arquivos). O "não atendido" vem só do check.

## Observações de convenção

Nada daqui reprova. Conferi o seguinte:

- **Cenários (1 a 3):** os oito atendidos têm um e2e em `test/e2e/tasks-layout.e2e-spec.ts` com o ID no nome, que exercita o Dado/Quando/Então sem atalho (o clique por coordenada em CA-11 e CA-24, a medida do flutuante em CA-25, o `scrollWidth` e o esmaecimento antes e depois de rolar em CA-26, o axe com o tooltip aberto em CA-12). Todos passam rodados por mim (`evidence/CA-NN.md`). Fora dos testes, numa sonda no build de produção contra a API falsa, vi o seguinte: a tabela com 1110px a 1440; "Todas 3" com `aria-current="page"`; o clique na célula Status abrindo a tarefa; as células Autor com `aria-label` "Autor: Bruno Lima" e "Autor: Conta excluída"; e um só "Nova tarefa" visível a 390, a 16px da borda. As capturas estão anexadas em cada evidência.
- **Contrato (4):** a task não tem contrato (`contract.md`).
- **Limites (5):** os testes que existiam continuam no lugar. Os ajustes em `tasks-list`, `tasks-filter` e `task-delete` trocam abas por chips e o email visível por avatar ou `sr-only`, como prevê o plano. Todas as ações ⚠️ estão em **Ações ⚠️ previstas**, e `table.tsx` não mudou. O item do celular sem "—" quando a tarefa não tem prazo segue o frame `464:2077`, em que "Agendar reunião" não tem prazo nem traço (`tasks/01-design/evidence/CA-72-41-m-464-2077.png`). O aviso da lista (`Notice`) não mudou.
- **Convenções (6):** o tooltip do autor abre no `<main>` (`useMainContainer`). A feature de tarefas não importa a de organizações: `canInvite` está em `src/lib/organization-roles.ts`, e o `lint:arch` passa. A API falsa ganhou só `author` em `POST /__tasks`, com a linha do comentário do topo. Os e2e usam as portas 3934 e 4934 e datas relativas (`inDays`).
- **Desvios do plano que o implementador já relatou (não reprovam):**
  - A tabela tem `min-w-202` (808px) e rola de lado no próprio contêiner (`table-container`, `overflow-x-auto`) quando o painel é mais estreito. O plano dizia "Título flexível" entre 768 e ~1100px.
  - O anel de foco fica no `::after` do link (`focus-visible:after:ring-2`), e não no `has-[a:focus-visible]` da linha. O efeito é o mesmo: o anel contorna a linha.
  - Arquivo novo `task-list-look.ts` e novos exports em `person.tsx` (`useMainContainer`, `PersonTooltipLines`), fora da tabela do Desenho.
- **Fora do escopo, para registro:** sem JavaScript, `/tasks` mostra o Skeleton (chips sem contagem e inertes) e não achei o texto do `<noscript>` que `docs/web/reference/tarefas.md` (Sem JavaScript) promete. A sonda procurou o texto por `getByText` e não o encontrou. Isso não vem desta task, que não mexe na página nem no `<noscript>`, e não conferi a base. Fica para a fase `integrate` ver se o documento ainda vale.
