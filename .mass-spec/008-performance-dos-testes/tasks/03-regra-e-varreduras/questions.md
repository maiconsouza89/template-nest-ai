# Perguntas e instruções: 008-performance-dos-testes / 03-regra-e-varreduras

Escrito só pelo comando `question`. Não edite à mão.

## Q-03-001 · decisao · implement
- **Quando:** 2026-12-23T05:53:59Z
- **Texto:** Passo 9 do plano: PR #110 em rascunho, empilhado sobre a branch da 02-login-e-workers porque os PRs #106 e #109 seguem abertos (desvio do plano, que previa base main). Execução 51257793907 (commit 372051eb), 3 tentativas, uma por vez, todas success: 5 min 23 s, 5 min 17 s e 5 min 24 s; mediana 5 min 23 s, contra 5 min 14 s da 02 e a meta de 6 min. A parte 2/4 segue a mais lenta (276, 286 e 293 s) e define o CI; as outras ficam entre 193 e 233 s. Tirar 43 leituras do axe não reduziu o CI; a meta de 5 min (CA-22) depende das limpezas e, pelo visto, do peso da parte 2/4.
