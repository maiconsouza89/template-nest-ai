# Perguntas e instruções: 002-criar-organizacao

Escrito só pelo comando `question`. Não edite à mão.

## Q-001 · brief · discover
- **Quando:** 2026-12-09T16:56:18Z
- **Texto:** a spec 001 de organizações quando um membro é convidado a uma organização e após ele sai, fica sem nenhuma organização vinculada e não consegue criar uma. Quero ajustar essa spec e adiciona mais uma task

## Q-002 · instrucao · discover
- **Quando:** 2026-12-09T16:56:21Z
- **Texto:** Ajuste da 001 vira a spec 002 de continuação, que referencia a 001 (a 001 está done e congelada). Solução escolhida: rota POST /organizations na API (quem cria vira proprietário) e, no web, 'Criar organização' a partir da lista, para qualquer usuário logado (não só quem está sem organização).

## Q-003 · pergunta · specify
- **Quando:** 2026-12-09T16:57:27Z
- **Texto:** Quem pode chamar POST /organizations?
- **Opções:** só email verificado; qualquer usuário logado
- **Recomendada:** só email verificado
- **Resposta:** Só email verificado (403 email_unverified).
- **Respondida em:** 2026-12-09T16:57:27Z

## Q-004 · pergunta · specify
- **Quando:** 2026-12-09T16:57:27Z
- **Texto:** O que limita a criação de organizações?
- **Opções:** limite próprio de 10 a cada 10 min por usuário; só o limite padrão; teto total por conta
- **Recomendada:** limite próprio de 10 a cada 10 min por usuário
- **Resposta:** @Throttle próprio de 10 criações a cada 10 minutos por usuário (429 too_many_requests); sem teto total.
- **Respondida em:** 2026-12-09T16:57:27Z

## Q-005 · pergunta · specify
- **Quando:** 2026-12-09T16:57:27Z
- **Texto:** Onde fica o formulário no web?
- **Opções:** página /organizations/new; formulário na própria lista
- **Recomendada:** página /organizations/new
- **Resposta:** Página /organizations/new; link 'Criar organização' em /organizations (inclusive na lista vazia); depois de criar, redireciona a /organizations/<id> com o aviso 'Organização <nome> criada'.
- **Respondida em:** 2026-12-09T16:57:27Z

## Q-006 · pergunta · specify
- **Quando:** 2026-12-09T16:57:27Z
- **Texto:** Quantas tasks? (API e web, ~8 cenários, teto de 5 por task)
- **Opções:** 2 tasks: API, depois web; 1 task enxuta
- **Recomendada:** 2 tasks: API, depois web
- **Define:** lean=false
- **Resposta:** 2 tasks: 01 API, 02 web, em duas ondas.
- **Respondida em:** 2026-12-09T16:57:27Z

## Q-007 · gate · specify
- **Quando:** 2026-12-09T16:58:23Z
- **Texto:** Aprovar o spec.md da 002-criar-organizacao: POST /organizations (email verificado, 10/10 min) e página /organizations/new, cenários CA-01 a CA-10.
- **Gate:** spec
- **Resposta:** sim
- **Respondida em:** 2026-12-09T17:01:08Z

## Q-008 · gate · breakdown
- **Quando:** 2026-12-09T17:02:17Z
- **Texto:** Aprovar o breakdown da 002: 01-api (CA-01 a CA-05, onda 1) e 02-web (CA-06 a CA-10, onda 2, depende de 01-api por merge), com o contrato de POST /organizations.
- **Gate:** breakdown
- **Resposta:** sim
- **Respondida em:** 2026-12-09T17:02:48Z

## Q-009 · gate · plan
- **Quando:** 2026-12-09T17:03:37Z
- **Texto:** Aprovar contrato e plano da onda 1 (01-api: POST /organizations, CA-01 a CA-05), com implementador 'claude opus-5-5 medium effort' e verificador 'claude opus-5-5 high effort'.
- **Gate:** wave-1
- **Resposta:** aprovo, mas não implemente.
- **Respondida em:** 2026-12-09T17:10:01Z

## Q-010 · instrucao · plan
- **Quando:** 2026-12-09T17:10:01Z
- **Texto:** Usuário aprovou a onda 1, mas pediu para não implementar agora: a spec fica em plan, sem transition para implement nem disparo, até ele pedir.

## Q-011 · pergunta · implement
- **Quando:** 2026-12-09T17:11:11Z
- **Texto:** A Q-010 mandava não implementar até você pedir. Chamar /mass-spec-ai agora é o pedido para implementar a onda 1 (01-api)?
- **Opções:** sim, implementar; não, manter parada
- **Recomendada:** sim, implementar
- **Resposta:** Sim, implementar.
- **Respondida em:** 2026-12-09T17:24:59Z

## Q-012 · pergunta · implement
- **Quando:** 2026-12-09T17:11:11Z
- **Texto:** Destino dos merges da spec 002?
- **Opções:** A: branch da spec, que vira PR; B: direto na branch principal
- **Recomendada:** A: branch da spec, que vira PR
- **Define:** destination=A
- **Resposta:** A: branch da spec.
- **Respondida em:** 2026-12-09T17:24:59Z

## Q-013 · pergunta · implement
- **Quando:** 2026-12-09T17:11:11Z
- **Texto:** A onda 1 tem uma task só (01-api): roda na worktree principal ou numa worktree própria?
- **Opções:** principal; própria
- **Recomendada:** principal
- **Define:** single_worktree=main
- **Resposta:** Worktree principal.
- **Respondida em:** 2026-12-09T17:24:59Z

## Q-014 · gate · plan
- **Quando:** 2026-12-09T17:43:06Z
- **Texto:** Aprovar o plano da onda 2 (02-web: página /organizations/new e link 'Criar organização', CA-06 a CA-10), com implementador 'claude opus-5-5 medium effort' e verificador 'claude opus-5-5 high effort'. As observações do verificador da 01-api (CA-05 sem afirmar Retry-After; CA-02 pelo aceite do convite) não entram na 02-web.
- **Gate:** wave-2
- **Resposta:** sim
- **Respondida em:** 2026-12-09T17:47:09Z

## Q-015 · gate · integrate
- **Quando:** 2026-12-09T18:19:08Z
- **Texto:** Aprovar a entrega da 002-criar-organizacao: CA-01 a CA-10 atendidos na integração (commit 3e2bf23, branch spec/002-criar-organizacao), com as observações não aplicadas (timeout de 5 s na criação, ?name= no aviso, texto 'Aguarde um minuto' no 429 de 10 min, axe ausente no CA-10, 403 fora da coluna Erros da tabela de rotas, comentário velho na lista).
- **Gate:** final
- **Resposta:** sim
- **Respondida em:** 2026-12-09T18:41:50Z

## Q-016 · pergunta · integrate
- **Quando:** 2026-12-09T18:19:08Z
- **Texto:** Quais lições do report.md sobem ao context.md?
- **Opções:** limite de login em scripts de evidência; compartilhado entre fluxos vai para a raiz da feature; node --env-file=.env dist/main
- **Recomendada:** as três
- **Resposta:** sim: as três (recomendada).
- **Respondida em:** 2026-12-09T18:41:50Z

## Q-017 · instrucao · integrate
- **Quando:** 2026-12-09T18:37:54Z
- **Texto:** Sempre parar os servidores iniciados (dev, API compilada, web de produção, etc.) ao concluir o trabalho; vale para o orquestrador e para os subagentes.
