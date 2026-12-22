# Correção da trilha: saída de `check_trail.js`

Arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`). Versões nomeadas: "layout moderno — antes da correção da trilha" (antes de editar) e "layout moderno — correção da trilha" (ao fim).

## O que mudou

Só a etapa 4 da variante `current=task, labels=current` (`523:2537`) do `GettingStartedSteps` (`523:2577`), sem desanexar e sem mudar quadros:

- instância `523:2568` (`GettingStartedStep state=current`): `counterAxisAlignItems` CENTER → MAX, o rótulo fica alinhado à direita da etapa, que é a borda direita da trilha;
- rótulo `I523:2568;523:2332`: `layoutSizingHorizontal` FILL → HUG e `textAutoResize` HEIGHT → WIDTH_AND_HEIGHT, "Primeira tarefa" numa linha só, 98×20 em x 244–342, y 32–52 (antes 86×40, até y 72).

O `GettingStartedStep` (`523:2342`) e as outras cinco variantes não mudaram.

## Componentes (22:4): as seis variantes

```
523:2343 current=organization, labels=all      520×52  Email confirmado [0,32,130,20] · 2 · Organização [130,32,130,20] · 3 · Convites [260,32,130,20] · 4 · Primeira tarefa [390,32,130,20]   ok
523:2381 current=organization, labels=current  342×52  2 · Organização [85.5,32,85.5,20] · 3 · 4                                                                                     ok
523:2419 current=invitations, labels=all       520×52  Email confirmado · Organização · 3 · Convites · 4 · Primeira tarefa (rótulos 130×20 em y 32)                                    ok
523:2458 current=invitations, labels=current   342×52  3 · Convites [171,32,85.5,20] · 4                                                                                              ok
523:2497 current=task, labels=all              520×52  Email confirmado · Organização · Convites · 4 · Primeira tarefa (rótulos 130×20 em y 32)                                        ok
523:2537 current=task, labels=current          342×52  4 [295.3,4,8,16] · Primeira tarefa [244,32,98,20] (WIDTH_AND_HEIGHT)                                                         ok
allOk: true — todo texto visível dentro da variante e numa linha (altura ≤ a altura de linha)
```

## Telas no computador (22:5) e no celular (22:6): os cinco quadros `getting-started / *`

Base: a leitura do verificador de fluxos antes da correção (`flows-review/output.md` e `compare.out`).

```
463:21762 organization / 1440   current=organization, labels=all     caixa 460,336,520×52  marcadores x 513/643/773/903  1º irmão y 408  = base  overlap [] textOut []  ok
463:21835 invitations / 1440    current=invitations, labels=all      caixa 460,234,520×52  x 513/643/773/903             1º irmão y 306  = base  overlap [] textOut []  ok
463:21938 invalid-email / 1440  current=invitations, labels=all      caixa 460,194,520×52  x 513/643/773/903             1º irmão y 266  = base  overlap [] textOut []  ok
463:22048 task / 1440           current=task, labels=all             caixa 460,304,520×52  x 513/643/773/903             1º irmão y 376  = base  overlap [] textOut []  ok
464:2891  invitations / 390     current=invitations, labels=current  caixa 24,88,342×52    x 54.8/140.3/225.8/311.3      1º irmão y 160  = base  overlap [] textOut []  ok
allOk: true nas duas páginas — uma trilha por quadro, instância ligada ao conjunto 523:2577, todo texto da trilha dentro dela e numa linha
```

Nenhum quadro usa a variante `523:2537`; a mudança não mexe em nenhum deles, e a conferência confirma que nada mudou de lugar.

Capturas: `component-GettingStartedSteps-523-2577.png` (a última linha é a variante corrigida) e `gs-*.png`, um por quadro.
