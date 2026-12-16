# Perguntas e instruções: 005-conta-redesign / 07-web-pessoas

Escrito só pelo comando `question`. Não edite à mão.

## Q-07-001 · pergunta · plan
- **Quando:** 2026-12-16T16:00:12Z
- **Texto:** O campo Responsável e o seletor de 'Transferir a propriedade' não têm quadro no Figma com o nome. O plano os faz com duas linhas por opção (nome, email) e, no gatilho, nome e email na mesma linha, com um description opcional no FieldSelect. Segue sem quadro?
- **Opções:** A: seguir como o plano propõe | B: desenhar os quadros antes (a 07 espera)
- **Recomendada:** A
- **Resposta:** A: seguir o plano. Na lista, nome e email embaixo; no gatilho, nome e email na mesma linha; description opcional no FieldSelect. Se o Base UI exigir mudar src/components/ui/select.tsx, a task para e pergunta.
- **Respondida em:** 2026-12-16T17:18:31Z
- **Impacto:** tasks/07-web-pessoas/plan.md

## Q-07-002 · pergunta · implement
- **Quando:** 2026-12-16T18:52:48Z
- **Texto:** Nos seletores de Responsável e de novo proprietário, 'Sem nome' não fica cinza e, no gatilho, o email usa a cor normal do texto (a cor esmaecida reprovou no contraste do axe no tema escuro, 4.29). O spec.md, Pessoas no web, pede 'Sem nome' em cinza. Aceita o desvio?
- **Opções:** A: aceitar como está | B: corrigir (uma task de correção ajusta a cor até passar no axe)
- **Recomendada:** A
- **Resposta:** A: aceitar como está. Nos seletores de pessoa, 'Sem nome' e o email do campo fechado usam a cor normal do texto, que passa no axe nos dois temas; desvio aceito do spec.md, Pessoas no web.
- **Respondida em:** 2026-12-16T19:06:23Z
- **Impacto:** apps/web (FieldSelect dos seletores de pessoa)

## Q-07-003 · decisao · plan
- **Quando:** 2026-12-16T19:08:00Z
- **Texto:** (Reregistrada: a primeira, Q-07-003, ficou na worktree da task, removida depois do merge.) Merge da 07-web-pessoas sobre a integração com a 05 e a 06. (1) apps/web/test/e2e/support.ts: os blocos de helpers da 06 e da 07, um depois do outro. (2) apps/web/test/fake-api.ts: saiu o stub e o cast da 07 em POST /__invitations e ficou o controle da 05 (Plano de integração). (3) Conflito semântico que o git não acusou: a 05 deixou a célula 'Convidado por' vazia sem remetente, só para o web compilar, e essa linha prevaleceu sobre o desenho da 07; restaurei <Person person={invitation.invitedBy} /> em invitation-table.tsx e invitation-cards.tsx, para 'Conta excluída' aparecer (CA-30). (4) Em consequência, o teste de unidade da 05 em invitation-table.spec.tsx, 'leaves who invited empty', passou a se chamar 'shows the account that invited and was deleted' e a afirmar 'Conta excluída'; o breakdown não descreve essa mudança de asserção. Regressão: test (API 181, web 852), test:int (101), test:e2e (API 272, web 363), lint e build com saída 0.
