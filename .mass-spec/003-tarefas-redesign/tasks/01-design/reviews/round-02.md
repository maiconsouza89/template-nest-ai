# Rodada 02 de 01-design

## Veredito

- CA-27: atendido

## Achados

Nenhum.

O achado 1 da rodada 01 (`tasks / loading / 1440` sem o Skeleton da contagem) foi resolvido pela mudança do contrato decidida pelo usuário (Q-01-001, opção A): a linha do `contract.md` agora é "Skeleton no lugar das linhas; abas sem a contagem enquanto carrega (Q-01-001)", e o quadro já estava assim.

### O que conferi nesta rodada

- **Diff da unidade** (`2bd3875..fbc3d99`): só arquivos de `.mass-spec/003-tarefas-redesign/tasks/01-design/`. Da rodada 01 para a 02 (`b8f268e..fbc3d99`) muda só a linha de `tasks / loading / 1440` no `contract.md`, além de briefings, `questions.md` (Q-01-001 respondida), a evidência e a revisão da rodada 01 e o `state.json`. Nenhum arquivo do repositório nem teste mudou; nenhuma ação ⚠️.
- **O Figma lido de novo**, pelo `use_figma`, só leitura (`evidence/figma/live-round-02.json`): as duas seções "Tarefas · lista, nova tarefa e página da tarefa" (`362:1080` e `368:5302`) e a seção `DatePicker` (`360:1205`). O `evidence/figma/check_round02.py` compara essa leitura com o `inventory.json` da rodada 01 e confere o quadro de carregamento contra o contrato novo (execução 32 de `evidence/CA-27.md`, saída 0, 0 falhas):
  - os mesmos 29 quadros, com os mesmos node ids, tamanhos e textos; nenhum desanexado, nenhuma cor, espaço, raio ou texto sem variável ou estilo, nenhum modo fixado no quadro; a seção `DatePicker` com os mesmos componentes e variantes;
  - `tasks / loading / 1440` (`365:1500`): 30 Skeletons (6 linhas × 5 colunas), nenhum título, responsável ou prazo de tarefa; o `TaskTabs` com "Todas", "A fazer", "Em andamento" e "Concluída", sem número e sem Skeleton; as abas dos outros quadros da lista continuam com a contagem.
- **O `check_ca27.py`** sobre o `inventory.json`, rodado de novo no commit avaliado (execução 33, saída 0, 0 falhas). Como a leitura desta rodada é igual ao inventário, a tabela cenário → quadro da rodada 01 continua valendo (CA-08 a CA-26 no computador; o padrão da lista e das três páginas no celular; os estados da Q19 da lista, do formulário e do detalhe).
- **Captura nova** de `tasks / loading / 1440` (execução 34, `evidence/CA-27-34-loading-365-1500-r02.png`): Skeleton nas linhas e abas sem a contagem.
- **Checks** (rodados por mim na worktree, no commit `fbc3d99`): `pnpm lint` saída 0 (6 tasks); `pnpm build` saída 0; `pnpm test` saída 0 (web 77 arquivos, API 11); `pnpm test:int` saída 0 (9 arquivos); `pnpm test:e2e` (com `E2E_WEB_PORT=3912 E2E_FAKE_API_PORT=4912`, por haver outra verificação em paralelo) saída 0 (API 172 testes em 7 arquivos; web 265 testes Playwright).

## Observações de convenção

As observações 1 a 11 da rodada 01 continuam valendo, porque o arquivo não mudou. As que o `report.md` e o gate do usuário precisam ver:

1. **Quadros escuros e quadro da rota sem `default`** (observações 1 e 2 da rodada 01): os nomes seguem o "Conventions" (`154:7`), e não o contrato: não há quadros `... / dark` (o escuro é o modo Dark da página) e os quadros das rotas se chamam `tasks / 1440`, `new-task / 1440`, `task / 1440` (e os de 390 do mesmo jeito). O contrato aceita a grafia do "Conventions"; o `report.md` registra a diferença.
2. **Páginas no modo Dark**: as páginas Telas no computador e Telas no celular continuam com o modo Dark da coleção Semantic escolhido na página (`VariableCollectionId:24:2` = `24:1`). Quem abrir o arquivo no gate verá tudo no escuro.
3. **Tabela de 5 colunas** montada com `TableHead`/`TableCell` em quadros `TableRow`/`TableHeader`, sem a `TableRow` da biblioteca, que tem 4 colunas fixas (observação 4 da rodada 01).
4. **Textos sem fonte no repositório** (observação 5 da rodada 01): "Escolha uma data", "Hora", "--:--", "Opcional. Sem hora, o prazo vence às 23:59.", "—", a descrição da lista vazia, a da busca vazia e "Não dá para desfazer.". Vale o usuário confirmar no gate.
5. **Dado do CA-11**: `tasks / search-empty / 1440` usa a busca "viagem"; os rótulos do cenário estão iguais.
6. **Abas cortadas no celular** em `tasks / 390` ("Concluída 5" sai da tela).
7. **Versão nomeada antes da edição** e Fundamentos, Marca e página Arquivo intactos: o MCP do Figma não lê o histórico de versões; não confirmei (observação 8 da rodada 01).
8. **Foco do `DatePickerTrigger`** quase igual ao padrão no tema Escuro; **três ícones novos** (`Icon/calendar`, `Icon/clock`, `Icon/chevron-left`) fora da lista do contrato (observações 9 e 10 da rodada 01).
9. **Teste do cenário**: task só de Figma, sem teste no repositório; o teste de CA-27 é o par `check_ca27.py` + `check_round02.py` sobre as leituras do arquivo, mais as capturas.
