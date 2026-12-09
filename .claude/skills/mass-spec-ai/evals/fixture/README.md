# tarefas

Lista de tarefas de linha de comando.

## Comandos

```bash
python3 -m tarefas adicionar "Comprar pão"   # cria uma tarefa e mostra o id
python3 -m tarefas listar                    # lista as tarefas
python3 -m tarefas concluir 1                # marca a tarefa 1 como concluída
```

As tarefas ficam em `~/.tarefas.json`; `--arquivo <caminho>` usa outro arquivo.
