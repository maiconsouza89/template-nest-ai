# 03-listar-tarefas: lista das tarefas da organização ativa em /tasks

## Entrega

O membro abre `/tasks` e vê as tarefas da organização ativa, com o status e o prazo, e o link para criar uma. É também a base da feature `tasks` no web e das rotas de tarefas na API falsa, que as outras tasks de tarefas usam.

## Cenários

- CA-13: Listar as tarefas da organização ativa
- CA-14: Lista sem tarefas
- CA-15: Tarefas sem organização
- CA-20: Lista com o email não verificado
- CA-22: Ir ao login e voltar

## Dependências

- `01-organizacao-ativa` (contract): lê a organização ativa pelo contrato dela; até o merge, contra um stub com a mesma assinatura.

## Limites da task

- O filtro por status e a paginação são da `04-filtrar-e-paginar`: a lista mostra a primeira página, sem filtro.
- Implementa na API falsa as cinco rotas de tarefas e os controles do contrato, mesmo os que só as tasks seguintes usam.
