# Saída da verificação 2 da correção do gate (passo 12)

Leitura só por `use_figma` e `get_screenshot` no arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`), em 2026-12-18, nas páginas "Telas no computador" (`22:5`) e "Telas no celular" (`22:6`). Nada foi mudado no arquivo. Não usei `evidence/figma/gate-fix/` nem `gate-fix-2/` (do implementador).

## `check_step12.js` (uma vez por página; no computador, sem a parte do celular)

| Conferência | Computador (`22:5`) | Celular (`22:6`) |
|---|---|---|
| Quadros nas Sections | 157 | 62 |
| Nomes repetidos | nenhum | nenhum |
| Nós com `detachedInfo` | 0 | 0 |
| Texto visível fora do quadro | nenhum | 2, em `464:2077`: `I464:2323;442:1465` "Concluída" e `I464:2323;442:1467` "3" (chip sob a borda esmaecida, CA-26) |
| Quadros com `AuthSplit` | 37 | 32 |
| Campos de fora (sem contar o `Input` dentro de outro campo) | 53 | 45 |
| Campo < 44px ou texto ≠ 16px nos quadros com `AuthSplit` | nenhum | nenhum |
| Campos por variante | `Input size=lg` 28 (44px), `PasswordInput size=lg` 21 (20 hidden, 1 shown; 44px), `SelectTrigger size=lg` 2 (44px), `Textarea size=lg` 2 (64px) | `Input size=lg` 24 (44px), `PasswordInput size=lg` 19 (44px), `SelectTrigger size=lg` 1 (44px), `Textarea size=lg` 1 (64px) |
| Campos fora do `AuthSplit` (shell) | `Input` 58 e `PasswordInput` 24, todos 36px | — |
| Quadros 390 com sessão (sem `AuthSplit`, fora `not-found` e `error`) | — | 28 |
| Controles conferidos (Button, SidebarMenuButton, CommandTrigger, DropdownMenuItem/SubTrigger, campos, StatusChip, TaskListItem, TabsTrigger, CalendarDay, OrganizationSwitcher, UserMenu, Slider) | — | 291 |
| Controle < 44px | — | só `Slider` 268×16 em `480:62766` (`I480:62981;123:364;480:62983;426:1443`) e `480:68190` (`I480:68644;123:364;480:68646;426:1461`) |
| Frame/grupo não instância chamado link, button, botão, trigger, item, chip, close ou fechar < 44px | — | nenhum |
| Ícones fora de controle | — | `Icon/arrow-right` no `HealthLink` (frame ≥ 44px) ×5; `Icon/list-todo` no `empty-media`; `Icon/circle-check` no `Toast` ×2; `Icon/minus` e `Icon/plus` no `image-cropper-zoom` ×2 (decorativos) |

Diálogos do celular, camada de fundo (nó do tamanho do quadro com preenchimento visível):

| Quadro | Camada | Preenchimento | Opacidade do nó |
|---|---|---|---|
| `task-detail / delete-dialog / 390` (`480:71479`) | `AlertDialog` `480:71532` | SOLID `VariableID:24:3`, opacidade 0,8 | 1 |
| `dialog-transfer / default / 390` (`480:70992`) | `TransferOwnershipDialog` `480:71063` | SOLID `VariableID:24:3`, opacidade 0,8 | 1 |
| `dialog-delete / typed / 390` (`480:71097`) | `DeleteOrganizationDialog` `480:71168` | SOLID `VariableID:24:3`, opacidade 0,8 | 1 |
| `account-danger / confirm-orgs / 390` (`480:68683`) | `DeleteAccountDialog` `480:68706` | SOLID `VariableID:24:3`, opacidade 0,8 | 1 |

## `check_extra.js` (uma vez por página)

- `PasswordInput` visíveis: 45 no computador (26 quadros), 22 no celular (17 quadros).
- Botão dentro do campo:
  - computador, `AuthSplit`: "Mostrar senha" 44×44 ×20 e "Esconder senha" 44×44 ×1, em campo de 44px;
  - computador, shell: "Mostrar senha" 28×28 ×21, em campo de 36px (`size=default`, não mudou);
  - celular, `AuthSplit`: "Mostrar senha" 44×44 ×19; celular com sessão (`465:2674`): "Mostrar senha" 44×44 ×3.
  - Nenhum botão fora do campo e nenhum sobre o texto do valor.
  - Sem botão só nos 3 campos de `account-security / no-javascript / 1440` (`480:49487`), como o CA-35 pede.
- Celular com sessão, instâncias fora da lista de controles abaixo de 44px: `Skeleton`, `Label`, `Badge` (status, papel, "Você", "Ativa", "Esta sessão"), `Avatar`, `Person`, `EmptyMedia`. Nenhuma é link nem botão.
- Celular com sessão, textos com hyperlink ou sublinhado: nenhum.
- `organizations-list / default / 390` (`480:70666`), `OrganizationList`: 20 filhos, todos FRAME `OrganizationLink` de 342×73 com `minHeight` 44 (primeiro `480:70676`, último `480:70848`).

## Componente `PasswordInput` (`442:1534`)

| Variante | Tamanho | Padding (esq., dir.) | Botão |
|---|---|---|---|
| `state=hidden, size=default` (`442:1506`) | 360×36 | 12, 4 (variáveis) | "Mostrar senha" `442:1502`, `Button variant=ghost, size=icon-xs` (`82:260`), 28×28 |
| `state=shown, size=default` (`442:1513`) | 360×36 | 12, 4 (variáveis) | "Esconder senha" `442:1509`, `icon-xs`, 28×28 |
| `state=no-javascript, size=default` (`442:1516`) | 360×36 | 12, 12 | — |
| `state=hidden, size=lg` (`442:1523`) | 380×44 | 12 (variável), 0 | "Mostrar senha" `442:1519`, `Button variant=ghost, size=icon-touch` (`500:31181`), 44×44, x 335, y 0 |
| `state=shown, size=lg` (`442:1530`) | 380×44 | 12 (variável), 0 | "Esconder senha" `442:1526`, `icon-touch`, 44×44, x 335, y 0 |
| `state=no-javascript, size=lg` (`442:1533`) | 380×44 | 12, 12 | — |

## `checksum.js` e `compare.py` (ids e nomes)

djb2 da lista ordenada "id\tnome" dos quadros nas Sections:

| Página | Figma agora | Rodada 02 (`round-02/desktop.tsv`, `mobile.tsv`) |
|---|---|---|
| Computador | 157 quadros, 6764 caracteres, 49959776 | 157, 6764, 49959776 |
| Celular | 62 quadros, 2501 caracteres, 765658561 | 62, 2501, 765658561 |

Os 46 ids da tabela de frames do `report.md` (`report-ids.tsv`) estão todos na rodada 02 com o mesmo nome, logo continuam no arquivo. O "Conventions" (`154:7`) existe.

## Capturas

- `finding1-account-security-default-390-465-2674.png`: os três "Mostrar senha" ocupam a altura do campo, no fim dele.
- `finding2-organizations-list-default-390-480-70666.png`: os 20 itens, cada um um bloco de 73px.
- `component-PasswordInput-442-1534.png`: as seis variantes.
- `pw-login-default-1440-461-20447.png`, `pw-login-password-shown-1440-461-20712.png`, `pw-register-default-1440-461-20837.png`, `pw-login-default-390-464-2709.png`, `pw-reset-password-default-390-480-61784.png`, `pw-register-invitation-default-390-480-62165.png`: o botão dentro do campo, nada cortado, sobreposto ou fora do quadro.
