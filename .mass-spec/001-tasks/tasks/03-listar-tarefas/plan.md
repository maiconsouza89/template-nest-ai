# Plano de 03-listar-tarefas

## Desenho

- `apps/web/test/fake-api.ts`: as tarefas por organização, no estado do servidor ao lado das organizações; as cinco rotas e os controles do contrato; uma linha por rota e por controle no comentário do topo. As validações seguem `docs/api/reference/tarefas.md` (Campos, `PATCH`, `GET /tasks`): título de 1 a 200 caracteres sem os espaços das pontas e único na organização, descrição até 2000, status dos três, `dueAt` ISO 8601 com fuso, devolvido em UTC; body de `PATCH` sem campo nenhum, ou com `null`, responde 400. Ids das tarefas crescentes na ordem de criação, como `createdOrganizationId`. O `DELETE /__auth` esquece as tarefas.
- `apps/web/test/e2e/support.ts`: `createTask()`, `deleteTaskBehind()` e `readTasks()` do contrato.
- `apps/web/src/features/tasks/task.ts` (raiz da feature, novo): o do contrato (`Task`, `TaskStatus`, `TASK_STATUSES`, `statusLabel()`, `formatDateTime()`, `taskPath()`). `formatDateTime` usa `Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', … })`, como o `formatDate()` de `apps/web/src/features/organizations/organization.ts`.
- `apps/web/src/features/tasks/list/` (fluxo):
  - `list-tasks.api.ts`: `listTasks(api, organizationId, { status?, cursor? })`, 20 por página, devolve `ApiAnswer` da página. Recebe `status` e `cursor` já nesta task, para a `04-filtrar-e-paginar` só os ligar à URL.
  - `task-list.tsx`: Server Component; `connection()`, `getAuthenticatedApi()` (sem cliente, `redirect(loginPath('/tasks'))`), `readActiveOrganization()` e o tratamento do estado da organização ativa de `breakdown.md` (Decisões transversais); em `active`, `listTasks` e: 401 → `endSessionPath('/tasks')`; 403 `email_unverified` → "Confirme seu email para ver as tarefas." com o link **Ir para a conta** (`/account`); outra recusa ou sem resposta → "Não foi possível carregar as tarefas. Tente de novo em instantes."; sucesso → a view.
  - `task-list-view.tsx`: componente síncrono: o título "Tarefas da <nome>", o link **Nova tarefa**, a lista (título como link, `statusLabel`, `formatDateTime` do prazo, nada quando não há prazo) e "Nenhuma tarefa nesta organização." quando a página vem vazia.
  - `no-organization.tsx`: "Você não é membro de nenhuma organização." e o link **Criar organização** (`/organizations/new`), para as outras páginas de tarefas reusarem.
- `apps/web/src/app/tasks/page.tsx` (novo): `metadata` com o título "Tarefas" e o `TaskList` dentro de `<Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>`, como `apps/web/src/app/organizations/[organizationId]/page.tsx`.
- `apps/web/src/lib/navigation.ts`: o grupo `/tasks`, com o comentário de cabeçalho do grupo e sem aviso ainda.
- Stub de `apps/web/src/lib/session/active-organization.ts`: até o merge da `01-organizacao-ativa`, esta task cria o arquivo com a mesma assinatura do contrato e só o necessário para os cenários dela: `GET /api/v1/organizations` com a sessão; nenhuma → `none`; uma ou mais → `active` com a primeira; 401 → `signed-out`; sem resposta → `unavailable`. Sem cookie, sem `syncActiveOrganization`. No merge, o arquivo da `01` substitui o stub inteiro (`breakdown.md`, Plano de integração).

## Passos

1. `test/e2e/tasks-list.e2e-spec.ts`, cada teste com o ID no nome, falhando pelo motivo certo (`/tasks` não existe):
   - `CA-13`: `createTask` de "Escrever o relatório" (todo, `dueAt` `2026-12-24T12:00:00.000Z`) e "Revisar contrato" (done), na Acme; `signIn(page)`; `/tasks` tem o `h1` "Tarefas da Acme"; os `listitem`, na ordem, com "A fazer" e "24/12/2026 09:00" no primeiro e "Concluída" e nenhuma data no segundo; o link do título aponta para `/tasks/<id>`; o link "Nova tarefa" aponta para `/tasks/new`.
   - `CA-14`: sem tarefas, "Nenhuma tarefa nesta organização." e o link "Nova tarefa".
   - `CA-15`: `signUp(page)` (carla, sem organização); `/tasks` mostra "Você não é membro de nenhuma organização." e o link "Criar organização" para `/organizations/new`.
   - `CA-20`: `unverifyEmail(ANA)`, `signIn(page)`; `/tasks` mostra "Confirme seu email para ver as tarefas." e o link "Ir para a conta".
   - `CA-22`: sem sessão, `page.goto('/tasks')` cai em `/login?next=%2Ftasks`; depois de `fillLogin` e enviar, a URL é `/tasks`.
   - O axe roda em CA-13, CA-14 e CA-20.
2. `src/features/tasks/list/list-tasks.api.spec.ts`, com `useFakeApi()`: a página em ordem de criação; `status` filtra; `cursor` passa da página; 403 `email_unverified` de uma conta não verificada; 404 `organization_not_found` de quem não é membro; a API fora do ar (`setState('offline')`) sem status. Falham: o arquivo não existe.
3. As rotas e os controles na API falsa, até os unitários do passo 2 passarem; os helpers do `support.ts`.
4. `src/features/tasks/task.spec.ts`: `statusLabel` dos três status; `formatDateTime('2026-12-24T12:00:00.000Z')` dá "24/12/2026 09:00"; `taskPath`. Depois `task.ts`.
5. `src/features/tasks/list/task-list-view.spec.tsx`, com o Testing Library: o título com o nome, as linhas, a mensagem da lista vazia. Depois a view.
6. O stub de `active-organization.ts`, o `task-list.tsx`, o `no-organization.tsx`, a página e o grupo em `navigation.ts`, até os e2e do passo 1 passarem.
7. Checks e passos de qualidade do `.mass-spec/context.md`.

## Convenções

- A organização ativa só vem de `readActiveOrganization()` (contrato de `01-organizacao-ativa`); nenhum arquivo desta task lê o cookie.
- O `status` do `GET /tasks` sai na URL da API só quando definido: um `status` vazio responderia 400 (`docs/api/reference/tarefas.md`, `GET /tasks`).
- O e2e roda nas portas padrão 3901 e 4901: o `playwright.config.ts` desta onda ainda não lê as variáveis (`breakdown.md`, Recursos isolados). Antes de rodar, confira que as portas estão livres.

## Ações ⚠️ previstas

Nenhuma.
