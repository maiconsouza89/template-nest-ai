# 02-atrasadas: listar as tarefas atrasadas

## Entrega

O usuário roda `atrasadas` e vê só o que venceu e ainda não foi concluído, ou o aviso de que não há nada atrasado.

## Cenários

### CA-03: Listar só as atrasadas

```gherkin
Dado que hoje é 2030-01-20
E a tarefa 1 tem prazo em 2030-01-15 e não está concluída
E a tarefa 2 tem prazo em 2030-01-15 e está concluída
E a tarefa 3 tem prazo em 2030-01-20
E a tarefa 4 não tem prazo
Quando o usuário roda `atrasadas`
Então a saída lista só a tarefa 1, com o prazo dela
```

### CA-04: Avisar quando não há atrasadas

```gherkin
Dado que nenhuma tarefa está atrasada
Quando o usuário roda `atrasadas`
Então a saída é "Nenhuma tarefa atrasada."
E o código de saída é 0
```

## Dependências

- `01-prazo`, por `contract`: esta task lê o campo `prazo` no formato do contrato de `01-prazo`. Até o merge dela, os testes gravam as tarefas à mão nesse formato.

## Limites da task

A regra de atraso fica em `tarefas/prazos.py`, não no comando: `03-resumo` vai usá-la.
