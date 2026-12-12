# Rodada 01 de integration

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido
- CA-06: atendido
- CA-07: atendido
- CA-08: atendido
- CA-09: atendido
- CA-10: atendido
- CA-11: atendido
- CA-12: atendido
- CA-13: atendido
- CA-14: atendido
- CA-15: atendido
- CA-16: atendido
- CA-17: atendido
- CA-18: atendido
- CA-19: atendido
- CA-20: atendido
- CA-21: atendido
- CA-22: atendido
- CA-23: atendido
- CA-24: atendido
- CA-25: atendido
- CA-26: atendido
- CA-27: atendido
- CA-28: atendido
- CA-29: atendido
- CA-30: atendido
- CA-31: atendido
- CA-32: atendido
- CA-33: atendido
- CA-34: atendido

## Achados

Nenhum que reprove. O que foi feito, no commit `de8df4a` (o `HEAD`):

- **Cenários (itens 1 a 3).** Cada cenário tem um e2e com o ID no nome, que exercita o Dado / Quando / Então sem enfraquecer (li os oito arquivos novos de `apps/web/test/e2e/`). Em `evidence/CA-NN.md`, duas execuções por cenário, todas com saída 0:
  1. o e2e do cenário, filtrado pelo arquivo e por `-g 'CA-NN:'` (contra a API falsa, portas 3901/4901), com `1 passed` em cada um;
  2. o mesmo cenário **contra a pilha real**, por fora do teste: a API NestJS (`node dist/main.js`, PostgreSQL e Mailpit do `docker compose`), o web do build de produção (`.next/standalone`) na porta 3000, com `TZ=Asia/Tokyo` para provar que o prazo não depende do fuso do servidor, e um segundo web na 3002 com `API_URL` numa porta fechada para o CA-21. As contas são criadas pela API (cadastro, verificação pelo token do Mailpit, convites, aceite, saída, remoção por outra conta) e o navegador é o Chromium do Playwright. O script está em `evidence/support/exercise.mjs` (cópia do que as evidências citam no scratchpad) e o laço que gravou as evidências, em `evidence/support/record.sh`.
- **Contratos (item 4).** `readActiveOrganization()`, `syncActiveOrganization()`, `resetActiveOrganization()`, `writeActiveOrganization()`, `deleteActiveOrganization()` e `chooseOrganizationAction` seguem o contrato de `01-organizacao-ativa`; a tabela de estados está em `active-organization-choice.spec.ts`; os atributos do cookie (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, 7 dias) são conferidos no e2e do CA-02. As cinco rotas e os três controles da API falsa seguem o contrato de `03-listar-tarefas`; `statusLabel`, `formatDateTime`, `taskPath` e `toDueAt`/`toLocalInput` têm os exemplos dos contratos nos unitários. O nome acessível do cabeçalho, o `dialog` e o link **Tarefas** batem com os exemplos. `pnpm generate` não muda `apps/api/openapi.json` nem `apps/web/src/lib/api/schema.d.ts`, e o diff não toca `apps/api`.
- **Limites (item 5).** Os testes que já existiam continuam todos, sem `skip`/`only` (nos três arquivos de teste antigos que mudaram, só uma linha de import e o nome de um teste saíram, ambos reescritos com mais afirmações). As ações ⚠️ estão nos planos (logout em `01`; `textarea`, `native-select`, `components/form/` e `use-field-checks.ts` em `06`; `dropdown-menu` em `08`). `apps/web/package.json` e o lockfile não mudaram: nenhuma dependência nova. Nada chama a API do navegador; nenhum `detail` aparece.
- **Convenções (item 6).** As de `apps/web` no `context.md` e as dos planos foram seguidas: o cookie só é lido e escrito em `src/lib/session/active-organization.ts`; só `*.api.ts` e `lib/session/` chamam a API; `connection()` antes da API e componentes dinâmicos sob `<Suspense>`; avisos em `src/lib/navigation.ts`; rotas da API falsa no comentário do topo; axe nos formulários, alertas e confirmações; componentes shadcn pelo CLI, com textos em pt-BR (`Fechar` no `dialog.tsx`). O dependency-cruiser passa.
- **Checks (item 7).** Rodados da raiz, todos com saída 0: `pnpm lint` (de novo com `turbo run lint check-types lint:arch --force` e `prettier --check .`, porque o `--force` passado ao `pnpm lint` vai para o Prettier e o Turborepo tinha respondido do cache), `pnpm build --force` (com `apps/web/.next` apagado antes), `pnpm test --force` (API 97, web 488), `pnpm test:int --force` (61) e `pnpm test:e2e --force` (API 172, web 235, sem falha nem instável nesta execução). Também passou `pnpm lint:docs`.
- **Documentação e changelog.** `docs/CHANGELOG.md` tem a entrada de 2026-12-10 sob **Não lançado**, com os links; `docs/glossario.md` ganhou **Organização ativa** e o web em **Tarefa**; entraram `docs/web/reference/tarefas.md` e `organizacao-ativa.md`, e mudaram sessão, arquitetura, organizações, componentes (com a prop `container` do `DropdownMenuContent` na lista do que o template mudou no que a CLI gerou), testes, configuração e páginas de conta.

## Observações de convenção

- **Commit fora das tasks.** `53442e2 chore: add the VS Code workspace settings` acrescenta `.vscode/settings.json` (memória do tsserver e `files.watcherExclude`) na branch da spec, fora de qualquer task e do escopo da spec. Não afeta o produto nem um Limite; vale o usuário confirmar que quer isso no pull request da spec.
- **Recusa da exclusão sem o link "Ir para a conta" (já em Q-035, item 7).** O `action-refused` de `detail/task-notice.tsx` mostra só o texto; o plano da `07` pedia o link no `email_unverified`, e a premissa do `spec.md` pede "Confirme seu email para mudar as tarefas." com o link nas ações. Na prática, a página da tarefa também recebe o 403 no `GET` e mostra "Confirme seu email para ver as tarefas." com o link, e o e2e "asks for a verified email to delete" afirma isso. Nenhum cenário cobre o caso.
- **Fins de sessão que não trocam o cookie (Q-035, item 1).** O cadastro e o `signOutAndContinue` do convite não chamam `resetActiveOrganization()`/`deleteActiveOrganization()`. O plano da `02` decidiu assim, e a leitura ignora um cookie de organização que não é da conta; uma conta nova tem uma organização só, que vira a ativa de qualquer jeito.
- **Comentários e casts velhos (Q-035, item 4).** `user-menu.tsx` (`TASKS_PATH = '/tasks' as Route`, "The page of the tasks comes in another delivery") e `task-list-view.tsx` (`'/tasks/new' as Route`, "The creation of a task is not a route yet") tratam como inexistentes rotas que já existem.
- **Desvios do Desenho sem efeito no comportamento.** `organization-switcher.tsx` lê `location.pathname`/`location.search` no momento da escolha, e não `usePathname()`/`useSearchParams()`; `find-task.api.ts` fica na raiz da feature, e não em `detail/`, porque `edit/` também o usa.
- **Server Actions com teste de unidade.** `edit/actions.spec.ts` (novo) e os de `organizations/{create,leave}` testam a Server Action no Vitest com mocks; `docs/web/reference/testes.md` diz que elas ficam para o e2e. É o molde que o repositório já tinha; os cenários estão no e2e.
- **CA-27 na pilha real.** A API real grava o `createdAt` agora, então a execução por fora confere "Criada em" com a data dela convertida para Brasília; a data exata do cenário (01/12/2026 09:00) só é provada no e2e, com a API falsa.
- **`apps/web/AGENTS.md` (linha 64)** lista as referências do web sem `tarefas.md` nem `organizacao-ativa.md` (Q-035); o AGENTS.md só muda quando o fluxo muda.
- **Dados de verificação.** A execução por fora deixou no PostgreSQL e no Mailpit locais (volumes do `docker compose`) contas `*-<sufixo>@example.com` e as organizações delas.
