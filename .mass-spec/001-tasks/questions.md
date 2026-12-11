# Perguntas e instruções: 001-tasks

Escrito só pelo comando `question`. Não edite à mão.

## Q-001 · brief · discover
- **Quando:** 2026-12-10T12:53:30Z
- **Texto:** criar o modulo de tasks

## Q-002 · pergunta · discover
- **Quando:** 2026-12-10T12:53:30Z
- **Texto:** .mass-spec/ é versionada no git?
- **Opções:** sim | não
- **Recomendada:** sim
- **Resposta:** sim
- **Respondida em:** 2026-12-10T12:53:30Z
- **Impacto:** config.json

## Q-003 · pergunta · specify
- **Quando:** 2026-12-10T12:54:30Z
- **Texto:** A API já tem a feature tasks completa (apps/api/src/tasks/, docs/api/reference/tarefas.md) e o web não tem telas de tarefas. O que é 'criar o módulo de tasks'?
- **Opções:** páginas de tarefas no web, usando a API que já existe | estender a API de tarefas | outra coisa
- **Recomendada:** páginas de tarefas no web: é o que falta para o usuário usar a feature
- **Resposta:** páginas de tarefas no web, usando a API que já existe
- **Respondida em:** 2026-12-10T12:55:37Z

## Q-004 · pergunta · specify
- **Quando:** 2026-12-10T12:54:30Z
- **Texto:** Onde ficam as tarefas no web?
- **Opções:** página própria /organizations/<id>/tasks, com link na página da organização | seção dentro da página da organização
- **Recomendada:** página própria: a página da organização já tem nome, membros, convites e saída; a lista paginada com filtro ganha URL própria
- **Resposta:** página própria /organizations/<id>/tasks, com link na página da organização
- **Respondida em:** 2026-12-10T12:55:37Z

## Q-005 · pergunta · specify
- **Quando:** 2026-12-10T12:54:30Z
- **Texto:** Quais operações entram nesta entrega?
- **Opções:** todas: listar com filtro por status e paginação, criar, ver e editar, mudar o status, excluir | só listar e criar
- **Recomendada:** todas: a API já responde as cinco, e o escopo cabe numa spec
- **Resposta:** todas: listar com filtro por status e paginação, criar, ver e editar, mudar o status, excluir
- **Respondida em:** 2026-12-10T12:55:37Z

## Q-006 · pergunta · specify
- **Quando:** 2026-12-10T12:54:30Z
- **Texto:** A API não apaga descrição nem prazo já gravados (PATCH recusa null). Como o web trata isso?
- **Opções:** fora do escopo: o formulário de edição não apaga esses campos | mudar a API para aceitar null no PATCH
- **Recomendada:** fora do escopo: mantém a API como está; vira uma spec própria se fizer falta
- **Resposta:** fora do escopo: o formulário de edição não apaga descrição nem prazo
- **Respondida em:** 2026-12-10T12:55:37Z

## Q-007 · gate · specify
- **Quando:** 2026-12-10T12:57:07Z
- **Texto:** Aprovar .mass-spec/001-tasks/spec.md (Tarefas no web, CA-01 a CA-23)
- **Gate:** spec
- **Resposta:** Não aprovado: ajustar para existir um menu tasks, e o usuario deve pré selecionar a orgização que está logado, sendo somente uma vinculada ao usuairo, não é necessario pedir.
- **Respondida em:** 2026-12-10T13:01:14Z

## Q-008 · instrucao · specify
- **Quando:** 2026-12-10T13:01:14Z
- **Texto:** ajustar para existir um menu tasks, e o usuario deve pré selecionar a orgização que está logado, sendo somente uma vinculada ao usuairo, não é necessario pedir.
- **Impacto:** spec.md

## Q-009 · pergunta · specify
- **Quando:** 2026-12-10T13:01:14Z
- **Texto:** A sessão do web não tem organização ativa, e a API deixa uma conta ser membro de várias (por convite). Com o menu Tarefas, o que acontece quando a conta tem mais de uma organização?
- **Opções:** mostra a lista das organizações para escolher, só nesse caso | abre a primeira organização, sem escolha
- **Recomendada:** lista para escolher só nesse caso: com uma organização, vai direto; com várias, abrir a primeira esconderia as tarefas das outras
- **Resposta:** lista para escolher só quando a conta tem mais de uma organização; com uma, vai direto
- **Respondida em:** 2026-12-10T13:11:10Z

## Q-010 · pergunta · specify
- **Quando:** 2026-12-10T13:01:14Z
- **Texto:** Com o menu Tarefas no cabeçalho, o link Tarefas na página da organização continua?
- **Opções:** não: o menu substitui o link | sim: os dois
- **Recomendada:** não: o menu é o caminho; menos uma mudança na página da organização
- **Resposta:** não: só o menu do cabeçalho; a página da organização fica como está
- **Respondida em:** 2026-12-10T13:11:10Z

## Q-011 · gate · specify
- **Quando:** 2026-12-10T13:11:40Z
- **Texto:** Aprovar .mass-spec/001-tasks/spec.md revisado: menu Tarefas no cabeçalho com a organização escolhida pela conta (CA-01 a CA-26)
- **Gate:** spec
- **Resposta:** Não aprovado: Ao logar o usuario seta uma organização global, existindo somente uma, é setado automatico. Mas existindo duas o usuario selecionar logo apos logar em um modal. E a organização selecionada é exibida no cabeçalho e ao clicar nela abre menu para alterar a organização.
- **Respondida em:** 2026-12-10T13:12:54Z

## Q-012 · instrucao · specify
- **Quando:** 2026-12-10T13:12:54Z
- **Texto:** Ao logar o usuario seta uma organização global, existindo somente uma, é setado automatico. Mas existindo duas o usuario selecionar logo apos logar em um modal. E a organização selecionada é exibida no cabeçalho e ao clicar nela abre menu para alterar a organização.
- **Impacto:** spec.md

## Q-013 · pergunta · specify
- **Quando:** 2026-12-10T13:12:54Z
- **Texto:** Onde fica guardada a organização ativa?
- **Opções:** num cookie próprio do web, apagado no logout; a API não muda e confere a participação a cada chamada | na sessão da API, com rota nova para trocá-la
- **Recomendada:** cookie do web: a API já recusa com 404 quem não é membro, e a mudança fica só no web
- **Resposta:** cookie próprio do web, apagado no logout; a API não muda
- **Respondida em:** 2026-12-10T13:13:57Z

## Q-014 · pergunta · specify
- **Quando:** 2026-12-10T13:12:54Z
- **Texto:** Com a organização ativa, qual é o caminho das páginas de tarefas?
- **Opções:** /tasks, /tasks/new e /tasks/<id>, sempre da organização ativa | /organizations/<id>/tasks, com o id na URL
- **Recomendada:** /tasks: a organização é a do cabeçalho; trocar no menu muda a lista
- **Resposta:** /tasks, /tasks/new e /tasks/<id>, sempre da organização ativa
- **Respondida em:** 2026-12-10T13:13:57Z

## Q-015 · pergunta · specify
- **Quando:** 2026-12-10T13:12:54Z
- **Texto:** O modal de escolha depois do login pode ser fechado sem escolher?
- **Opções:** não: fica aberto até escolher | sim: fecha, e a escolha volta ao abrir Tarefas
- **Recomendada:** não: as tarefas dependem da organização ativa
- **Resposta:** não: o modal fica aberto até escolher
- **Respondida em:** 2026-12-10T13:13:58Z

## Q-016 · pergunta · specify
- **Quando:** 2026-12-10T13:12:54Z
- **Texto:** O que acontece com a organização ativa quando a conta cria uma organização, aceita um convite ou sai/é removida da ativa?
- **Opções:** criar ou aceitar torna a nova a ativa; sair ou ser removido da ativa refaz a escolha (uma: automática; várias: o modal) | nada muda sozinho; a conta troca pelo menu
- **Recomendada:** a primeira: a ativa nunca aponta para uma organização de que a conta não é membro
- **Resposta:** criar ou aceitar torna a nova a ativa; sair ou ser removido da ativa refaz a escolha (uma: automática; várias: o modal)
- **Respondida em:** 2026-12-10T13:13:58Z

## Q-017 · gate · specify
- **Quando:** 2026-12-10T13:15:09Z
- **Texto:** Aprovar .mass-spec/001-tasks/spec.md revisado: organização ativa (login, modal, cabeçalho) e tarefas em /tasks (CA-01 a CA-34)
- **Gate:** spec
- **Resposta:** sim aprovado
- **Respondida em:** 2026-12-10T13:22:56Z

## Q-018 · gate · breakdown
- **Quando:** 2026-12-10T13:26:36Z
- **Texto:** Aprovar o breakdown de 001-tasks: 8 tasks em 3 ondas, contratos de 01-organizacao-ativa, 03-listar-tarefas e 06-ver-e-editar
- **Gate:** breakdown
- **Resposta:** sim
- **Respondida em:** 2026-12-10T13:44:59Z

## Q-019 · instrucao · breakdown
- **Quando:** 2026-12-10T13:39:57Z
- **Texto:** sobre as decisões que valem conferir, questione uma a uma

## Q-020 · pergunta · breakdown
- **Quando:** 2026-12-10T13:39:57Z
- **Texto:** Conta com uma organização só: a ativa é decidida na leitura, sem gravar cookie?
- **Opções:** decidir na leitura, sem cookie | gravar o cookie também no login e onde mais der
- **Recomendada:** decidir na leitura: um Server Component não grava cookie, e a leitura cobre login, criação e saída com uma regra só
- **Resposta:** gravar o cookie sempre que possível (login, criação, aceite, saída, escolha), mantendo na leitura o fallback para a remoção feita por outra conta
- **Respondida em:** 2026-12-10T13:41:13Z
- **Impacto:** breakdown.md

## Q-021 · pergunta · breakdown
- **Quando:** 2026-12-10T13:39:57Z
- **Texto:** Quem mexe na API falsa (test/fake-api.ts)?
- **Opções:** só a 03-listar-tarefas, com as cinco rotas e os controles | cada task acrescenta as rotas que usa
- **Recomendada:** só a 03: as tasks paralelas não disputam o arquivo de 1300 linhas
- **Resposta:** só a 03-listar-tarefas, com as cinco rotas e os controles
- **Respondida em:** 2026-12-10T13:42:07Z
- **Impacto:** breakdown.md

## Q-022 · pergunta · breakdown
- **Quando:** 2026-12-10T13:39:57Z
- **Texto:** Campos do formulário de tarefa: a 06-ver-e-editar é dona e a 05-criar-tarefa vai para a onda 3?
- **Opções:** 06 dona, 05 na onda 3 | 05 dona, 06 na onda 3 | 05 e 06 juntas na onda 2, a 05 contra o contrato da 06
- **Recomendada:** 06 dona, 05 na onda 3: a edição tem as regras mais difíceis (campos gravados não se apagam); a criação reusa
- **Resposta:** 06 dona, 05 na onda 3
- **Respondida em:** 2026-12-10T13:42:36Z
- **Impacto:** breakdown.json

## Q-023 · pergunta · breakdown
- **Quando:** 2026-12-10T13:39:57Z
- **Texto:** Os e2e de worktrees paralelos rodam um por vez, por causa das portas fixas 3901 e 4901?
- **Opções:** um por vez, sem mudar a config | portas por variável de ambiente no playwright.config.ts
- **Recomendada:** um por vez: não muda a config do repositório; o e2e é curto
- **Resposta:** portas por variável de ambiente no playwright.config.ts, com 3901 e 4901 como padrão
- **Respondida em:** 2026-12-10T13:43:33Z
- **Impacto:** breakdown.md

## Q-024 · pergunta · breakdown
- **Quando:** 2026-12-10T13:39:57Z
- **Texto:** Documentação, changelog e glossário: uma vez na integração, ou cada task a sua parte?
- **Opções:** uma vez, na fase integrate | cada task documenta o que entrega
- **Recomendada:** uma vez: as referências de tarefas e de organização ativa recebem o trabalho de várias tasks, e o changelog tem uma entrada por entrega (AGENTS.md)
- **Resposta:** uma vez, na fase integrate
- **Respondida em:** 2026-12-10T13:44:08Z
- **Impacto:** breakdown.md

## Q-025 · decisao · plan
- **Quando:** 2026-12-10T13:46:01Z
- **Texto:** O componente shadcn de menu passa da 01-organizacao-ativa para a 08-trocar-organizacao: o repositório só adiciona um componente quando uma tela o usa (docs/web/reference/componentes.md), e o lint no-orphans reprovaria um componente sem uso.
- **Impacto:** breakdown.json

## Q-026 · pergunta · plan
- **Quando:** 2026-12-10T13:47:16Z
- **Texto:** O Base UI (1.9) recomenda pôr um Dialog.Close em todo diálogo modal, para leitores de tela em toque conseguirem sair. O CA-03 diz que o modal não tem botão de fechar. Mantém o CA-03?
- **Opções:** manter sem botão de fechar | acrescentar um botão que fecha, e o modal volta na próxima página
- **Recomendada:** manter: sem a organização ativa as tarefas não funcionam, e o modal tem um botão por organização, que qualquer leitor de tela alcança
- **Resposta:** manter o CA-03 sem botão de fechar, divergindo da recomendação do Base UI
- **Respondida em:** 2026-12-10T14:05:22Z
- **Impacto:** spec.md CA-03

## Q-027 · gate · plan
- **Quando:** 2026-12-10T14:05:22Z
- **Texto:** Aprovar a onda 1: contratos e planos de 01-organizacao-ativa e 03-listar-tarefas, e as Convenções de apps/web no context.md
- **Gate:** wave-1
- **Resposta:** sim, mas ainda nao implemente.
- **Respondida em:** 2026-12-10T14:11:31Z

## Q-028 · instrucao · plan
- **Quando:** 2026-12-10T14:11:31Z
- **Texto:** sim, mas ainda nao implemente.

## Q-029 · pergunta · implement
- **Quando:** 2026-12-10T14:12:25Z
- **Texto:** Destino dos merges da spec 001-tasks?
- **Opções:** A: branch da spec (spec/001-tasks), que vira um PR para a main | B: direto na branch atual
- **Recomendada:** A: a main só recebe pull request com squash (CONTRIBUTING.md, Pull requests)
- **Define:** destination=A
- **Resposta:** A: branch da spec; liberado o disparo dos implementadores
- **Respondida em:** 2026-12-10T14:12:56Z

## Q-030 · decisao · plan
- **Quando:** 2026-12-10T15:10:24Z
- **Texto:** O contrato de 01-organizacao-ativa se contradizia: o texto de syncActiveOrganization() mantinha a ativa atual, e o exemplo do login dizia que, com várias, apagava. Corrigido no contrato: syncActiveOrganization() mantém a ativa atual (criação, aceite, saída) e o login chama resetActiveOrganization(), nova, que ignora o cookie que havia, como a premissa 'trocado a cada login' do spec.md pede. A 02-acompanhar-mudancas a implementa; as áreas dela e as da 06-ver-e-editar (textarea e select do formulário) cresceram no breakdown.json.

## Q-031 · gate · plan
- **Quando:** 2026-12-10T15:10:24Z
- **Texto:** Aprovar a onda 2: planos de 02-acompanhar-mudancas, 04-filtrar-e-paginar e 06-ver-e-editar; a correção do contrato de 01-organizacao-ativa (resetActiveOrganization() no login); e as duas ações ⚠️ da 06 (componentes shadcn textarea e native-select; mudar components/form e use-field-checks.ts para textarea e select)
- **Gate:** wave-2
- **Resposta:** aprovado
- **Respondida em:** 2026-12-10T15:13:04Z

## Q-032 · instrucao · implement
- **Quando:** 2026-12-10T15:13:13Z
- **Texto:** mas nao implemente ainda (dita logo depois de aprovar a onda 2: os implementadores não foram disparados; as worktrees e os briefings da rodada 1 já estavam criados)

## Q-033 · pergunta · implement
- **Quando:** 2026-12-10T15:23:08Z
- **Texto:** A instrução Q-032 ('mas nao implemente ainda') segue valendo, ou os implementadores da onda 2 (02-acompanhar-mudancas, 04-filtrar-e-paginar, 06-ver-e-editar) podem ser disparados agora?
- **Opções:** disparar os três implementadores agora | manter a espera
- **Recomendada:** disparar: a onda 2 está aprovada (Q-031) e as worktrees e os briefings da rodada 1 já existem
- **Resposta:** Disparar agora: liberado o disparo dos três implementadores da onda 2
- **Respondida em:** 2026-12-10T15:24:50Z

## Q-034 · gate · plan
- **Quando:** 2026-12-10T16:07:45Z
- **Texto:** Aprovar a onda 3: planos de 05-criar-tarefa, 07-excluir-tarefa e 08-trocar-organizacao; as áreas novas da 05 e da 07 no breakdown.json (refusedState() vai de edit/actions.ts para task-problems.ts; navigation.spec.ts); /tasks/new com o formulário fora do Suspense, mostrando mensagem e formulário juntos sem organização ativa; a troca de organização em /tasks leva a /tasks só com o status, sem o cursor; e a ação ⚠️ da 08 (componente shadcn dropdown-menu)
- **Gate:** wave-3
- **Resposta:** sim
- **Respondida em:** 2026-12-10T23:14:48Z

## Q-035 · decisao · integrate
- **Quando:** 2026-12-10T23:56:45Z
- **Texto:** Ao escrever a documentação na integração (agente à parte, só docs/), ficaram anotados comportamentos do código para o usuário avaliar no gate final, sem correção: (1) o cadastro (register, que chama signIn()) não chama resetActiveOrganization(), e o signOutAndContinue do convite não apaga o cookie da organização ativa, contra 'apagado no logout e trocado a cada login' do spec.md; (2) chooseOrganizationAction não grava nada quando o id não está entre as 20 primeiras organizações ou a API não responde, e mesmo assim redireciona ou dá refresh(); (3) com mais de 20 organizações, um cookie de uma além das 20 não vale e a conta cai no modal a cada página (fora do escopo no spec.md); (4) comentários e casts velhos: user-menu.tsx (TASKS_PATH as Route) e task-list-view.tsx ('/tasks/new' as Route) tratam as rotas como inexistentes, e test/fake-api.ts cita ids de task da spec; (5) /tasks/new sempre mostra o formulário, e sem organização ativa o envio responde só o erro genérico (decisão aprovada no gate da onda 3); (6) 404 organization_not_found em corrida só é tratado na exclusão; (7) a recusa da exclusão (action-refused) não tem o link Ir para a conta. apps/web/AGENTS.md (linha 64) lista as referências do web e não cita organizacoes.md, tarefas.md nem organizacao-ativa.md; não foi mudado, porque o AGENTS.md só muda quando o fluxo muda.

## Q-036 · gate · integrate
- **Quando:** 2026-12-11T00:11:56Z
- **Texto:** Aprovar a entrega final da spec 001-tasks: os 34 cenários (CA-01 a CA-34) atendidos na integração (report.md), com as decisões do orquestrador Q-025, Q-030, Q-035 e Q-07-001 em O que revisar; e dizer quais das lições do report.md sobem ao context.md
- **Gate:** final
- **Resposta:** questione uma a uma para decidirmos. (não aprova: as decisões do gate final serão perguntadas uma a uma antes de um novo gate)
- **Respondida em:** 2026-12-11T17:38:43Z

## Q-037 · pergunta · integrate
- **Quando:** 2026-12-11T17:38:48Z
- **Texto:** Gate final, decisão 1 (Q-07-001): o título dos avisos 'Tarefa <título> criada/excluída' vem da query string, e um link montado por terceiros mostra um aviso com texto arbitrário (sem HTML). Manter o padrão do repositório nesta entrega (recomendado), limitar o tamanho do título, ou trocar por cookie de vida curta (muda também os avisos de organizações)?
- **Resposta:** Manter: fica como está nesta entrega, no padrão do repositório; a troca, se houver, é outra entrega que cobre tarefas e organizações.
- **Respondida em:** 2026-12-11T17:41:35Z

## Q-038 · pergunta · integrate
- **Quando:** 2026-12-11T17:41:35Z
- **Texto:** Gate final, decisão 2 (Q-035 item 1): o cadastro (register, que entra na conta) não reescolhe a organização ativa, e a saída feita pelo fluxo do convite (signOutAndContinue) não apaga o cookie da organização ativa; o spec.md diz 'apagado no logout e trocado a cada login'. Corrigir agora (rodada de correção na integração e nova verificação), ou aceitar como está (recomendado: foi escolha do plano da 02 e o verificador de integração não viu efeito visível)?
- **Resposta:** Aceitar: fica como está; o desvio do texto do spec.md fica registrado como aceito.
- **Respondida em:** 2026-12-11T17:42:23Z

## Q-039 · pergunta · integrate
- **Quando:** 2026-12-11T17:42:23Z
- **Texto:** Gate final, decisão 3 (Q-035 item 2): chooseOrganizationAction não grava nada quando o id escolhido não está entre as 20 primeiras organizações da conta ou a API não responde, e mesmo assim redireciona ou dá refresh(), sem mensagem. Aceitar como está (recomendado: o modal volta a abrir ou o cabeçalho mantém a anterior, e o caso de mais de 20 está fora do escopo no spec.md), ou corrigir agora para mostrar um erro?
- **Resposta:** Aceitar: fica como está.
- **Respondida em:** 2026-12-11T17:43:03Z

## Q-040 · pergunta · integrate
- **Quando:** 2026-12-11T17:43:03Z
- **Texto:** Gate final, decisão 4 (Q-035 item 3): com mais de 20 organizações, um cookie com o id de uma além das 20 primeiras não vale, e a conta cai no modal a cada página; o spec.md põe o caso fora do escopo. Aceitar como está (recomendado) ou registrar como pendência para uma spec futura?
- **Resposta:** Aceitar: fica como está, fora do escopo como o spec.md decidiu.
- **Respondida em:** 2026-12-11T17:44:01Z

## Q-041 · pergunta · integrate
- **Quando:** 2026-12-11T17:44:01Z
- **Texto:** Gate final, decisão 5 (Q-035 item 4): comentários e casts velhos (user-menu.tsx com TASKS_PATH as Route e 'comes in another delivery'; task-list-view.tsx com '/tasks/new' as Route e 'is not a route yet') tratam rotas que já existem como inexistentes, e test/fake-api.ts cita ids de task da spec. Limpar agora (recomendado; rodada de correção pequena na integração e nova verificação) ou deixar como está?
- **Resposta:** Limpar os dois: tirar os casts as Route e os comentários velhos de user-menu.tsx e task-list-view.tsx, numa rodada de correção na integração com nova verificação; a API falsa fica como está.
- **Respondida em:** 2026-12-11T17:44:43Z

## Q-042 · pergunta · integrate
- **Quando:** 2026-12-11T17:44:43Z
- **Texto:** Gate final, decisão 6 (Q-035 item 6): quando a conta é removida da organização entre a leitura da ativa e a chamada (404 organization_not_found em corrida), só a exclusão trata o código, indo para /tasks; a lista mostra 'Não foi possível carregar as tarefas', a página da tarefa 'Tarefa não encontrada' e a edição o erro genérico. Aceitar como está (recomendado: a página seguinte já reescolhe a organização, CA-10) ou corrigir na mesma rodada de correção?
- **Resposta:** Aceitar: fica como está.
- **Respondida em:** 2026-12-11T17:45:24Z

## Q-043 · pergunta · integrate
- **Quando:** 2026-12-11T17:45:24Z
- **Texto:** Gate final, decisão 7 (Q-035 item 7): o aviso action-refused da exclusão não traz o link Ir para a conta no email_unverified, que o plano da 07 pedia; hoje o aviso não chega à tela nesse caso, porque a página da tarefa recebe o 403 antes e mostra o erro dela com o link. Aceitar como está (recomendado) ou acrescentar o link na rodada de correção?
- **Resposta:** Aceitar: fica como está; o desvio do plano fica registrado como aceito.
- **Respondida em:** 2026-12-11T17:46:42Z

## Q-044 · pergunta · integrate
- **Quando:** 2026-12-11T17:46:42Z
- **Texto:** Gate final, decisão 8: apps/web/AGENTS.md lista as referências do web (linha 64) e não cita organizacoes.md, tarefas.md nem organizacao-ativa.md. Acrescentar as três à lista (recomendado, na rodada de correção), ou deixar, já que o AGENTS.md só muda quando o fluxo muda?
- **Resposta:** Acrescentar as três: organizacoes.md, tarefas.md e organizacao-ativa.md entram na lista de docs/web/reference/ de apps/web/AGENTS.md, na rodada de correção.
- **Respondida em:** 2026-12-11T17:47:11Z

## Q-045 · pergunta · integrate
- **Quando:** 2026-12-11T17:47:11Z
- **Texto:** Gate final, decisão 9: o commit 53442e2 (chore: add the VS Code workspace settings, do usuário, 10/12) acrescenta .vscode/settings.json à branch spec/001-tasks e não é de nenhuma task. Vai no pull request da spec como está (recomendado), ou sai da branch?
- **Resposta:** Vai no PR da spec: o commit 53442e2 fica na branch como está.
- **Respondida em:** 2026-12-11T17:47:26Z

## Q-046 · pergunta · integrate
- **Quando:** 2026-12-11T17:47:26Z
- **Texto:** Gate final, decisão 10: quais lições do report.md sobem à seção Lições do context.md? (a) pnpm lint --force não força o Turborepo: o --force vai para o Prettier; (b) exercitar os cenários também contra a pilha real, espaçando as execuções pelo limite de 10 logins e 10 cadastros por minuto da API; (c) tirar o comentário 'a rota ainda não existe' no merge da task que cria a rota. Recomendado: as três.
- **Resposta:** recomende (o usuário pediu a recomendação e ela vale: sobem as três lições, a, b e c)
- **Respondida em:** 2026-12-11T17:47:50Z

## Q-047 · instrucao · integrate
- **Quando:** 2026-12-11T17:48:38Z
- **Texto:** Caminho 1 para a limpeza das decisões Q-041 e Q-044: o CLI recusa verified → fixing na integração, então a limpeza corre fora do loop, com os mesmos papéis: um implementador novo a faz na spec/001-tasks, o orquestrador roda os cinco checks e um verificador novo confere o diff; tudo registrado como decisão do orquestrador. O state.json não é editado à mão e segue apontando o commit verificado de8df4a.

## Q-048 · decisao · integrate
- **Quando:** 2026-12-11T17:53:11Z
- **Texto:** Limpeza pós-verificação da integração (Q-041, Q-044, pelo caminho de Q-047), fora do loop do CLI: commit b30ba00 (refactor(web): drop the casts of routes that now exist), de um implementador novo, tira o cast as Route e o comentário velho de user-menu.tsx e de task-list-view.tsx e acrescenta organizacoes.md, organizacao-ativa.md e tarefas.md à lista de docs/web/reference/ de apps/web/AGENTS.md. Um verificador novo aceitou o diff sem achados (só os três arquivos; links sem mudança; tsc passa com typedRoutes; lint:docs passa). O orquestrador rodou os cinco checks em b30ba00, todos com saída 0: lint, build --force depois de apagar .next, test (API 97, web 488), test:int (61), test:e2e (API 172, web 235). O commit verificado da integração no state.json segue de8df4a; os 34 cenários não foram rodados de novo um a um na pilha real depois de b30ba00. As três lições aprovadas em Q-046 entraram na seção Lições do context.md.

## Q-049 · gate · integrate
- **Quando:** 2026-12-11T17:53:11Z
- **Texto:** Aprovar a entrega final da spec 001-tasks: os 34 cenários atendidos na integração (report.md, commit de8df4a), as decisões Q-037 a Q-046 do usuário, e a limpeza b30ba00 feita depois da verificação (Q-047 e a decisão seguinte), com os cinco checks passando em b30ba00
- **Gate:** final
- **Resposta:** sim
- **Respondida em:** 2026-12-11T19:59:21Z
