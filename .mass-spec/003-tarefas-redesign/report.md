# Relatório da spec `003-tarefas-redesign`

<!-- Rígido: a matriz (uma linha por cenário, com o ID) e os títulos "## O que revisar" e "## Lições". Gerado por `report`; quem preenche é o verificador, com o resultado de cada cenário rodado de novo na integração. O teste que cobre o cenário e a rodada da task ficam no relatório da task, que a linha cita. -->

## Cenários

| Cenário | Task | Resultado | Evidência |
|---|---|---|---|
| CA-01 | [`02-api`](tasks/02-api/report.md) | atendido: e2e da API e pilha real | `evidence/CA-01.md` |
| CA-02 | [`02-api`](tasks/02-api/report.md) | atendido: e2e da API e pilha real | `evidence/CA-02.md` |
| CA-03 | [`02-api`](tasks/02-api/report.md) | atendido: e2e da API e pilha real | `evidence/CA-03.md` |
| CA-04 | [`02-api`](tasks/02-api/report.md) | atendido: e2e da API e pilha real | `evidence/CA-04.md` |
| CA-05 | [`02-api`](tasks/02-api/report.md) | atendido: e2e da API e pilha real | `evidence/CA-05.md` |
| CA-06 | [`02-api`](tasks/02-api/report.md) | atendido: e2e da API e pilha real | `evidence/CA-06.md` |
| CA-07 | [`02-api`](tasks/02-api/report.md) | atendido: e2e da API e pilha real | `evidence/CA-07.md` |
| CA-08 | [`03-web-lista`](tasks/03-web-lista/report.md) | atendido: e2e do web e pilha real (o e2e vence em 25/12/2026, ver O que revisar) | `evidence/CA-08.md` |
| CA-09 | [`03-web-lista`](tasks/03-web-lista/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-09.md` |
| CA-10 | [`03-web-lista`](tasks/03-web-lista/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-10.md` |
| CA-11 | [`03-web-lista`](tasks/03-web-lista/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-11.md` |
| CA-12 | [`03-web-lista`](tasks/03-web-lista/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-12.md` |
| CA-13 | [`05-web-lista-ordem`](tasks/05-web-lista-ordem/report.md) | atendido: e2e do web e pilha real, com uma ordem de criação que separa o padrão do prazo | `evidence/CA-13.md` |
| CA-14 | [`05-web-lista-ordem`](tasks/05-web-lista-ordem/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-14.md` |
| CA-15 | [`05-web-lista-ordem`](tasks/05-web-lista-ordem/report.md) | atendido: view com o "agora" fixo, e2e do web e pilha real (ver O que revisar: "Vencido" com hora) | `evidence/CA-15.md` |
| CA-16 | [`05-web-lista-ordem`](tasks/05-web-lista-ordem/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-16.md` |
| CA-17 | [`04-web-criar`](tasks/04-web-criar/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-17.md` |
| CA-18 | [`04-web-criar`](tasks/04-web-criar/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-18.md` |
| CA-19 | [`04-web-criar`](tasks/04-web-criar/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-19.md` |
| CA-20 | [`04-web-criar`](tasks/04-web-criar/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-20.md` |
| CA-21 | [`06-web-tarefa`](tasks/06-web-tarefa/report.md) | atendido: view, e2e do web e pilha real | `evidence/CA-21.md` |
| CA-22 | [`06-web-tarefa`](tasks/06-web-tarefa/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-22.md` |
| CA-23 | [`06-web-tarefa`](tasks/06-web-tarefa/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-23.md` |
| CA-24 | [`06-web-tarefa`](tasks/06-web-tarefa/report.md) | atendido: Server Action, e2e do web e pilha real | `evidence/CA-24.md` |
| CA-25 | [`06-web-tarefa`](tasks/06-web-tarefa/report.md) | atendido: e2e do web (API falsa) e pilha real | `evidence/CA-25.md` |
| CA-26 | [`06-web-tarefa`](tasks/06-web-tarefa/report.md) | atendido: axe nos dois temas, e2e do web e pilha real | `evidence/CA-26.md` |
| CA-27 | [`01-design`](tasks/01-design/report.md) | atendido: Figma relido (29 quadros, mesmos ids) e conferência da 01-design de novo | `evidence/CA-27.md` |

## O que revisar

<!-- Caminhos críticos tocados (auth, dados, segurança), com o arquivo, para o usuário revisar o diff onde importa. -->

Caminhos críticos tocados:

- **Dados: a chave estrangeira composta do responsável e a migration editada à mão.** `apps/api/drizzle/*_add_assignee_to_tasks/migration.sql` (`ON DELETE SET NULL ("assignee_id")`, PostgreSQL 15 ou mais novo) e `apps/api/src/tasks/tasks.table.ts`. É o que garante que nenhuma tarefa aponte para quem não é membro; quebra a saída de um membro se a lista de colunas sumir num `db:generate` futuro.
- **Contrato HTTP incompatível.** `apps/api/src/tasks/tasks.mapper.ts` (`author` e `assignee` no lugar de `createdBy`), `tasks.schemas.ts` (`assigneeId` anulável só no `PATCH`, `q`, `sort`) e `tasks.cursor.ts` (cursor opaco com a ordenação; um UUID agora responde 400). Clientes de fora do web quebram: o commit leva `!`.
- **Consulta da lista.** `apps/api/src/tasks/tasks.repository.ts`: a busca por `ILIKE` com os curingas escapados (`database/like.ts`) e a paginação por `(due_at, id)` com as tarefas sem prazo no fim. O índice novo cobre a ordem por prazo; a busca não tem índice (Q-015).
- **Server Action nova que recebe argumentos do navegador.** `apps/web/src/features/tasks/list/actions.ts` (`loadMoreTasksAction`): relê o filtro como a URL e usa sempre a organização ativa da sessão, nunca a do navegador.
- **Defeito visual fora dos cenários:** na tabela a 1440px, um prazo vencido **com hora** corta "Vencido" sob a coluna Autor (`apps/web/src/features/tasks/list/task-table.tsx`, coluna Prazo; captura em `evidence/CA-15-04-overdue-row.png`). O cenário `CA-15`, sem hora, cabe.
- **Teste com data fixa que vence:** o e2e do `CA-08` (`apps/web/test/e2e/tasks-list.e2e-spec.ts`) cria o prazo 24/12/2026 e afirma o texto exato; a partir de 24/12/2026 às 23:59 de Brasília ele mostra "Vencido" e o `pnpm test:e2e` falha. Trocar o ano para 2027, como no `CA-16`.

Decisões do orquestrador:

- Q-002: Conflito com a Q-002 da spec 002-redesign-saas: o design no Figma passa a ser uma task da spec (implementador, verificador e gate do usuário), e os cenários do spec.md vêm antes do design (reverte a Q-003 da 002). Decidido com o usuário antes do init (brief, G2 a G4, G17 a G19); vale para todas as fatias seguintes e está no .mass-spec/context.md, Convenções, 'design no Figma'.
- Q-015: Achados da documentação na integrate, fora do escopo de docs/, para o usuário decidir no gate final: (1) apps/web/src/components/form/form-select.tsx (FormSelect) ficou sem importador, código morto; (2) switch-destination.ts: trocar de organização em /tasks mantém só o status e descarta q e sort, e o comentário ainda cita o cursor da URL; (3) o tooltip do email em task-person.tsx tem um span sem foco como gatilho, só abre com o mouse; (4) a busca por título usa ILIKE sem índice próprio; (5) o tutorial da API manda commitar só apps/api depois de mudar a resposta, sem pnpm generate (já era assim). Dos verificadores: hover de Nova tarefa possivelmente abaixo do AA no tema claro; CA-13 como escrito não separa a ordem por prazo da ordem padrão; trilha do shell diz Tarefas onde o frame diz Tarefa; 401 no findTask sem teste unitário.

Desvios aceitos:

Nenhum desvio aceito.

## Lições

<!-- O que gerou bloqueio, rodada extra ou mudança de cenário, e o que fazer diferente. Marque as que valem para o repositório inteiro: sobem ao context.md no gate final. -->

- **Um teste e2e com data literal perto de hoje vence sozinho** (vale para o repositório): o servidor do web usa o relógio real, e um prazo de daqui a dez dias vira "Vencido" e derruba o teste. No e2e, datas relativas a hoje ou bem no futuro; a data literal do cenário fica no teste de view, que recebe o `now`.
- **Cenário de ordenação precisa de dados que separem as ordens** (vale para o repositório): o `CA-13`, escrito com tarefas criadas de modo que a ordem padrão e a pedida coincidem, passa mesmo se a ordenação for ignorada. Ao escrever um cenário de ordem ou filtro, conferir que o resultado esperado difere do que se veria sem ele.
- **Conferir o texto que não cabe, além do do cenário:** o "Vencido" com hora transborda na tabela, e nem o cenário nem o quadro do Figma mostravam esse caso. Na fase de design, desenhar o caso mais largo de cada célula.
- **Na pilha real, esperar a lista e não o Skeleton:** o Skeleton da lista também tem linhas e abas, e um script que espera só `tbody tr` lê o carregamento. Esperar um link de tarefa e a rede parada.
- `01-design` precisou de 2 rodadas.
- Bloqueio Q-01-001 (01-design): Achado 1 da rodada 01 (Skeleton no lugar da contagem das abas em 'tasks / loading / 1440', 365:1500): o TabsTrigger da biblioteca (Componentes, 106:295) nao aceita o Skeleton por slot. Ele so tem a propriedade de texto 'label#106:0' e as variantes variant/selected/state, e o unico filho e o TEXT 'label'. So o TabsList (106:314) tem slot ('items#106:19'), e ele recebe os TabsTrigger. O achado manda devolver ao orquestrador nesse caso. Li a estrutura pelo use_figma e nao editei o arquivo nesta rodada. Opcoes: (A) mudar o contrato para 'abas sem a contagem enquanto carrega', e o quadro fica como esta; (B) acrescentar ao TabsTrigger da biblioteca uma propriedade de slot (ou booleana) 'count' que aceite o Skeleton{shape=text}, mexendo num componente que ja existe na pagina Componentes, fora do que a task preve, e depois usar o slot nas 4 abas de 365:1500; (C) dentro do slot 'items' do TabsList, por um Skeleton{shape=text} ao lado de cada TabsTrigger, sem desanexar; o Skeleton fica fora da pilula da aba, o que diverge um pouco do componente. Recomendo (A) ou (B).
