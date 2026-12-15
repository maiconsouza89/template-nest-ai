# Rodada 01 de 01-design

## Veredito

- CA-27: não atendido

## Achados

### 1. `tasks / loading / 1440` sem o Skeleton da contagem (item 4, contrato)

- **Esperado:** o `contract.md`, seção Expõe, Lista no computador, descreve o quadro assim: "`tasks / loading / 1440` Q19: Skeleton no lugar das linhas e da contagem".
- **Observado:** no quadro `tasks / loading / 1440` (node `365:1500`), as 30 instâncias de Skeleton visíveis estão todas em `SidebarInset > page > TaskTable > TableRow` (6 linhas × 5 colunas). O `TaskTabs` (instância de `TabsList`) mostra só "Todas", "A fazer", "Em andamento" e "Concluída", sem número e sem nenhum Skeleton no lugar da contagem (0 nós Skeleton dentro dele). O implementador declarou o desvio no retorno ("skeleton só nas linhas"), mas o contrato não foi mudado.
- **Evidência:** leitura pelo `use_figma` do quadro `365:1500`: `{"total":30,"byParent":{"SidebarInset > page > TaskTable > TableRow":30},"tabs":[{"type":"INSTANCE","texts":["Todas","A fazer","Em andamento","Concluída"],"skeletons":0}]}`; captura `evidence/CA-27-03-365-1500.png`; `evidence/figma/inventory.json`, quadro `tasks / loading / 1440`.
- **Para corrigir:** pôr um Skeleton (o mesmo `Skeleton{shape=text}` das linhas) no lugar do número de cada aba do quadro `365:1500`, sem desanexar o `TabsList`/`TabsTrigger` (se o `TabsTrigger` não aceitar o Skeleton por slot, isso volta ao orquestrador); ou o orquestrador leva ao usuário a mudança do contrato para "abas sem a contagem enquanto carrega" e a registra.
- **Efeito:** afeta só o estado "carregando" da lista; os outros 28 quadros e os componentes novos passaram em todas as conferências (abaixo). Pela regra do briefing, uma falha do item 4 torna o cenário "não atendido".

### O que passou

Conferido pelo `evidence/figma/check_ca27.py` sobre `evidence/figma/inventory.json` (lido do Figma pelo MCP, só leitura), execução 1 de `evidence/CA-27.md`, saída 0, 0 falhas; e por inspeção das 30 capturas anexadas (execuções 2 a 31).

| Cenário | Quadro no computador (node id) | Também no celular |
|---|---|---|
| CA-08 | `tasks / 1440` (`363:1080`) | `tasks / 390` (`368:5303`) |
| CA-09 | `tasks / 1440` (`363:1080`) | `tasks / 390` |
| CA-10 | `tasks / search / 1440` (`365:1949`) | — |
| CA-11 | `tasks / search-empty / 1440` (`365:2171`) | — |
| CA-12 | `tasks / empty / 1440` (`365:1856`) | `tasks / empty / 390` (`368:5612`) |
| CA-13 | `tasks / sort-menu / 1440` (`365:2315`) | — |
| CA-14 | `tasks / loading-more / 1440` (`365:3342`) | — |
| CA-15 | `tasks / 1440` (`363:1080`), `task / overdue / 1440` (`368:3668`) | `tasks / 390` |
| CA-16 | — (celular) | `tasks / 390` (`368:5303`) |
| CA-17 | `new-task / 1440` (`367:2737`), `new-task / date-picker-open / 1440` (`367:3069`) | `new-task / 390` (`369:832`), `new-task / date-picker-open / 390` (`369:924`) |
| CA-18 | `new-task / date-picker-open / 1440` (`367:3069`), `task / edit / 1440` (`368:4048`, hora 09:00) | `task / edit / 390` (`369:1312`) |
| CA-19 | `new-task / assignee-open / 1440` (`367:2883`) | — |
| CA-20 | `new-task / no-javascript / 1440` (`367:3876`) | — |
| CA-21 | `task / 1440` (`368:3537`) | `task / 390` (`369:1236`) |
| CA-22 | `task / edit / 1440` (`368:4048`), `task / saved / 1440` (`368:3915`) | `task / edit / 390` |
| CA-23 | `task / edit / 1440` (`368:4048`) | `task / edit / 390` |
| CA-24 | `task / no-optionals / 1440` (`368:3794`), Select de `367:2883` | — |
| CA-25 | `task / delete-dialog / 1440` (`368:4350`) | `task / delete-dialog / 390` (`369:1405`) |
| CA-26 | `tasks / 1440`, `new-task / date-picker-open / 1440`, `task / delete-dialog / 1440`; contraste dos pares de texto do Semantic ≥ 5,97 no Claro e ≥ 6,24 no Escuro | `tasks / 390` |

- **Estados da Q19 (spec 002):** lista (com dados, carregando, vazia de primeiro uso, vazia por busca, carregar mais), formulário (padrão, inválido, enviando, erro do servidor) e detalhe (padrão, sem opcionais, diálogo de exclusão, não encontrada) existem; no celular, o padrão das três páginas e os estados que mudam o layout do contrato.
- **Contrato:** os 22 quadros de 1440 e os 7 de 390, nem mais nem menos, com a grafia do "Conventions" (ver Observações 1 e 2). Componentes novos na seção `DatePicker` (`360:1205`) da página Componentes: `DatePickerTrigger` (filled × default/focus/invalid), `TimeInput` (filled × default/focus/invalid), `CalendarDay`, `Calendar`, `PopoverContent` e `DatePicker` (open false/true).
- **Conventions:** nenhum quadro com `detachedInfo`; nenhum preenchimento, contorno, respiro, espaço ou raio sem variável, nem dentro das instâncias; todo texto com estilo; nenhum quadro fixa modo; larguras 1440/390 e alturas mínimas 900/844; as Sections novas abaixo das existentes, com preenchimento `muted`, uma linha por tela com o quadro da rota no começo; o diálogo do celular em `stacked=true` com 320px; o "Vencido" com a variável `destructive`; a regra do vencido (prazo antes de 20/12/2026 e status diferente de Concluída) bate em todas as linhas das tabelas.
- **Limites:** o diff do commit avaliado (`2bd3875..b8f268e`) só toca `.mass-spec/003-tarefas-redesign/tasks/01-design/` (briefing e `state.json`): nenhum arquivo do repositório nem teste mudou; nenhuma ação ⚠️.
- **Checks** (rodados por mim na worktree, no commit `b8f268e`): `pnpm lint` saída 0 (6 tasks e Prettier ok); `pnpm build` saída 0; `pnpm test` saída 0 (web 77 arquivos, API 11); `pnpm test:int` saída 0 (9 arquivos); `pnpm test:e2e` (com `E2E_WEB_PORT=3911 E2E_FAKE_API_PORT=4911`, por haver outra verificação em paralelo) saída 0 (API 172 testes em 7 arquivos; web 265 testes Playwright).

## Observações de convenção

1. **Quadros escuros.** Os três quadros `... / 1440 / dark` do contrato não existem. O "Conventions" (`154:7`, Tema escuro) manda que o tema escuro seja "o mesmo quadro, com o modo Dark da coleção Semantic escolhido na página, sem quadro duplicado", e o contrato manda seguir o "Conventions" quando a grafia diverge (citando justamente o sufixo do tema escuro). Aceito por essa cláusula; o `report.md` deve dizer a diferença. O escuro foi conferido: as páginas Telas no computador e Telas no celular estão hoje com o modo Dark escolhido na página, e todas as 29 capturas em `evidence/` saíram no tema Escuro, sem defeito de cor.
2. **Quadro da rota sem `default`.** Os quadros das rotas se chamam `tasks / 1440`, `new-task / 1440`, `task / 1440` e os de 390 do mesmo jeito, e não `.../ default / ...`: é a regra "O quadro da rota continua sem o estado" do "Conventions". O `report.md` deve dizer a diferença.
3. **Páginas no modo Dark.** As duas páginas de telas estão com o modo Dark da coleção Semantic escolhido no nível da página (`explicitVariableModes` da página = Dark). Não é do quadro, mas quem abrir o arquivo no gate verá tudo no escuro; não fiz capturas no Claro para não editar o arquivo. Sugestão: voltar as páginas ao Claro antes do gate.
4. **Tabela montada sem a `TableRow` e a `TableHeader` da biblioteca.** As linhas e o cabeçalho são quadros com auto layout chamados `TableRow`/`TableHeader`, com instâncias de `TableHead` e `TableCell`; a `TableRow` e a `TableHeader` da seção Table (`325:903`) têm 4 colunas fixas, e a lista pede 5. Nada foi desanexado (nenhum `detachedInfo`), mas o "Conventions" diz que "toda peça que tem componente na Biblioteca é uma instância dele". Fica para o gate decidir se a Table da biblioteca ganha 5 colunas (ou um slot).
5. **Textos sem fonte no repositório**, novos para estados novos: "Escolha uma data", "Hora", "--:--", "Opcional. Sem hora, o prazo vence às 23:59.", "—" (sem prazo), "Crie a primeira tarefa da organização. Todos os membros veem e alteram as tarefas.", "Nenhuma tarefa tem “viagem” no título.", "Não dá para desfazer.". Os demais textos são os de `docs/web/reference/tarefas.md` ou da Q-007. As tasks de código vão copiá-los; vale o usuário confirmar no gate.
6. **Dado do CA-11.** O quadro `tasks / search-empty / 1440` usa a busca "viagem"; o CA-11 e o plano (dados de exemplo) usam "relatório". Os rótulos do cenário ("Nenhuma tarefa encontrada", "Limpar busca") estão iguais.
7. **Abas cortadas no celular.** Em `tasks / 390`, a aba "Concluída 5" sai da tela à direita ("Co…"), sem indicação de rolagem.
8. **Versão nomeada antes da edição.** O MCP do Figma não lê o histórico de versões, e o retorno do implementador não traz o nome da versão salva. Não consegui confirmar o 🚫 "editar o Figma sem uma versão nomeada salva antes"; o orquestrador deve confirmar com o implementador ou no histórico do arquivo. Pelo mesmo motivo, não confirmei que Fundamentos, Marca e a página Arquivo ficaram como estavam.
9. **Foco do `DatePickerTrigger`.** Na seção `DatePicker` e em `new-task / date-picker-open`, a variante `state=focus` fica quase igual à `default` no tema Escuro (o anel de foco mal aparece na captura).
10. **Três ícones novos** (`Icon/calendar`, `Icon/clock`, `Icon/chevron-left`) entraram na linha de ícones da página Componentes, para o DatePicker; o contrato não os lista.
11. **Teste do cenário.** Por ser uma task só de Figma, não há teste no repositório; o teste de CA-27 é o `evidence/figma/check_ca27.py` sobre o inventário lido do arquivo, mais as capturas.
