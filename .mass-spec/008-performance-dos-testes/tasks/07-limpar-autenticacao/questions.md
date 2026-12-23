# Perguntas e instruções: 008-performance-dos-testes / 07-limpar-autenticacao

Escrito só pelo comando `question`. Não edite à mão.

## Q-07-001 · decisao · implement
- **Quando:** 2026-12-23T09:05:11Z
- **Texto:** Passo 9 do plano (CA-22): PR #114 em rascunho, empilhado sobre a branch da 05 (a main ainda não recebeu os PRs anteriores). Execução 51290722716 do commit 81d9eb8d (árvore com as quatro limpezas), 3 tentativas, uma por vez, todas success: 4 min 24 s, 4 min 55 s e 4 min 56 s; mediana 4 min 55 s, dentro da meta de 5 min, contra 4 min 46 s da 05. Jobs: parte 2/4 232, 237 e 251 s (a mais lenta); 1/4 188 a 214 s; 3/4 155 a 190 s; 4/4 177 a 217 s; e2e api 51 a 69 s; lint e build 65 a 77 s. Folga pequena: 4 a 5 s em duas das três medidas. Ver com: gh run view 51290722716 --attempt N.

## Q-07-002 · decisao · implement
- **Quando:** 2026-12-23T09:53:53Z
- **Texto:** CA-22 no commit corrigido 331fd730 (só acrescenta 6 testes unitários ao 81d9eb8d): execução 51299120879, 3 tentativas, todas success: 5 min 14 s, 5 min 15 s e 7 min 44 s; mediana 5 min 15 s, acima da meta de 5 min. Na 3ª, o passo 'Install the browser of Playwright' da parte 4/4 levou 3 min 56 s (15 a 23 s nas outras). O passo dos testes da parte 2/4 levou 222, 226 e 196 s; o job dela, 264, 279 e 237 s. As seis medidas das duas execuções da 07: 4:24, 4:55, 4:56, 5:14, 5:15 e 7:44. A meta fica na borda do ruído do executor; pelo task.md, a task não muda os shards e o orquestrador leva os tempos ao usuário.

## Q-07-003 · pergunta · implement
- **Quando:** 2026-12-23T10:07:35Z
- **Texto:** CA-22 na borda: no PR #114 a mediana do CI foi 4 min 55 s no commit 81d9eb8d e 5 min 15 s no commit corrigido 331fd730 (Q-07-001 e Q-07-002). Como seguimos?
- **Opções:** 5 shards | Aceitar como está | Medir mais antes | Meta em 5 min 30 s
- **Recomendada:** 5 shards
- **Resposta:** Aceitar como está: registrar o CA-22 como atendido na borda (medianas de 4:55 e 5:15, ruído do executor do GitHub) e seguir para as jornadas com 4 partes; o CA-27 das jornadas usa a mesma meta e pode ficar igual. Resposta do usuário em 2026-12-23.
- **Respondida em:** 2026-12-23T10:07:35Z
- **Impacto:** spec.md, CA-22 e CA-27
