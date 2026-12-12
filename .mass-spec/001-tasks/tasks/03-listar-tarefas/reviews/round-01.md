# Rodada 01 de 03-listar-tarefas

## Veredito

- CA-13: atendido
- CA-14: atendido
- CA-15: atendido
- CA-20: atendido
- CA-22: atendido

## Achados

Nenhum. Commit avaliado: `4e874327684fe47c4d359ff9185ffa7ba1b40ab1`.

O que foi conferido, e como:

- **Cenários (itens 1 a 3).** Cada um tem um teste em `apps/web/test/e2e/tasks-list.e2e-spec.ts` com o ID no nome, que monta o Dado pela API falsa, abre `/tasks` e afirma cada Então (CA-13: `h1`, ordem das linhas, rótulos, `24/12/2026 09:00`, ausência de data na segunda linha, `href` de cada título e de **Nova tarefa**; CA-14: a mensagem, nenhuma linha e o link; CA-15: a mensagem e o `href` `/organizations/new`; CA-20: a mensagem, o link `/account` e nenhuma linha; CA-22: a URL `/login?next=%2Ftasks` e, depois do login, `/tasks`). Os cinco passam, um a um (`evidence/CA-NN.md`, execução 1). Por fora do teste, `evidence/support/browser-check.mjs` sobe o build de produção e a API falsa em portas próprias (3955/4955), dirige um navegador e confere o mesmo por asserções independentes; os cinco passam (execução 2 de cada arquivo, com a captura de tela anexada). No CA-15 a conta usada por fora foi a `bia@example.com` (verificada, sem organização), e não o cadastro do teste.
- **Contrato (item 4).** `evidence/support/fake-api-contract.sh` chama as cinco rotas e os quatro controles da API falsa: 43 respostas conferidas, todas como o contrato (execução 5 de `evidence/CA-13.md`), inclusive o exemplo `GET …/tasks?limit=20` campo a campo, a ordem 401 → 403 → 404 → 400, o título sem os espaços das pontas, `todo` por padrão, `createdBy` da conta, `dueAt` em UTC, 409 `task_title_taken`, 404 `task_not_found` para a tarefa de outra organização, 400 para `PATCH` vazio ou com `null`, os ids crescentes e o `DELETE /__auth` que esquece as tarefas. `task.ts` expõe o que o contrato lista (`task.spec.ts` passa). A página mostra o `h1`, o link e as linhas do contrato.
- **Limites (item 5).** O diff só acrescenta: nenhum teste existente foi alterado, removido ou pulado (`support.ts` e `fake-api.ts` só ganham linhas; os 178 e2e e os 348 unitários do web passam). Nada em `apps/api`, no `schema.d.ts`, no `package.json` nem no lockfile. Nenhuma ação ⚠️. O navegador só pediu a origem do web (execução 2 de `evidence/CA-13.md`); o `detail` em inglês não aparece na tela do CA-20; o nome da organização sai como texto (`task-list-view.spec.tsx`).
- **Convenções (item 6).** Nenhuma violação das listas do `context.md` (`apps/web`) e do plano: a organização só vem de `readActiveOrganization()` e nenhum arquivo lê cookie; `status` vazio fica fora da URL (a API falsa responde 400 a `?status=`, e a lista sem filtro responde 200); `connection()` antes da API e o componente dentro de `<Suspense>`; o axe roda na página com alerta (CA-20) e em CA-13 e CA-14; a API falsa só importa tipos do `schema.d.ts` e ganhou as linhas do comentário do topo.
- **Checks (item 7).** Rodados na raiz da worktree, sem cache do Turborepo (`--force`), todos com saída 0: `pnpm lint` (oxlint, `check-types`, `lint:arch` e Prettier), `pnpm build`, `pnpm test` (API 97, web 348), `pnpm test:int` (61) e `pnpm test:e2e` (API 172, web 178).

## Observações de convenção

- **`organizationId` que não é UUID responde 400, e não 404.** O contrato põe o 404 `organization_not_found` ("ou organização desconhecida") antes do 400. A API falsa responde 400 `validation_error` com `path: organizationId` a `GET /api/v1/organizations/abc/tasks`, antes de conferir a participação (reusa `readOrganization()`). É o que `docs/api/reference/tarefas.md` (seção Tarefa de outra organização) diz que a API real faz, e o contrato manda seguir esse documento; um UUID bem formado de organização que não existe responde 404, como o contrato pede. Não reprova: as duas leituras do contrato cabem, e o web nunca manda um id que não seja UUID. Vale fixar a leitura no contrato para as tasks seguintes.
- **Ordem 404 antes de 400 difere da API real para quem não é membro.** Na API real a validação (pipes) vem antes do service, então um body inválido de quem não é membro recebe 400; a API falsa responde 404, como o contrato pede. Sem efeito nos cenários desta spec.
- **`POST`, `GET :id`, `PATCH` e `DELETE` da API falsa não têm teste automatizado no repositório.** A regra de `docs/web/reference/testes.md` pede o teste do arquivo de dados que usa a rota, e esses arquivos são das tasks seguintes. Aqui elas foram conferidas só pelo script de evidência.
- **A linha mostra "Prazo: 24/12/2026 09:00".** O rótulo "Prazo:" não está no cenário nem no plano; o texto exigido aparece inteiro.
- **Os estados sem lista têm o `h1` "Tarefas"** (sem organização, email não verificado, API fora do ar, `choose`). Não está no plano nem contradiz a spec.
- **O `<title>` do documento é "Tarefas"**, como o plano pede; o "título da página" do CA-13 foi lido como o `h1`, como o contrato da task diz.
- **`list-tasks.api.ts` começa com `import 'server-only'`** sem ler cookie nem criar o cliente. É o padrão dos outros 21 arquivos `*.api.ts` de `features/` (só `get-health.api.ts` não tem).
- **O stub de `active-organization.ts`** devolve `active` com a primeira organização mesmo quando há várias, como o plano prevê; o estado `choose` da página só passa a ser exercitado depois do merge da `01-organizacao-ativa`, e o estado `unavailable` (CA-21) não tem teste nesta task.
