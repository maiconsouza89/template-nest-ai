# Perguntas e instruções: 008-performance-dos-testes / 08-jornadas

Escrito só pelo comando `question`. Não edite à mão.

## Q-08-001 · decisao · implement
- **Quando:** 2026-12-23T11:23:54Z
- **Texto:** Passo 10 do plano (CA-27): PR #115 em rascunho, empilhado sobre a branch da 07. Execução 51313395649 do commit ea7e079f, 4 tentativas, uma por vez, todas success. Três válidas: 4 min 29 s (269 s), 5 min 05 s (305 s) e 4 min 40 s (280 s); mediana 4 min 40 s, dentro de 5 min. Job Test (journey): 93, 85, 81 e 116 s. Parte 2/4: 242, 271, 254 e 247 s, a mais lenta. A 3ª tentativa levou 19 min 23 s e não conta como medida: o passo 'Install the browser of Playwright' da parte 3/4 ficou parado 15 min 34 s (11:00:05Z a 11:15:39Z) e os testes dela rodaram em 138 s. É a terceira vez nesta spec que esse passo trava (18 min no PR #113, 4 min no #114): atraso do executor na instalação do navegador, anterior a esta spec. Ver com: gh run view 51313395649 --attempt N.
