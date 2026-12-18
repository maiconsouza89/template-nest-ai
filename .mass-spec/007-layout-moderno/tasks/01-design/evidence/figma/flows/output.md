# Passo 13: saída das conferências

Arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`), 2026-12-18. Conferência por `check_step13.tpl.js` (gerado por página com `make_check.py`, a partir de `base-desktop.json` e `base-mobile.json`, a lista de antes do passo), uma vez por página, depois das mudanças.

## Seções

| | Computador (`22:5`) | Celular (`22:6`) |
|---|---|---|
| Sections de primeiro nível | 8 funcionalidades, todas da lista, e o frame `Conventions` | 7 funcionalidades (Paleta de comandos não tem quadro de 390px) |
| Sections de fluxo | 30 | 27 (sem Seletor de organização nem Paleta e Atalhos) |
| Quadro fora de Section de fluxo, nó solto, fluxo vazio ou fora da lista | nenhum | nenhum |
| Sections de assunto de antes | 10 removidas, vazias | 9 removidas, vazias |

## Quadros

| Conferência | Computador | Celular |
|---|---|---|
| Quadros (antes → depois) | 157 → 157 | 62 → 62 |
| Node ids que sumiram ou surgiram | nenhum | nenhum |
| Nomes ou tamanhos mudados | nenhum | nenhum |
| Sobreposição (quadros, fluxos, funcionalidades, Conventions) | nenhuma | nenhuma |
| Quadros de um fluxo fora da linha, ou sem o padrão primeiro | nenhum | nenhum |
| Textos visíveis mudados (hash) | só os 4 `getting-started / *`; fora da trilha, os textos são os de antes (hash refeito com os textos da trilha antiga) | só `getting-started / invitations / 390`; idem |
| Nomes repetidos | nenhum | nenhum |
| Nós com `detachedInfo` | 0 | 0 |
| Texto visível fora do quadro | nenhum | 2 em `464:2077`, "Concluída" e "3" (o chip sob a borda esmaecida do CA-26, como no passo 12) |
| Quadros com ShellFrame / AuthSplit / nenhum | 118 / 37 / 2 (`not-found`, `error`) | 0 / 32 / 30 (o celular com sessão não usa o ShellFrame, como antes) |
| Campos < 44px nos quadros com AuthSplit | 0 de 53 | 0 de 45 |
| Controles < 44px nos quadros 390 com sessão | — | 0 de 289 (sem o Slider, decorativo, que o passo 12 já registrava) |
| Diálogos do celular, opacidade da camada de fundo | — | 0,8 nos quatro (`480:71479`, `480:70992`, `480:71097`, `480:68683`) |

## Trilha (`GettingStartedSteps`, `523:2577`)

| Quadro | Variante | 4 etapas no mesmo `y` | `x` crescente (relativo ao quadro) | Acima do formulário | Dentro do quadro |
|---|---|---|---|---|---|
| `getting-started / organization / 1440` (`463:21762`) | current=organization, labels=all | sim | 460, 590, 720, 850 | sim | sim |
| `getting-started / invitations / 1440` (`463:21835`) | current=invitations, labels=all | sim | 460, 590, 720, 850 | sim | sim |
| `getting-started / invalid-email / 1440` (`463:21938`) | current=invitations, labels=all | sim | 460, 590, 720, 850 | sim | sim |
| `getting-started / task / 1440` (`463:22048`) | current=task, labels=all | sim | 460, 590, 720, 850 | sim | sim |
| `getting-started / invitations / 390` (`464:2891`) | current=invitations, labels=current | sim | 24, 109,5, 195, 280,5 | sim | sim |

No celular, ao trocar a trilha, o `title` e as `secondary-actions` do slot ficaram com 380px; foram postos de volta em FILL (342px) e conferidos de novo: nenhum filho fora da coluna, nenhum texto fora do quadro.
