# Rodada 01 de 07-excluir-tarefa

## Veredito

- CA-32: atendido
- CA-33: atendido
- CA-34: atendido

## Achados

Nenhum. Conferido no commit `21bcb17a3bbfb64b4e667d6714c72c00a8facaa7`:

- **Testes dos cenários** (`apps/web/test/e2e/task-delete.e2e-spec.ts`): o `CA-32` clica em "Excluir tarefa", confere `?delete=1`, a pergunta com o título da API, o botão "Excluir" e o link "Voltar", roda o axe, confirma e confere `/tasks`, o alerta `status` "Tarefa Escrever o relatório excluída", a tarefa fora da API falsa e fora da lista, e roda o axe de novo. O `CA-33` apaga a tarefa por fora (`deleteTaskBehind`) com a confirmação aberta e confere `/tasks` com o alerta "A tarefa não existe mais." e o axe. O `CA-34`, com `javaScriptEnabled: false` e login pelo formulário, confere o texto em `/tasks` e em `/tasks/<id>`. Nenhum teste enfraquecido nem desviado.
- **Os testes passam**: os três rodados isolados (`evidence/CA-NN.md`, execução 1) e dentro do `pnpm test:e2e` completo.
- **Por fora do teste**: um script Playwright próprio (fora da suíte) contra o build standalone e a API falsa nas portas 3917/4917 refez cada cenário: exclusão com aviso e a tarefa apagada na API; exclusão de tarefa já apagada com o alerta de erro; as duas páginas sem JavaScript com o aviso (`evidence/CA-NN.md`, execução 2).
- **Contrato**: a task não tem contrato (`contract.md`); nada a conferir.
- **Limites**: sem mudança na API (`apps/api` fora do diff); a chamada sai da Server Action (`delete/actions.ts`); o título da query aparece só como texto (teste "shows the title of the notice as text" e `task-list-view.spec.tsx`); só o código do problema vai na query, o `detail` nunca aparece (`refusalOf`); nenhuma dependência nova; nada da página da organização nem do cabeçalho. Os testes que existiam continuam iguais: o diff só acrescenta casos em `task-notice.spec.tsx`, `task-list-view.spec.tsx` e `navigation.spec.ts`. Nenhuma ação ⚠️.
- **Convenções** (`context.md`, `apps/web`, e `plan.md`): confirmação como estado da URL com `ConfirmCard`, texto da API, "Voltar" como link, `scroll={false}`; caminhos com aviso em `src/lib/navigation.ts`, no grupo `/tasks`; tarefa sumida leva à lista; `<noscript>` fora do `<Suspense>`; `fake-api.ts` sem mudança; arquivo de dados testado com `useFakeApi()` em cada resposta (204, 404 da própria e de outra organização, 403, 401, sem resposta); `lint:arch` sem violação.
- **Checks**, rodados da raiz da worktree: `pnpm lint` (0), `pnpm build --force` depois de apagar `apps/web/.next` (0), `pnpm test` (0; API 97, web 465), `pnpm test:int` (0; 61), `E2E_WEB_PORT=3917 E2E_FAKE_API_PORT=4917 pnpm test:e2e` (0; API 172, web 219).

## Observações de convenção

- **A recusa na página da tarefa não tem o link "Ir para a conta"**. O `plan.md` (Desenho e passo 1) pedia, no `action-refused` de `detail/task-notice.tsx`, o link **Ir para a conta** no `email_unverified`, no molde de `organization-notice.tsx`; o `TaskNotice` mostra só o texto. Na prática o caso não aparece: a página da tarefa também recebe o 403 `email_unverified` no `GET` e mostra o erro dela ("Confirme seu email para ver as tarefas.", com o link), e o e2e "asks for a verified email to delete" foi ajustado a isso, em vez do "mudar as tarefas" do plano. O desvio é do Desenho, não de uma regra de Convenções; fica o registro para quem integrar.
- **Ponto de conflito com a `05-criar-tarefa`**. O plano pedia acrescentar só no fim de `detail/task-notice.tsx` e de `navigation.ts`. A unidade pôs o `refusalOf` como função à parte (fora do `NOTICES`), mudou o corpo do `TaskNotice` e a linha de import do `lucide-react`, e reescreveu o comentário "None yet" de `navigation.ts`; a `05` (worktree `05-criar-tarefa`, `ca2ecd7`) reescreve o mesmo comentário e acrescenta um import no mesmo bloco de `task-notice.tsx`. O merge das duas deve dar conflito nessas linhas, de resolução simples (manter os dois imports e um só comentário).
- O `CA-32` diz "os botões Excluir e Voltar"; "Voltar" é um link com aparência de botão, como manda a convenção da Confirmação (`docs/web/reference/organizacoes.md`). Coerente com o repositório.
