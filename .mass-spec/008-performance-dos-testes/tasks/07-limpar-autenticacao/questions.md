# Perguntas e instruções: 008-performance-dos-testes / 07-limpar-autenticacao

Escrito só pelo comando `question`. Não edite à mão.

## Q-07-001 · decisao · implement
- **Quando:** 2026-12-23T09:05:11Z
- **Texto:** Passo 9 do plano (CA-22): PR #114 em rascunho, empilhado sobre a branch da 05 (a main ainda não recebeu os PRs anteriores). Execução 51290722716 do commit 81d9eb8d (árvore com as quatro limpezas), 3 tentativas, uma por vez, todas success: 4 min 24 s, 4 min 55 s e 4 min 56 s; mediana 4 min 55 s, dentro da meta de 5 min, contra 4 min 46 s da 05. Jobs: parte 2/4 232, 237 e 251 s (a mais lenta); 1/4 188 a 214 s; 3/4 155 a 190 s; 4/4 177 a 217 s; e2e api 51 a 69 s; lint e build 65 a 77 s. Folga pequena: 4 a 5 s em duas das três medidas. Ver com: gh run view 51290722716 --attempt N.
