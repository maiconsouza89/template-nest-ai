# Perguntas e instruções: 001-tasks / 07-excluir-tarefa

Escrito só pelo comando `question`. Não edite à mão.

## Q-07-001 · decisao · implement
- **Quando:** 2026-12-10T23:28:02Z
- **Texto:** A revisão automática de segurança do commit 21bcb17 apontou content-spoofing (médio) em apps/web/src/features/tasks/list/task-list-notice.ts: o título do aviso 'Tarefa <título> excluída' vem da query string, então um link montado por terceiros mostra um aviso com texto arbitrário. Sem mudança nesta rodada: é o desenho aprovado no plano da 07 e o padrão do repositório (docs/web/reference/organizacoes.md, Avisos da página), o título aparece só como texto (sem XSS, com e2e do título forjado) e o mesmo vale para o aviso task-created da 05. Fica para o usuário decidir no gate final se troca o padrão (cookie flash ou limite de tamanho), o que mudaria também os avisos de organizações.
