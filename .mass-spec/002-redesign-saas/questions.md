# Perguntas e instruções: 002-redesign-saas

Escrito só pelo comando `question`. Não edite à mão.

## Q-001 · brief · discover
- **Quando:** 2026-12-13T18:52:19Z
- **Texto:** Criar no Figma o design-alvo das telas do template, num padrão profissional, organizado e intuitivo, e evoluir a API e o web aos poucos até ele. Decisões tomadas na conversa com o usuário (grilling Q1–Q22): Q1. O Figma é o estado-alvo de um redesign; o código passa a segui-lo. Q2. Produto enquadrado como SaaS B2B de workspace genérico (referências: Linear, Vercel Dashboard, configurações de organização do GitHub, Plane). Q3. Sem captura do as-is. O arquivo tem Capa, Tokens/Fundamentos, Componentes, Telas no computador, Telas no celular. Q4. Base técnica shadcn/ui + Tailwind, com identidade própria pelos tokens. Q5. Tokens com modos claro e escuro; telas desenhadas no claro e o escuro conferido por amostragem; frames de 1440 (computador) e 390 (celular). Q6. Identidade: partir do design system já pronto do usuário, o arquivo Figma andaime-ai (fileKey 8SjHWJkycDnfMhSkUfLpI2): páginas Capa, Marca, Fundamentos (OKLCH, tokens semânticos com nomes do shadcn, índigo como destaque, Geist e Geist Mono, grade de 4px, raio base 10px, uma sombra e anel de foco), Componentes (23), Telas no computador, Telas no celular, E-mails; fluxos F06–F09 e F18, frames 'página / estado / 1440'. Q7. Trabalhar dentro do próprio arquivo andaime-ai. Q8 e Q10. O arquivo passa a representar este projeto por inteiro: telas existentes (F06 cadastro, F07 login/senha, F08 shell, 404/erro) editadas para pt-BR e para os fluxos reais; F09 (notas) trocado pelo fluxo de tarefas; F18 e a landing vão para uma página 'Arquivo'; componentes e e-mails com textos de exemplo em pt-BR; Fundamentos e Marca ficam. Antes de editar, salvar uma versão nomeada 'andaime original' no histórico do Figma. Fluxos novos numerados de F19 em diante. Q9. Telas em pt-BR com os termos de docs/glossario.md (Organização, Organização ativa, Membro, Papel na organização, Convite, Tarefa); design e código devem ficar condizentes. Q11. Shell: sidebar com seletor de organização no topo (avatar/logo, nome, chevron; dropdown com as organizações e a ativa marcada, 'Criar organização', 'Gerenciar organizações'); navegação Início · Tarefas · Organização; menu da conta no rodapé (Conta, Tema, Sair); no celular, barra no topo com ☰ e o nome da organização ativa, abrindo um Sheet com o mesmo sidebar; o diálogo 'Escolha a organização' após o login com várias organizações continua. Q12. A API não fica como está: os recursos SaaS que faltam serão criados. Entram: Conta (editar nome, trocar senha logado, ver e encerrar sessões ativas, excluir a conta); Organização (excluir organização, transferir a propriedade); padrões de lista aplicados às tarefas e reutilizáveis em membros e convites (busca, filtro por status, ordenação, contagem por status, estado vazio por filtro); Tarefas com responsável (um membro; convive com Autor: autor é quem criou, responsável é quem faz); upload de avatar da conta e de logo da organização (iniciais enquanto não houver imagem). Ficam fora por ora: 2FA e login social, notificações, comentários/etiquetas/prioridade em tarefas, cobrança e planos, log de auditoria. Q13. Início com boas-vindas e atalhos, como no F08. Q14. Lista de tarefas: tabela no computador (título, status em badge, responsável com avatar, prazo vermelho quando vencido, autor), com abas de status com contagem, busca e ordenação acima e 'Carregar mais' abaixo; no celular, lista com item em duas linhas. Q15. Criar, ver e editar tarefa em páginas próprias (/tasks/new, /tasks/<id> com 'Editar' trocando para o formulário); excluir por Alert Dialog. Q16. Área Organização (sidebar abre a ativa) com abas Geral (nome, logo), Membros (tabela com avatar, nome, email, papel, ações trocar papel/remover, botão Convidar), Convites (pendentes: email, papel, vencimento, Cancelar), Zona de perigo (sair, transferir propriedade, excluir digitando o nome). Ações aparecem só para o papel que pode (esconder em vez de desabilitar). 'Gerenciar organizações' abre /organizations (lista e 'Criar organização'). Q17. Área Conta (/account) com abas Perfil (avatar enviar/remover, nome editável, email só leitura), Segurança (trocar senha com a atual; sessões ativas com dispositivo, navegador, último acesso, 'esta sessão', Encerrar, Encerrar as outras), Zona de perigo (excluir digitando o email). Exclusão bloqueada se a conta é a única owner de organização com outros membros (Alert lista as organizações e leva a transferir ou excluir); organização em que a conta é a única integrante é excluída junto, e a confirmação diz isso. Q18. Sem landing pública: '/' leva ao login quem não tem sessão; a landing do andaime vai para a página Arquivo. Q19. Estados: formulário (padrão, inválido, enviando, erro do servidor); lista (com dados, carregando com Skeleton, vazia de primeiro uso com CTA, vazia por filtro/busca, carregar mais); detalhe (padrão, sem opcionais, diálogo de exclusão, não encontrada); Organização por papel (owner e member); hover e focus só nos componentes. Celular: todas as telas no estado padrão; os demais estados só onde o layout muda. Q20. E-mails: ajustar verify-email, reset-password e password-changed aos textos e assuntos reais da API em pt-BR; criar convite (a API já envia); criar conta excluída, propriedade transferida e removido da organização; manter existing-account (anti-enumeração no cadastro), conferindo na spec como o cadastro responde hoje a email repetido. Q21. O agente executa no Figma pelo MCP, em etapas, com revisão do usuário a cada uma: (1) versão nomeada e página Arquivo; (2) componentes novos (Table, Pagination/carregar mais, Empty state, enviar imagem, seletor de organização, Search input, Date picker) e ajustados (textos pt-BR); (3) e-mails; (4) telas existentes adaptadas (F06, F07, shell do F08); (5) fluxos novos um a um (onboarding e criar organização, convites, tarefas, organização, conta); (6) celular de cada fluxo logo após o computador. Q22. Fatias verticais: após as bases (componentes, e-mails, shell), cada fluxo passa por design, revisão do usuário, implementação na API e no web e PR, antes do próximo. Ordem: shell (sidebar, seletor de organização, pt-BR) → tarefas (busca, filtro, ordenação, contagem, responsável) → organização (abas, transferir, excluir) → conta (perfil, senha, sessões, excluir) → upload de avatar e logo (armazenamento de arquivos, com ADR) → e-mails novos junto do fluxo que os dispara. Termos novos (Responsável, Sessões ativas, Zona de perigo) entram no docs/glossario.md quando implementados.

## Q-002 · decisao · discover
- **Quando:** 2026-12-13T18:52:57Z
- **Texto:** Conflito com a skill: o repositório não tem fluxo de spec próprio (vale a skill), mas esta spec tem trabalho que não é código: o design no Figma. Pela Q21 do brief, o orquestrador executa o Figma pelo MCP, em etapas revisadas pelo usuário; esse trabalho não vira task de implementador nem passa pelo verificador. O código (API e web) segue o fluxo normal da skill.
- **Impacto:** spec.md, breakdown.md

## Q-003 · pergunta · specify
- **Quando:** 2026-12-13T18:53:26Z
- **Texto:** Escopo da spec 002: o brief cobre o roteiro inteiro (Figma + seis fatias com API e web). Os cenários de cada fatia dependem do design dela, que ainda não existe. A spec 002 cobre só as bases (no Figma: versão nomeada, página Arquivo, componentes, e-mails, telas de autenticação, shell, Início, 404/erro; no código: shell com sidebar e seletor de organização, Início, autenticação, 404/erro e textos em pt-BR), e cada fatia seguinte (tarefas, organização, conta, upload) vira uma spec própria, escrita depois que o design dela for aprovado?
- **Opções:** (a) spec 002 = bases + fatia do shell; uma spec por fatia seguinte | (b) uma spec só com o roteiro inteiro | (c) spec 002 só com o Figma inteiro, sem código
- **Recomendada:** (a)
- **Resposta:** (a) spec 002 = bases (Figma + fatia do shell); uma spec por fatia seguinte, escrita após o design aprovado.
- **Respondida em:** 2026-12-13T18:58:29Z
- **Impacto:** spec.md

## Q-004 · pergunta · specify
- **Quando:** 2026-12-13T18:58:29Z
- **Texto:** Tema no código: o web já tem os tokens do modo escuro (globals.css, variante dark), mas nenhum seletor. O menu da conta (Q11) tem 'Tema'. A fatia do shell entrega o seletor Claro / Escuro / Sistema, com a escolha lembrada entre visitas e sem piscar o tema errado ao carregar a página?
- **Opções:** (a) sim, na fatia do shell | (b) depois, numa fatia própria; o item Tema fica fora do menu por ora
- **Recomendada:** (a)
- **Resposta:** (a) seletor Claro / Escuro / Sistema na fatia do shell, lembrado entre visitas, sem piscar o tema errado.
- **Respondida em:** 2026-12-13T18:59:33Z
- **Impacto:** spec.md

## Q-005 · pergunta · specify
- **Quando:** 2026-12-13T18:59:33Z
- **Texto:** Conteúdo do Início (Q13: boas-vindas e atalhos): saudação 'Olá, <primeiro nome>' com o nome da organização ativa abaixo, e três atalhos em cards: 'Tarefas' (ver as tarefas da organização), 'Nova tarefa' (criar uma) e 'Membros' (ver quem está na organização e convidar). Sem organização ativa, o Início mostra um estado vazio com 'Criar organização'. A página /health sai do Início e fica acessível só pelo endereço, sem link no app?
- **Opções:** (a) como descrito | (b) outros atalhos (diga quais) | (c) manter o link para /health no Início
- **Recomendada:** (a)
- **Resposta:** (c): o Início tem só a saudação e o link para /health; sem os cards de atalho.
- **Respondida em:** 2026-12-13T19:00:33Z
- **Impacto:** spec.md

## Q-006 · pergunta · specify
- **Quando:** 2026-12-13T19:00:33Z
- **Texto:** Conta sem nenhuma organização (saiu de todas ou foi removida): no topo do sidebar, o seletor mostra 'Sem organização' e o dropdown oferece só 'Criar organização' e 'Gerenciar organizações'; os itens Tarefas e Organização continuam no sidebar e levam ao estado vazio que já existe ('crie ou entre numa organização'), com 'Criar organização'?
- **Opções:** (a) como descrito | (b) esconder Tarefas e Organização sem organização ativa | (c) mandar a conta direto para /organizations/new
- **Recomendada:** (a)
- **Resposta:** (a) seletor 'Sem organização' com 'Criar organização' e 'Gerenciar organizações'; Tarefas e Organização continuam e levam ao estado vazio com 'Criar organização'.
- **Respondida em:** 2026-12-13T19:01:13Z
- **Impacto:** spec.md

## Q-007 · pergunta · specify
- **Quando:** 2026-12-13T19:01:13Z
- **Texto:** Recolher o sidebar no computador: o F08 do andaime tem os estados collapse-sidebar e collapsed. A fatia do shell entrega o sidebar recolhível para uma faixa só de ícones (com tooltip no nome de cada item), por botão e pelo atalho Ctrl/Cmd+B, com o estado lembrado entre visitas?
- **Opções:** (a) sim, na fatia do shell | (b) sidebar sempre aberto no computador por ora
- **Recomendada:** (a)
- **Resposta:** (a) sidebar recolhível para ícones com tooltip, por botão e Ctrl/Cmd+B, lembrado entre visitas.
- **Respondida em:** 2026-12-13T19:01:45Z
- **Impacto:** spec.md

## Q-008 · pergunta · specify
- **Quando:** 2026-12-13T19:02:24Z
- **Texto:** A conta não tem nome na API (UserResponse: id, email, emailVerified, role, datas; apps/api/openapi.json) e o cadastro não pede nome. Na fatia do shell, a saudação do Início é 'Olá!' com o email abaixo, e o menu da conta mostra as iniciais do email no avatar e o email. O nome (campo novo na conta, pedido no cadastro e editável na Conta) entra na spec da fatia Conta, e só então a saudação passa a 'Olá, <primeiro nome>'?
- **Opções:** (a) como descrito: nome na fatia Conta | (b) criar o nome já nesta spec (API, cadastro e saudação) | (c) nome na fatia Conta, mas o cadastro já pede o nome nesta spec
- **Recomendada:** (a)
- **Resposta:** (a) nome na fatia Conta; nesta spec, saudação 'Olá!' com o email abaixo e menu da conta com a inicial do email e o email.
- **Respondida em:** 2026-12-13T19:03:16Z
- **Impacto:** spec.md

## Q-009 · gate · specify
- **Quando:** 2026-12-13T19:04:13Z
- **Texto:** Aprovar .mass-spec/002-redesign-saas/spec.md: bases do redesign (4 etapas de design no Figma e shell do web), 21 cenários CA-01 a CA-21.
- **Gate:** spec
- **Resposta:** sim
- **Respondida em:** 2026-12-13T19:08:09Z

## Q-010 · pergunta · breakdown
- **Quando:** 2026-12-13T19:09:50Z
- **Texto:** Conflito técnico: o web usa Cache Components (apps/web/next.config.ts, cacheComponents: true) e pré-renderiza o HTML sem ler cookies; ler o cookie do tema ou do sidebar no layout raiz tornaria todas as páginas dinâmicas e tiraria os formulários do HTML pré-renderizado (regra de apps/web/AGENTS.md). Proposta: (1) CA-12 e CA-16 deixam de exigir que 'o HTML que o servidor entrega' já venha no estado, e passam a exigir que a página apareça no estado lembrado desde o primeiro quadro, sem passar pelo outro; (2) o tema usa a biblioteca next-themes, a que a skill shadcn recomenda para Next (customization.md, Dark Mode), que guarda a escolha no navegador e aplica a classe por um script inline antes da primeira pintura; (3) o sidebar recolhido usa o mesmo princípio, com um script inline próprio.
- **Opções:** (a) aceitar os três pontos | (b) aceitar (1) e (3), mas escrever o script do tema à mão, sem next-themes | (c) manter os cenários e deixar as páginas com sessão dinâmicas
- **Recomendada:** (a)
- **Resposta:** (b): CA-12 e CA-16 passam a exigir o estado lembrado desde o primeiro quadro; tema por script inline escrito à mão, seguindo o guia oficial do Next (app/guides/preventing-flash-before-hydration.md), sem next-themes; sidebar pelo mesmo princípio. Padrão Sistema por CSS (prefers-color-scheme), que vale também sem JavaScript.
- **Respondida em:** 2026-12-13T19:28:52Z
- **Impacto:** spec.md CA-12, spec.md CA-16

## Q-011 · gate · breakdown
- **Quando:** 2026-12-13T19:31:58Z
- **Texto:** Aprovar o breakdown da spec 002: 5 tasks em 3 ondas (onda 1: 01-shell, 02-seletor-de-organizacao, 03-conta-e-inicio; onda 2: 04-recolher-e-celular; onda 3: 05-tema), os contratos de 01, 02 e 03, e a regra de que o código só começa depois das quatro etapas de design aprovadas no Figma.
- **Gate:** breakdown
- **Resposta:** Sim
- **Respondida em:** 2026-12-13T19:34:56Z

## Q-012 · instrucao · plan
- **Quando:** 2026-12-13T23:21:35Z
- **Texto:** Etapa 4 do Figma aprovada pelo usuário ('Sim'), com os links novos do login. Decisões que valem para o código das páginas fora do shell: (1) o login ganha o link 'Não tem conta? Criar conta' e o 'Esqueci a senha' fica abaixo do botão Entrar, nos AuthLinks; (2) no verify-email com link vencido, o botão 'Reenviar' fica abaixo do Alert; (3) o layout de fora do app (autenticação, 404, erro) tem só a Logo no canto superior esquerdo, sem botão de tema; (4) erro de formulário é o Alert destructive do topo, nunca Toast; (5) a 404 e o erro ficam fora do shell, com texto centralizado. Quadros nas Sections 'Autenticação · …' e 'Shell · menu lateral, Início, 404 e erro' das páginas Telas no computador (22:5) e Telas no celular (22:6).

## Q-013 · pergunta · plan
- **Quando:** 2026-12-13T23:22:36Z
- **Texto:** Onde entra o redesenho do conteúdo das páginas de autenticação aprovado na etapa 4 (coluna sem Card, AuthLinks, link 'Não tem conta? Criar conta' no login, 'Reenviar' abaixo do Alert)? O breakdown só dá à 01-shell o layout com a marca, e nenhum cenário cobre o link novo.
- **Opções:** a) cenário novo CA-22 (o login leva ao cadastro) e task nova 06-paginas-de-autenticacao na onda 2, depois do merge da 01, em paralelo com a 04; reaprova spec e breakdown | b) dentro da 01-shell, que ganha as páginas de autenticação nas áreas e o CA-22 | c) só o layout com a Logo nesta spec; o conteúdo das páginas de autenticação fica para uma spec própria
- **Recomendada:** a
- **Resposta:** a: CA-22 (o login leva ao cadastro) e task nova 06-paginas-de-autenticacao na onda 2, depois do merge da 01, em paralelo com a 04; spec e breakdown reaprovados
- **Respondida em:** 2026-12-14T12:26:56Z
- **Impacto:** spec.md, breakdown.json

## Q-014 · gate · plan
- **Quando:** 2026-12-14T12:28:59Z
- **Texto:** Reaprovar spec.md com a Q-013: premissa nova 'Páginas de autenticação' (coluna sem cartão, Criar conta no login, Entrar no cadastro, Reenviar abaixo do aviso; formulários sem mudança), Limites ajustados e cenário CA-22 (o login e o cadastro levam um ao outro).
- **Gate:** spec
- **Resposta:** sim
- **Respondida em:** 2026-12-14T12:39:26Z

## Q-015 · gate · plan
- **Quando:** 2026-12-14T12:28:59Z
- **Texto:** Reaprovar o breakdown com a task nova 06-paginas-de-autenticacao (CA-22, onda 2, merge depois da 01, em paralelo com a 04, sem contrato); a 05-tema passa a depender também do merge da 06; ordem dos merges 01 → 02 → 03 → 04 → 06 → 05.
- **Gate:** breakdown
- **Resposta:** sim
- **Respondida em:** 2026-12-14T12:39:26Z

## Q-016 · pergunta · plan
- **Quando:** 2026-12-14T12:41:48Z
- **Texto:** Descoberta do plano: ao tirar o cabeçalho, a 01-shell quebra e2e de 10 arquivos que usam header(page) para o link 'Entrar' de quem saiu, os links 'Organizações'/'Conta' do cabeçalho e 'Criar conta' (session, password-reset, auth, sign-up, active-organization, active-organization-changes, organizations-list, entre outros). Vários são da 02 e da 03, que rodam em paralelo com a 01 e testariam primeiro no cabeçalho e depois reescreveriam no merge. Proposta: a 02 e a 03 passam a depender do merge da 01 (não só do contrato); onda 1 só com a 01, que corrige toda linha de e2e que a mudança dela quebra; onda 2 com 02, 03, 04 e 06; onda 3 com a 05.
- **Opções:** a) serializar: 02 e 03 dependem do merge da 01; onda 1 = 01; onda 2 = 02, 03, 04, 06; onda 3 = 05 | b) manter as três em paralelo; a 01 corrige as linhas que quebra em qualquer arquivo e os conflitos com 02 e 03 se resolvem no merge | c) manter em paralelo; 02 e 03 também corrigem, cada uma no seu arquivo, as linhas que a 01 quebra
- **Recomendada:** a
- **Resposta:** a: 02 e 03 dependem do merge da 01; onda 1 = 01, que corrige toda linha de e2e que a mudança dela quebra; onda 2 = 02, 03, 04, 06; onda 3 = 05
- **Respondida em:** 2026-12-14T12:45:19Z
- **Impacto:** breakdown.json, tasks/02 e 03 (task.md, contract.md)

## Q-017 · gate · plan
- **Quando:** 2026-12-14T12:48:39Z
- **Texto:** Reaprovar o breakdown com a Q-016: 02 e 03 dependem do merge da 01; onda 1 = 01-shell, que corrige toda linha de e2e que a saída do cabeçalho quebra (área apps/web/test/e2e/); onda 2 = 02, 03, 04 (lote 1) e 06 (lote 2); onda 3 = 05; a 03 ganha test/e2e/support.ts para reescrever signOut().
- **Gate:** breakdown
- **Resposta:** sim aprovado
- **Respondida em:** 2026-12-14T13:14:11Z

## Q-018 · gate · plan
- **Quando:** 2026-12-14T12:48:39Z
- **Texto:** Aprovar a onda 1: contrato e plano da 01-shell (tasks/01-shell/plan.md), as regras novas da área apps/web no context.md (axe com modal ou menu aberto, portas E2E_*, container do DropdownMenu), design/tokens.md, e os modelos: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort.
- **Gate:** wave-1
- **Resposta:** sim aprovado (modelos confirmados)
- **Respondida em:** 2026-12-14T13:14:11Z

## Q-019 · pergunta · implement
- **Quando:** 2026-12-14T13:14:21Z
- **Texto:** Destino dos merges da spec 002: A) branch da spec (spec/002-redesign-saas), que vira um pull request para a main; B) direto na main.
- **Opções:** A) branch da spec, PR para a main | B) direto na main
- **Recomendada:** A
- **Define:** destination=A
- **Resposta:** A) Branch da spec (spec/002-redesign-saas), que vira um pull request para a main
- **Respondida em:** 2026-12-14T13:17:04Z

## Q-020 · pergunta · implement
- **Quando:** 2026-12-14T13:17:22Z
- **Texto:** A onda 1 tem uma task só (01-shell): ela roda na worktree principal, direto na branch da spec, ou numa worktree própria?
- **Opções:** main) worktree principal | own) worktree própria
- **Recomendada:** main
- **Define:** single_worktree=main
- **Resposta:** Worktree principal
- **Respondida em:** 2026-12-14T13:18:09Z

## Q-021 · pergunta · plan
- **Quando:** 2026-12-14T15:13:53Z
- **Texto:** Avatar do seletor de organização: os frames aprovados (home / 1440, 170:56; home / organization-menu / 1440, 342:2914; home / no-organization / 1440, 342:3028) mostram as duas primeiras letras do nome ('AC' para Acme) e um traço '—' sem organização; o task.md e o contract.md da 02 dizem 'a inicial' ('A'). Qual vale?
- **Opções:** A) seguir o Figma: duas primeiras letras em maiúsculas, '—' sem organização, e atualizar task.md e contract.md da 02 | B) manter o contrato: só a inicial, e o Figma fica diferente do código
- **Recomendada:** A
- **Resposta:** A) Seguir o Figma: duas primeiras letras em maiúsculas, '—' sem organização; atualizar task.md e contract.md da 02.
- **Respondida em:** 2026-12-14T15:48:21Z
- **Impacto:** tasks/02-seletor-de-organizacao/contract.md, tasks/02-seletor-de-organizacao/task.md

## Q-022 · pergunta · plan
- **Quando:** 2026-12-14T15:13:53Z
- **Texto:** Início com a API fora do ar: hoje '/' é estática e abre com a API fora do ar (o e2e 'with the API down, the header shows no organization and no dialog' depende disso). Com a saudação lendo o email, a 03 precisa decidir. A convenção (apps/web/AGENTS.md, Regras do app) manda a página fechada chamar getCurrentUser(), que lança com a API fora do ar e leva à página de erro, fora do shell.
- **Opções:** A) o Início tolera a API fora do ar, como o menu da conta já faz (getSessionToken + fetchUser com catch): mostra 'Olá!' sem o email, o shell continua de pé; sem sessão ou com sessão recusada, vai ao login como getCurrentUser() | B) o Início chama getCurrentUser() como as outras páginas: com a API fora do ar, página de erro; o e2e do shell com a API fora do ar deixa de ter página onde rodar e sai
- **Recomendada:** A
- **Resposta:** A) Tolerar a API fora do ar: 'Olá!' sem o email, shell de pé, como o menu da conta (getSessionToken + fetchUser com catch); sem sessão ou com sessão recusada, vai ao login.
- **Respondida em:** 2026-12-14T15:48:21Z
- **Impacto:** tasks/03-conta-e-inicio/plan.md

## Q-023 · pergunta · plan
- **Quando:** 2026-12-14T15:13:53Z
- **Texto:** A etapa 4 do Figma não tem frame de 'cadastro a convite' (/register?invitation=) nem de 'aceitar convite' (/accept-invitation), no computador nem no celular; a 06 muda as duas páginas. Como a 06 as trata?
- **Opções:** A) aplica o mesmo padrão dos frames aprovados de register e verify-email (coluna sem cartão, título e descrição centralizados, botão principal centralizado), sem frame novo; você confere pelas capturas de tela da verificação | B) antes de a 06 começar, eu desenho os dois frames no Figma (1440 e 390) e você aprova | C) as duas páginas saem da 06 e ficam com o cartão de hoje até a fatia de organização
- **Recomendada:** A
- **Resposta:** B) Desenhar os frames antes: o orquestrador desenha 'cadastro a convite' e 'aceitar convite' no Figma (1440 e 390) e o usuário aprova antes de a 06 começar.
- **Respondida em:** 2026-12-14T15:48:21Z
- **Impacto:** tasks/06-paginas-de-autenticacao/plan.md

## Q-024 · decisao · plan
- **Quando:** 2026-12-14T15:53:41Z
- **Texto:** Planos da onda 2, decisões do orquestrador que vão ao gate: (1) Q-023: desenhei no Figma a seção 'Autenticação · convite' nas páginas Telas no computador (357:1036) e Telas no celular (357:1796), com register-invitation e accept-invitation (signed-out, com a conta do convite, other-account, invalid), clonados dos frames aprovados de register e verify-email; (2) áreas do breakdown: a 03 ganha organizations-list.e2e-spec.ts e session.e2e-spec.ts; a 06 ganha src/features/auth/auth-page.tsx, auth-links.tsx e src/features/invitations/ (só visual); (3) 04: o estado do sidebar fica no cookie sidebar_state que o componente do shadcn já grava, lido só por script inline, com validade de 1 ano em vez de 7 dias; (4) 03: o logout não muda e, com '/' fechada, a URL depois de Sair é /login?next=%2F; o teste do link Organizações do menu antigo sai, coberto pelo CA-04 da 02; a descrição 'Mostra se a API está no ar e responde.' do link do Início vem do frame 170:56.
- **Impacto:** breakdown.json, breakdown.md, tasks/*/plan.md

## Q-025 · gate · plan
- **Quando:** 2026-12-14T15:53:46Z
- **Texto:** Aprovar a onda 2: planos de 02-seletor-de-organizacao, 03-conta-e-inicio, 04-recolher-e-celular e 06-paginas-de-autenticacao (tasks/*/plan.md); contrato da 02 com o avatar de duas letras (Q-021); os dez frames novos de convite no Figma, seção 'Autenticação · convite' (Q-023); as áreas novas da 03 e da 06 no breakdown e as demais decisões da Q-024. Nenhuma regra nova em context.md, Convenções. Modelos sem mudança: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort.
- **Gate:** wave-2
- **Resposta:** Sim
- **Respondida em:** 2026-12-14T16:18:44Z

## Q-026 · decisao · implement
- **Quando:** 2026-12-14T17:14:48Z
- **Texto:** Regressão dos merges da 02 e da 03: a primeira execução de pnpm test:e2e depois do merge da 02 falhou no web (24 falharam, 6 passaram: o primeiro teste de 24 arquivos falhou no login, e o resto de cada arquivo foi pulado). O orquestrador não viu a falha (o comando terminava em tail e devolveu 0), marcou a 02 como merged, removeu a worktree e integrou a 03. Refeita com 02 e 03 integradas, com o código de saída gravado à parte: pnpm lint, build, test e test:int passam; pnpm test:e2e passa (API 172, web 247). Causa da primeira falha não confirmada; hipótese: outra execução usando a API falsa das portas padrão 3901/4901 ao mesmo tempo (o turbo.json em modo estrito não repassa E2E_WEB_PORT/E2E_FAKE_API_PORT a pnpm test:e2e da raiz, como o verificador da 03 observou). O verificador de integração roda tudo de novo.

## Q-027 · instrucao · implement
- **Quando:** 2026-12-14T17:45:14Z
- **Texto:** Exceção autorizada pelo usuário: a 06-paginas-de-autenticacao ficou em 'pending' (criada depois do gate do breakdown; o CLI só promove pending → contracted nas transições de fase, já passadas, e recusa o briefing). O usuário mandou trocar à mão o status para 'planned' em tasks/06-paginas-de-autenticacao/state.json, na pasta principal e na worktree da task. Contrato e plano da 06 foram aprovados no gate wave-2 (Q-025). Defeito do script a corrigir na skill.

## Q-028 · gate · plan
- **Quando:** 2026-12-14T18:19:37Z
- **Texto:** Aprovar a onda 3: plano da 05-tema (tasks/05-tema/plan.md): escolha no localStorage (chave theme; sem a chave, Sistema), classe dark ou light no <html> por script inline no <head>, tema Sistema por CSS (prefers-color-scheme), submenu Tema em src/components/theme, prop container no DropdownMenuSubContent do shadcn; áreas novas da 05 no breakdown (src/components/ui/dropdown-menu.tsx e test/e2e/support.ts). Sem contrato e sem regra nova em context.md. Modelos sem mudança.
- **Gate:** wave-3
- **Resposta:** aprovado, commit e nao implemente ainda
- **Respondida em:** 2026-12-14T19:04:16Z

## Q-029 · instrucao · plan
- **Quando:** 2026-12-14T19:05:52Z
- **Texto:** Instrução do usuário para a spec ativa: 'implemente a proxima onda' (onda 3, 05-tema).

## Q-030 · decisao · integrate
- **Quando:** 2026-12-14T20:35:50Z
- **Texto:** Fase integrate, documentação: escrita por um subagente com a skill documentation-writer, só em docs/ (quatro documentos novos em docs/web: reference/shell.md, reference/tema.md, how-to/adicionar-um-item-a-navegacao.md, explanation/por-que-o-tema-e-o-menu-lateral-nao-sao-lidos-no-servidor.md; CHANGELOG, glossário e os documentos do web afetados). O orquestrador acrescentou os quatro documentos ao índice de apps/web/AGENTS.md e corrigiu a linha do web no README.md ('/' pede login). Sem ADR: a decisão de tema e sidebar só no cliente é barata de reverter (fica na explanation). Correção da hipótese de Q-026: apps/web/turbo.json já repassa E2E_* (passThroughEnv), então pnpm test:e2e da raiz repassa as portas; a causa confirmada das falhas é o .next restaurado do cache sobre outro build (Q-06-002), registrada em docs/web/reference/testes.md.

## Q-031 · gate · integrate
- **Quando:** 2026-12-14T20:49:49Z
- **Texto:** Aprovar a entrega final da spec 002-redesign-saas: report.md (CA-01 a CA-22 atendidos na integração, com a API falsa e com a pilha real; cinco checks passam), O que revisar e Lições. Decisões pedidas: quais lições sobem ao context.md; o que fazer com as três pendências pequenas da rodada de integração; se o link 'Criar conta' do login deve repassar o next.
- **Gate:** final
- **Resposta:** Aprovar e fechar a spec. Decisões dadas uma a uma: link 'Criar conta' fica como está (Q-032); as três pendências corrigidas agora (Q-033; commit a7f6b27, aceito em reviews/fix-01.md); as duas lições sobem ao context.md (Q-034).
- **Respondida em:** 2026-12-14T23:29:56Z

## Q-032 · instrucao · integrate
- **Quando:** 2026-12-14T23:15:39Z
- **Texto:** Gate final, decisão do usuário (1): o link 'Criar conta' do login fica como está, sem repassar o next (Q-06-001 (2)).

## Q-033 · instrucao · integrate
- **Quando:** 2026-12-14T23:16:00Z
- **Texto:** Gate final, decisão do usuário (2): corrigir agora as três pendências da rodada de integração (reviews/round-01.md, Observações de convenção): comentário velho em sign-up.e2e-spec.ts, ordem alfabética de 'Menu da conta' e 'Menu lateral' no glossário, comentário nas traduções pt-BR de sheet.tsx e sidebar.tsx. Implementador de correção na integração, checks e verificador novo.

## Q-034 · instrucao · integrate
- **Quando:** 2026-12-14T23:16:21Z
- **Texto:** Gate final, decisão do usuário (3): as duas lições marcadas (Repositório) no report.md sobem para a seção Lições do .mass-spec/context.md: (A) e2e do web com .next apagado, build forçado, portas livres e código de saída de cada check à parte; (B) regra nova escrita na documentação na fase integrate é conferida contra o código que já existe.

## Q-035 · decisao · integrate
- **Quando:** 2026-12-14T23:16:36Z
- **Texto:** O CLI não reabre a integração de verified para fixing. Seguindo o precedente da Q-01-001 e a instrução do usuário (Q-033), disparo um implementador de correção na integração, fora do loop de rodadas, para as três pendências, e depois um verificador novo, só para essa correção; os checks rodam de novo antes do gate final.

## Q-036 · decisao · integrate
- **Quando:** 2026-12-14T23:21:54Z
- **Texto:** Retorno do implementador de correção da integração: commit a7f6b27 (comentário velho de sign-up.e2e-spec.ts removido; glossário com Membro antes de Menu da conta e Menu lateral; comentário 'Changed by hand' nas traduções de sheet.tsx e sidebar.tsx e, além do pedido, em dialog.tsx, spinner.tsx e na prop container de dropdown-menu.tsx). Checks com saída 0 (e2e: API 172, web 265). Ficaram duas entradas do glossário fora de ordem, anteriores à spec (Pool/Página, Token de email/Teste de contrato). Verificador novo disparado; veredito em reviews/fix-01.md.

## Q-037 · decisao · integrate
- **Quando:** 2026-12-14T23:27:59Z
- **Texto:** Verificador novo da correção da integração: aceito (reviews/fix-01.md). O commit a7f6b27 resolve as três observações e só muda comentários e a posição de uma entrada do glossário; checks com saída 0, lint sem cache, e2e com .next apagado e build forçado (API 172, web 265). Achado que não reprova: seis inversões alfabéticas no glossário anteriores à spec, já na main.
