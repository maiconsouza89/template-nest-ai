# Perguntas e instruções: 005-conta-redesign

Escrito só pelo comando `question`. Não edite à mão.

## Q-001 · brief · discover
- **Quando:** 2026-12-16T12:55:58Z
- **Texto:** Fatia Conta do roteiro do redesign (spec 002, questions.md, entrada brief, Q12, Q17, Q20, Q22 e Q-008). Decisões tomadas na conversa com o usuário (grilling Q1 a Q19): Q1. Uma spec só, no molde da 004: uma task só de design no Figma andaime-ai, aprovada antes do código; área /account com uma rota por aba: /account (Perfil), /account/security (Segurança), /account/danger (Zona de perigo). Fora: avatar com imagem (fatia de upload), trocar o email, 2FA, exclusão de contas por administrador. Q2. Nome da conta: coluna anulável; o cadastro novo exige o nome; a conta antiga fica sem nome; aparado, 1 a 100 caracteres, sem unicidade. Q3. Toda pessoa aparece com o nome em cima e o email embaixo (menu da conta, membros, autor e responsável da tarefa, Convidado por, o campo Responsável); sem nome, a linha do nome mostra 'Sem nome' em cinza, nunca o email no lugar; a API acrescenta name (anulável) a author, assignee, invitedBy, aos membros e a /users/me (aditivo); a busca de membros continua só pelo email. Q4. Trocar a senha logado: Senha atual, Nova senha, Confirmar nova senha, regras do cadastro; esta sessão continua com ID novo (rotação), todas as outras são encerradas, sai o email 'senha alterada' que já existe; senha atual errada vira erro no campo; limite de requisições como o login. Q5. Sessões: o web repassa o User-Agent do navegador à API no login e no cadastro; a API grava user agent e IP na sessão (metadata); a lista mostra navegador e sistema interpretados na API ('Chrome no Windows'), o último acesso, quando começou e o badge 'Esta sessão', no topo; o IP é gravado e não aparece; sessão anterior ao deploy ou user agent não reconhecido: 'Dispositivo desconhecido'. Q6. Encerrar em cada sessão menos 'Esta sessão' (para ela, Sair); 'Encerrar as outras' acima da lista, só quando há outras; as duas com diálogo de alerta e aviso na aba ('Sessão encerrada', 'Outras sessões encerradas'); sem email; sessão de outra conta ou já terminada responde 404. Q7. Excluir a conta pede só a senha atual (sem digitar o email), conferida pela API, erro no campo, limite de requisições. Q8. Convites pendentes enviados pela conta continuam valendo: invitedBy passa a null (migration na FK, de cascade para set null) e o web mostra 'Conta excluída' em Convidado por; quebra o contrato (invitedBy anulável). Q9. Bloqueia quando a conta é o único owner de organização com outros membros: 409 com a lista, a Zona de perigo mostra um aviso com link para a Zona de perigo de cada uma e o botão Excluir conta desabilitado; exclui junto a organização em que a conta é a única integrante (tarefas e convites), e a confirmação lista quais; nas demais a conta só sai e as tarefas de que era responsável ficam sem responsável; tudo numa transação sob a trava de cada organização envolvida, como na 004; todas as sessões terminam e o navegador vai ao login com 'Sua conta foi excluída'. Q10. Email de aviso 'Sua conta foi excluída' à própria conta, depois do commit, com as organizações excluídas junto; falha vai ao log e a exclusão vale; ninguém mais recebe email. Q11-Q13. Avatar com sempre duas letras: com nome de uma palavra, as duas primeiras letras ('Ana' vira AN); com duas ou mais, a inicial da primeira e da última palavra ('Ana Souza' e 'Ana Maria Souza' viram AS); sem nome, as duas primeiras letras do email; vale no menu da conta, membros, tarefas e campo Responsável. Saudação do Início 'Olá, <primeira palavra do nome>!', sem nome 'Olá!'; o email embaixo continua. Menu da conta com nome em cima e email embaixo, 'Sem nome' quando falta. Q14. Emails que citam alguém (convite e avisos da 004) usam 'Nome (email)'; sem nome, só o email; a saudação dos emails à própria conta continua sem nome. Q15. Aba Perfil como a aba Geral da organização: campo Nome com Salvar desabilitado até mudar e aviso 'Perfil salvo'; Email só leitura com a nota de que ainda não dá para trocar; 'Conta criada em <data>'; avatar de duas letras, sem envio de imagem. Depois de preenchido, o nome não volta a vazio ('Informe o seu nome'). Q16. O campo Nome entra como primeiro campo nos dois cadastros (normal: Nome, Email, Senha; a convite: Nome e Senha, email fixo); name obrigatório no POST /auth/register (quebra o contrato); o CLI de usuários pede o nome. O campo Nome da organização sai do cadastro normal: organizationName passa a opcional na API, e sem ele a organização é criada como 'Minha organização', renomeável depois na aba Geral. Q17. Rotas sob /users/me: PATCH /users/me {name}; POST /users/me/password {currentPassword, newPassword}; GET /users/me/sessions (current: true na desta requisição); DELETE /users/me/sessions/:sessionId (a desta requisição responde 400: use o logout); DELETE /users/me/sessions (encerra as outras); DELETE /users/me {password}. A sessão é identificada pelo ID da sessão (SHA-256 do token). Rotas que conferem senha com o limite do login. Q18. Toda permissão do produto vem do papel na organização; o papel global admin é o administrador do sistema, que só opera a API. No glossário, 'Papel' passa a 'Papel no sistema' (user, admin) e entra 'Administrador do sistema'; ele exclui a própria conta como qualquer conta, mesmo sendo o último (o CLI cria outro). Q19. Rota nova GET /users/me/deletion responde { blockingOrganizations, organizationsToDelete }, cada item { id, name }; o DELETE /users/me refaz a consulta sob a trava e responde 409 com a lista atualizada, que o diálogo mostra. Glossário: entram Nome da conta, Sessão ativa, Exclusão da conta, Administrador do sistema; 'Papel' vira 'Papel no sistema'.

## Q-002 · pergunta · specify
- **Quando:** 2026-12-16T12:56:50Z
- **Texto:** Aba Perfil e o que /account mostra hoje: hoje /account mostra o email, o papel global (user/admin) e a data de criação, com o selo 'Email não verificado' e o alerta 'Confirme seu email' com Reenviar, e recebe os avisos email-verified e invitation-accepted (docs/web/reference/paginas-de-conta.md, Conta). Na aba Perfil, o selo, o alerta com Reenviar e os dois avisos continuam; o papel no sistema sai da página para quem é user e aparece só como o badge 'Administrador do sistema' para quem é admin?
- **Opções:** (a) como descrito | (b) o papel no sistema continua para todos | (c) o papel no sistema some para todos
- **Recomendada:** (a)
- **Resposta:** (a) selo, alerta com Reenviar e os dois avisos continuam; papel no sistema só como badge 'Administrador do sistema' para admin
- **Respondida em:** 2026-12-16T13:15:13Z

## Q-003 · pergunta · specify
- **Quando:** 2026-12-16T13:15:14Z
- **Texto:** Email verificado: as mudanças de organização exigem o email verificado. As rotas novas da conta (alterar o nome, trocar a senha, listar e encerrar sessões, excluir a conta) não exigem: são da própria conta, e quem não confirmou o email ainda pode corrigir o nome, proteger a conta ou apagá-la?
- **Opções:** (a) nenhuma exige o email verificado | (b) todas exigem | (c) só a exclusão exige
- **Recomendada:** (a)
- **Resposta:** (a) nenhuma rota da conta exige o email verificado
- **Respondida em:** 2026-12-16T13:18:29Z

## Q-004 · pergunta · specify
- **Quando:** 2026-12-16T13:18:29Z
- **Texto:** Área da conta sem JavaScript: segue o molde da área da organização (rota bloqueante, ADR 0024)? Os formulários do Perfil (nome) e de trocar a senha funcionam sem JavaScript; a lista de sessões aparece; Encerrar, Encerrar as outras e Excluir conta são diálogos e precisam de JavaScript, e a área mostra 'Para gerenciar a conta, ligue o JavaScript do navegador.'
- **Opções:** (a) como descrito, rota bloqueante como a da organização | (b) área comum, com o conteúdo dentro de Suspense, sem garantia sem JavaScript
- **Recomendada:** (a)
- **Resposta:** (a) rota bloqueante como a da organização
- **Respondida em:** 2026-12-16T13:20:23Z

## Q-005 · pergunta · specify
- **Quando:** 2026-12-16T13:20:24Z
- **Texto:** Limite de requisições das rotas que conferem a senha (trocar a senha e excluir a conta): 10 por minuto, como o login, mas contado por usuário, porque as rotas são autenticadas; e o encerramento de sessões fica com o limite padrão (100 por minuto)?
- **Opções:** (a) 10 por minuto por usuário nas duas; padrão nas outras | (b) 10 por minuto por IP, igual ao login | (c) 5 a cada 10 minutos por usuário
- **Recomendada:** (a)
- **Resposta:** (a) 10 por minuto por usuário em trocar a senha e excluir a conta; padrão nas outras
- **Respondida em:** 2026-12-16T13:21:19Z

## Q-006 · pergunta · specify
- **Quando:** 2026-12-16T13:21:19Z
- **Texto:** Nova senha igual à atual ao trocar a senha: aceitar (a troca vale, as outras sessões são encerradas e o email sai), sem regra extra além das do cadastro?
- **Opções:** (a) aceitar | (b) recusar com 'A nova senha tem de ser diferente da atual'
- **Recomendada:** (a)
- **Resposta:** (a) aceitar a mesma senha
- **Respondida em:** 2026-12-16T13:26:48Z

## Q-007 · gate · specify
- **Quando:** 2026-12-16T13:29:13Z
- **Texto:** Aprovar o spec.md da 005-conta-redesign: Premissas (design no Figma e lista de frames; nome da conta; cadastro com Nome e 'Minha organização'; pessoas no web e avatar de duas letras; nome nos emails; área /account com três abas, rota bloqueante; Perfil; trocar a senha; sessões ativas; exclusão na API e no web; email 'Sua conta foi excluída'; limites; glossário), códigos de erro novos (invalid_password 422, current_session 400, session_not_found 404, sole_owner 409), as duas quebras de contrato (name obrigatório no cadastro; invitedBy anulável) e os cenários CA-01 a CA-41.
- **Gate:** spec
- **Resposta:** Aprovado
- **Respondida em:** 2026-12-16T13:30:10Z

## Q-008 · pergunta · breakdown
- **Quando:** 2026-12-16T13:35:17Z
- **Texto:** O 409 sole_owner com a lista das organizações: as respostas de erro da API não carregam campos além de errors (docs/api/reference/pipeline-http.md, Formato). Pôr a lista no 409 pede um campo novo no formato de erro. Proposta: o 409 sole_owner vem sem a lista, e o web, ao recebê-lo, lê de novo GET /users/me/deletion e mostra as organizações que bloqueiam dentro do diálogo. O CA-16 passa a 'responde 409 com o código sole_owner' e a Premissa da API perde 'com a lista'.
- **Opções:** (a) 409 sem a lista, o web relê a prévia | (b) campo novo 'organizations' no Problem Details só deste erro
- **Recomendada:** (a)
- **Resposta:** (a) 409 sole_owner sem a lista; o web relê GET /users/me/deletion e mostra as organizações no diálogo
- **Respondida em:** 2026-12-16T14:05:20Z
- **Impacto:** spec.md CA-16; spec.md, Premissas, Excluir a conta (API) e (web)

## Q-009 · gate · breakdown
- **Quando:** 2026-12-16T14:05:25Z
- **Texto:** Aprovar o breakdown da 005-conta-redesign: 10 tasks em 5 ondas (1: 01-design, 02-api-nome, 03-api-senha; 2: 04-api-sessoes, 05-api-exclusao, 06-web-cadastro, 07-web-pessoas; 3: 08-web-perfil; 4: 09-web-seguranca; 5: 10-web-zona-de-perigo), os contratos, as decisões transversais (feature nova account na API; nome em users; user agent no cabeçalho User-Agent; pessoas em components/identity) e as tasks acima do teto de 5 cenários mantidas (02 com 6, 05 com 7, 09 com 6).
- **Gate:** breakdown
- **Resposta:** Aprovado, mantendo 02, 05 e 09 acima do teto
- **Respondida em:** 2026-12-16T14:05:51Z

## Q-010 · gate · plan
- **Quando:** 2026-12-16T14:08:00Z
- **Texto:** Aprovar a onda 1 da 005-conta-redesign: contratos e planos de 01-design (seção 'Conta' no Figma, componente da pessoa e Avatar ajustados, versão 'antes da fatia da conta'), 02-api-nome (coluna name anulável com migration add_name_to_users; schema do nome em users reaproveitado pelo cadastro; 'Minha organização' como constante em auth.service.ts; personLabel nos três emails; name provisório = email no cadastro do web até a 06, com comentário) e 03-api-senha (InvalidPasswordError em auth.errors.ts; AuthService.changePassword: confere, grava, rotateSession, revokeAll except, notifier.passwordChanged; feature nova account com account-password.controller.ts; limite 10/min por usuário). Nenhuma regra nova em context.md, Convenções. Modelos: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort.
- **Gate:** wave-1
- **Resposta:** Aprovado
- **Respondida em:** 2026-12-16T14:08:46Z

## Q-011 · instrucao · implement
- **Quando:** 2026-12-16T14:08:53Z
- **Texto:** Destino dos merges: o usuário pediu 'crie branch da spec' ao aprovar o spec.md, e a branch spec/005-conta-redesign já existe; aprovou a onda 1 com a proposta 'o sugerido é a branch spec/005-conta-redesign, que vira um PR para a main'.
- **Define:** destination=A

## Q-012 · gate · plan
- **Quando:** 2026-12-16T16:00:12Z
- **Texto:** Onda 2: contratos e planos de 04-api-sessoes, 05-api-exclusao, 06-web-cadastro e 07-web-pessoas; a convenção nova de apps/api no context.md (não reformatar apps/api/src/mail/templates/); o design da 01-design conferido pelo usuário no arquivo Figma (Plano de integração do breakdown.md), com as observações do report.md dela; modelos: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort.
- **Gate:** wave-2
- **Resposta:** Aprovar tudo: contratos e planos da onda 2, a convenção nova de apps/api e o design da 01-design no Figma, com as observações do verificador.
- **Respondida em:** 2026-12-16T17:18:37Z

## Q-013 · pergunta · plan
- **Quando:** 2026-12-16T19:05:26Z
- **Texto:** A onda 3 tem uma task só, a 08-web-perfil. Onde ela roda?
- **Opções:** A: na worktree principal, direto na branch spec/005-conta-redesign (sem merge) | B: numa worktree própria, com merge depois
- **Recomendada:** A
- **Define:** single_worktree=main
- **Resposta:** A: na worktree principal, direto na branch spec/005-conta-redesign.
- **Respondida em:** 2026-12-16T19:07:37Z

## Q-014 · gate · plan
- **Quando:** 2026-12-16T19:05:26Z
- **Texto:** Onda 3: contrato e plano da 08-web-perfil, com as três ações previstas (LinkTabs e useFieldValue compartilhados, sem mudar o comportamento de organizações; a regra do Nome em src/lib/form/account-name.ts; a página da conta sem o papel 'user' e com a data em dd/mm/aaaa, mudando a asserção de um e2e), o h1 'Sua conta' só para leitor de tela se o quadro não o mostrar, e PATCH /__accounts da API falsa aceitando role. Modelos: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort.
- **Gate:** wave-3
- **Resposta:** Aprovar: contrato e plano da 08-web-perfil, com as três ações previstas.
- **Respondida em:** 2026-12-16T19:07:47Z

## Q-015 · pergunta · plan
- **Quando:** 2026-12-16T19:52:27Z
- **Texto:** A onda 4 tem uma task só, a 09-web-seguranca. Onde ela roda?
- **Opções:** A: na worktree principal, direto na branch spec/005-conta-redesign | B: numa worktree própria, com merge depois
- **Recomendada:** A
- **Define:** single_worktree=main
- **Resposta:** A: na worktree principal, direto na branch spec/005-conta-redesign.
- **Respondida em:** 2026-12-16T19:58:27Z

## Q-016 · gate · plan
- **Quando:** 2026-12-16T19:52:27Z
- **Texto:** Onda 4: contrato e plano da 09-web-seguranca, com as duas ações previstas (a regra da senha nova em src/lib/form/new-password.ts, sem mudar textos nem limites do cadastro e da redefinição; o web repassa o User-Agent do navegador em toda chamada à API, cortado em 512 caracteres), a sessão já encerrada (404) voltando com 'Sessão encerrada', o login quando a troca de senha responde sem cookie novo, e o controle GET /__sessions na API falsa. Modelos: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort.
- **Gate:** wave-4
- **Resposta:** Aprovar: contrato e plano da 09-web-seguranca, com as duas ações previstas.
- **Respondida em:** 2026-12-16T19:58:28Z

## Q-017 · gate · plan
- **Quando:** 2026-12-16T20:39:11Z
- **Texto:** Onda 5: plano da 10-web-zona-de-perigo (a task não tem contrato), com a ação prevista de mover o DangerCard de organizations para src/components/layout/danger-card.tsx sem mudar o HTML; depois do 204 o web só apaga o cookie e vai para /login?notice=account-deleted; o 409 relê a prévia; bloqueado ou sem prévia, o cartão não abre diálogo; CA-40 num arquivo novo account-a11y.e2e-spec.ts. Roda na worktree principal. Modelos: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort.
- **Gate:** wave-5
- **Define:** single_worktree=main
- **Resposta:** Aprovar: plano da 10-web-zona-de-perigo, com as duas ações previstas, na worktree principal.
- **Respondida em:** 2026-12-17T13:45:21Z

## Q-018 · gate · integrate
- **Quando:** 2026-12-17T15:19:14Z
- **Texto:** Entrega final da spec 005-conta-redesign: os 41 cenários atendidos na verificação da integração (report.md), as decisões do orquestrador Q-03-001, Q-05-002, Q-07-003 e Q-10-003, e as pendências fora do escopo levadas ao usuário.
- **Gate:** final
- **Resposta:** Sim: entrega final aprovada, e as cinco lições do relatório sobem para o context.md. As pendências fora do escopo ficam com o usuário.
- **Respondida em:** 2026-12-17T16:33:26Z
