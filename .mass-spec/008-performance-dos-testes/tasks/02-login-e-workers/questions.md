# Perguntas e instruções: 008-performance-dos-testes / 02-login-e-workers

Escrito só pelo comando `question`. Não edite à mão.

## Q-02-001 · decisao · implement
- **Quando:** 2026-12-23T03:16:00Z
- **Texto:** Passo 8 do plano (push, PR em rascunho e 3 execuções do CI) adiado: o PR #106 da 01-shards ainda está aberto em 2026-12-23, e o plano só abre o PR desta task depois do merge dele, que é do usuário. A verificação da rodada 1 segue sem as medidas do CI: CA-06 a CA-10 são provados na máquina local. As medidas do CI entram no relatório quando o PR existir.

## Q-02-002 · decisao · implement
- **Quando:** 2026-12-23T04:28:17Z
- **Texto:** Passo 8 do plano: execução 51244611046 do PR #109 (commit bfa4a557, árvore de código do d79f0fd5), 3 tentativas, uma por vez, todas success: 5 min 14 s (04:11:38Z a 04:16:52Z), 5 min 31 s (04:16:58Z a 04:22:29Z) e 5 min 01 s (04:22:48Z a 04:27:49Z); mediana 5 min 14 s, contra 5 min 21 s da 01-shards e a meta de 6 min. A parte 2/4 segue a mais lenta (276, 302 e 271 s) e define o CI; as outras ficam entre 161 e 264 s. A meta de 5 min (CA-22) depende das limpezas.
