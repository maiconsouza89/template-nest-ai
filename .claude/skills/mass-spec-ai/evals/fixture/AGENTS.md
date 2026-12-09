# AGENTS.md

Lista de tarefas de linha de comando, em Python 3, só com a biblioteca padrão.

## Estrutura
- `tarefas/store.py`: leitura e escrita do arquivo JSON de tarefas.
- `tarefas/cli.py`: comandos (`adicionar`, `listar`, `concluir`); cada comando é uma função `cmd_<nome>` registrada em `COMANDOS`.
- `tests/`: um arquivo `test_<comando>.py` por comando, com `unittest`.

## Checks da entrega
```bash
python3 -m compileall -q tarefas tests
python3 -m unittest discover -s tests -v
```

## Convenções
- Todo comando escreve o resultado na saída padrão e os erros na saída de erro, com código de saída 1.
- Os testes chamam `cli.main([...])` com um arquivo temporário (`--arquivo`); nenhum teste toca `~/.tarefas.json`.
- Mensagens ao usuário em português.
- Commits em Conventional Commits, em inglês.
- Um comando novo entra no `README.md`, na seção Comandos.
