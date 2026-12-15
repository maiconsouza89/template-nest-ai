# Perguntas e instruções: 003-tarefas-redesign

Escrito só pelo comando `question`. Não edite à mão.

## Q-001 · brief · discover
- **Quando:** 2026-12-15T01:48:07Z
- **Texto:** Próxima fatia do roteiro do redesign (spec 002-redesign-saas, questions.md, brief Q12, Q14, Q15, Q19, Q22): Tarefas. Decisões da conversa de grilling de 2026-12-14 (G1 a G23). G1. Glossário: 'Task da spec' (unidade do breakdown do mass-spec-ai) e 'Task do Turborepo' (antiga 'Task'); 'task' sozinho não se usa nos documentos (já registrado em docs/glossario.md, não commitado). G2. O design no Figma (arquivo andaime-ai, fileKey 8SjHWJkycDnfMhSkUfLpI2) é uma task da spec: um implementador desenha pelo MCP do Figma, um verificador que não desenhou confere, e depois há o gate do usuário; as tasks de código começam só depois. Isso reverte a Q-002 da spec 002. G3. Os cenários do spec.md vêm primeiro (das Q14, Q15, Q19 do brief da 002); o design os atende; mudança de cenário que o design exija volta ao usuário. Reverte a Q-003 da 002 (spec só depois do design). G4. G2 e G3 valem para todas as fatias seguintes (organização, conta, upload), registradas no .mass-spec/context.md, seção Convenções; a skill não muda (o CLI aceita task sem áreas, com 'Sem contrato' ou contrato próprio, e dependência por merge: a task de design fica sozinha na onda 1 e o gate da onda 2 é a aprovação do design). G5. Escopo: busca, filtro por status, ordenação, contagem por status e responsável, na API e no web, numa spec só. G6. Autor e responsável aparecem com avatar com a inicial do email e o email (cortado com reticências e tooltip na tabela) até a fatia Conta trazer o nome. G7. Responsável: opcional (a tarefa nasce sem, salvo escolha); qualquer membro da organização no momento da escolha (não membro: 422); qualquer membro muda; quando o responsável sai, é removido ou tem a conta excluída, a tarefa fica sem responsável; PATCH aceita assigneeId: null para tirar. É um módulo de exemplo do template: na dúvida, o caminho mais simples que mostre o padrão. G8. Prazo com o DatePicker do shadcn (Popover + Calendar), novo no Figma e no código. G9. Calendar para a data e um campo de hora ao lado, opcional e vazio por padrão; sem hora, o prazo é 23:59 no horário de Brasília. G10. /tasks/new passa a precisar de JavaScript, com <noscript> 'Para criar uma tarefa, ligue o JavaScript do navegador.' e entra na lista de exceções de docs/web/reference/arquitetura.md. G11. Busca ?q=: só no título, contém, sem diferenciar maiúsculas (ILIKE), acentos contam (sem unaccent), vale junto com status e cursor, até 200 caracteres, vazio é não buscar; no web, aplica ao enviar (Enter ou botão), não a cada tecla. G12. Ordenação ?sort=: Mais recentes (padrão, criação desc), Mais antigas (criação asc), Prazo mais próximo (com prazo primeiro, sem prazo no fim); o cursor carrega o campo da ordenação e o id. G13. Contagem: rota GET /tasks/counts?q= com { all, todo, doing, done }, respeita a busca e ignora o status; a resposta paginada da lista não muda; contagem exata, uma query com group by. G14. Sem filtro por responsável nesta spec. G15. Seletor de responsável: Select do shadcn com 'Sem responsável' no topo e os membros pelo email; o web pede uma página de 100 membros; mais de 100 é limite documentado do exemplo. G16. A resposta da tarefa traz author: { id, email } | null e assignee: { id, email } | null; createdBy sai (quebra de contrato, commit com !, pnpm generate); a entrada usa assigneeId. G17. Uma task da spec de design só, com computador (1440) e celular (390). G18. O verificador do design confere: (1) cada cenário tem o frame que o mostra (tabela cenário → nome do frame e node id); (2) os estados da Q19 da 002 por tipo de página no computador (formulário: padrão, inválido, enviando, erro do servidor; lista: com dados, carregando, vazia de primeiro uso, vazia por busca, carregar mais; detalhe: padrão, sem opcionais, diálogo de exclusão, não encontrada) e no celular o padrão de cada página e os estados em que o layout muda; (3) convenções do arquivo (frame Conventions, nomes 'página / estado / 1440', instâncias dos componentes sem desanexar, variáveis para cores e espaços); (4) textos em pt-BR com os termos do glossário, rótulos dos cenários iguais nos frames; (5) um frame de cada página no modo Dark; (6) captura de cada frame em evidence/. G19. O contract.md da task de design lista os frames que ela expõe pelo nome, com o cenário de cada um; o report.md dela registra o node id de cada frame; frame a mais ou a menos é mudança de contrato. G20. 'Carregar mais' acrescenta as próximas 20 abaixo por Server Action; a URL guarda só aba, busca e ordenação, sem cursor; recarregar volta às 20 primeiras. G21. /tasks/<id> abre em leitura com o botão Editar, que troca para o formulário por ?edit=1; Salvar e Cancelar voltam a /tasks/<id>; excluir por Alert Dialog na página, sem mudar a URL; ?delete=1 deixa de existir; depois de excluir, /tasks com o aviso de hoje. G22. Vencido: prazo passou e status não é done; 'agora' é o instante em que o servidor monta a página; vermelho (--destructive) e o texto 'Vencido'; na tabela, na lista do celular e no detalhe. G23. O bug #79 (convite com a API fora do ar) fica fora. Fora também: filtro por responsável, Combobox de membros, busca sem acentos, ordenação por título, e-mail ou notificação ao atribuir. Inventário do Figma em 2026-12-14: não há telas de tarefas; o F09 Notas está na página Arquivo (modelo de estados); existem Table (colunas Título, Status, Responsável, Prazo), Empty ('Nenhuma tarefa ainda'), InputGroup de busca ('Buscar tarefas'), Badge, Tabs, Alert Dialog, Avatar, Select; faltam Calendar, DatePicker, Popover; 'Carregar mais' é um Button outline fora da tabela. O termo Responsável entra no glossário na entrega.

## Q-002 · decisao · discover
- **Quando:** 2026-12-15T01:48:39Z
- **Texto:** Conflito com a Q-002 da spec 002-redesign-saas: o design no Figma passa a ser uma task da spec (implementador, verificador e gate do usuário), e os cenários do spec.md vêm antes do design (reverte a Q-003 da 002). Decidido com o usuário antes do init (brief, G2 a G4, G17 a G19); vale para todas as fatias seguintes e está no .mass-spec/context.md, Convenções, 'design no Figma'.

## Q-003 · pergunta · specify
- **Quando:** 2026-12-15T01:50:37Z
- **Texto:** Antes de a task de design editar o Figma, salvar uma versão nomeada no histórico do arquivo (como a 'andaime original' da 002), por exemplo 'antes da fatia de tarefas'?
- **Opções:** (a) sim, versão nomeada antes de editar | (b) não; o histórico automático do Figma basta
- **Recomendada:** (a)
- **Resposta:** (a) sim, versão nomeada antes de editar; limite 🚫 da spec.
- **Respondida em:** 2026-12-15T01:51:45Z
- **Impacto:** spec.md, Limites

## Q-004 · pergunta · specify
- **Quando:** 2026-12-15T01:50:37Z
- **Texto:** O campo Status hoje é um <select> nativo. Com /tasks/new precisando de JavaScript, Status passa também ao Select do shadcn, como o Responsável?
- **Opções:** (a) sim, Status e Responsável no Select do shadcn | (b) Status continua nativo; só o Responsável no Select do shadcn
- **Recomendada:** (a)
- **Resposta:** (a) Status e Responsável no Select do shadcn.
- **Respondida em:** 2026-12-15T01:51:58Z
- **Impacto:** spec.md, Premissas, Formulário

## Q-005 · pergunta · specify
- **Quando:** 2026-12-15T01:50:37Z
- **Texto:** Um prazo às 23:59 de Brasília aparece só com a data (dd/mm/aaaa), e o campo de hora volta vazio ao editar; outra hora aparece com data e hora (dd/mm/aaaa hh:mm). Assim, quem escolhe 23:59 de propósito também vê só a data.
- **Opções:** (a) sim, 23:59 é 'sem hora' na tela | (b) mostrar sempre a hora, inclusive 23:59
- **Recomendada:** (a)
- **Resposta:** (a) 23:59 de Brasília aparece só com a data e o campo de hora volta vazio ao editar.
- **Respondida em:** 2026-12-15T01:52:10Z
- **Impacto:** spec.md, Premissas, Prazo

## Q-006 · pergunta · specify
- **Quando:** 2026-12-15T01:50:37Z
- **Texto:** Salvar a edição volta a /tasks/<id>, em leitura, com o aviso 'Tarefa salva' na página (hoje o aviso fica dentro do formulário, que continua aberto)?
- **Opções:** (a) sim, volta à leitura com o aviso | (b) continua no formulário com o aviso, como hoje
- **Recomendada:** (a)
- **Resposta:** (a) Salvar volta a /tasks/<id>, em leitura, com o aviso 'Tarefa salva'.
- **Respondida em:** 2026-12-15T01:52:26Z
- **Impacto:** spec.md, Premissas, Página da tarefa

## Q-007 · pergunta · specify
- **Quando:** 2026-12-15T01:50:37Z
- **Texto:** Textos novos: 'Sem responsável'; 'Conta excluída' para o autor sem conta; 'Vencido'; 'Nenhuma tarefa ainda' e 'Nenhuma tarefa encontrada', com 'Limpar busca'; 'Escolha um membro da organização' para o 422 assignee_not_member; 'Para criar uma tarefa, ligue o JavaScript do navegador.'. Ficam assim?
- **Opções:** (a) sim, como estão | (b) ajustar (diga quais)
- **Recomendada:** (a)
- **Resposta:** (a) sim, os textos como estão.
- **Respondida em:** 2026-12-15T01:52:36Z
- **Impacto:** spec.md, Premissas

## Q-008 · gate · specify
- **Quando:** 2026-12-15T01:52:40Z
- **Texto:** Aprovar o spec.md da 003-tarefas-redesign: objetivo, premissas (design como task, responsável, resposta com author/assignee, busca, ordenação, contagem, lista, prazo, formulário, página da tarefa), limites e os cenários CA-01 a CA-27.
- **Gate:** spec
- **Resposta:** sim
- **Respondida em:** 2026-12-15T01:52:54Z

## Q-009 · pergunta · breakdown
- **Quando:** 2026-12-15T01:56:23Z
- **Texto:** Duas tasks passam do teto de 5 cenários: 02-api (7: CA-01 a CA-07) e 06-web-tarefa (6: CA-21 a CA-26). Quebrar a 02 em responsável e lista serializaria as duas (mesmos arquivos, mesma regeneração do contrato) e empurraria o web uma onda; o CA-26 (axe nas três páginas) só se completa na última task das páginas. Manter as duas como estão?
- **Opções:** (a) manter as duas | (b) quebrar a 02-api em 02-api-responsavel (CA-01 a CA-04) e 03-api-lista (CA-05 a CA-07), em ondas seguidas | (c) tirar o CA-26 da 06 para uma task própria de acessibilidade
- **Recomendada:** (a)
- **Resposta:** (a) manter as duas acima do teto.
- **Respondida em:** 2026-12-15T01:57:30Z
- **Impacto:** breakdown.json

## Q-010 · gate · breakdown
- **Quando:** 2026-12-15T01:57:30Z
- **Texto:** Aprovar o breakdown da 003-tarefas-redesign: 6 tasks em 3 ondas (01-design e 02-api; 03-web-lista e 04-web-criar; 05-web-lista-ordem e 06-web-tarefa), os contratos de 01 a 04, os pontos de conflito, as decisões transversais e o plano de integração.
- **Gate:** breakdown
- **Resposta:** sim
- **Respondida em:** 2026-12-15T01:59:55Z

## Q-011 · gate · plan
- **Quando:** 2026-12-15T02:17:33Z
- **Texto:** Aprovar contratos e planos da onda 1 (01-design e 02-api), a subseção nova 'apps/api' das Convenções do context.md, as ações ⚠️ previstas da 02-api (cursor opaco em GET /tasks; migration.sql editado, Q-02-001; e2e do web fora das áreas) e os modelos: implementador 'claude opus 5.5 medium effort', verificador 'claude opus 5.5 high effort'.
- **Gate:** wave-1
- **Resposta:** sim
- **Respondida em:** 2026-12-15T02:32:30Z

## Q-012 · pergunta · implement
- **Quando:** 2026-12-15T02:32:33Z
- **Texto:** Destino dos merges da 003-tarefas-redesign: (A) uma branch da spec, spec/003-tarefas-redesign, que vira um PR para você aprovar; (B) direto na main.
- **Opções:** (A) branch da spec e PR | (B) direto na main
- **Recomendada:** (A)
- **Define:** destination=A
- **Resposta:** (A) branch da spec e PR
- **Respondida em:** 2026-12-15T02:33:09Z

## Q-013 · gate · plan
- **Quando:** 2026-12-15T03:34:21Z
- **Texto:** Aprovar a onda 2 da 003-tarefas-redesign: (1) o design da 01-design no arquivo Figma andaime-ai (29 quadros, seção DatePicker; report.md da task), com as pendências dela: tabela de 5 colunas fora do componente Table, os 8 textos novos, a aba 'Concluída' cortada em tasks / 390, o dado 'viagem' no quadro do CA-11, o foco do DatePickerTrigger no escuro, as páginas no modo Dark e a versão nomeada a conferir no histórico; (2) os contratos e os planos da 03-web-lista e da 04-web-criar, com as Ações ⚠️ previstas de cada plano; (3) a descoberta da fase plan no context.md; (4) os modelos: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort.
- **Gate:** wave-2
- **Resposta:** sim, aceito.
- **Respondida em:** 2026-12-15T12:31:51Z

## Q-014 · gate · plan
- **Quando:** 2026-12-15T13:30:51Z
- **Texto:** Aprovar a onda 3 da 003-tarefas-redesign: (1) os planos da 05-web-lista-ordem e da 06-web-tarefa, com as Ações ⚠️ previstas de cada um; (2) o ponto de conflito novo do breakdown.md, 'Peças da raiz da onda 3': as duas tasks criam, iguais, task-status-badge.tsx e task-due.tsx; (3) a descoberta da fase plan da onda 3 no context.md; (4) os modelos: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort. Junto, os resultados da onda 2: 03-web-lista e 04-web-criar aceitas na rodada 1, integradas, regressão verde; desvios delas para revisar (exceção form/ no dependency-cruiser, select.tsx e popover.tsx com container, task-delete.e2e-spec.ts editado pela 03, diferenças visuais pequenas do frame, texto 'Buscar', busca dentro do Suspense, dois casos sem teste na 04).
- **Gate:** wave-3
- **Resposta:** sim (aprova a onda 3 como está: planos da 05 e da 06, o ponto de conflito, a 06 com 6 cenários e os modelos)
- **Respondida em:** 2026-12-15T14:29:58Z

## Q-015 · decisao · integrate
- **Quando:** 2026-12-15T15:28:38Z
- **Texto:** Achados da documentação na integrate, fora do escopo de docs/, para o usuário decidir no gate final: (1) apps/web/src/components/form/form-select.tsx (FormSelect) ficou sem importador, código morto; (2) switch-destination.ts: trocar de organização em /tasks mantém só o status e descarta q e sort, e o comentário ainda cita o cursor da URL; (3) o tooltip do email em task-person.tsx tem um span sem foco como gatilho, só abre com o mouse; (4) a busca por título usa ILIKE sem índice próprio; (5) o tutorial da API manda commitar só apps/api depois de mudar a resposta, sem pnpm generate (já era assim). Dos verificadores: hover de Nova tarefa possivelmente abaixo do AA no tema claro; CA-13 como escrito não separa a ordem por prazo da ordem padrão; trilha do shell diz Tarefas onde o frame diz Tarefa; 401 no findTask sem teste unitário.

## Q-016 · gate · integrate
- **Quando:** 2026-12-15T15:45:31Z
- **Texto:** Aprovar a entrega final da 003-tarefas-redesign: report.md da spec com os 27 cenários (CA-01 a CA-27) atendidos na integração (HEAD a6cea4b), todos os checks passando, documentação e CHANGELOG commitados. Para decidir junto: (a) o e2e do CA-08 com o prazo literal 24/12/2026, que passa a falhar em 24/12/2026 às 23:59; (b) o Vencido com hora que transborda a célula Prazo a 1440px; (c) os itens da Q-015; (d) quais das quatro lições sobem ao context.md.
- **Gate:** final
- **Resposta:** Não aprova ainda: corrigir antes de fechar. Decisões, uma a uma: (1) e2e do CA-08: corrigir agora, ano 2027; (2) Vencido com hora que transborda a célula Prazo a 1440px: corrigir agora, com teste do caso mais largo; (3) FormSelect sem importador: remover agora, com o teste e a citação na documentação; (4) troca de organização em /tasks: manter a aba e a ordenação, descartar a busca, e corrigir o comentário de switch-destination.ts; (5) tooltip do email em task-person.tsx: tornar o gatilho focável pelo teclado, com teste; (6) busca ILIKE sem índice: aceitar como limite documentado, sem mudança; (7) hover do botão primário: medir o contraste nos dois temas e, se falhar, corrigir o estilo e tirar dos e2e o desvio do ponteiro; (8) CA-13: fortalecer só o teste (ordem de criação que separa as ordenações, afirmar antes e depois), sem mudar o spec.md; (9) trilha do topo: manter Tarefas no código, frame registrado como divergente; (10) 401 no findTask: acrescentar o teste unitário; (11) tutorial da API: corrigir o passo com pnpm generate e os arquivos gerados no commit, sem rodar o tutorial inteiro; (12) lições: o usuário respondeu 'Recomende'; a recomendação do orquestrador são as quatro (datas nos e2e, dados que separam a ordem, caso mais largo no design, esperar a lista e não o Skeleton), a confirmar no gate final.
- **Respondida em:** 2026-12-15T16:20:12Z

## Q-017 · instrucao · integrate
- **Quando:** 2026-12-15T16:21:20Z
- **Texto:** O CLI não abre rodada de correção depois da integração verificada (de integrate só se vai a done). O usuário decidiu: as 9 correções da resposta da Q-016 são feitas fora do mass-spec, por um implementador direto na branch spec/003-tarefas-redesign, seguindo o fluxo de entrega do AGENTS.md (/simplify, /code-review, docs, checks), sem verificador nem registro no report.md da spec; depois o usuário aprova a 003 no gate final.

## Q-018 · gate · integrate
- **Quando:** 2026-12-15T16:38:19Z
- **Texto:** Aprovar a entrega final da 003-tarefas-redesign depois das correções da Q-016/Q-017 (commits 4746a2a a 8ab53e9 na spec/003-tarefas-redesign, feitos fora do mass-spec, sem verificador; checks todos exit 0 segundo o implementador: web 644 unitários, int 77, e2e api 193 e web 294). Os 27 cenários foram verificados na integração em a6cea4b. Para decidir junto: (a) as quatro lições a subir ao context.md; (b) a quebra do contrato v1 de tarefas sem versão nova, que o spec.md decidiu só com o commit com ! e o REVIEW.md pede em versão nova; (c) NativeSelect sem uso; duas paradas de Tab a mais por linha da tabela.
- **Gate:** final
- **Resposta:** Aprovada a entrega final. (1) A quebra do contrato v1 de tarefas sem versão nova fica aceita como o spec.md decidiu: exceção consciente à regra do REVIEW.md, porque o único cliente é o web deste repositório, já atualizado, e nada foi lançado. (2) Gravar as quatro lições no context.md. (3) Aprovar e fechar.
- **Respondida em:** 2026-12-15T17:05:24Z
