# Perguntas e instruções: 003-tarefas-redesign / 02-api

Escrito só pelo comando `question`. Não edite à mão.

## Q-02-001 · pergunta · plan
- **Quando:** 2026-12-15T02:09:18Z
- **Texto:** Divergência do Drizzle Kit (AGENTS.md, Fontes de consulta): o responsável vira uma FK composta (organization_id, assignee_id) para organization_members com ON DELETE SET NULL (assignee_id). O Drizzle Kit gera SET NULL sem a lista de colunas (zeraria também organization_id, NOT NULL), então o migration.sql é editado à mão, com comentário, como no precedente 20261203193726. Alternativas: FK simples para users e a feature organizations limpando o responsável ao tirar o vínculo (ciclo organizations→tasks, ou um evento com dependência nova) e consulta antes para o 422 (com corrida); ou um trigger SQL escrito à mão.
- **Opções:** (a) FK composta com o migration.sql editado | (b) FK simples e limpeza na aplicação por evento | (c) trigger SQL
- **Recomendada:** (a)
- **Resposta:** (a) FK composta com o migration.sql editado só na linha ON DELETE SET NULL ("assignee_id"), com comentário. Exclusão lógica do vínculo foi considerada e descartada: muda a feature organizations, reabre a corrida do 422 e contradiz a G7.
- **Respondida em:** 2026-12-15T02:17:33Z
- **Impacto:** tasks/02-api/plan.md
