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
- **Resposta:** _pendente_
- **Impacto:** apps/web (FieldSelect dos seletores de pessoa)
