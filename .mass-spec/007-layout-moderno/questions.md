# Perguntas e instruções: 007-layout-moderno

Escrito só pelo comando `question`. Não edite à mão.

## Q-001 · brief · discover
- **Quando:** 2026-12-18T15:31:42Z
- **Texto:** Crie a spec para refatoração do Figma e do frontend. Contexto da conversa (2026-12-18): auditoria de UI/UX do apps/web comparada a design systems (Primer, Carbon, Polaris, GOV.UK, Vercel Guidelines, WCAG 2.2, NN/g, Baymard) e um protótipo no canvas claude.ai https://claude.ai/artifact/LrQskh8q8JCSzHqG9WTSq8 (artboards: Tarefas lista, Tarefa detalhe, Membros, Conta em cards com abas sublinhadas, Início painel opcional, Tarefas no celular, Antes, Paleta ⌘K, Seletor de organização aberto, Tarefas no tema escuro, Primeiros passos em 3 etapas, Tarefas primeiro uso, Login dividido ao meio). Direção proposta: moldura inset (menu lateral no fundo, conteúdo num painel elevado), barra do topo com breadcrumb e ações da página, largura por tipo de página (listas largas, formulários e configurações estreitos), abas sublinhadas para seções e chips com contador para filtros, configurações em cards com rodapé, zona de perigo em caixa única com borda vermelha, tabelas com cabeçalho e linha clicável, detalhe da tarefa em duas colunas, celular com alvos de 44px, tema escuro com o painel mais claro que a moldura, estados vazios de primeiro uso, fluxo de primeiros passos após o cadastro, login e páginas de conta em duas metades com mostrar senha. Ideias ainda não decididas: paleta ⌘K e atalhos, seletor com busca, convite para vários emails, Início como painel (reabre a Q-005 da spec 002). O Figma andaime-ai (fileKey 8SjHWJkycDnfMhSkUfLpI2) é o estado-alvo e o código segue os frames aprovados.

## Q-002 · pergunta · specify
- **Quando:** 2026-12-18T15:32:47Z
- **Texto:** Escopo da spec 007: o que entra?
- **Opções:** (a) só o layout e o visual das telas que já existem (moldura inset, barra com breadcrumb, largura por tipo de página, abas sublinhadas e chips, tabelas, configurações em cards, zona de perigo, tema escuro, celular), as páginas de conta em duas metades com mostrar senha e os estados vazios de primeiro uso; sem mudar a API | (b) o de (a) mais recursos novos só do web: paleta ⌘K com atalhos, toasts de sucesso, primeiros passos após o cadastro | (c) tudo do protótipo, inclusive o que pede API (Início como painel, convite para vários emails, atividade da tarefa)
- **Recomendada:** (a): entrega só visual, sem API, e cada recurso novo vira uma spec própria depois, como nas fatias anteriores
- **Resposta:** (b) layout e visual das telas existentes mais recursos novos só do web: paleta ⌘K com atalhos, toasts de sucesso e primeiros passos após o cadastro; a API não muda
- **Respondida em:** 2026-12-18T16:30:42Z

## Q-003 · pergunta · specify
- **Quando:** 2026-12-18T15:32:47Z
- **Texto:** Menu lateral: como fica a navegação da organização?
- **Opções:** (a) mantém Início, Tarefas e Organização; a área da organização continua com abas (Geral, Membros, Convites, Zona de perigo), agora sublinhadas | (b) seção 'Organização' no menu com Membros, Convites e Configurações, como no protótipo; as abas somem
- **Recomendada:** (a): as rotas e a navegação ficam como estão, e a mudança é só visual
- **Resposta:** (a) mantém Início, Tarefas e Organização; a área da organização segue com abas, agora sublinhadas
- **Respondida em:** 2026-12-18T16:30:42Z

## Q-004 · pergunta · specify
- **Quando:** 2026-12-18T15:32:47Z
- **Texto:** Detalhe da tarefa em duas colunas: o painel de propriedades (status, responsável, prazo) edita na hora?
- **Opções:** (a) não: o painel só mostra, e Editar abre o formulário de hoje | (b) sim: cada campo salva ao mudar, com o formulário de hoje como caminho sem JavaScript
- **Recomendada:** (a): mantém o escopo visual; a edição no painel pode virar spec própria
- **Resposta:** (a) o painel de propriedades só mostra; Editar abre o formulário de hoje
- **Respondida em:** 2026-12-18T16:30:43Z

## Q-005 · pergunta · specify
- **Quando:** 2026-12-18T15:32:47Z
- **Texto:** Tema escuro: o painel de conteúdo fica mais claro que a moldura?
- **Opções:** (a) sim: moldura com a cor de fundo (0,17) e painel com a cor de card (0,215), o que muda o uso do token do menu lateral no escuro | (b) não: mantém os tokens de hoje, com o painel mais escuro que a moldura
- **Recomendada:** (a): no escuro, o que está à frente fica mais claro; é como Vercel e Linear fazem
- **Resposta:** (a) no escuro, moldura com a cor de fundo (0,17) e painel com a cor de card (0,215)
- **Respondida em:** 2026-12-18T16:30:43Z

## Q-006 · pergunta · specify
- **Quando:** 2026-12-18T15:32:47Z
- **Texto:** Páginas de conta em duas metades: quais páginas?
- **Opções:** (a) as sete: login, cadastro, cadastro a convite, esqueci a senha, redefinir a senha, confirmar o email e aceitar convite; o painel da marca some abaixo de 900px | (b) só login e cadastro; as outras continuam na coluna estreita
- **Recomendada:** (a): um molde só para todas as páginas de conta
- **Resposta:** (a) as sete páginas de conta usam a divisão; o painel da marca some abaixo de 900px
- **Respondida em:** 2026-12-18T16:31:33Z

## Q-007 · pergunta · specify
- **Quando:** 2026-12-18T16:31:05Z
- **Texto:** Primeiros passos (Q-002 b): quando aparecem e como o web sabe o que foi feito, sem mudar a API?
- **Opções:** (a) fluxo em três etapas (nome da organização, convites, primeira tarefa), aberto uma vez depois de confirmar o email, mais um cartão 'Primeiros passos' no menu lateral para o proprietário enquanto faltar etapa; cada etapa conta como feita pelos dados (organização renomeada, um convite ou outro membro, uma tarefa), e fechar o cartão fica num cookie do navegador | (b) só o fluxo em três etapas depois de confirmar o email, sem cartão | (c) só o cartão no menu lateral, sem fluxo
- **Recomendada:** (a): o fluxo guia a primeira visita e o cartão retoma o que ficou para depois, sem estado novo na API
- **Resposta:** (a) fluxo em três etapas depois de confirmar o email, mais o cartão no menu lateral para o proprietário enquanto faltar etapa; etapas contadas pelos dados; fechar o cartão fica num cookie
- **Respondida em:** 2026-12-18T16:31:33Z

## Q-008 · pergunta · specify
- **Quando:** 2026-12-18T16:31:05Z
- **Texto:** Paleta ⌘K (Q-002 b): o que ela faz?
- **Opções:** (a) ir para as páginas, executar ações (Nova tarefa, Convidar pessoa, Trocar de organização, Tema) e buscar tarefas pelo título com a busca que a API já tem; atalhos C (nova tarefa) e ? (lista de atalhos) | (b) só páginas e ações, sem buscar tarefas | (c) (a) mais buscar membros
- **Recomendada:** (a): cobre o uso principal com o que a API já oferece
- **Resposta:** (a) páginas, ações (Nova tarefa, Convidar pessoa, Trocar de organização, Tema) e busca de tarefas pelo título; atalhos C e ?
- **Respondida em:** 2026-12-18T16:31:33Z

## Q-009 · pergunta · specify
- **Quando:** 2026-12-18T16:31:06Z
- **Texto:** Toasts (Q-002 b): o que vira toast?
- **Opções:** (a) os avisos de sucesso viram toast que some sozinho quando há JavaScript, e sem JavaScript continua o aviso de hoje na página; erros seguem no formulário | (b) os avisos de sucesso continuam na página, mas podem ser fechados e não voltam ao recarregar; sem toast
- **Recomendada:** (a): é o padrão de Carbon e NN/g para sucesso passivo, com o caminho sem JavaScript preservado
- **Resposta:** (a) com JavaScript, aviso de sucesso vira toast que some sozinho; sem JavaScript, o aviso de hoje; erros no formulário
- **Respondida em:** 2026-12-18T16:31:33Z

## Q-010 · gate · specify
- **Quando:** 2026-12-18T16:35:00Z
- **Texto:** Aprovar o spec.md da 007-layout-moderno (71 cenários: moldura e breadcrumb, largura por página, abas e chips, tabelas, detalhe em duas colunas, cards e zona de perigo, tema escuro, celular, páginas de conta em duas metades com mostrar senha, estado vazio, toasts, paleta ⌘K e atalhos, primeiros passos)
- **Gate:** spec
- **Resposta:** sim: aprovado como está
- **Respondida em:** 2026-12-18T16:35:38Z

## Q-011 · pergunta · breakdown
- **Quando:** 2026-12-18T16:36:51Z
- **Texto:** Acrescentar ao spec.md o CA-72, 'O design cobre os cenários e os estados', o cenário da task de design, como o CA-48 da spec 006: cada cenário que mostra uma tela tem um frame, e os frames de Premissas, Design no Figma, existem no computador, no celular e no Dark
- **Opções:** (a) acrescentar | (b) não acrescentar
- **Recomendada:** (a): a task de design precisa de um cenário próprio para ser verificada
- **Resposta:** (a) acrescentar o CA-72
- **Respondida em:** 2026-12-18T16:41:19Z
- **Impacto:** spec.md CA-72

## Q-012 · gate · breakdown
- **Quando:** 2026-12-18T16:39:37Z
- **Texto:** Aprovar o breakdown da 007: 10 tasks em 4 ondas, os contratos (01-design, 02-shell, 03-paginas-de-conta, 06-toasts, 09-primeiros-passos) e manter seis tasks acima do teto de 5 cenários (02, 03, 04, 07, 08, 09)
- **Gate:** breakdown
- **Resposta:** sim: aprovado como está, mantendo as tasks acima do teto
- **Respondida em:** 2026-12-18T16:41:19Z

## Q-013 · gate · plan
- **Quando:** 2026-12-18T16:42:00Z
- **Texto:** Aprovar o contrato e o plano da onda 1 (01-design): variáveis shell/frame e shell/panel nos Fundamentos, os onze componentes, as seções 'Layout moderno' no computador e no celular, os frames Dark; implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort
- **Gate:** wave-1
- **Resposta:** sim, aprovo, mas não implemente ainda
- **Respondida em:** 2026-12-18T16:46:46Z

## Q-014 · instrucao · plan
- **Quando:** 2026-12-18T16:48:37Z
- **Texto:** implemente mas use o modelo high do opus
- **Define:** model.implementer=claude opus 5.5 high effort

## Q-015 · pergunta · implement
- **Quando:** 2026-12-18T16:48:45Z
- **Texto:** Destino dos merges: A (branch da spec spec/007-layout-moderno, vira um PR) ou B (direto na main)? Recomendado: A.
- **Define:** destination=A
- **Resposta:** A: branch da spec
- **Respondida em:** 2026-12-18T16:48:58Z

## Q-016 · pergunta · implement
- **Quando:** 2026-12-18T16:48:45Z
- **Texto:** A onda 1 tem uma task só (01-design, que no repositório só escreve na pasta da spec): roda na worktree principal ou numa worktree própria? Recomendado: principal.
- **Define:** single_worktree=main
- **Resposta:** Worktree principal
- **Respondida em:** 2026-12-18T16:48:58Z

## Q-017 · pergunta · plan
- **Quando:** 2026-12-18T18:52:29Z
- **Texto:** Divergências entre os frames do Figma e o spec.md: campos de texto de 36px nas páginas de conta (spec: 44px), controles de 36 ou 32px em frames do celular com sessão (spec: 44px) e quatro diálogos do celular com fundo opaco. (1) vale o spec e o Figma é corrigido antes do código; (2) vale o spec, o código o segue e o Figma fica como está; (3) vale o Figma. Recomendado: 1.
- **Resposta:** Vale o spec.md, e o Figma é corrigido antes de o código começar.
- **Respondida em:** 2026-12-18T18:53:17Z

## Q-018 · pergunta · plan
- **Quando:** 2026-12-18T18:52:29Z
- **Texto:** Textos sem fonte na spec, propostos nos planos da onda 2: a frase do painel da marca (a do protótipo), os textos da prévia decorativa, e 'Trilha de navegação' como nome acessível do breadcrumb. Aprovar as propostas? Recomendado: sim.
- **Resposta:** Aprovo as propostas.
- **Respondida em:** 2026-12-18T18:53:17Z

## Q-019 · gate · plan
- **Quando:** 2026-12-18T18:52:29Z
- **Texto:** Gate da onda 2: o design no Figma (01-design, 157 frames no computador e 62 no celular, com os desvios do report.md), os contratos e os planos de 02-shell e 03-paginas-de-conta, e os arquivos acrescentados às áreas das duas tasks no breakdown.json.
- **Gate:** wave-2
- **Resposta:** Não aprovou: pediu que a troca da foto e do logo fosse por um botão junto ao avatar (Q-01-005) e, depois, no avatar ao lado do nome, no cabeçalho das duas áreas (Q-01-006).
- **Respondida em:** 2026-12-19T02:20:01Z

## Q-020 · gate · plan
- **Quando:** 2026-12-19T02:20:02Z
- **Texto:** Gate da onda 2: o design no Figma (01-design, 159 frames no computador e 63 no celular, com o botão de câmera no avatar do cabeçalho da conta e da organização, sem os cards Foto e Logo; reviews/avatar-button-2.md aceito), o spec.md com o item da foto e do logo e os cenários CA-19, CA-73 e CA-74, e os contratos e planos de 02-shell e 03-paginas-de-conta.
- **Gate:** wave-2
- **Resposta:** sim
- **Respondida em:** 2026-12-19T02:22:17Z

## Q-021 · decisao · plan
- **Quando:** 2026-12-19T04:30:29Z
- **Texto:** Decisões do orquestrador no plano da onda 3, a partir dos rascunhos dos planos: (1) o campo role do ActiveOrganization e canInvite em lib/organization-roles.ts são da 04-tarefas-lista; o lote 2 (08, 09) só é disparado depois do merge do lote 1 (04, 05, 06) e reaproveita o campo; (2) a mudança do PageBar (phoneActions) e do Person (prop email) é da 04; a 05 não toca neles; (3) o CA-41 passa a 'Perfil salvo' em /account sem JavaScript, porque /tasks/new e /tasks/<id> pedem JavaScript hoje (docs/web/reference/tarefas.md, Sem JavaScript); (4) os arquivos fora das áreas que os planos listam entram nas áreas das tasks no breakdown.json.
- **Impacto:** spec.md, breakdown.json, breakdown.md, planos da onda 3

## Q-022 · gate · plan
- **Quando:** 2026-12-19T04:31:19Z
- **Texto:** Gate da onda 3: os contratos e os planos de 04-tarefas-lista, 05-tarefa-detalhe, 06-toasts, 08-paleta e 09-primeiros-passos; as decisões da Q-021 (role do ActiveOrganization na 04, lote 2 depois do merge do lote 1, CA-41 reescrito, áreas e pontos de conflito novos no breakdown); as duas regras novas de apps/web no context.md; as bibliotecas sonner 2.0.8 e cmdk 1.1.1; os textos sem fonte e as recomendações das dúvidas de cada plano; o breadcrumb sem teto fixo no item do meio.
- **Gate:** wave-3
- **Resposta:** Sim, prossiga até concluir a spec
- **Respondida em:** 2026-12-19T05:07:11Z

## Q-023 · instrucao · plan
- **Quando:** 2026-12-19T05:07:11Z
- **Texto:** Instrução do usuário ao aprovar o gate da onda 3: 'Sim, prossiga até concluir a spec'. O orquestrador segue pelas ondas e fases seguintes sem parar para perguntar o que tem opção recomendada; o gate da onda 4 fica aprovado por esta instrução, com as decisões listadas no relatório final; o gate final apresenta o report.md ao usuário.

## Q-024 · gate · plan
- **Quando:** 2026-12-19T20:06:50Z
- **Texto:** Gate da onda 4: os planos e contratos de 07-organizacao-e-conta e 10-cartao-primeiros-passos, com as decisões pelas opções recomendadas listadas em cada plano (seção Decisões para o relatório final), o texto sem fonte 'Falta: nomear a organização', os arquivos novos nas áreas das duas tasks e a regra nova de cookies em apps/web no context.md.
- **Gate:** wave-4
- **Resposta:** Aprovado pela instrução do usuário registrada na Q-023 ('Sim, prossiga até concluir a spec'); as decisões vão ao relatório final para revisão.
- **Respondida em:** 2026-12-19T20:06:50Z
