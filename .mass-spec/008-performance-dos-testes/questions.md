# Perguntas e instruções: 008-performance-dos-testes

Escrito só pelo comando `question`. Não edite à mão.

## Q-001 · brief · discover
- **Quando:** 2026-12-22T21:23:49Z
- **Texto:** Otimizar a performance dos testes: 4 shards do e2e do web no CI, job próprio para o e2e da API, login direto no signIn(), 3 workers isolados locais, regra "uma regra, uma prova" no web, limpeza das repetições e 3 testes de jornada. Decisões já tomadas na entrevista desta conversa.

## Q-002 · decisao · discover
- **Quando:** 2026-12-22T21:23:49Z
- **Texto:** Entrevista 1, meta de tempo: 4 shards do e2e do web, com o CI de um PR em até 6 min agora e até 5 min depois da limpeza (hoje, 13 a 15 min). Resposta do usuário: b.

## Q-003 · decisao · discover
- **Quando:** 2026-12-22T21:23:49Z
- **Texto:** Entrevista 2, o que merece um e2e no web: adotar no web a regra "uma regra, uma prova". No navegador ficam o caminho feliz de cada ação, um erro por formulário e o que só existe ali (foco, layout, acessibilidade, sem JavaScript, Server Components assíncronos); as outras variações vão para o Vitest. Um e2e só sai depois que outro teste provar a mesma regra. Resposta: sim.

## Q-004 · decisao · discover
- **Quando:** 2026-12-22T21:23:49Z
- **Texto:** Entrevista 3, o que roda em cada PR: a suíte inteira continua obrigatória em todo PR; nada passa a rodar só na main. Resposta: a.

## Q-005 · decisao · discover
- **Quando:** 2026-12-22T21:23:49Z
- **Texto:** Entrevista 4, login: o signIn() de apps/web/test/e2e/support.ts cria a sessão direto na API falsa e grava também o cookie da organização ativa; os testes de login, cadastro, sessão e escolha de organização continuam pela tela, por uma função separada. Resposta: sim.

## Q-006 · decisao · discover
- **Quando:** 2026-12-22T21:23:49Z
- **Texto:** Entrevista 5, equilíbrio: divisão padrão do Playwright (--shard=N/4), sem lista por duração e sem fullyParallel; rever com os tempos reais do CI. Resposta: a.

## Q-007 · decisao · discover
- **Quando:** 2026-12-22T21:23:49Z
- **Texto:** Entrevista 6, e2e da API: job próprio, separado dos shards do web; CI passed continua o único check obrigatório. Resposta: a.

## Q-008 · decisao · discover
- **Quando:** 2026-12-22T21:23:49Z
- **Texto:** Entrevista 7, Dependabot: a configuração fica como está. Resposta: a.

## Q-009 · decisao · discover
- **Quando:** 2026-12-22T21:23:50Z
- **Texto:** Entrevista 8, varreduras de acessibilidade e mobile: tirar só as repetições (mesma página, estado, tema e largura conferidos mais de uma vez); os dois temas e as duas larguras ficam. Resposta: a.

## Q-010 · decisao · discover
- **Quando:** 2026-12-22T21:23:50Z
- **Texto:** Entrevista 9, jornadas: 3 testes com web, API e banco reais, num job próprio, como última entrega: cadastro com confirmação de email; convite enviado e aceito; criação e conclusão de uma tarefa. Resposta: a.

## Q-011 · decisao · discover
- **Quando:** 2026-12-22T21:23:50Z
- **Texto:** Entrevista 10, execução local: 3 workers por padrão, cada um com o seu servidor do web e a sua API falsa, em portas próprias, só pelo playwright.config.ts, com o número ajustável por variável de ambiente; no CI, 1 worker por shard. Resposta: sim.

## Q-012 · decisao · discover
- **Quando:** 2026-12-22T21:23:50Z
- **Texto:** Entrevista 11, ordem das entregas, em PRs pequenos: (1) shards e job da API; (2) login direto e workers locais; (3) a regra na documentação do web, as varreduras repetidas e a correção do teste instável shell-a11y no tema Escuro; (4 em diante) limpeza por área: conta, organizações, tarefas, autenticação; (último) as jornadas. Resposta: sim.

## Q-013 · pergunta · specify
- **Quando:** 2026-12-22T21:26:11Z
- **Texto:** Como conciliar os PRs pequenos da Q-012 com a skill, que por padrão entrega a spec inteira num PR só?
- **Opções:** a) uma spec, com um PR por entrega: a branch da spec abre um PR ao fim de cada entrega e recebe a main de volta depois do merge | b) uma spec, um PR só no fim | c) uma spec por entrega
- **Recomendada:** a: mantém a ordem da Q-012, traz o ganho dos shards primeiro e permite comparar o tempo real do CI entre as entregas
- **Resposta:** a: uma spec, com um PR por entrega
- **Respondida em:** 2026-12-22T21:26:42Z
- **Impacto:** breakdown.md, Plano de integração

## Q-014 · gate · specify
- **Quando:** 2026-12-22T21:26:42Z
- **Texto:** spec.md da 008-performance-dos-testes: objetivo, escopo, premissas, limites e os cenários CA-01 a CA-27
- **Gate:** spec
- **Resposta:** sim: aprova o spec.md como está
- **Respondida em:** 2026-12-22T21:27:01Z

## Q-015 · gate · breakdown
- **Quando:** 2026-12-22T21:28:27Z
- **Texto:** Breakdown da 008-performance-dos-testes: 8 tasks em 6 ondas, os contratos, os pontos de conflito, o plano de integração com um pull request por entrega e as evidências previstas, inclusive dois pull requests temporários (CA-03 e CA-04)
- **Gate:** breakdown
- **Resposta:** Sim, aprovo a divisão em 8 tasks, incluindo os dois PRs temporários no GitHub
- **Respondida em:** 2026-12-22T22:25:07Z

## Q-016 · gate · plan
- **Quando:** 2026-12-22T22:26:51Z
- **Texto:** Onda 1 da 008-performance-dos-testes: contrato e plano da 01-shards, a subseção nova 'Raiz e CI' das Convenções do context.md, as ações ⚠️ previstas (push da branch da task, pull request da entrega em rascunho, dois pull requests temporários, 3 execuções do CI) e o modelo do implementador e do verificador: Claude Opus 5.6, high effort, no lugar do Opus 5.5 do config.json
- **Gate:** wave-1
- **Define:** model.implementer=claude opus 5.6 high effort, model.verifier=claude opus 5.6 high effort
- **Resposta:** Sim, aprovo o plano, o push da branch, o PR em rascunho, os dois PRs temporários e a troca dos agentes para o Opus 5.6
- **Respondida em:** 2026-12-22T22:27:48Z

## Q-017 · instrucao · implement
- **Quando:** 2026-12-22T22:28:03Z
- **Texto:** Destino A: o breakdown (Q-015) e o plano da onda 1 (Q-016), aprovados, pedem a branch da spec, um pull request por entrega e o merge na main feito pelo usuário, o que exclui o destino B
- **Define:** destination=A

## Q-018 · instrucao · implement
- **Quando:** 2026-12-22T22:28:03Z
- **Texto:** Worktree própria na onda 1: o plano da 01-shards (Q-016), aprovado, pede uma branch da task, de onde sai o pull request da entrega
- **Define:** single_worktree=own

## Q-019 · instrucao · implement
- **Quando:** 2026-12-22T22:30:01Z
- **Texto:** Brief de 2026-12-22 ao chamar /mass-spec-ai de novo: 'use o modelo opus 5.6 no lugar do 5.5'. Instrução para a spec ativa: implementador e verificador rodam no Claude Opus 5.6, high effort (confirma a Q-016).
- **Define:** model.implementer=claude opus 5.6 high effort, model.verifier=claude opus 5.6 high effort

## Q-020 · gate · plan
- **Quando:** 2026-12-22T23:51:28Z
- **Texto:** Onda 2 da 008-performance-dos-testes: contrato e plano da 02-login-e-workers, a nota de descoberta 'plan, onda 2' do context.md (sem regra nova nas Convenções), as ações ⚠️ previstas (push da branch da task e pull request em rascunho depois do merge do #106, até 3 execuções do CI, quebra temporária do login em apps/web/src para o CA-08, desfeita antes do commit) e os modelos: implementador e verificador no Claude Opus 5.6, high effort
- **Gate:** wave-2
- **Resposta:** Prossiga até concluir a spec
- **Respondida em:** 2026-12-23T01:55:47Z

## Q-021 · instrucao · plan
- **Quando:** 2026-12-23T01:55:47Z
- **Texto:** Instrução do usuário em 2026-12-22, em resposta ao gate da onda 2: 'Prossiga até concluir a spec'. Vale como aprovação antecipada dos gates das ondas seguintes (contratos, planos e ações ⚠️ previstas neles); o orquestrador segue sem parar a cada onda e leva ao usuário só divergências, bloqueios que as fontes não respondem e o gate final. O merge dos pull requests na main continua sendo do usuário.

## Q-022 · gate · plan
- **Quando:** 2026-12-23T04:13:07Z
- **Texto:** Onda 3 da 008-performance-dos-testes: contrato e plano da 03-regra-e-varreduras; as áreas da task no breakdown.json passam a ser toda a pasta apps/web/test/e2e/ (o axe roda em 49 arquivos, e não só nos *-a11y; achado do implementador da 01-shards); ações ⚠️ previstas (push e PR em rascunho, até 3 execuções do CI, quebras temporárias em apps/web/src desfeitas antes do commit); implementador e verificador no Claude Opus 5.6, high effort
- **Gate:** wave-3
- **Resposta:** Aprovado de antemão pela instrução do usuário registrada na Q-021 ('Prossiga até concluir a spec'); o usuário não foi consultado de novo neste gate.
- **Respondida em:** 2026-12-23T04:13:15Z

## Q-023 · gate · plan
- **Quando:** 2026-12-23T06:06:54Z
- **Texto:** Contratos e planos da onda 4 (04-limpar-conta, 05-limpar-organizacoes, 06-limpar-tarefas): inventário da área, provas no Vitest (CA-17, CA-19), quebra temporária por candidato, tabela da limpeza; sem ações ⚠️ previstas; implementador e verificador em Claude Opus 5.6, high effort.
- **Gate:** wave-4
- **Resposta:** Aprovado pela instrução Q-021 do usuário ('Prossiga até concluir a spec'), que aprova de antemão os gates das ondas seguintes; o usuário não foi consultado de novo neste gate.
- **Respondida em:** 2026-12-23T06:07:02Z

## Q-024 · gate · plan
- **Quando:** 2026-12-23T07:44:46Z
- **Texto:** Contrato e plano da onda 5 (07-limpar-autenticacao): inventário, actions.spec.ts das ações de autenticação e dos primeiros passos (CA-21), quebra por candidato, tabela (CA-20), retirada das quatro funções sem uso do support.ts (área acrescentada ao breakdown.json), CA-22 medido pelo orquestrador; sem ações ⚠️ previstas; implementador e verificador em Claude Opus 5.6, high effort.
- **Gate:** wave-5
- **Resposta:** Aprovado pela instrução Q-021 do usuário ('Prossiga até concluir a spec'); o usuário não foi consultado de novo neste gate.
- **Respondida em:** 2026-12-23T07:44:46Z

## Q-025 · gate · plan
- **Quando:** 2026-12-23T10:24:20Z
- **Texto:** Contrato e plano da onda 6 (08-jornadas): pasta apps/web/test/journey com Compose próprio (PostgreSQL, Mailpit, RustFS em portas escolhidas pelo Docker), run.ts que sobe a pilha real e a remove no fim, três jornadas (CA-23 a CA-25), evidência do CA-26, job Test (journey) na matriz do CI (CA-27); áreas apps/web/turbo.json e docs/reference/monorepo.md acrescentadas; sem dependência nova e sem ações ⚠️ previstas; implementador e verificador em Claude Opus 5.6, high effort.
- **Gate:** wave-6
- **Resposta:** Aprovado pela instrução Q-021 do usuário ('Prossiga até concluir a spec'); o usuário não foi consultado de novo neste gate.
- **Respondida em:** 2026-12-23T10:24:20Z

## Q-026 · decisao · integrate
- **Quando:** 2026-12-23T11:46:27Z
- **Texto:** Fase integrate, documentação e changelog: nada a escrever. Cada uma das oito entregas trouxe os documentos e a entrada do changelog dela (docs/CHANGELOG.md tem as oito, de 'E2e do CI em quatro partes' a 'Três jornadas'), e pnpm lint:docs passa na branch da spec. O orquestrador acrescentou pnpm test:journey à seção Checks do .mass-spec/context.md. Ficam como pendência, sem mudança de código nesta fase: dois comentários desatualizados sobre a escolha de organização no login (task-edit.e2e-spec.ts e active-organization-switch.e2e-spec.ts), os mocks repetidos nos seis actions.spec.ts da autenticação, e o passo de instalar o navegador no CI sem prazo próprio (travou 18, 4 e 15 min em três execuções).

## Q-027 · pergunta · integrate
- **Quando:** 2026-12-23T12:55:32Z
- **Texto:** Integração, rodada 1: CA-22 e CA-27 parciais. Pela regra da spec, as 3 primeiras tentativas do CI no código integrado (ea7e079f, execução 51313395649) deram 269, 305 e 1163 s, mediana de 305 s, 5 s acima da meta; na 3ª a instalação do navegador da parte 3/4 parou 934 s. Trocando a 3ª pela 4ª, 280 s. O resto está atendido. A integração fecha com a aceitação que o usuário já deu na Q-07-003 da task 07-limpar-autenticacao?
- **Opções:** Aceitar como está | 5 shards | prazo no passo do navegador
- **Recomendada:** Aceitar como está
- **Resposta:** Aceitar como está, pela resposta do usuário na Q-07-003 (2026-12-23): 'registrar o CA-22 como atendido na borda (ruído do executor do GitHub) e seguir com 4 partes; o CA-27 usa a mesma meta e pode ficar igual'. O usuário não foi consultado de novo sobre a medida da integração; o orquestrador aplicou a resposta anterior e leva a medida de 305 s ao gate final, onde o usuário pode decidir outra coisa.
- **Respondida em:** 2026-12-23T12:55:39Z
- **Impacto:** spec.md, CA-22 e CA-27

## Q-028 · gate · integrate
- **Quando:** 2026-12-23T12:56:23Z
- **Texto:** Gate final da spec 008-performance-dos-testes: report.md da spec (27 cenários; CA-22 e CA-27 parciais, 305 s de mediana contra a meta de 300 s, aceitos pela Q-07-003 e Q-027), o que revisar, pendências e lições candidatas ao context.md. Entrega em oito pull requests empilhados (#106, #109 a #115), cujo merge na main é do usuário.
- **Gate:** final
- **Resposta:** Aprovar como está: fecha a spec com CA-22 e CA-27 aceitos na borda. Lições: o usuário respondeu 'recomende'; o orquestrador recomendou e acrescentou ao context.md as quatro oferecidas (meta de tempo com folga, shard mais lento, rascunho por subagente, quebra temporária antes de retirar). Resposta do usuário em 2026-12-23.
- **Respondida em:** 2026-12-23T13:02:24Z
