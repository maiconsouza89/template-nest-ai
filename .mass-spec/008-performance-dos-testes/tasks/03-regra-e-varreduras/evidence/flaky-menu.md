# O teste instável do menu no tema Escuro

## Causa

O painel do menu (`sheet.tsx`) aparece com uma transição de CSS. O Base UI o põe na página com `data-starting-style`, opacidade 0, e só no quadro seguinte tira o atributo, o que inicia a transição. Nesse intervalo o painel já passa no `toBeVisible()`, e o `document.getAnimations()` ainda não lista a transição. O `animationsEnd()` esperava só as animações já listadas e deixava o axe ler o painel no meio do fade. O `sheet.tsx` é o único componente do web com esse tipo de transição.

## Antes da correção

| Medida | Resultado |
|---|---|
| CA-21 no tema Escuro, sozinho (`--repeat-each=30 --retries=0`) | 0 falha em 30 |
| O mesmo, ao lado da suíte com 3 workers | 0 falha em 270 |
| `support/menu-window-probe.e2e-spec.ts`: o painel aberto 900 vezes, em 3 processos | Em 9, a transição não tinha começado e não estava em `getAnimations()` |
| `support/late-frame-probe.e2e-spec.ts`: o quadro atrasado de 0 a 500 ms | 8 falhas de `color-contrast` em 26, com contraste de até 1,1; no CI, foi 1,01 |
| CA-13 de `shell-a11y.e2e-spec.ts`, com os quadros presos | 5 falhas em 5, com opacidade entre 0 e 0,017 |

A falha não apareceu em 300 repetições nesta máquina. A causa vem das duas sondas, que a mostram com o mesmo sinal do CI.

## Depois da correção

| Medida | Resultado |
|---|---|
| CA-21 no tema Escuro, 3 vezes `--repeat-each=30 --retries=0`, com a suíte ao lado nas duas primeiras e em parte da terceira | 90 passaram em 90 |
| O mesmo, sozinho, no estado final | 30 passaram em 30 |
| `support/late-frame-probe.e2e-spec.ts` | 0 falha em 26 |
| CA-13 e CA-14 de `shell-a11y.e2e-spec.ts` | 5 passaram em 5, cada um |
