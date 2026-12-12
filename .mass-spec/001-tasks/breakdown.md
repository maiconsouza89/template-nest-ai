# Breakdown: organização ativa e tarefas no web

## Grafo

<!-- mass-spec:graph:start -->
| Task | Cenários | Depende de | Onda | Lote | Áreas |
|---|---|---|---|---|---|
| `01-organizacao-ativa` | CA-01, CA-02, CA-03, CA-05, CA-12 | — | 1 | 1 | apps/web/src/lib/session/active-organization.ts, apps/web/src/features/active-organization/, apps/web/src/features/auth/user-menu/, apps/web/src/app/layout.tsx, apps/web/src/components/ui/, apps/web/package.json, pnpm-lock.yaml, apps/web/test/e2e/active-organization.e2e-spec.ts, apps/web/playwright.config.ts |
| `03-listar-tarefas` | CA-13, CA-14, CA-15, CA-20, CA-22 | 01-organizacao-ativa (contract) | 1 | 1 | apps/web/src/features/tasks/task.ts, apps/web/src/features/tasks/list/, apps/web/src/app/tasks/page.tsx, apps/web/src/lib/navigation.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/support.ts, apps/web/test/e2e/tasks-list.e2e-spec.ts |
| `02-acompanhar-mudancas` | CA-04, CA-08, CA-09, CA-10, CA-11 | 01-organizacao-ativa (merge), 03-listar-tarefas (merge) | 2 | 1 | apps/web/src/features/auth/login/, apps/web/src/features/organizations/create/, apps/web/src/features/organizations/leave/, apps/web/src/features/invitations/, apps/web/test/e2e/active-organization-changes.e2e-spec.ts, apps/web/src/lib/session/active-organization.ts, apps/web/src/lib/session/active-organization-choice.ts, apps/web/src/lib/session/active-organization-choice.spec.ts |
| `04-filtrar-e-paginar` | CA-16, CA-17, CA-18, CA-19, CA-21 | 03-listar-tarefas (merge) | 2 | 1 | apps/web/src/features/tasks/list/, apps/web/src/app/tasks/page.tsx, apps/web/test/e2e/tasks-filter.e2e-spec.ts |
| `06-ver-e-editar` | CA-27, CA-28, CA-29, CA-30, CA-31 | 03-listar-tarefas (merge) | 2 | 1 | apps/web/src/features/tasks/detail/, apps/web/src/features/tasks/edit/, apps/web/src/features/tasks/task-fields.ts, apps/web/src/app/tasks/[taskId]/, apps/web/test/e2e/task-edit.e2e-spec.ts, apps/web/src/features/tasks/task-problems.ts, apps/web/src/features/tasks/no-organization.tsx, apps/web/src/features/tasks/list/task-list.tsx, apps/web/src/components/form/, apps/web/src/components/ui/, apps/web/src/lib/form/use-field-checks.ts |
| `05-criar-tarefa` | CA-23, CA-24, CA-25, CA-26 | 03-listar-tarefas (merge), 06-ver-e-editar (merge) | 3 | 1 | apps/web/src/features/tasks/create/, apps/web/src/features/tasks/detail/, apps/web/src/app/tasks/new/, apps/web/src/lib/navigation.ts, apps/web/test/e2e/task-create.e2e-spec.ts, apps/web/src/features/tasks/task-problems.ts, apps/web/src/features/tasks/task-problems.spec.ts, apps/web/src/features/tasks/edit/actions.ts, apps/web/src/lib/navigation.spec.ts |
| `07-excluir-tarefa` | CA-32, CA-33, CA-34 | 06-ver-e-editar (merge) | 3 | 1 | apps/web/src/features/tasks/delete/, apps/web/src/features/tasks/detail/, apps/web/src/features/tasks/list/, apps/web/src/app/tasks/, apps/web/src/lib/navigation.ts, apps/web/test/e2e/task-delete.e2e-spec.ts, apps/web/src/lib/navigation.spec.ts |
| `08-trocar-organizacao` | CA-06, CA-07 | 01-organizacao-ativa (merge), 06-ver-e-editar (merge) | 3 | 1 | apps/web/src/features/active-organization/, apps/web/src/components/ui/, apps/web/package.json, pnpm-lock.yaml, apps/web/test/e2e/active-organization-switch.e2e-spec.ts |

Ordem dos merges: `01-organizacao-ativa` → `03-listar-tarefas` → `02-acompanhar-mudancas` → `04-filtrar-e-paginar` → `06-ver-e-editar` → `05-criar-tarefa` → `07-excluir-tarefa` → `08-trocar-organizacao`
<!-- mass-spec:graph:end -->

## Pontos de conflito

- `apps/web/test/fake-api.ts` e `apps/web/test/e2e/support.ts`: dona, `03-listar-tarefas`, que implementa as cinco rotas de tarefas e todos os controles do contrato dela, mesmo os que só as tasks seguintes usam. As outras tasks não mexem na API falsa; se uma precisar de um controle novo, ela o acrescenta no fim do bloco de controles, e o merge mantém as duas adições.
- `apps/web/src/lib/navigation.ts`: `03-listar-tarefas` cria o grupo `/tasks`; `05-criar-tarefa` (aviso de criação, que vai para `/tasks/<id>`) e `07-excluir-tarefa` (aviso de exclusão, que vai para `/tasks`), na mesma onda, acrescentam cada uma as suas linhas no fim do grupo. No merge da segunda, o conflito se resolve mantendo as duas adições.
- `apps/web/src/features/tasks/detail/`: `05-criar-tarefa` acrescenta o aviso de criação ao componente de aviso da página da tarefa (da `06-ver-e-editar`), e `07-excluir-tarefa` acrescenta a confirmação de exclusão e o aviso de "não existe mais". Regra: cada uma acrescenta o seu caso ao componente de aviso, sem reordenar os outros; o merge da segunda mantém os dois.
- `apps/web/src/lib/navigation.spec.ts`: `05-criar-tarefa` e `07-excluir-tarefa` acrescentam cada uma os testes dos seus caminhos no fim do arquivo; o merge da segunda mantém os dois.
- `apps/web/src/features/tasks/task-problems.ts` e `apps/web/src/features/tasks/edit/actions.ts`: na onda 3, só a `05-criar-tarefa` muda, para levar `refusedState()` do fluxo `edit/` à raiz da feature, que a criação também usa; a `07-excluir-tarefa` só lê `TASK_PROBLEMS`.
- `apps/web/src/features/tasks/task-fields.ts`: dona, `06-ver-e-editar`; `05-criar-tarefa` vem depois do merge dela e só importa o arquivo.
- `apps/web/src/features/tasks/list/` e `apps/web/src/app/tasks/page.tsx`: `03-listar-tarefas` cria, `04-filtrar-e-paginar` muda (onda 2) e `07-excluir-tarefa` acrescenta o aviso de exclusão (onda 3). As ondas já serializam.
- `apps/web/src/features/tasks/list/task-list.tsx` na onda 2: a `04-filtrar-e-paginar` é a dona; a `06-ver-e-editar` só troca a linha do import de `NoOrganization`, que ela move de `list/` para a raiz da feature (um fluxo não importa outro). No merge da `06`, valem as mudanças da `04` mais essa linha.
- `apps/web/src/lib/session/active-organization.ts` e `active-organization-choice.ts`: `01-organizacao-ativa` cria; `02-acompanhar-mudancas` acrescenta `resetActiveOrganization()` (onda 2). As ondas serializam.
- `apps/web/src/components/form/` e `apps/web/src/lib/form/use-field-checks.ts`: só a `06-ver-e-editar` muda, para o `<textarea>` e o `<select>` do formulário de tarefa; a `05-criar-tarefa` vem depois e só usa.
- `apps/web/src/features/active-organization/`: `01-organizacao-ativa` cria; `08-trocar-organizacao` acrescenta o menu de troca (onda 3). As ondas serializam.
- `apps/web/src/features/auth/user-menu/`, `apps/web/src/app/layout.tsx` e `apps/web/playwright.config.ts`: só `01-organizacao-ativa` muda.
- `apps/web/src/components/ui/`, `apps/web/package.json` e `pnpm-lock.yaml`: `01-organizacao-ativa` adiciona o diálogo (onda 1), `06-ver-e-editar` o `textarea` e o `native-select` (onda 2) e `08-trocar-organizacao` o menu (onda 3), cada uma quando a tela pede (`docs/web/reference/componentes.md`, seção Adicionar um componente). As ondas serializam.
- `apps/web/src/lib/api/schema.d.ts` e `apps/api/openapi.json`: nenhuma task muda; a API não muda.

## Recursos isolados

- Os e2e sobem a API falsa na 4901 e o web na 3901, e fora do CI reaproveitam um servidor que já esteja nessas portas (`reuseExistingServer`): dois worktrees ao mesmo tempo usariam o servidor um do outro. Decisão do usuário (Q-023): a `01-organizacao-ativa` faz o `playwright.config.ts` ler as portas de `E2E_WEB_PORT` e `E2E_FAKE_API_PORT` (contrato dela), com os padrões de hoje.
- Cada worktree usa um par de portas próprio: a task `NN` roda os e2e com `E2E_WEB_PORT=39(10+NN)` e `E2E_FAKE_API_PORT=49(10+NN)`: `01` → 3911 e 4911, `03` → 3913 e 4913, e assim por diante. A integração usa os padrões, 3901 e 4901.
- Na onda 1, antes do merge da `01-organizacao-ativa`, a config ainda não lê as variáveis: a `03-listar-tarefas` roda os e2e nas portas padrão, e a `01` só nas dela, depois de mudar a config. Antes de rodar, confira que as portas do par estão livres (`ss -ltnp | grep -E ':(39NN|49NN) '`).
- Os testes de unidade sobem a API falsa numa porta livre (`useFakeApi()`): não colidem.
- Nenhuma task usa banco nem Docker.

## Decisões transversais

- Organização ativa: cookie, leitura, escrita e a ação de escolher estão no contrato de `01-organizacao-ativa`. Toda página e toda ação que precisa da organização ativa usa `readActiveOrganization()`; ninguém lê o cookie direto. A leitura fica em `src/lib/session/`, porque várias features a usam e só `lib/session` pode chamar a API fora de uma feature (`docs/web/reference/arquitetura.md`, seção Regras do dependency-cruiser).
- O cookie da organização ativa é gravado sempre que há uma a gravar (decisão do usuário, Q-020): no login, na criação, no aceite, na saída e na escolha, todos por `syncActiveOrganization()` ou pela ação de escolher (contrato de `01-organizacao-ativa`). A leitura mantém a regra da organização única, porque a remoção feita por outra conta não passa por nenhuma ação desta, e um Server Component não grava cookie.
- Feature `tasks` no web, em `apps/web/src/features/tasks/`, com um fluxo por pasta: `list/` (`03`, `04`), `create/` (`05`), `detail/` e `edit/` (`06`), `delete/` (`07`). Na raiz: `task.ts` (contrato de `03-listar-tarefas`), `task-fields.ts` e `task-problems.ts` (contrato de `06-ver-e-editar`). Páginas em `apps/web/src/app/tasks/`.
- Feature `active-organization`, em `apps/web/src/features/active-organization/`, com o modal (`01`) e o menu de troca (`08`); o `layout.tsx` a compõe ao lado do `UserMenu`, porque uma feature não importa outra.
- Rótulos de status, formato de data e hora e caminhos das tarefas: contrato de `03-listar-tarefas`. Campos, conversão do prazo e mensagens dos erros: contrato de `06-ver-e-editar`.
- Toda página de tarefas trata o estado da organização ativa igual: `active` mostra a página; `none` mostra "Você não é membro de nenhuma organização." com o link **Criar organização**; `choose` mostra só o fundo da página, sob o modal do layout; `unavailable` mostra a mensagem de API fora do ar da página; `signed-out` vai para o login com `next`. Quem escreve esse tratamento primeiro é `03-listar-tarefas`; as outras páginas o reusam.
- Os e2e de cada task ficam num arquivo próprio em `apps/web/test/e2e/`, nomeado no `breakdown.json`.

## Plano de integração

- Destino dos merges: A, a branch `spec/001-tasks`, que vira um pull request para a `main` (Q-029).
- A cada merge: atualizar a branch da task com a integração; rodar os cenários da task e os das já integradas; rodar os checks do `.mass-spec/context.md`, seção Checks.
- No merge de `03-listar-tarefas` (depois de `01-organizacao-ativa`): trocar o stub de `readActiveOrganization()` pelo import do arquivo real e apagar o stub; rodar os e2e das duas.
- No merge de `06-ver-e-editar` (depois de `04-filtrar-e-paginar`): em `apps/web/src/features/tasks/list/task-list.tsx`, manter as mudanças da `04` e o import de `NoOrganization` da raiz da feature, que a `06` move para lá; em `apps/web/src/components/ui/` nada conflita (a `06` só acrescenta arquivos).
- No merge de `05-criar-tarefa` e `07-excluir-tarefa` (onda 3): resolver `navigation.ts` e `features/tasks/detail/` mantendo as adições das duas, como em Pontos de conflito.
- Gerados: nenhum. Se uma task mudar o `schema.d.ts`, ela saiu do escopo (a API não muda).
- Passos de qualidade: por task, na rodada do implementador, os do `.mass-spec/context.md`, seção Passos de qualidade (`/simplify` e `/code-review` do `AGENTS.md`). Documentação (`docs/web/reference/`, uma referência nova de tarefas e de organização ativa, e as que mudam: sessão, arquitetura, organizações, testes), `docs/CHANGELOG.md` e `docs/glossario.md` (termo **Organização ativa**): uma vez, na fase `integrate`, com `/documentation-writer`.

## Evidências previstas

Todos os cenários: teste automatizado, descrito no Passo do plano de cada task. O web tem o Playwright contra a API falsa, que controla organizações, membros, contas não verificadas, tarefas e a API fora do ar, e o Vitest para os arquivos de dados e as funções puras. CA-34 (sem JavaScript) roda no Playwright com `javaScriptEnabled: false`, como os e2e que já existem fazem.

| Cenário | Evidência |
|---|---|
