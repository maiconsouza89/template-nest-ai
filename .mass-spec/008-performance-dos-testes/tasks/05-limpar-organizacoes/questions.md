# Perguntas e instruções: 008-performance-dos-testes / 05-limpar-organizacoes

Escrito só pelo comando `question`. Não edite à mão.

## Q-05-001 · decisao · implement
- **Quando:** 2026-12-23T08:21:15Z
- **Texto:** Passo do orquestrador: PR #113 em rascunho, empilhado sobre a branch da 04. Execução 51278857592 (árvore com 06, 04 e 05), 4 tentativas. A 1ª foi cancelada pelo limite de 20 min do job: o passo 'Install the browser of Playwright' da parte 2/4 ficou parado 18 min (07:44:40Z a 08:02:54Z), antes de qualquer teste; não conta como medida. As três válidas, todas success: 4 min 46 s, 4 min 37 s e 5 min 05 s; mediana 4 min 46 s, contra 4 min 48 s da 04 e a meta de 6 min. Parte 2/4: 255, 245 e 272 s, a mais lenta.
