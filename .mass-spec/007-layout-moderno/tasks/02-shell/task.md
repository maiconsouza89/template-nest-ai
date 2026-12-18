# 02-shell: a moldura inset, a barra do topo com breadcrumb e a largura por página

## Entrega

O shell no layout novo: o menu lateral sobre a moldura, o conteúdo num painel com borda e cantos arredondados, a barra do topo dentro do painel com o breadcrumb e as ações de cada página, a largura do conteúdo por tipo de página e as cores da moldura e do painel nos dois temas. Todas as páginas do shell passam a usar a barra nova; o link "Voltar às tarefas" sai.

## Cenários

- CA-01: Conteúdo num painel separado da moldura
- CA-02: Breadcrumb da lista de tarefas
- CA-03: Breadcrumb do detalhe da tarefa
- CA-04: Breadcrumb da área da organização
- CA-05: Breadcrumb da conta
- CA-06: Título longo no breadcrumb
- CA-08: Formulário estreito no computador
- CA-21: Moldura e painel no tema escuro
- CA-22: Moldura e painel no tema claro

## Dependências

- `01-design` (merge): os frames do shell, da barra do topo e do Dark.

## Limites da task

- Só o enquadramento das páginas: o conteúdo de cada página (tabelas, cards, abas, detalhe) é das tasks da onda 3 e 4; aqui ele só muda de lugar.
- Move para a barra as ações Nova tarefa, Editar, Excluir e Convidar sem mudar o que elas fazem.
- O celular continua com a barra de hoje; as ações vão para o topo do conteúdo.
- Não muda a URL de nenhuma página.
