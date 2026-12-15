# Rodada 01 de 05-web-lista-ordem

## Veredito

- CA-13: atendido
- CA-14: atendido
- CA-15: atendido
- CA-16: atendido

## Achados

Nenhum cenário não atendido ou parcial, e nenhuma falha dos itens 4 a 7.

O que foi conferido, no commit `fc2cec8` (HEAD da worktree, sem mudança de código):

- **Cenários, pelo teste.** Um e2e por cenário, com o ID no nome, que exercita o Dado / Quando / Então: `tasks-filter.e2e-spec.ts` (`CA-13`, com o axe com o menu aberto; `CA-14`) e `tasks-list.e2e-spec.ts` (`CA-15`, com prazos relativos a hoje, como prevê o plano; `CA-16`, a 390px, com o axe). As datas literais do `CA-15` (prazo 19/12/2026, `now` 20/12/2026) estão no teste da view (`task-list-view.spec.tsx`) e no `task-due.spec.tsx`. Rodados por mim, com o arquivo junto do `-g` e as portas 3915/4915: todos passam (`evidence/CA-13.md` a `CA-16.md`).
- **Cenários, por fora do teste.** Contra o build de produção (standalone) e a API falsa nas portas 3915/4915, um script Playwright próprio (fora da suíte) semeou os dados, dirigiu o navegador e conferiu o resultado, com capturas anexadas:
  - CA-13: com a ordem do cenário e também com outra ordem de criação (05/01, Sem prazo, 10/01), em que "Mais recentes" e "Prazo mais próximo" dão listas diferentes: antes `10/01, Sem prazo, 05/01`, depois `05/01, 10/01, Sem prazo`, URL `/tasks?sort=due`.
  - CA-14: 20 na primeira leitura, 25 distintas depois do **Carregar mais**, botão some, URL `/tasks`; recarregar volta às 20.
  - CA-15: "Atrasada" com o prazo de ontem em vermelho e "Vencido"; "Feita", Concluída, sem "Vencido".
  - CA-16: a 390px nenhuma tabela visível, o item com o link, "A fazer", `bia@example.com` e `24/12/2027`; a página não rola na horizontal (`scrollWidth` 390).
- **Contrato (item 4).** A task não expõe contrato (`contract.md`: "Sem contrato"). Consome o da `03-web-lista` (exibição do prazo e da pessoa): `TaskPerson`, `formatDue` e `isOverdue` são importados de `task.ts` e `task-person.tsx`, sem formatação própria. As duas peças da raiz (`task-status-badge.tsx`, `task-due.tsx`) são byte a byte iguais ao bloco do `breakdown.md`, Pontos de conflito (conferido por `diff`).
- **Limites (item 5).** Os testes que saíram são só os do cursor na URL, que o Limite da task manda tirar ("Não há mais tarefas.", **Voltar à primeira página**, **Próxima página**, `taskListPath` com cursor, `taskListQueryOf` que guarda o cursor). Os que ficaram não afirmam menos: "the next page keeps…" virou "\"Carregar mais\" keeps the tab, the search and the order", o da volta do login continua, e há um teste novo da URL antiga com `?cursor=`. Nenhum `skip`/`only`. Arquivos tocados: `apps/web/src/features/tasks/list/`, `apps/web/test/e2e/` (só `tasks-list` e `tasks-filter`) e as duas peças da raiz com seus testes, prevista em **Ações ⚠️ previstas**. Nada em `components/ui/`, `package.json`, `fake-api.ts`, `support.ts`, `schema.d.ts` ou `openapi.json`. Todas as ações ⚠️ do diff estão previstas no plano (agora por página, alerta do Carregar mais que falha, abas que rolam, nome acessível "Ordenação: <opção>", Skeleton com Nova tarefa e ordenação, prazos relativos no e2e).
- **Convenções (item 6).** Portas 3915/4915; `list/` não importa `create/`, `detail/`, `edit/` nem `delete/` (e o `lint:arch` passa); a Server Action segue o fecho das outras (`getAuthenticatedApi()`, `redirect(loginPath(...))`, `endRefusedSession()` no 401 e com `signed-out`, organização sempre a ativa) e relê `status`, `q`, `sort` por `taskListQueryOf()` e o cursor como texto não vazio; `DropdownMenuContent` recebe `container`; rótulos "Mais recentes", "Mais antigas", "Prazo mais próximo", "Carregar mais", "Vencido" iguais aos do `spec.md`; axe com o menu aberto; nenhum componente shadcn novo.
- **Checks (item 7)**, rodados por mim na worktree, cada código de saída gravado à parte:
  - `pnpm exec turbo run lint check-types lint:arch --force`: 0 (6/6 tasks, 0 do cache); `pnpm exec prettier --check .`: 0; `pnpm lint`: 0.
  - `rm -rf apps/web/.next && pnpm exec turbo run build --force`: 0; `pnpm build`: 0.
  - `pnpm test`: 0 (api 121, web 627 testes).
  - `pnpm test:int`: 0 (77 testes).
  - `E2E_WEB_PORT=3915 E2E_FAKE_API_PORT=4915 pnpm test:e2e`: 0 (api 193, web 282 testes).

## Observações de convenção

- **A assinatura da Server Action ganhou um terceiro argumento.** O plano previa `loadMoreTasksAction({ status, q, sort }, cursor)`; o código tem `loadMoreTasksAction(filter, cursor, organizationId)`. O `organizationId` vindo do navegador não é usado para chamar a API: só é comparado à organização ativa, e, se diferir (outra aba trocou a organização), a ação faz `redirect` para a lista. É uma proteção a mais, não um desvio de comportamento do `spec.md`, mas não está no plano; vale registrar na `integrate` (`docs/web/reference/tarefas.md`).
- **O teste unitário da Server Action** (`list/actions.spec.ts`) contraria a letra de `docs/web/reference/testes.md` ("as Server Actions só rodam dentro do Next: é coberto pelo e2e"), mas o repositório já tem cinco `actions.spec.ts` com o mesmo padrão (organizations e `tasks/edit`), e a Descoberta da onda 3 no `context.md` cita "o teste da Server Action". Não reprova; a `integrate` pode alinhar o documento ao que o repositório faz.
- **O cenário CA-13, como escrito, não distingue a ordenação da ordem padrão**: criadas "Sem prazo", "Prazo em 10/01" e "Prazo em 05/01", nessa ordem, "Mais recentes" já mostra `05/01, 10/01, Sem prazo`. O e2e segue o cenário à letra e ainda afirma `sort=due` na URL e o nome "Ordenação: Prazo mais próximo"; a ordem por prazo em si está coberta pela API (CA-06) e foi conferida por mim, fora do teste, com uma ordem de criação que separa as duas (evidência em `evidence/CA-13.md`). Sugestão para uma próxima rodada ou para a spec: afirmar a ordem antes de escolher, ou criar as tarefas numa ordem que difira do prazo.
- **A captura do menu aberto** (`CA-13-06-CA-13-menu.png`) pegou a animação de abertura, com o menu translúcido sobre a coluna Autor; o frame `365:2315` mostra o menu já aberto, alinhado à direita do botão, como a implementação (`align="end"`).
- **Documentação** (`docs/web/reference/tarefas.md`, `arquitetura.md`, `testes.md`) e `docs/CHANGELOG.md` não foram tocados, como prevê o plano: ficam para a `integrate`.
