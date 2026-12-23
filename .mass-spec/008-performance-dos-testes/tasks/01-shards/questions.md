# Perguntas e instruções: 008-performance-dos-testes / 01-shards

Escrito só pelo comando `question`. Não edite à mão.

## Q-01-001 · instrucao · implement
- **Quando:** 2026-12-22T22:28:36Z
- **Texto:** Não implementar ainda: o usuário pediu para parar em 2026-12-22, logo depois do disparo da rodada 1. O implementador foi interrompido sem mudar nenhum arquivo do app, do CI ou da documentação. Só disparar de novo, fazer push ou abrir pull request quando o usuário pedir.

## Q-01-002 · instrucao · implement
- **Quando:** 2026-12-22T22:30:01Z
- **Texto:** O usuário chamou /mass-spec-ai de novo em 2026-12-22 com o brief 'use o modelo opus 5.6 no lugar do 5.5': a parada da Q-01-001 acabou. Disparar de novo a rodada 1 com o mesmo briefing, no Opus 5.6, high effort.

## Q-01-003 · decisao · implement
- **Quando:** 2026-12-22T23:12:35Z
- **Texto:** Passos 6 e 8 do plano, feitos pelo orquestrador: push da branch da task e PR da entrega em rascunho para a main (#106), pela branch da task, como o plano aprovado na Q-016 e a Q-018 pedem (o breakdown.md, Plano de integração, fala em abrir pela branch da spec; vale o plano, mais recente). PRs temporários em rascunho com a branch da task como destino: #107 (CA-03, branch temp/008-ca-03-failing-shard, commit 5b039b6c, teste apps/web/test/e2e/zz-ca-03-temporary.e2e-spec.ts que falha sempre) e #108 (CA-04, branch temp/008-ca-04-api-only, commit c41a40ea, comentário em apps/api/src/main.ts). A fechar sem merge e apagar as branches depois da leitura do verificador.

## Q-01-004 · decisao · implement
- **Quando:** 2026-12-22T23:28:40Z
- **Texto:** Passo 7 do plano, feito pelo orquestrador: execução 51194796707 do PR #106 (commit be603ebb) com 3 tentativas, uma por vez, todas success: tentativa 1 de 23:12:02Z a 23:17:02Z (5 min 00 s), tentativa 2 de 23:17:15Z a 23:22:36Z (5 min 21 s), tentativa 3 de 23:22:55Z a 23:28:22Z (5 min 27 s); mediana 5 min 21 s, abaixo dos 6 min do CA-05. Ler com 'gh run view 51194796707 --attempt N'. CA-03: execução 51194884626 do PR #107, failure só em 'Test (e2e web 4/4)' e em 'CI passed'. CA-04: execução 51194889537 do PR #108, success.
