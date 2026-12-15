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

## Achados

Nenhum que reprove: todos os cenários atendidos, e os itens 4 a 7 sem falha.

### O que conferi

- **Cenários (itens 1 a 3).** Cada um tem um teste que segue o Dado / Quando / Então, rodado por mim no commit `a6cea4b` e gravado em `evidence/CA-NN.md`, com saída 0 e o teste de fato executado (1 passed, ou 2 no `CA-26`, um por tema):
  - `CA-01` a `CA-07`: `apps/api/test/tasks.e2e-spec.ts` (Vitest, projeto `e2e`, PostgreSQL em container).
  - `CA-08` a `CA-26`: os e2e do web contra a API falsa (`tasks-list`, `tasks-filter`, `task-create`, `task-edit`, `task-delete`, `tasks-a11y`); mais os testes de view/ação com datas fixas: `CA-15` (`task-list-view.spec.tsx`, com o "agora" em 20/12/2026), `CA-21` (`task-summary.spec.tsx`) e `CA-24` (`edit/actions.spec.ts`: "Sem responsável", o valor vazio do campo, chega à API falsa e tira o responsável; o registro de pedidos da API falsa não guarda o corpo, então o `null` se confere pelo estado dela, como diz o `context.md`).
  - **Por fora do teste**, todos os cenários `CA-01` a `CA-26` rodaram contra a pilha real: a API NestJS do build (`dist/main`) com o PostgreSQL e o Mailpit do `docker compose`, migrada com `pnpm db:migrate`, e o web do build de produção (`next start`, porta 3000), com contas novas criadas pela API (`evidence/support/exercise.mjs`, gravado por `evidence/support/record.sh real`). Todos saíram com 0. O que a API recebeu (`CA-17`, `CA-18`, `CA-22`, `CA-24`) foi conferido lendo a tarefa de volta pela API; o `CA-20` rodou num navegador sem JavaScript, com o login pelo formulário; o `CA-26` rodou o axe nas quatro situações do cenário, nos temas Claro e Escuro, sem violação.
  - `CA-13`: como escrito, o cenário não separa "Prazo mais próximo" da ordem padrão (Q-015). Na pilha real acrescentei a ordem de criação `05/01`, `Sem prazo`, `10/01`: o padrão mostra `10/01`, `Sem prazo`, `05/01`, e "Prazo mais próximo" mostra `05/01`, `10/01`, `Sem prazo`. A ordenação por prazo de fato vale no web.
  - `CA-27`: li o Figma de novo, só leitura, pelo `get_metadata` (seções `362:1080` e `368:5302`), em 2026-12-15. Os 29 quadros têm os mesmos node ids e nomes do `inventory.json` que a verificação da `01-design` conferiu, e cobrem todos os quadros do contrato dela, na grafia do "Conventions" (`evidence/support/check_figma_live.py`, 0 falhas). O `check_ca27.py` da `01-design` rodou de novo sobre o inventário (0 falhas). A comparação visual da lista real a 1440px e a 390px com os quadros `tasks / 1440` e `tasks / 390` está anexada em `CA-08` e `CA-16`.
- **Contrato (item 4).** O `apps/api/openapi.json` bate com o contrato da `02-api`: `TaskResponse` com `author` e `assignee` (`{ id, email }` ou `null`), sem `createdBy`, e o exemplo igual ao do contrato; `assigneeId` opcional no `POST` e anulável só no `PATCH`; `q` até 200 e `sort` `newest`/`oldest`/`due` (padrão `newest`) na lista; `nextCursor` texto, sem `format: uuid`; `GET /tasks/counts` só com `q`, com `TaskCountsResponse` e o exemplo `{ all: 2, todo: 1, doing: 0, done: 1 }`; 422 `assignee_not_member` no catálogo de `pipeline-http.md`. `pnpm generate` no commit não muda nenhum arquivo (o `openapi.json` e o `schema.d.ts` andam juntos). Os exemplos dos contratos da `03` e da `04` (`formatDue`, `isOverdue`, `toDueAt`, `toDueInputs`, `TASK_PROBLEMS.assignee_not_member`, `taskListPath`) estão cobertos pelos testes unitários do web, que passam.
- **Limites (item 5).** Os testes que saíram do diff foram reescritos com o comportamento novo ou dizem respeito ao que a spec tira (paginação por URL, `?delete=1`, a seção "Excluir tarefa", o formulário na página da tarefa); nenhum `skip`, `only` ou `fixme` novo. As ações ⚠️ do diff estão nas **Ações ⚠️ previstas** dos planos: o cursor opaco e o `migration.sql` editado à mão (`02`), a ordem padrão `newest` e o `q` cortado em 200 (`03`), `react-day-picker` e `date-fns` (`04`), e os arquivos fora das áreas da `05` e da `06`. Nenhum componente fora do shadcn; nenhuma dependência além das previstas.
- **Convenções (item 6).** API: o 422 sai da violação da chave estrangeira composta, com `cause`; `.nullable()` só no `assigneeId` do `PATCH`; a corrida da atribuição com a saída do membro tem teste de integração com chamadas simultâneas; a resposta passa pelo mapper com `.meta`. Web: os componentes da CLI mudados à mão têm comentário e estão na tabela "O que o template mudou" de `componentes.md`; `list/` não importa outro fluxo; o aviso `task-saved` está no grupo `/tasks` de `navigation.ts`; o axe roda nas páginas de formulário, de confirmação e com menu, lista e diálogo abertos. O `pnpm lint` (com o dependency-cruiser) passa sem cache.
- **Checks (item 7)**, rodados por mim na raiz, no `HEAD` `a6cea4b`, depois de apagar `apps/web/.next`, com o código de saída de cada um à parte:
  - `pnpm exec turbo run lint check-types lint:arch --force`: 0 (6 tasks do Turborepo, nenhuma do cache); `pnpm exec prettier --check .`: 0; `pnpm lint`: 0.
  - `pnpm exec turbo run build --force`: 0.
  - `pnpm test`: 0, e de novo sem cache (`pnpm exec turbo run test --force`): 0 (API 14 arquivos, 121 testes; web 91 arquivos, 640 testes).
  - `pnpm test:int`: 0 (9 arquivos, 77 testes).
  - `pnpm test:e2e`: 0 (API 7 arquivos, 193 testes; web 291 testes do Playwright, nas portas 3901 e 4901, livres antes).
  - Além dos checks: `pnpm lint:docs` 0 e `pnpm generate` sem diff.
- **Documentação.** `docs/CHANGELOG.md` tem a entrada de 2026-12-15 sob `## Não lançado`, com a quebra de contrato, a migration e os links; `docs/glossario.md` ganhou Responsável, Contagem por status, Prazo, Diálogo de alerta, Task da spec e Task do Turborepo; as referências de tarefas da API e do web, banco de dados, pipeline HTTP, arquitetura, componentes e testes foram atualizadas. O commit é `docs(tasks)!:` e a quebra está no `feat(tasks)!:` da `02-api`.

## Observações de convenção

1. **Defeito visual fora do cenário: "Vencido" cortado na tabela quando o prazo tem hora.** Na pilha real, a 1440px, uma tarefa A fazer com o prazo vencido em `14/12/2026 12:43` mostra "14/12/2026 12:43 Venci": o conteúdo da célula Prazo vai de 926px a 1105px, a célula termina em 1078px (`white-space: nowrap`, `overflow: visible`), e o resto do texto fica sob o avatar da coluna Autor (`evidence/CA-15-04-overdue-row.png`, `evidence/CA-08-03-list-1440.png`). O `CA-15` usa prazo sem hora, que cabe, e os quadros do Figma só mostram esse caso; por isso não reprova. O `spec.md` (Premissas, Prazo) diz que o vencido aparece "com o texto 'Vencido' ao lado, na tabela", também com hora. No celular, o mesmo prazo cabe (`evidence/CA-16-03-list-390.png`). Vale corrigir antes do PR (largura da coluna Prazo, ou quebra de linha) ou registrar como limite.
2. **O e2e do `CA-08` vence em 25/12/2026.** `tasks-list.e2e-spec.ts`, teste `CA-08`, cria a tarefa A fazer com o prazo `2026-12-25T02:59:00.000Z` e afirma `toHaveText('24/12/2026')` na célula. Como o servidor do web usa o relógio real, a partir de 24/12/2026 às 23:59 de Brasília a célula passa a ser "24/12/2026 Vencido" e o teste, e com ele o `pnpm test:e2e`, falha. O `CA-16` já usa 2027 pelo mesmo motivo. Basta trocar o ano (a data do cenário fica no teste de view, que recebe o `now`).
3. **`CA-13` como escrito não separa a ordem por prazo da padrão** (já na Q-015): o e2e segue o cenário e passa também se o `sort` fosse ignorado; só a URL `sort=due` e o nome acessível do botão separam. A ordenação por prazo está coberta pelo e2e da API (`CA-06`) e pela execução extra na pilha real, acima.
4. **Regra do dependency-cruiser afrouxada** (`flow-not-to-flow` deixa um fluxo importar `features/<f>/form/`), fora das áreas da `04` e fora das Ações ⚠️ previstas; já registrada no `report.md` e na revisão da `04`, e documentada em `docs/web/reference/arquitetura.md`.
5. **Helpers duplicados nos e2e:** `task-create.e2e-spec.ts` define `openSelect`, `choose`, `chosen` e `openCalendar` próprios, iguais aos `openSelect`, `chooseOption`, `chosenOption` e `openDueCalendar` que a `06` pôs em `support.ts`.
6. **O `pnpm test` da raiz veio do cache do Turborepo** na primeira execução (2 de 2); rodei de novo com `--force` para valer como check desta rodada.
7. **Os achados da Q-015 continuam abertos** para o gate final: `FormSelect` sem importador, a troca de organização em `/tasks` que descarta `q` e `sort`, o tooltip do email que só abre com o mouse, a busca `ILIKE` sem índice, o tutorial sem `pnpm generate`, o hover de **Nova tarefa** no tema claro, a trilha do shell e o 401 do `findTask` sem teste unitário. Nada disso mudou nesta rodada.
