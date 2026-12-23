# Rodada 01 de 06-limpar-tarefas

## Veredito

- CA-18: atendido
- CA-19: atendido

## Achados

Nenhum.

## Observações de convenção

- O título do aviso como texto na lista (`task-delete`: "shows the title of the notice as text") é provado pelo `TaskNotice` da página da tarefa, em `detail/task-notice.spec.tsx`. O `task-list-view.spec.tsx` troca o `NoticeToast` por um mock. A prova vale para as duas páginas porque ambas passam o texto ao mesmo `NoticeToast`, que é onde a quebra 11 foi feita. Se a lista deixar de usar esse componente, a regra fica sem prova nela.
- O formulário de criar mantém três erros de campo no e2e, e o de editar, dois e mais o alerta do email. O motivo está em `evidence/inventory.md`: cada um desses testes é dono de uma leitura do axe, e o plano não tira leituras nesta task.
