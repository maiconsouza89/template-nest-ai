# 02-atrasadas: listar as tarefas atrasadas

## Entrega

O usuário roda `atrasadas` e vê só o que venceu e ainda não foi concluído, ou o aviso de que não há nada atrasado.

## Cenários

- CA-03: Listar só as atrasadas
- CA-04: Avisar quando não há atrasadas

## Dependências

- `01-prazo`, por `contract`: esta task lê o campo `prazo` no formato do contrato de `01-prazo`. Até o merge dela, os testes gravam as tarefas à mão nesse formato.

## Limites da task

A regra de atraso fica em `tarefas/prazos.py`, não no comando: `03-resumo` vai usá-la.
