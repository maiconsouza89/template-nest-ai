# Relatório de `01-design`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `6ef4792ef05a4346233b57b796fe62c4fcdfe19e`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-36 | O design cobre os cenários e os estados | `evidence/figma/check_ca36_round02.py` sobre `evidence/figma/inventory-round-02.json` (lido do Figma pelo MCP, só leitura), mais as capturas de cada quadro | atendido | `evidence/CA-36.md` (execução 49: conferência, saída 0; 50 e 51: capturas dos quadros corrigidos; 2 a 47: capturas da rodada 01 dos quadros que não mudaram) |

### Quadros e node ids

Arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`). As tasks do web abrem os quadros pelo node id.

- No computador: a seção "Organização · lista, criação, área e diálogos" (`384:4071`) da página Telas no computador (`22:5`).
- No celular: a seção de mesmo nome (`387:11915`) da página Telas no celular (`22:6`).

| Quadro | Node id |
|---|---|
| `organizations / 1440` | `384:4072` |
| `organizations / loading / 1440` | `385:4403` |
| `organizations / empty / 1440` | `385:4709` |
| `organizations / failed / 1440` | `385:5015` |
| `organizations / deleted / 1440` | `385:5321` |
| `new-organization / 1440` | `385:5627` |
| `new-organization / invalid / 1440` | `385:5658` |
| `new-organization / submitting / 1440` | `385:5690` |
| `new-organization / failed / 1440` | `385:5721` |
| `organization-general / owner / 1440` | `385:8255` |
| `organization-general / saved / 1440` | `385:8435` |
| `organization-general / member / 1440` | `385:8467` |
| `organization / not-found / 1440` | `385:8279` |
| `organization-members / owner / 1440` | `385:8531` |
| `organization-members / no-javascript / 1440` | `396:11526` |
| `organization-members / member / 1440` | `385:9805` |
| `organization-members / admin / 1440` | `385:10185` |
| `organization-members / row-menu / 1440` | `385:10565` |
| `organization-members / search-empty / 1440` | `385:10945` |
| `organization-members / loading-more / 1440` | `385:11325` |
| `organization-invitations / 1440` | `385:8563` |
| `organization-invitations / empty / 1440` | `386:7553` |
| `organization-danger / owner / 1440` | `385:8595` |
| `organization-danger / member / 1440` | `386:7477` |
| `organization-danger / no-eligible / 1440` | `386:7515` |
| `dialog-invite / 1440` | `386:8040` |
| `dialog-invite / error / 1440` | `386:8420` |
| `dialog-change-role / 1440` | `386:8800` |
| `dialog-change-role / step-down / 1440` | `386:9180` |
| `dialog-remove-member / 1440` | `386:9560` |
| `dialog-cancel-invitation / 1440` | `386:9940` |
| `dialog-leave / 1440` | `386:10087` |
| `dialog-leave / only-owner / 1440` | `386:10116` |
| `dialog-transfer / 1440` | `386:10154` |
| `dialog-delete / empty / 1440` | `386:10192` |
| `dialog-delete / typed / 1440` | `386:10230` |
| `organizations / 390` | `387:11916` |
| `new-organization / 390` | `387:12131` |
| `organization-general / owner / 390` | `387:12150` |
| `organization-members / owner / 390` | `387:12365` |
| `organization-invitations / 390` | `387:12580` |
| `organization-danger / owner / 390` | `387:12795` |
| `dialog-transfer / 390` | `387:14086` |
| `dialog-delete / typed / 390` | `387:14130` |
| E-mail `ownership-transferred` (página E-mails, `22:7`) | `331:214` |
| E-mail `member-removed` (página E-mails, `22:7`) | `331:254` |

O cenário de cada quadro é o do `contract.md`. A tabela cenário → quadro está em `reviews/round-01.md`, "O que passou", com o CA-32 agora em `396:11526`.

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `6ef4792`, todos com saída 0:

- `pnpm lint`. Refeito sem cache como `pnpm exec turbo run lint check-types lint:arch --force` (6 tasks, 0 em cache), mais `pnpm exec prettier --check .`.
- `pnpm build`, como `pnpm exec turbo run build --force`, depois de apagar `apps/web/.next`.
- `pnpm test`, refeito com `--force`: API com 14 arquivos e 121 testes, web com 91 arquivos e 644 testes.
- `pnpm test:int`: 9 arquivos, 77 testes.
- `pnpm test:e2e`, com `E2E_WEB_PORT=3913 E2E_FAKE_API_PORT=4913`: API com 7 arquivos e 193 testes, web com 295 testes Playwright.

## Desvios do contrato ou do plano

- **Grafia do "Conventions" (`154:7`).** Os quadros das rotas não levam `default` no nome (`organizations / 1440`, e não `organizations / default / 1440`). Os cinco quadros `... / 1440 / dark` não existem: o tema escuro é o modo Dark da coleção Semantic escolhido na página, sem quadro duplicado. O contrato aceita a grafia do "Conventions".
- **Q-01-001.** O quadro do aviso sem JavaScript passou da aba Geral (`organization-general / no-javascript / 1440`, `385:8499`, apagado) para a aba Membros (`organization-members / no-javascript / 1440`, `396:11526`). O total de quadros continua 36 e 8. Ficam a conferir pelo usuário no gate do design:
  - **Convidar** e os menus "⋯" continuam no quadro sem JavaScript;
  - o aviso é um parágrafo simples, sem Alert.
- **Nenhum componente criado.** O Dialog (`123:387`) e o DropdownMenu (`128:843`) já existiam na página Componentes.

## Observações de convenção

- **Páginas no modo Dark.** As páginas de telas estão com o modo Dark da coleção Semantic. Quem abrir o arquivo no gate verá tudo no escuro.
- **Textos novos sem fonte no repositório**, para os estados novos. A lista está em `reviews/round-01.md`, Observação 4. As tasks do web vão copiá-los, então vale o usuário confirmar no gate.
- **Botões de cancelar.** Os diálogos usam **Cancelar**, como o `AlertDialog` das tarefas; o de cancelar convite usa **Voltar**. A confirmação de hoje usava **Voltar** em todos.
- **O que o contrato descreve e o quadro não abre:**
  - o menu do `admin` em `organization-members / admin / 1440`;
  - a busca com resultado (CA-21);
  - a Zona de perigo depois de transferir (CA-27).
- **Pequenos acertos de layout:**
  - "Zona de perigo" encosta na borda das abas no celular;
  - o cartão sem botão em `386:7515` fica com pouco respiro embaixo.
- **Dados de exemplo.** Nos quadros, Bia é `owner`; nos CA-16 e CA-17 ela é `member`.
- **Versão nomeada antes de cada edição.** O implementador citou as versões "antes da fatia de organização", "fatia de organização desenhada (01-design, rodada 01)", "antes da rodada 02 da fatia de organização (01-design)" e "fatia de organização, rodada 02 (01-design)". O MCP não lê o histórico do arquivo, e o verificador não confirmou.

## Pendências

- O gate do design pelo usuário no arquivo `andaime-ai`. Conferir ali:
  - a Q-01-001;
  - os textos novos;
  - o tema Claro, que não foi capturado.
- CA-33 sem quadro, pela O14 do brief. Se o usuário quiser o cartão do convite com o alerta no Figma, entra como mudança de contrato.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

1. **Rodada 01** (`f521481`), não atendido:
   - o aviso sem JavaScript estava na aba Geral, sem quadro para o CA-32 na aba Membros;
   - "Organização não encontrada" tinha o link "Ver as tarefas".
2. **Rodada 02** (`6ef4792`), atendido:
   - o contrato mudou pela Q-01-001;
   - o quadro `385:8499` foi apagado e o `396:11526` criado, a aba Membros do owner com o aviso acima da busca;
   - o `385:8279` passou a ter "Ver suas organizações" e o ícone de organização.
