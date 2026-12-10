# Rodada 01 de 04-filtrar-e-paginar

## Veredito

- CA-16: atendido
- CA-17: atendido
- CA-18: atendido
- CA-19: atendido
- CA-21: atendido

## Achados

Nenhum. O que foi conferido, no commit `bf4667684801ae260e67dac5bd7e7b251b7a5ace`:

- **Testes dos cenários (itens 1 e 2).** `apps/web/test/e2e/tasks-filter.e2e-spec.ts` tem um teste por cenário, com o ID no nome, e cada um monta o Dado, faz o Quando e afirma cada Então: CA-16 clica no filtro e confere a URL, a lista só com "B" e o `aria-current` de "Em andamento"; CA-17 confere a mensagem; CA-18 confere "A" e "B" e o "Todas" escolhido; CA-19 cria 21 tarefas em todo (e uma em done entre as 20 primeiras da organização), confere as 20 em ordem, o `href` com o id da 20ª, a página seguinte só com a 21ª e sem o link; CA-21 põe a API falsa em `offline` e confere a mensagem. Os cinco passam, rodados um a um (`evidence/CA-NN.md`, execução 1) e na suíte inteira.
- **Fora do teste (item 3).** `evidence/probe.mjs`, escrito por mim, sobe a API falsa e o servidor standalone do build nas portas 4914 e 3914 e dirige um navegador sem usar os arquivos de teste da unidade, com dados diferentes dos do teste (por exemplo, no CA-19 a tarefa intrusa é de doing e fica no meio da primeira página). Os cinco cenários se comportam como a spec descreve (`evidence/CA-NN.md`, execução 2).
- **Contrato (item 4).** A task não tem contrato (`contract.md`). Da `03-listar-tarefas` ela só consome `listTasks()`, `TASK_STATUSES`, `statusLabel()` e os controles da API falsa, sem mudá-los.
- **Limites (item 5).** O diff só toca `apps/web/src/app/tasks/page.tsx`, `apps/web/src/features/tasks/list/` e o e2e novo. `apps/web/test/fake-api.ts`, `apps/web/test/e2e/support.ts`, `apps/api/`, `package.json` e o lockfile não mudam. Em `task-list-view.spec.tsx` os cinco testes que existiam continuam iguais, e `tasks-list.e2e-spec.ts` não muda. Nenhuma ação ⚠️: nenhuma dependência nova, nada no cabeçalho nem na página da organização. A API só é chamada do servidor, e nenhum `detail` aparece.
- **Convenções (item 6).** Link comum, 20 por página, cursor igual ao `nextCursor`; o `status` só vai à API quando é um dos três (`taskListQueryOf`); a linha do import de `NoOrganization` em `task-list.tsx` não mudou; `await connection()` antes da leitura, o componente dentro de `<Suspense>`; a view testada com o Testing Library e o componente assíncrono só no e2e; o axe roda em CA-16, CA-17 e CA-21 (a página com o alerta); commit em Conventional Commits.
- **Checks (item 7).** Rodados da raiz da worktree com `TURBO_FORCE=true` (sem cache) e, antes do build, `apps/web/.next` apagado: `pnpm lint` (6 tasks, Prettier limpo), `pnpm build` (2 tasks), `pnpm test` (API 97, web 382), `pnpm test:int` (61) e `E2E_WEB_PORT=3914 E2E_FAKE_API_PORT=4914 pnpm test:e2e` (API 172, web 192, sem falha nem teste pulado), todos com saída 0.

## Observações de convenção

- O **Desenho** do plano diz que os caminhos de login "levam o `/tasks` com a query da página"; a implementação leva só o `status` e descarta o `cursor` (`task-list.tsx`, com o motivo no comentário, e um sexto teste no e2e). Não é uma regra de **Convenções** nem um cenário desta task, e o comportamento é defensável (o login pode terminar em outra organização); fica registrado porque diverge do texto do plano.
- Um `cursor` que não é um UUID (`/tasks?cursor=abc`) chega à API, que responde 400, e a página cai na mensagem de API fora do ar. Lido no código (`task-list.tsx` e a API falsa), não exercitado; nenhum cenário cobre isso.
- `evidence/probe.mjs` é um arquivo de apoio da verificação, não um teste do repositório.
