# 06-web-tarefa: a tarefa em leitura, editar com Editar e excluir pelo diálogo

## Entrega

`/tasks/<id>` abre em leitura, com o responsável, o prazo (vencido quando for o caso) e o autor; **Editar** troca para o formulário, com os campos da criação, e **Excluir** confirma num diálogo de alerta. Fecha a spec com o axe nas três páginas, nos dois temas.

## Cenários

- CA-21: A tarefa em leitura
- CA-22: Editar e salvar
- CA-23: Cancelar a edição
- CA-24: Tirar o responsável pelo web
- CA-25: Excluir pelo diálogo
- CA-26: Acessibilidade das páginas de tarefas

## Dependências

- `03-web-lista` (merge): `formatDue`, `isOverdue` e `TaskPerson`, e a lista para o CA-26.
- `04-web-criar` (merge): os campos de `features/tasks/form/` e a conversão do prazo.

## Teto de cenários

São 6 cenários, acima do teto de 5: o CA-26 roda o axe na lista, em `/tasks/new` e na página da tarefa, e só a última task das três páginas o completa. Veja a pergunta do gate do breakdown.

## Limites da task

- `?delete=1` e a confirmação em cartão deixam de existir; o aviso depois de excluir é o de hoje.
- O aviso "Tarefa salva" vai pela query string, no grupo `/tasks` de `src/lib/navigation.ts`, como os outros avisos de tarefas.
- A regra de hoje de não apagar a descrição nem o prazo gravados continua; o responsável é o único campo que se tira.
