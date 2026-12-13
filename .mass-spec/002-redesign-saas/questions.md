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
