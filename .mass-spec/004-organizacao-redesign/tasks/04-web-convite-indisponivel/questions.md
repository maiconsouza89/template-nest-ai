# Perguntas e instruções: 004-organizacao-redesign / 04-web-convite-indisponivel

Escrito só pelo comando `question`. Não edite à mão.

## Q-04-001 · decisao · implement
- **Quando:** 2026-12-15T20:12:40Z
- **Texto:** Correção do plano da 04 antes do disparo: o teste CA-33 voltava a API com DELETE /__auth, que também esquece os convites (apps/web/test/fake-api.ts, comentário do topo), e o convite sumiria antes do clique em Tentar de novo. O controle de teste passa a ter DELETE /__invitations/unavailable para desligar o 503 sem apagar o convite. Não muda cenário nem contrato. Origem: achado do /code-review do implementador da 02-api-listas sobre o planejamento.
