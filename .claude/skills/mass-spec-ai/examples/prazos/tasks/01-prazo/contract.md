# Contrato de 01-prazo

## Expõe

### Campo `prazo` da tarefa

No arquivo de tarefas, uma string `AAAA-MM-DD`. Uma tarefa sem prazo não tem o campo.

```json
[
  {"id": 1, "titulo": "Pagar a luz", "concluida": false, "prazo": "2030-01-15"},
  {"id": 2, "titulo": "Comprar pão", "concluida": false}
]
```

### Comando `prazo <id> <AAAA-MM-DD>`

```console
$ python3 -m tarefas prazo 1 2030-01-15
Tarefa 1 com prazo em 2030-01-15.
$ python3 -m tarefas prazo 1 2030-02-30
Data inválida: 2030-02-30. Use AAAA-MM-DD.
$ echo $?
1
$ python3 -m tarefas prazo 9 2030-01-15
Tarefa 9 não existe.
$ echo $?
1
```

## Consome

Nada de outra task.
