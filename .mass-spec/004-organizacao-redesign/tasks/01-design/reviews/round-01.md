# Rodada 01 de 01-design

## Veredito

- CA-36: não atendido

## Achados

### 1. O CA-32 não tem quadro que o mostre, e o quadro do aviso sem JavaScript está na aba que não o terá (item 1, cobertura do cenário)

- **Esperado:** o CA-36 pede que "cada cenário de CA-12 a CA-35 que mostra uma tela tem um frame que o mostra". A tela do CA-32 é `/organizations/<id>/members` sem JavaScript: "a página mostra a tabela de membros e 'Para gerenciar a organização, ligue o JavaScript do navegador.'".
- **Observado:** o aviso existe num único quadro, `organization-general / no-javascript / 1440` (node `385:8499`), na aba **Geral** (aba selecionada "Geral"), com o campo Nome e **Salvar**, e sem a tabela de membros. Nenhum quadro de `organization-members / *` traz o aviso. Além de não mostrar o CA-32, esse quadro contradiz o contrato da `05-web-area` (`tasks/05-web-area/contract.md`, Aviso sem JavaScript): "cada aba que tem diálogo o põe acima do conteúdo dela. **A aba Geral não o usa**: o formulário do nome funciona sem JavaScript". Uma task do web que seguir o quadro põe o aviso onde o contrato dela o proíbe, e não tem quadro para a aba onde ele vai.
- **Causa:** o `contract.md` da 01-design já nomeia o quadro na aba Geral (`organization-general / no-javascript / 1440  CA-32: ...`). O implementador seguiu o contrato e avisou a diferença no retorno ("aviso sem JavaScript desenhado na aba Geral (nome do contrato), e o CA-32 fala da aba Membros"). Corrigir exige mudar o contrato (quadro a mais ou a menos é mudança de contrato, `.mass-spec/context.md`, design no Figma).
- **Evidência:** `evidence/CA-36.md`, execução 48 (`check_ca36.py`, saída 1): `FAIL CA-32: um quadro mostra a aba Membros ('/organizations/<id>/members') com a tabela e o aviso sem JavaScript (o aviso só está em ['organization-general / no-javascript / 1440'], na aba Geral, sem a tabela de membros)`; captura `evidence/CA-36-02-385-8499.png` (execução 2).
- **Para corrigir:** o orquestrador leva ao usuário a troca da linha do contrato por `organization-members / no-javascript / 1440  CA-32: a tabela de membros com "Para gerenciar a organização, ligue o JavaScript do navegador." acima dela`, e o implementador troca o quadro `385:8499` por esse (a aba Membros do `owner`, com o aviso acima da busca, como manda o contrato da `05-web-area`). Vale decidir junto se, sem JavaScript, **Convidar** e os menus "⋯" continuam na tela: o `spec.md` só diz que os diálogos precisam de JavaScript e que "as listas e o nome continuam visíveis".

### 2. "Organização não encontrada" com o link de outra página (item 6, convenção da task)

- **Esperado:** o `plan.md`, Convenções: "Os textos que o `spec.md` não muda são os de `docs/web/reference/organizacoes.md`". O `spec.md` (Área da organização no web) manda mostrar "a página de hoje, 'Organização não encontrada'", e o `docs/web/reference/organizacoes.md` (linha do 404) a descreve: "'Organização não encontrada', com 'Ela não existe ou você não é membro dela.' e o link **Ver suas organizações**" (o código de hoje: `apps/web/src/app/(app)/organizations/[organizationId]/not-found.tsx`).
- **Observado:** o quadro `organization / not-found / 1440` (node `385:8279`) tem o título e a descrição certos, mas o botão diz **Ver as tarefas**, o link da `not-found` das tarefas (`apps/web/src/app/(app)/tasks/[taskId]/not-found.tsx`), e o ícone do `Empty` é o de tarefas.
- **Evidência:** `evidence/CA-36.md`, execução 48: `FAIL textos: 'Organização não encontrada' é a página de hoje, com o link 'Ver suas organizações' (385:8279) (faltam: Ver suas organizações; o quadro tem: Ver as tarefas)`; captura `evidence/CA-36-13-385-8279.png` (execução 13).
- **Para corrigir:** no quadro `385:8279`, trocar o texto do botão para "Ver suas organizações" (o link vai a `/organizations`) e, se houver ícone de organização na biblioteca, usá-lo no `EmptyMedia`.
- **Efeito:** pela regra do briefing, uma falha do item 6 torna "não atendido" o cenário que ela afeta; aqui, o CA-36.

### O que passou

Conferido pelo `evidence/figma/check_ca36.py` sobre o `evidence/figma/inventory.json` (lido do Figma pelo MCP, só leitura), execução 48, com 2 falhas (os achados acima) e as demais conferências ok; e por inspeção das 46 capturas (execuções 2 a 47). Todas as capturas saíram no tema Escuro (ver Observação 2).

| Cenário | Quadro no computador (node id) | Também no celular |
|---|---|---|
| CA-12 | `organization-general / owner / 1440` (`385:8255`), `organization-general / member / 1440` (`385:8467`), `organization / not-found / 1440` (`385:8279`) | `organization-general / owner / 390` (`387:12150`) |
| CA-13 | `organization-general / saved / 1440` (`385:8435`): "Organização salva", "Acme Brasil" no cabeçalho, no seletor e no campo | — |
| CA-14 | `organization-general / member / 1440` (`385:8467`): o nome como texto, sem campo nem **Salvar**, "Criada em 01/12/2026" | — |
| CA-15 | `organization-members / owner / 1440` (`385:8531`) | `organization-members / owner / 390` (`387:12365`) |
| CA-16 | `organization-members / row-menu / 1440` (`385:10565`), `dialog-change-role / 1440` (`386:8800`) | — |
| CA-17 | `organization-members / row-menu / 1440`, `dialog-remove-member / 1440` (`386:9560`) | — |
| CA-18 | `organization-members / admin / 1440` (`385:10185`): menu só nas linhas de `member` | — |
| CA-19 | `dialog-invite / 1440` (`386:8040`) | — |
| CA-20 | `dialog-invite / error / 1440` (`386:8420`) | — |
| CA-21 | `organization-members / search-empty / 1440` (`385:10945`) | — |
| CA-22 | `organization-members / loading-more / 1440` (`385:11325`) | — |
| CA-23 | `organization-invitations / 1440` (`385:8563`) | `organization-invitations / 390` (`387:12580`) |
| CA-24 | `dialog-cancel-invitation / 1440` (`386:9940`), `organization-invitations / empty / 1440` (`386:7553`) | — |
| CA-25 | `organization-danger / member / 1440` (`386:7477`), `dialog-leave / 1440` (`386:10087`) | — |
| CA-26 | `dialog-leave / only-owner / 1440` (`386:10116`) | — |
| CA-27 | `organization-danger / owner / 1440` (`385:8595`), `dialog-transfer / 1440` (`386:10154`) | `organization-danger / owner / 390` (`387:12795`), `dialog-transfer / 390` (`387:14086`) |
| CA-28 | `organization-danger / no-eligible / 1440` (`386:7515`) | — |
| CA-29 | `dialog-delete / empty / 1440` (`386:10192`), `dialog-delete / typed / 1440` (`386:10230`), `organizations / deleted / 1440` (`385:5321`) | `dialog-delete / typed / 390` (`387:14130`) |
| CA-30 | `organizations / 1440` (`384:4072`) | `organizations / 390` (`387:11916`) |
| CA-31 | `organizations / empty / 1440` (`385:4709`) | — |
| CA-32 | **nenhum** (achado 1) | — |
| CA-33 | sem quadro, por decisão (O14 do brief; Observação 7) | — |
| CA-34 | — (celular) | `organization-members / owner / 390` (`387:12365`): sem tabela, Bia com email, "Membro", "Desde 01/12/2026" e o "⋯" |
| CA-35 | contraste dos pares de texto do Semantic ≥ 5,6 no Claro e ≥ 4,93 no Escuro (o menor, `muted-foreground` sobre `muted`) | — |

- **Contrato:** os 36 quadros de 1440 e os 8 de 390, nem mais nem menos, na grafia do "Conventions" (Observação 1). Os quadros `new-organization / 1440` (`385:5627`), `new-organization / invalid / 1440` (`385:5658`), `.../ submitting` (`385:5690`), `.../ failed` (`385:5721`), `organizations / loading / 1440` (`385:4403`), `organizations / failed / 1440` (`385:5015`), `organization-members / member / 1440` (`385:9805`), `dialog-change-role / step-down / 1440` (`386:9180`) e `new-organization / 390` (`387:12131`) também batem com a descrição do contrato. Nenhum componente novo: a página Componentes já tinha o Dialog (`123:387`) e o DropdownMenu (`128:843`), e não tem nó criado nesta fatia.
- **Estados da Q19 (spec 002):** lista (com dados, carregando com Skeleton, vazia, erro da API), formulário (padrão, inválido, enviando, erro do servidor), área (padrão por papel, salvo, busca sem resultado, carregar mais, vazia, não encontrada) e diálogos (padrão, erro, desabilitado e habilitado); no celular, o padrão de cada página do contrato e os layouts que mudam (listas de duas linhas, ações empilhadas no diálogo).
- **Conventions:** nenhum nó com `detachedInfo`; nenhum preenchimento, contorno, respiro, espaço, raio ou texto sem variável ou estilo, nem dentro das instâncias; nenhum quadro fixa modo; larguras 1440/390 e alturas mínimas 900/844; as Sections novas abaixo das existentes, com preenchimento ligado a variável, uma linha por tela com o quadro da rota no começo.
- **O texto mais largo de cada célula:** o nome "Instituto de Pesquisa e Desenvolvimento Tecnológico do Vale do Paraíba", os emails `mariana.albuquerque.figueiredo@consultoria-exemplo.com.br` e `roberta.vasconcelos.nogueira@consultoria-exemplo.com.br`, o badge "Administrador" e as datas cabem: os longos cortados com reticências (`textTruncation` ENDING), o email inteiro no `TooltipContent`, e nenhum texto passa da borda da `TableCell` nem, no celular, da borda do quadro.
- **E-mails:** `member-removed` (`331:254`): "Você foi removido da Acme", "ana@example.com removeu você da organização Acme."; `ownership-transferred` (`331:214`): "Você agora é proprietário da Acme", "ana@example.com passou a você a propriedade da organização Acme." e o botão **Abrir a organização**. O `title` é o assunto, como nos outros e-mails do arquivo e nos `subject` da API. Nenhum nó novo na página E-mails.
- **Limites:** o diff do commit avaliado (`1e2f9d3..f521481`) só toca `.mass-spec/004-organizacao-redesign/tasks/01-design/` (o briefing de implementação e o `state.json`): nenhum arquivo do repositório nem teste mudou; nenhuma ação ⚠️. Marca, Fundamentos, Arquivo e E-mails não têm nó criado nesta fatia (nenhum id a partir de `380:`).
- **Checks** (rodados por mim na worktree, no commit `f521481`): `pnpm lint` saída 0 (6 tasks); `pnpm build` (como `pnpm exec turbo run build --force`, depois de apagar `apps/web/.next`, pela Lição da 002) saída 0; `pnpm test` saída 0 (API 14 arquivos e 121 testes, web 91 arquivos e 644 testes); `pnpm test:int` saída 0 (9 arquivos, 77 testes); `pnpm test:e2e` (com `E2E_WEB_PORT=3913 E2E_FAKE_API_PORT=4913`, por haver outras sessões em paralelo) saída 0 (API 7 arquivos e 193 testes; web 295 testes Playwright).

## Observações de convenção

1. **Quadros escuros e quadro da rota sem `default`.** Os cinco quadros `... / 1440 / dark` do contrato não existem, e os quadros das rotas se chamam `organizations / 1440`, `new-organization / 1440`, `organization-invitations / 1440`, `dialog-invite / 1440` etc., sem `default`. É o que o "Conventions" (`154:7`) manda ("O quadro da rota continua sem o estado"; "O tema escuro é o mesmo quadro, com o modo Dark da coleção Semantic escolhido na página, sem quadro duplicado"), e o contrato aceita a grafia dele. O `report.md` deve dizer a diferença, como na 003.
2. **Páginas no modo Dark.** As páginas Telas no computador e Telas no celular (e a E-mails) estão com o modo Dark da coleção Semantic escolhido na página (`VariableCollectionId:24:2` = `24:1`). Todas as capturas saíram no escuro; não fiz capturas no Claro para não editar o arquivo. Quem abrir o arquivo no gate verá tudo no escuro.
3. **Tabelas montadas sem a `TableRow` e a `TableHeader` da biblioteca.** As linhas são quadros `TableRow`/`TableHeader` com instâncias de `TableHead` e `TableCell`, sem desanexar nada, como na 003.
4. **Textos sem fonte no repositório**, novos para estados novos, que as tasks do web vão copiar: "Crie uma organização para dividir as tarefas com outras pessoas."; "Nenhum email da organização tem “zz”."; "Os convites aparecem aqui até serem aceitos ou vencerem."; "Convidar para a Acme" e "A pessoa recebe um e-mail com o link do convite, que vence em 7 dias."; "Corrija o campo para convidar"; "Mudar papel de `<email>`", "Escolha o papel de `<email>` na Acme.", "Escolha o seu papel na Acme." e "Você passa a ser administrador e deixa de poder mudar papéis, transferir e excluir a Acme."; "`<email>` deixa de ver as tarefas e os membros da Acme e recebe um e-mail avisando."; "O link do convite deixa de funcionar."; "Transferir a propriedade da Acme", "Quem você escolher vira proprietário, e você passa a ser administrador." e "Novo proprietário"; "Excluir a Acme?" e "Digite Acme para confirmar"; as explicações dos três cartões da Zona de perigo; "Desde `<data>`", "`<n>` membros" e "Vence em `<data>`" no celular; os parágrafos dos dois e-mails. Vale o usuário confirmar no gate.
5. **Botões de cancelar dos diálogos.** Remover, Sair, Mudar papel, Transferir e Excluir usam **Cancelar**, como o `AlertDialog` das tarefas (`docs/web/reference/tarefas.md`, Excluir); a confirmação de hoje usava **Voltar** (`docs/web/reference/organizacoes.md`). O de cancelar convite mantém **Voltar**, para não ter "Cancelar" ao lado de "Cancelar convite".
6. **O que o contrato descreve e o quadro não abre:** em `organization-members / admin / 1440`, o menu do `admin` não está aberto, então "só com Remover da organização" não aparece; não há quadro da busca com resultado (CA-21, "só bianca@example.com"; o contrato só pede `search-empty`) nem da Zona de perigo depois de transferir (CA-27, cabeçalho "Administrador" sem os cartões de transferir e excluir; o `organization-danger / member / 1440` mostra o mesmo layout com "Membro").
7. **CA-33 sem quadro.** O CA-36 cita "cada cenário de CA-12 a CA-35 que mostra uma tela", e o CA-33 mostra uma (o cartão do convite com o alerta). A O14 do brief tira o bug #79 do Figma, e o contrato não o lista; não contei contra a task, mas o `spec.md` diz mais do que a decisão.
8. **Abas no celular.** Em `organization-general / owner / 390` e nas outras abas de 390, "Zona de perigo" encosta na borda direita da lista de abas, sem respiro, como sinal da rolagem horizontal do plano.
9. **Cartão sem botão.** Em `organization-danger / no-eligible / 1440` (`386:7515`), a explicação "Convide alguém ou promova um membro antes de transferir." fica quase sem respiro embaixo, colada à borda do cartão.
10. **Dados de exemplo.** Nos quadros, Bia é `owner` (como no plano), e nos CA-16 e CA-17 ela é `member`; os rótulos dos cenários estão iguais.
11. **Versão nomeada antes da edição.** O MCP do Figma não lê o histórico de versões; o retorno do implementador cita as versões "antes da fatia de organização" e "fatia de organização desenhada (01-design, rodada 01)". Não confirmei; confirmei só que Marca, Fundamentos, Arquivo, Componentes e E-mails não têm nó criado nesta fatia.
12. **Teste do cenário.** Por ser uma task só de Figma, não há teste no repositório; o teste do CA-36 é o `evidence/figma/check_ca36.py` sobre o inventário lido do arquivo, mais as capturas.
