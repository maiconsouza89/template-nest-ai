# Saída da conferência da correção do gate 2 (passo 12, "Ao fim")

`check_gate_fix_2.js`, rodado por `use_figma` (só leitura) no arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`) em 2026-12-18, depois das mudanças, uma vez em "Telas no computador" (`22:5`) e outra em "Telas no celular" (`22:6`). Os `BASE` de cada rodada são os 219 quadros de `round-02/desktop.tsv` e `mobile.tsv`.

## Mudanças no arquivo

- `PasswordInput` (`442:1534`), variantes `state=hidden, size=lg` (`442:1523`) e `state=shown, size=lg` (`442:1530`): o botão "Mostrar senha" (`442:1519`) e o "Esconder senha" (`442:1526`) passaram de `Button size=icon-sm` (32×32) para a variante que já existia `Button variant=ghost, size=icon-touch` (`500:31181`, 44×44), por `setProperties`, sem desanexar; `paddingRight` do campo de 4 (`spacing/1`) para 0, para o botão ocupar a altura e o fim do campo. O campo continua com 44px e 380px; o `value` passou de 322 para 314px. As variantes `size=default` (28×28, nas páginas do shell no computador) não mudaram.
- As 22 instâncias `size=lg` do celular ficaram com o layout antigo até o `setProperties` de ida e volta no `state` de cada uma (mesmo estado no fim, overrides mantidos); as 21 do computador já tinham o layout novo e passaram pelo mesmo `setProperties`. Nenhuma ficou com o botão fora do campo.
- `organizations-list / default / 390` (`480:70666`): os 20 itens da `OrganizationList` (`480:70675`) passaram de `OrganizationListItem` para `OrganizationLink`, o item inteiro como link (73px, `minHeight` 44), como o `TaskListItem` da lista de tarefas (CA-24); o antigo `OrganizationLink` da linha do nome (24px) virou `OrganizationName`. Primeiro item: `480:70676` (link) e `480:70678` (nome). Nenhum quadro renomeado nem recriado.

## Resultado

| Conferência | Computador (`22:5`) | Celular (`22:6`) |
|---|---|---|
| Quadros nas Sections / da rodada 02 | 157 / 157 | 62 / 62 |
| Quadros da rodada 02 ausentes ou renomeados | nenhum | nenhum |
| Nomes repetidos | nenhum | nenhum |
| Nós desanexados (`detachedInfo`) | 0 | 0 |
| Texto fora do quadro | nenhum | 2 em `464:2077` ("Concluída" e "3", chip escondido pela borda esmaecida, CA-26, como antes) |
| Quadros com `AuthSplit` | 37 | 32 |
| Campo com menos de 44px ou texto ≠ 16px num quadro com `AuthSplit` | nenhum | nenhum |
| Quadros 390 com sessão | — | 28 |
| Controle com menos de 44px num quadro 390 com sessão, inclusive o botão dentro do `PasswordInput`/`InputGroup` | — | nenhum |
| Item/link/linha com menos de 44px num quadro 390 com sessão | — | só `nameRow` (32px) e `emailRow` (20px) do cabeçalho da conta, ×6 (`465:2674`, `480:65426`, `480:65641`, `480:68683`, `480:62548`, `480:62766`), que não são links |
| Itens da lista de organizações no celular | — | 20 × `OrganizationLink` de 73px |
| Botões dos `PasswordInput` | `size=lg`: "Mostrar senha" 44×44 ×20, "Esconder senha" 44×44 ×1; `size=default`: "Mostrar senha" 28×28 ×21 | `size=lg`: "Mostrar senha" 44×44 ×22 |
| Botão fora do campo ou `value` com menos de 40px | nenhum | nenhum |
| Camada atrás dos quatro diálogos | — | `480:71532` (`480:71479`), `480:71063` (`480:70992`), `480:71168` (`480:71097`), `480:68706` (`480:68683`): opacidade 0,8 na pintura, 1 no nó |

## Capturas

- `account-security-default-390-465-2674.png`: os três campos de senha com o botão de 44×44 no fim, sem corte nem sobreposição.
- `organizations-list-default-390-480-70666.png`: a lista de organizações, igual à vista de antes; a mudança é de camada (o item inteiro é o link).
- `component-PasswordInput-442-1534.png`: as seis variantes do `PasswordInput`.

## Versões nomeadas

- "layout moderno — antes da correção do gate 2" (`2434426998565134766`), antes de editar.
- "layout moderno — correção do gate 2" (`2434427734120106582`), ao fim.
