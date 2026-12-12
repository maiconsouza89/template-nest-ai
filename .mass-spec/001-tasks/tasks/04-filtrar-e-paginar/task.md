# 04-filtrar-e-paginar: filtro por status e paginação da lista de tarefas

## Entrega

O membro filtra a lista por status e passa de página, com o filtro mantido; a lista mostra a mensagem certa quando a API não responde.

## Cenários

- CA-16: Filtrar por status
- CA-17: Filtro sem tarefas
- CA-18: Status desconhecido na URL
- CA-19: Próxima página mantém o filtro
- CA-21: API fora do ar na lista

## Dependências

- `03-listar-tarefas` (merge): muda a lista que ela cria.

## Limites da task

- Não muda a API falsa: as rotas e os controles já vêm da `03-listar-tarefas`.
