# Perguntas e instruções: 004-organizacao-redesign

Escrito só pelo comando `question`. Não edite à mão.

## Q-001 · brief · discover
- **Quando:** 2026-12-15T19:24:49Z
- **Texto:** Próxima fatia do roteiro do redesign (spec 002-redesign-saas, questions.md, brief Q12, Q16, Q19, Q20, Q22): Organização. Decisões da conversa de grilling de 2026-12-15 (O1 a O15). As convenções da 003 valem (design no Figma como task da spec na onda 1, cenários antes do design; .mass-spec/context.md, Convenções). O1. Escopo: uma spec só para a fatia inteira: a área da organização com as abas Geral, Membros, Convites e Zona de perigo; /organizations e /organizations/new no visual novo; transferir a propriedade e excluir a organização, na API e no web; os e-mails 'propriedade transferida' e 'removido da organização'; e o bug #79. O2. O modelo continua com um ou mais owners por organização (regra de hoje: ao menos um). Transferir a propriedade é uma operação própria: passar o seu papel de owner a outro membro e virar admin. Promover a owner pela mudança de papel continua existindo. O3. Transferência: POST /organizations/:organizationId/transfer com { userId }; qualquer owner chama; o alvo é outro membro com papel admin ou member; numa transação com a trava da organização, o alvo vira owner e quem chamou vira admin; os outros owners não mudam (ex.: Ana e Bia owners, Caio admin; Ana transfere a Caio: owners passam a Bia e Caio); alvo já owner responde 409 already_owner (para deixar com outro owner, rebaixa-se pela aba Membros); alvo igual a quem chama responde 400; resposta 200 com a organização e role admin; os convites como admin que quem chamou enviou saem pela regra de rebaixamento de hoje; e-mail só ao novo owner. O4. Excluir: DELETE /organizations/:organizationId, 204; qualquer owner, mesmo com outros owners, sem aprovação deles; definitiva, com tarefas, vínculos e convites pela cascata que já existe (ON DELETE CASCADE); sem lixeira; a API não pede o nome no body, a confirmação por nome é do web; sem e-mail aos membros; usa a mesma trava (remoção ou convite simultâneos acontecem antes ou recebem 404). O5. E-mails: 'removido da organização' só quando um owner ou admin remove alguém (quem sai por conta própria não recebe); 'propriedade transferida' ao novo owner; os dois saem depois do commit; falha do envio vai para o log e a operação vale (204 na remoção, 200 na transferência), diferente do convite (503 e apaga); conteúdo: nome da organização e email de quem fez a ação; a transferência leva um link para a organização. Os dois foram desenhados no Figma na etapa 3 da 002; a task de design ajusta os textos. O6. Listas: Membros com busca por email (?q=, contém, sem diferenciar maiúsculas, como nas tarefas, até 200 caracteres), Carregar mais (no lugar de 'Mais membros') e ordem pela entrada na organização (joinedAt) do mais antigo ao mais novo, com o userId de desempate no cursor; Convites só com Carregar mais, ordem de criação. Fora: abas por papel, contagem e escolha de ordenação nas duas listas. O7. Rotas por aba com um layout comum: /organizations/<id> (Geral, todos), /organizations/<id>/members (todos), /organizations/<id>/invitations (só owner e admin; aba escondida para os outros e a URL responde a página não encontrada), /organizations/<id>/danger (todos; transferir e excluir só para owner). As confirmações viram diálogos de alerta na página, sem mudar a URL; ?remove=, ?leave=1, ?cancelInvitation= e ?changeRole= deixam de existir. 'Organização' no menu lateral continua abrindo a aba Geral da ativa. O8. Membros: tabela com Membro (avatar com a inicial do email e o email, cortado com reticências e tooltip, como nas tarefas), Papel em badge, Desde (data de entrada) e um menu '⋯' por linha com os itens que o papel de quem vê permite (sem itens, sem menu): Mudar papel (só owner; diálogo com Select Proprietário/Administrador/Membro e Salvar) e Remover da organização (owner em qualquer linha; admin só em linhas de member; diálogo de alerta). A linha de quem vê leva '(você)', não tem Remover (sair é na Zona de perigo) e, para owner, Mudar papel com o aviso 'Deixar de ser proprietário' no diálogo ao rebaixar a si mesmo. 409 last_owner aparece no diálogo com o texto de hoje. Celular: lista de duas linhas (email; papel e data) com o '⋯' à direita. Botão Convidar no topo da aba (só owner e admin), abre diálogo com email e papel. O9. Os diálogos (Convidar, Mudar papel, Remover, Cancelar convite, Sair, Transferir, Excluir) precisam de JavaScript; sem ele, as listas e o nome continuam visíveis e um <noscript> diz 'Para gerenciar a organização, ligue o JavaScript do navegador.'; a área entra nas exceções de docs/web/reference/arquitetura.md, como /tasks/new. Avisos de sucesso pelo padrão de hoje (?notice= no topo, sem toast): 'Convite enviado para <email>' (na aba Membros), '<email> foi removido da organização', 'Papel de <email> alterado'. Erros do servidor dentro do diálogo, que continua aberto (already_member, last_owner, email_delivery_failed, 429, email_unverified com link para /account). O10. Convites: colunas Email, Papel (badge), Convidado por (avatar e email), Vence em, ações; invitedBy da resposta passa de id para { id, email } (quebra de contrato, commit com !, pnpm generate); menu '⋯' com Reenviar (o mesmo POST /invitations com o email e o papel do convite, que já substitui o convite e reenvia o e-mail, sem rota nova; aviso 'Convite reenviado para <email>'; escondido quando o papel de quem vê não permite convidar com aquele papel, pela invitableRoles do web) e Cancelar convite (diálogo de alerta); vazia: 'Nenhum convite pendente' com Convidar; Carregar mais; botão Convidar também no topo desta aba, mesmo diálogo. O11. Zona de perigo: três cartões com título, explicação e botão. (1) Sair da organização, para todos: diálogo de alerta; depois, /organizations com o aviso de hoje e a organização ativa sincronizada; para o único owner o botão continua e o diálogo diz antes 'Você é o único proprietário. Transfira a propriedade ou exclua a organização antes de sair.', com link para o cartão de transferir. (2) Transferir a propriedade, só owner: diálogo com Select dos membros que não são owner (até 100, como o seletor de responsável) e Transferir; sem membro elegível, o cartão diz 'Convide alguém ou promova um membro antes de transferir.' sem botão; depois, aviso 'A propriedade foi transferida para <email>' e a página como admin. (3) Excluir a organização, só owner, botão destrutivo: diálogo explica que tarefas, membros e convites são apagados para sempre e pede o nome exato; Excluir desabilitado até o nome bater; depois, /organizations com o aviso '<nome> foi excluída' e a organização ativa sincronizada (outra ou 'Sem organização'). A resposta da organização (GET /organizations/:id) ganha ownerCount. O12. Cabeçalho comum às abas: avatar da organização com as duas primeiras letras do nome, nome, badge do seu papel e as abas. Aba Geral: owner e admin editam Nome com Salvar (desabilitado enquanto não muda), aviso 'Organização salva', nome atualizado no cabeçalho e no seletor; member vê o nome só para leitura; todos veem 'Criada em <data>'; o formulário do nome funciona sem JavaScript. Sem logo (fatia de upload). O13. /organizations: título 'Organizações' com Criar organização no topo em toda página; tabela com Organização (avatar e nome, link), Seu papel (badge), Membros (quantidade) e o badge 'Ativa' na organização ativa; Carregar mais (saem 'Próxima página' e 'Voltar à primeira página'); celular em lista de duas linhas; estados vazia ('Você não participa de nenhuma organização' com Criar organização), carregando (Skeleton) e erro da API. memberCount em cada item de GET /organizations e em GET /organizations/:id. /organizations/new: comportamento de hoje, visual novo (título 'Criar organização', Nome, Criar e Cancelar, no shell). O14. Bug #79 entra como task independente, sem Figma: previewInvitation() (apps/web/src/features/invitations/preview-invitation.api.ts) devolve { status: 'unavailable' } em vez de lançar (5xx, timeout e falha de rede, pelo answerOf()); /accept-invitation e /register?invitation= mostram no cartão 'Não foi possível carregar o convite agora. Tente de novo em instantes.' com Tentar de novo (recarrega); teste unitário em preview-invitation.api.spec.ts e e2e com a API falsa em 503; docs/web/reference/paginas-de-conta.md deixa de documentar o erro genérico como esperado. O15. Task de design única na onda 1, 1440 e 390, verificador e gate do usuário (convenção da 003): /organizations (com dados, carregando, vazia, erro da API); /organizations/new (padrão, inválido, enviando, erro do servidor); as quatro abas no padrão para owner e para member, mais Membros com busca sem resultado e Carregar mais, Convites vazia, Geral só leitura, organização não encontrada; diálogos Convidar (padrão e erro), Mudar papel (outro membro e o próprio com 'Deixar de ser proprietário'), Remover, Cancelar convite, Sair, Sair como único owner, Transferir (com elegíveis e sem), Excluir (nome não digitado e digitado); ajuste dos e-mails 'removido da organização' e 'propriedade transferida'; celular com o padrão de cada página, a tabela de Membros em duas linhas e o menu '⋯'; um frame Dark de cada página. Assumidos sem objeção: transferir e excluir exigem email verificado como as outras mudanças; sem limite de requisições próprio para eles; o termo Transferência de propriedade entra no docs/glossario.md na entrega. Fora: abas por papel, contagem e ordenação nas listas de membros e convites; lixeira; e-mail aos membros na exclusão; logo da organização; nome da conta (fatia Conta).

## Q-002 · pergunta · specify
- **Quando:** 2026-12-15T19:27:17Z
- **Texto:** Assuntos dos e-mails novos (o brief O5 define o conteúdo, não o assunto)
- **Opções:** A: 'Você foi removido da <organização>' e 'Você agora é proprietário da <organização>'; B: 'Sua participação na <organização> terminou' e 'A propriedade da <organização> foi transferida a você'
- **Recomendada:** A: diretos, no padrão do convite ('Convite para <organização>'), e dizem o fato sem abrir o e-mail
- **Resposta:** A
- **Respondida em:** 2026-12-15T19:28:08Z
- **Impacto:** spec.md Premissas E-mails, CA-04, CA-08

## Q-003 · pergunta · specify
- **Quando:** 2026-12-15T19:28:08Z
- **Texto:** Diálogo de sair para o único owner: tem o botão Sair?
- **Opções:** A: sem o botão Sair; o diálogo explica a regra e oferece o link Transferir a propriedade e Fechar; B: com o botão Sair, e o 409 last_owner aparece no diálogo depois do clique
- **Recomendada:** A: a pessoa não confirma uma ação que a API vai recusar; o ownerCount da resposta já diz ao web quem é o único owner
- **Resposta:** A
- **Respondida em:** 2026-12-15T19:28:33Z
- **Impacto:** spec.md Aba Zona de perigo, CA-26

## Q-004 · gate · specify
- **Quando:** 2026-12-15T19:28:33Z
- **Texto:** Aprovar o spec.md da 004-organizacao-redesign: 36 cenários (CA-01 a CA-11 na API, CA-12 a CA-35 no web, CA-36 no design)
- **Gate:** spec
- **Resposta:** sim
- **Respondida em:** 2026-12-15T19:29:05Z

## Q-005 · gate · breakdown
- **Quando:** 2026-12-15T19:33:55Z
- **Texto:** Aprovar o breakdown da 004: 9 tasks em 4 ondas (onda 1: 01-design, 02-api-listas, 03-api-propriedade, 04-web-convite-indisponivel; onda 2: 05-web-area, 06-web-organizacoes; onda 3: 07-web-membros, 08-web-zona-de-perigo; onda 4: 09-web-convites), os contratos e as peças comuns da onda 2; e manter 03-api-propriedade (8 cenários) e 07-web-membros (7) acima do teto de 5
- **Gate:** breakdown
- **Resposta:** sim, mantendo 03 e 07 acima do teto
- **Respondida em:** 2026-12-15T19:35:10Z

## Q-006 · gate · plan
- **Quando:** 2026-12-15T19:37:57Z
- **Texto:** Aprovar contratos e planos da onda 1 (01-design, 02-api-listas, 03-api-propriedade, 04-web-convite-indisponivel), com as ações ⚠️: cursor opaco nos membros, variável ORGANIZATION_URL nova e obrigatória, e2e/specs do web fora da área na 02; modelos implementador 'claude opus 5.5 medium effort' e verificador 'claude opus 5.5 high effort'
- **Gate:** wave-1
- **Resposta:** sim, aprovado (com ORGANIZATION_URL e os modelos); não implementar ainda
- **Respondida em:** 2026-12-15T19:39:23Z

## Q-007 · instrucao · plan
- **Quando:** 2026-12-15T19:40:56Z
- **Texto:** Brief de /mass-spec-ai em 2026-12-15: 'implemente a spec 004 proxima onda'. Instrução para a spec ativa: iniciar a implementação da onda 1, cujo gate (Q-006) foi aprovado com 'não implementar ainda'.

## Q-008 · pergunta · implement
- **Quando:** 2026-12-15T19:41:07Z
- **Texto:** Destino dos merges da 004-organizacao-redesign: (A) a branch da spec, spec/004-organizacao-redesign, que vira um PR para você aprovar; (B) direto na main.
- **Opções:** A: branch da spec, PR para a main; B: direto na main
- **Recomendada:** A: a escolha das três specs anteriores, e o planejamento já está commitado em spec/004-organizacao-redesign
- **Define:** destination=A
- **Resposta:** A: branch da spec
- **Respondida em:** 2026-12-15T19:43:37Z
- **Impacto:** breakdown.md Plano de integração, Destino dos merges

## Q-009 · instrucao · implement
- **Quando:** 2026-12-15T21:23:18Z
- **Texto:** Resposta 'sim' ao fim da onda 1, à frase 'O próximo passo é planejar a onda 2 (05-web-area e 06-web-organizacoes) e abrir o gate dela, que inclui o design': seguir para o planejamento da onda 2. Não é a aprovação do design nem do gate da onda 2, que são perguntados à parte.

## Q-010 · pergunta · plan
- **Quando:** 2026-12-15T21:35:06Z
- **Texto:** A área da organização sem JavaScript (CA-32, O9, O12). Hoje tudo o que depende da API chega por streaming, dentro de <Suspense>, e não aparece sem JavaScript; a regra do web é 'um componente dinâmico fica dentro de <Suspense>' (apps/web/AGENTS.md), e a documentação do Next recomenda o <Suspense> sempre que der (messages/blocking-prerender-dynamic.md). Para o cabeçalho, o formulário do nome e as listas aparecerem sem JavaScript, a área tem de ser uma rota bloqueante: instant = false no layout e nas abas, sem <Suspense>. Um protótipo no Next 16.5.1 confirmou os dois comportamentos.
- **Opções:** A: rota bloqueante só na área da organização: atende o CA-32 e o quadro do Figma como aprovados; custo: abrir a área ou trocar de aba espera a API sem Skeleton, e a área vira a exceção documentada à regra do <Suspense>. B: streaming como as outras páginas: mantém a regra e o Skeleton; custo: sem JavaScript só aparece o aviso, o CA-32 e as premissas O9 e O12 mudam no spec.md, e o quadro organization-members / no-javascript deixa de valer
- **Recomendada:** A: é o que o spec.md e o design aprovados pedem, o protótipo mostrou que funciona, e a exceção fica restrita às quatro abas
- **Resposta:** A: rota bloqueante só na área da organização
- **Respondida em:** 2026-12-15T22:07:55Z
- **Impacto:** tasks/05-web-area/contract.md e plan.md; .mass-spec/context.md, Convenções apps/web; spec.md CA-32 se for B

## Q-011 · pergunta · plan
- **Quando:** 2026-12-15T21:35:06Z
- **Texto:** Forma do avatar da organização. Nos quadros do Figma ele é redondo no cabeçalho da área e na lista de organizações, e quadrado com cantos arredondados no seletor do menu lateral, como o web já faz. A peça comum aprovada no breakdown (OrganizationAvatar) é quadrada com cantos arredondados em todo lugar.
- **Opções:** A: quadrado com cantos arredondados em todo lugar, como a peça do breakdown e o seletor de hoje; os quadros do cabeçalho e da lista ficam como diferença aceita, a acertar no Figma na próxima fatia de design. B: como nos quadros: redondo no cabeçalho e na lista, quadrado no seletor; a peça do breakdown muda para aceitar as duas formas
- **Recomendada:** A: a mesma organização com a mesma forma em todas as telas, e a forma que o seletor já usa
- **Resposta:** A: quadrado com cantos arredondados em todo lugar; os quadros do cabeçalho e da lista ficam como diferença aceita, a acertar no Figma na próxima fatia de design
- **Respondida em:** 2026-12-15T22:07:55Z
- **Impacto:** breakdown.md, Pontos de conflito, Peças comuns da onda 2; planos da 05 e da 06

## Q-012 · gate · plan
- **Quando:** 2026-12-15T21:35:37Z
- **Texto:** Aprovar a onda 2 da 004-organizacao-redesign: (1) o design da 01-design no arquivo Figma andaime-ai (36 quadros de 1440, 8 de 390 e os dois e-mails; report.md da task), com as pendências dela: Convidar e os menus '⋯' visíveis no quadro sem JavaScript (Q-01-001), o aviso sem JavaScript como parágrafo simples, os textos novos sem fonte no repositório, Cancelar nos diálogos e Voltar no de cancelar convite, 'Zona de perigo' encostada na borda das abas no celular, o cartão sem botão com pouco respiro, as páginas no modo Dark e as versões nomeadas a conferir no histórico; (2) o contrato corrigido da 05-web-area (rota bloqueante, OrganizationTab, readOrganization, organizationTabPath, not-found um nível acima, aviso lido pela página) e os planos da 05-web-area e da 06-web-organizacoes, com as Ações ⚠️ previstas do plano da 05; (3) a regra nova de apps/web nas Convenções do context.md (a área da organização como rota bloqueante); (4) a lista vazia sem o botão do título, como no quadro e nas tarefas, e não 'no topo em toda página' da O13; modelos: implementador 'claude opus 5.5 medium effort' e verificador 'claude opus 5.5 high effort'.
- **Gate:** wave-2
- **Resposta:** Aprovo
- **Respondida em:** 2026-12-15T22:07:55Z

## Q-013 · instrucao · plan
- **Quando:** 2026-12-15T23:20:20Z
- **Texto:** Brief de /mass-spec-ai em 2026-12-15, com a onda 2 integrada (05-web-area e 06-web-organizacoes em merged): 'prossiga'. Instrução para a spec ativa: seguir para o planejamento da onda 3 (07-web-membros e 08-web-zona-de-perigo). Não é a aprovação do gate da onda 3, que é perguntado à parte.

## Q-014 · gate · plan
- **Quando:** 2026-12-15T23:24:41Z
- **Texto:** Aprovar a onda 3 da 004-organizacao-redesign: os contratos e os planos da 07-web-membros e da 08-web-zona-de-perigo, com as Ações ⚠️ previstas de cada plano, e as mudanças no breakdown.md (Pontos de conflito). (1) 07: a aba Membros vira um fluxo só, members/, que junta a lista, change-role/ e remove-member/; Salvar do diálogo de papel desabilitado enquanto o papel não muda; forbidden e member_not_found continuam redirecionando para a página, as outras recusas ficam no diálogo; a remoção passa a esperar 30 s pela API, que envia o e-mail antes de responder; appendPage genérico na raiz, usado também por list/. (2) 08: três fluxos, leave/, transfer/ e delete/; o campo Novo proprietário abre com o primeiro candidato na ordem dos emails; o nome da exclusão conferido letra por letra, só no navegador; 404 na exclusão tratado como excluída; texto novo do already_owner, 'Este membro já é proprietário da organização.'. (3) Nas duas: os títulos novos dos alertas de erro dos diálogos ('Não foi possível mudar o papel', '... remover o membro', '... sair da organização', '... transferir a propriedade', '... excluir a organização'); o FieldSelect das tarefas vira peça de components/form/, movido igual pelas duas (peça comum da onda 3); e2e fora das listas do breakdown: organization-detail e organization-invitations na 07, active-organization-changes na 08. Modelos: implementador 'claude opus 5.5 medium effort' e verificador 'claude opus 5.5 high effort'.
- **Gate:** wave-3
- **Resposta:** aprovado, mas nao implemente ainda.
- **Respondida em:** 2026-12-15T23:25:17Z
- **Impacto:** tasks/07-web-membros/plan.md, tasks/08-web-zona-de-perigo/plan.md, breakdown.md Pontos de conflito, .mass-spec/context.md Descoberta

## Q-015 · pergunta · plan
- **Quando:** 2026-12-16T00:58:45Z
- **Texto:** Centralização do alert-dialog.tsx. A correção da onda 3 (commit 16af8e0) tirou o transform do dialog.tsx, porque ele deslocava a lista de um Select dentro do diálogo; o alert-dialog.tsx continua centralizado com translate. Hoje nenhum AlertDialog tem Select, então não há defeito visível.
- **Opções:** A: aplicar a mesma centralização no alert-dialog.tsx na 09-web-convites, num commit próprio: os dois diálogos ficam iguais e a documentação registra uma mudança só; custo: mais um componente shadcn mudado à mão. B: deixar o alert-dialog.tsx como está; custo: os dois diálogos centralizam de formas diferentes, e um Select num AlertDialog futuro abre deslocado
- **Recomendada:** A: é uma linha, remove o defeito latente e mantém os dois diálogos iguais
- **Resposta:** A: aplicar a mesma centralização no alert-dialog.tsx na 09-web-convites
- **Respondida em:** 2026-12-16T01:04:30Z
- **Impacto:** tasks/09-web-convites/plan.md, Fora do fluxo e Ações ⚠️ previstas

## Q-016 · pergunta · plan
- **Quando:** 2026-12-16T00:58:45Z
- **Texto:** ConfirmCard (apps/web/src/components/confirm/). Com o cancelamento de convite virando diálogo na 09-web-convites, nenhuma tela usa mais o ConfirmCard, a confirmação por parâmetro na URL.
- **Opções:** A: remover o componente e o teste dele na 09, num commit próprio; a documentação (componentes.md, organizacoes.md, arquitetura.md) é acertada na fase integrate. B: manter o componente sem uso, para um projeto que parta do template e queira confirmação sem JavaScript
- **Recomendada:** A: código sem uso num template vira padrão copiado; o padrão da spec é o diálogo
- **Resposta:** A: remover o ConfirmCard na 09-web-convites
- **Respondida em:** 2026-12-16T01:04:30Z
- **Impacto:** tasks/09-web-convites/plan.md, Fora do fluxo e Ações ⚠️ previstas

## Q-017 · gate · plan
- **Quando:** 2026-12-16T00:58:45Z
- **Texto:** Aprovar a onda 4 da 004-organizacao-redesign: o plano da 09-web-convites (tasks/09-web-convites/plan.md; a task não tem contrato), com as Ações ⚠️ previstas dele (o convite sem refresh no email_delivery_failed, as recusas do Reenviar no aviso da aba, os textos novos 'Não foi possível cancelar o convite' e 'Ações do convite para <email>', o Papel do diálogo pelo roleBadgeLabel, a saída do título 'Convites pendentes', o DialogError na raiz da feature, a página da aba Membros, o e2e organization-roles, e as duas perguntas desta rodada sobre o alert-dialog.tsx e o ConfirmCard), e a Descoberta 'plan, onda 4' do context.md, sem regra nova em Convenções. Modelos: implementador 'claude opus 5.5 medium effort', verificador 'claude opus 5.5 high effort'. Pendências da onda 3 aceitas como estão: o diálogo mais alto que a janela transborda só para baixo; o e-mail do aviso de transferência por um campo oculto por candidato.
- **Gate:** wave-4
- **Resposta:** Aprovo, mas não implemente
- **Respondida em:** 2026-12-16T01:04:30Z

## Q-018 · instrucao · plan
- **Quando:** 2026-12-16T01:04:30Z
- **Texto:** Dada pelo usuário junto com a aprovação do gate wave-4 (Q-017): 'Aprovo, mas não implemente'. A onda 4 está aprovada, mas a 09-web-convites não entra em implementação: nada de transition --to implement, worktree ou disparo de implementador até o usuário mandar seguir.

## Q-019 · pergunta · implement
- **Quando:** 2026-12-16T01:07:10Z
- **Texto:** Início da implementação da onda 4 (09-web-convites). O gate wave-4 (Q-017) foi aprovado com 'Aprovo, mas não implemente' (Q-018: nada de transition --to implement, worktree ou disparo até o usuário mandar seguir). Em seguida o usuário limpou o contexto e chamou /mass-spec-ai sem brief. Nesta sessão o orquestrador rodou transition --to implement (commit 9b9765c) seguindo o next do status, antes de ler a Q-018; nenhuma worktree foi criada e nenhum implementador foi disparado. A chamada sem brief é a ordem de seguir?
- **Opções:** A: sim, implementar a onda 4 agora. B: não; a fase volta para plan, se o CLI permitir, e a onda 4 espera
- **Recomendada:** A: a skill, sem brief, retoma pelo next, e o único passo pendente da spec é implementar a onda 4
- **Resposta:** A: implementar a onda 4 agora
- **Respondida em:** 2026-12-16T01:07:32Z

## Q-020 · pergunta · implement
- **Quando:** 2026-12-16T01:07:10Z
- **Texto:** Onda 4 tem uma task só (09-web-convites): ela roda numa worktree própria ou na worktree principal?
- **Opções:** A: na worktree principal, direto na branch spec/004-organizacao-redesign, sem merge. B: numa worktree própria, com a branch task/004-organizacao-redesign/09-web-convites e merge na branch da spec, como nas ondas anteriores
- **Recomendada:** A: com uma task só não há paralelismo a isolar, e sai o passo de merge
- **Define:** single_worktree=main
- **Resposta:** A: na worktree principal
- **Respondida em:** 2026-12-16T01:07:32Z

## Q-021 · decisao · integrate
- **Quando:** 2026-12-16T02:15:40Z
- **Texto:** Fase integrate, documentação: além dos documentos do Plano de integração do breakdown.md, entrou o ADR 0024 (docs/adr/0024-servir-a-area-da-organizacao-como-rota-bloqueante.md), que registra como accepted a decisão da Q-010; a skill adr-writer pede o registro de decisão de arquitetura difícil de reverter (AGENTS.md, Documentação). Não mudado, para o usuário decidir no gate final: apps/web/AGENTS.md ainda enuncia a regra do <Suspense> sem a exceção da rota bloqueante.

## Q-022 · gate · integrate
- **Quando:** 2026-12-16T03:30:39Z
- **Texto:** Aprovar a entrega final da 004-organizacao-redesign: os 36 cenários (CA-01 a CA-36) atendidos na rodada 02 da integração (reviews/round-02.md, report.md), no commit 9f68d26 da branch spec/004-organizacao-redesign, com todos os checks com saída 0. A rever: os caminhos críticos e as decisões do orquestrador de 'O que revisar' do report.md (entre elas a Q-021, o ADR 0024); as observações do verificador que não reprovam (o título do PR precisa do '!'; a 390px 'Zona de perigo' fica cortada na borda das abas, pendência aceita na Q-012); e os pontos do agente de documentação que ficaram sem mudança (JSDoc de deleteSentBy sobre deleteAllOf; nome do teste 'two owners transfer to each other'; comentário do topo de fake-api.ts com a ordem antiga; leave/, transfer/ e delete/ sem o DialogError; borda do botão 'Ver suas organizações' no tema claro, não conferida).
- **Gate:** final
- **Resposta:** Aprovo
- **Respondida em:** 2026-12-16T04:04:07Z

## Q-023 · pergunta · integrate
- **Quando:** 2026-12-16T03:30:39Z
- **Texto:** Lições da 004 que sobem para a seção Lições do .mass-spec/context.md (report.md, Lições): (1) texto que vem de um quadro do Figma e é implementado antes do gate do design é conferido contra o quadro aprovado no merge da onda seguinte, e o teste afirma o texto do quadro; (2) script de evidência da pilha real que grava contas ou cookies de sessão em evidence/support/ é limpo antes do commit, ou guarda o estado fora da pasta da spec.
- **Opções:** A: as duas. B: só a (1). C: só a (2). D: nenhuma
- **Recomendada:** A: as duas custaram rodada ou risco nesta spec e valem para qualquer spec com design ou pilha real
- **Resposta:** A: as duas (Texto do Figma e Estado das evidências)
- **Respondida em:** 2026-12-16T04:04:07Z

## Q-024 · pergunta · integrate
- **Quando:** 2026-12-16T03:30:39Z
- **Texto:** apps/web/AGENTS.md enuncia 'Um componente dinâmico fica dentro de <Suspense>' sem a exceção da rota bloqueante da área da organização (Q-010, ADR 0024, docs/web/reference/arquitetura.md). Acrescentar a exceção ao arquivo de instruções?
- **Opções:** A: acrescentar uma linha com a exceção, apontando para docs/web/reference/arquitetura.md, seção Rota bloqueante, num commit docs(agents) na branch da spec. B: deixar o AGENTS.md como está
- **Recomendada:** A: sem ela, um agente que lê só o AGENTS.md trata a área como violação da regra ou a 'conserta' com <Suspense>
- **Resposta:** A: acrescentar a exceção ao apps/web/AGENTS.md
- **Respondida em:** 2026-12-16T04:04:07Z
