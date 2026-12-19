# 04-tarefas-lista: a lista de tarefas larga, com chips, linha clicável, celular e primeiro uso

## Entrega

A lista de tarefas no layout novo: larga, com os chips de status com contador, a tabela com a linha inteira clicável e o Autor só como avatar, a lista do celular com o item inteiro como link, os chips que rolam e o botão flutuante "Nova tarefa", e o primeiro uso sem chips, busca e ordenação, com "Convidar o time" para quem pode convidar.

## Cenários

- CA-07: Lista larga no computador
- CA-10: Chips de status com contador
- CA-11: Linha inteira da tarefa abre a tarefa
- CA-12: Autor só com o avatar
- CA-13: Autor de conta excluída
- CA-24: Item inteiro da lista no celular
- CA-25: Nova tarefa flutuante no celular
- CA-26: Chips que não cabem no celular
- CA-36: Primeiro uso das tarefas para quem pode convidar
- CA-37: Primeiro uso das tarefas para quem não pode convidar

## Dependências

- `02-shell` (merge): a barra do topo e a largura de lista.

## Limites da task

- Os chips continuam sendo links e a busca, um formulário; sem JavaScript a página se comporta como hoje ([Tarefas](../../../../docs/web/reference/tarefas.md)).
- Não mexe nos avisos da lista: são da `06-toasts`.
- A linha clicável da tabela continua tendo o link no título, para o teclado e o leitor de tela.
