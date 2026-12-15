# Relatório de `01-design`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `fbc3d9986c875d069dcd2bfaa29e6b6cc3d4058d`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-27 | O design cobre os cenários e os estados | `evidence/figma/check_ca27.py` sobre `evidence/figma/inventory.json` e `evidence/figma/check_round02.py` sobre `inventory.json` e `evidence/figma/live-round-02.json` (leituras do Figma pelo MCP, só leitura), mais as capturas de cada quadro | atendido | `evidence/CA-27.md` (execuções 32 a 34 nesta rodada; 1 a 31 na rodada 01) |

### Quadros do arquivo `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`)

As tasks de código abrem os quadros por estes node ids. O nome é o do arquivo, que segue o "Conventions" (`154:7`); a coluna do contrato mostra a grafia de lá quando difere.

**Telas no computador** (`22:5`), seção "Tarefas · lista, nova tarefa e página da tarefa" (`362:1080`):

| Quadro | Node id | Nome no contrato | Cenários |
|---|---|---|---|
| `tasks / 1440` | `363:1080` | `tasks / default / 1440` | CA-08, CA-09, CA-15 |
| `tasks / loading / 1440` | `365:1500` | | Q19 (Skeleton nas linhas, abas sem a contagem) |
| `tasks / empty / 1440` | `365:1856` | | CA-12 |
| `tasks / search / 1440` | `365:1949` | | CA-10 |
| `tasks / search-empty / 1440` | `365:2171` | | CA-11 |
| `tasks / sort-menu / 1440` | `365:2315` | | CA-13 |
| `tasks / loading-more / 1440` | `365:3342` | | CA-14 |
| `new-task / 1440` | `367:2737` | `new-task / default / 1440` | CA-17, CA-19 |
| `new-task / assignee-open / 1440` | `367:2883` | | CA-19, CA-24 |
| `new-task / date-picker-open / 1440` | `367:3069` | | CA-17, CA-18 |
| `new-task / invalid / 1440` | `367:3435` | | Q19 |
| `new-task / submitting / 1440` | `367:3586` | | Q19 |
| `new-task / failed / 1440` | `367:3730` | | Q19 |
| `new-task / no-javascript / 1440` | `367:3876` | | CA-20 |
| `task / 1440` | `368:3537` | `task / default / 1440` | CA-21 |
| `task / overdue / 1440` | `368:3668` | | CA-15 |
| `task / no-optionals / 1440` | `368:3794` | | Q19, CA-24 |
| `task / saved / 1440` | `368:3915` | | CA-22 |
| `task / edit / 1440` | `368:4048` | | CA-18, CA-22, CA-23 |
| `task / edit-invalid / 1440` | `368:4196` | | Q19 |
| `task / delete-dialog / 1440` | `368:4350` | | CA-25 |
| `task / not-found / 1440` | `368:4523` | | Q19 |

**Telas no celular** (`22:6`), seção "Tarefas · lista, nova tarefa e página da tarefa" (`368:5302`):

| Quadro | Node id | Nome no contrato | Cenários |
|---|---|---|---|
| `tasks / 390` | `368:5303` | `tasks / default / 390` | CA-16 (e CA-08, CA-09, CA-15 no celular) |
| `tasks / empty / 390` | `368:5612` | | CA-12 |
| `new-task / 390` | `369:832` | `new-task / default / 390` | CA-17 |
| `new-task / date-picker-open / 390` | `369:924` | | CA-17 |
| `task / 390` | `369:1236` | `task / default / 390` | CA-21 |
| `task / edit / 390` | `369:1312` | | CA-18, CA-22, CA-23 |
| `task / delete-dialog / 390` | `369:1405` | | CA-25 |

**Componentes** (`22:4`), seção `DatePicker` (`360:1205`): `DatePickerTrigger` (filled × default/focus/invalid), `TimeInput` (filled × default/focus/invalid), `CalendarDay` (default/today/selected/outside), `Calendar`, `PopoverContent` e `DatePicker` (open false/true).

CA-26 (acessibilidade) se apoia em `tasks / 1440`, `tasks / 390`, `new-task / date-picker-open / 1440` e `task / delete-dialog / 1440`; o contraste dos pares de texto do Semantic é ≥ 5,97 no Claro e ≥ 6,24 no Escuro (`inventory.json`).

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `fbc3d99`:

| Check | Resultado |
|---|---|
| `pnpm lint` | saída 0 (6 tasks) |
| `pnpm build` | saída 0 |
| `pnpm test` | saída 0 (web 77 arquivos, API 11) |
| `pnpm test:int` | saída 0 (9 arquivos) |
| `pnpm test:e2e` | saída 0 (API 172 testes em 7 arquivos; web 265 testes Playwright), com `E2E_WEB_PORT=3912 E2E_FAKE_API_PORT=4912` por haver outra verificação em paralelo |

## Desvios do contrato ou do plano

- **`tasks / loading / 1440` sem a contagem nas abas**: o contrato pedia Skeleton também no lugar da contagem; o `TabsTrigger` da biblioteca não aceita o Skeleton por slot. O usuário decidiu (Q-01-001, opção A) mudar o contrato para "abas sem a contagem enquanto carrega"; o quadro ficou como estava e nenhum componente da biblioteca mudou.
- **Sem quadros `... / dark`**: o "Conventions" manda o tema escuro ser o modo Dark da coleção Semantic escolhido na página, sem quadro duplicado; o contrato aceita a grafia do "Conventions". São 29 quadros, não 32.
- **Quadro da rota sem `default`**: `tasks / 1440`, `new-task / 1440`, `task / 1440` e os de 390, pela regra "O quadro da rota continua sem o estado" do "Conventions" (tabelas acima, coluna "Nome no contrato").
- **Tabela de 5 colunas** montada com instâncias de `TableHead` e `TableCell` em quadros `TableRow`/`TableHeader`, porque a `TableRow` da biblioteca (`325:903`) tem 4 colunas fixas; nada desanexado.
- **Três ícones novos** na linha de ícones da página Componentes (`Icon/calendar`, `Icon/clock`, `Icon/chevron-left`), para o DatePicker; o contrato não os lista.

## Observações de convenção

1. **Páginas no modo Dark**: Telas no computador e Telas no celular estão com o modo Dark do Semantic escolhido na página; quem abrir o arquivo no gate verá tudo no escuro. Sugestão: voltar as páginas ao Claro antes do gate.
2. **Textos sem fonte no repositório**, novos para estados novos: "Escolha uma data", "Hora", "--:--", "Opcional. Sem hora, o prazo vence às 23:59.", "—" (sem prazo), "Crie a primeira tarefa da organização. Todos os membros veem e alteram as tarefas.", "Nenhuma tarefa tem “viagem” no título.", "Não dá para desfazer.". As tasks de código vão copiá-los.
3. **Dado do CA-11**: `tasks / search-empty / 1440` usa a busca "viagem"; o CA-11 usa "relatório". Os rótulos do cenário estão iguais.
4. **Abas cortadas no celular**: em `tasks / 390`, "Concluída 5" sai da tela à direita, sem indicação de rolagem.
5. **Foco do `DatePickerTrigger`**: no tema Escuro, `state=focus` fica quase igual a `default`.
6. **Teste do cenário**: task só de Figma, sem teste no repositório; o teste de CA-27 são os scripts de `evidence/figma/` sobre as leituras do arquivo, mais as capturas.

## Pendências

- Confirmar no histórico do arquivo a versão nomeada salva antes da primeira edição, e que Fundamentos, Marca e a página Arquivo ficaram como estavam: o MCP do Figma não lê o histórico de versões, e nenhum verificador conseguiu conferir.
- No gate do usuário: decidir as observações 1 a 5 acima, a tabela de 5 colunas (a Table da biblioteca ganha 5 colunas ou um slot?) e os textos novos.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- **Rodada 01** (`b8f268e`): não atendido. Achado único: `tasks / loading / 1440` sem o Skeleton da contagem das abas, contra o contrato. Os outros 28 quadros, os componentes novos e os checks passaram.
- **Rodada 02** (`fbc3d99`): atendido. Sem edição no Figma; o contrato mudou pela Q-01-001 (opção A, do usuário). O verificador leu o arquivo de novo e confirmou que ele está igual ao da rodada 01 e que o quadro de carregamento atende ao contrato novo.
