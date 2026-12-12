# Rodada 01 de 05-criar-tarefa

## Veredito

- CA-23: atendido
- CA-24: atendido
- CA-25: atendido
- CA-26: atendido

## Achados

Nenhuma falha. Conferido no commit `ca2ecd7782c07506b8edb80e3fd3b87164fe76e3` (diff `236112e..ca2ecd7`):

- **Cenários.** Cada um tem um teste em `apps/web/test/e2e/task-create.e2e-spec.ts` que cobre o Dado / Quando / Então inteiro: CA-23 confere o título aparado, `doing`, `dueAt` `2026-12-24T12:00:00.000Z` gravados na Acme, a URL `/tasks/<id>`, o alerta e o `h1`; CA-24 confere `todo`, `description` `null` e `dueAt` `null`; CA-25 confere a mensagem no campo e nenhum `POST` de tarefas (`requestsTo`); CA-26 confere a mensagem no campo e os quatro campos mantidos. Rodei cada um isolado (`evidence/CA-NN.md`, execução 1) e também fora da suíte: subi a API falsa (4915) e o servidor standalone (3915) e dirigi um Chromium com um script próprio, que lê o que a API falsa gravou e recebeu (execução 2). Todas saíram com 0.
- **Contrato.** A task não expõe contrato. Do contrato de `06-ver-e-editar`, usa `task-fields.ts` sem mudá-lo (fora do diff), com `TASK_OPTIONAL_FIELDS`, e as mensagens dele ("Informe o título da tarefa", "Já existe uma tarefa com este título na organização", "Confirme seu email para mudar as tarefas.").
- **Limites.** Os testes que existiam continuam: as únicas linhas removidas em arquivos de teste são dois `import` reescritos para incluir os novos nomes. Nenhuma ação ⚠️; a API, `schema.d.ts`, `fake-api.ts`, `features/tasks/list/` e `task-fields.ts` ficaram de fora do diff. O título da query do aviso aparece só como texto (teste com `<b>x</b>`). Nenhuma chamada à API sai do navegador.
- **Convenções.** Arquivo de dados `create-task.api.ts` com `server-only` e testado contra a API falsa (201, 409, 400, 403, 401, sem resposta); formulário fora do `<Suspense>`; o gate chama `connection()`; o caminho com aviso está em `navigation.ts`, no fim do grupo `/tasks`; o caso `task-created` entrou no fim de `NOTICES`; `refusedState()` foi para a raiz da feature e `edit/actions.ts` a importa; axe no formulário vazio, com erro de campo (CA-25 e CA-26) e na página com o alerta (CA-23); `pnpm lint` (dependency-cruiser incluído) passa.
- **Checks**, rodados por mim na worktree: `pnpm lint` (e `turbo run lint check-types lint:arch --force`, sem cache), `pnpm build --force` depois de apagar `apps/web/.next`, `pnpm test --force` (API 97, web 453), `pnpm test:int --force` (61) e `pnpm test:e2e --env-mode=loose` com `E2E_WEB_PORT=3915 E2E_FAKE_API_PORT=4915` (API 172, web 221, os 9 de `task-create` incluídos): todos com saída 0.

## Observações de convenção

- O teste sem ID "without a session, goes to the login and comes back" só confere o redirecionamento para `/login?next=%2Ftasks%2Fnew`; não faz o login para ver a volta, que o passo 1 do plano descreve. O `next` está certo, então a volta depende do fluxo de login já testado em outras tasks.
- `apps/web/src/features/tasks/edit/edit-form-state.ts` mudou além do que o plano cita ("`edit/actions.ts` passa a importá-la, sem outra mudança"): o tipo `EditFormState` passou a se basear em `TaskRefusedState` de `task-problems.ts`, e o `unverified` saiu dele para lá. O tipo resultante é o mesmo e o arquivo não está nos Pontos de conflito da onda; vale o merge conferir se a `07-excluir-tarefa` não tocou o arquivo.
- `turbo.json` não repassa `E2E_WEB_PORT` e `E2E_FAKE_API_PORT` ao `test:e2e` (modo estrito de env do Turborepo): `pnpm test:e2e` com as variáveis sobe nas portas padrão 3901/4901. Rodei com `--env-mode=loose` para usar o par isolado da task. Não é desta task, mas o plano (passo 6) supõe que as variáveis chegam.
