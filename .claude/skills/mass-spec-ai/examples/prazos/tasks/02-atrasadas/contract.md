# Contrato de 02-atrasadas

## Expõe

### Função `esta_atrasada(tarefa, hoje)` em `tarefas/prazos.py`

Recebe uma tarefa (o objeto do arquivo) e um `datetime.date`. Verdadeiro só quando a tarefa tem prazo anterior a `hoje` e não está concluída.

```python
from datetime import date
from tarefas.prazos import esta_atrasada

esta_atrasada({"id": 1, "titulo": "Pagar a luz", "concluida": False, "prazo": "2030-01-15"}, date(2030, 1, 20))  # True
esta_atrasada({"id": 3, "titulo": "Ligar", "concluida": False, "prazo": "2030-01-20"}, date(2030, 1, 20))      # False
esta_atrasada({"id": 4, "titulo": "Ler", "concluida": False}, date(2030, 1, 20))                               # False
```

### Função `hoje()` em `tarefas/prazos.py`

Devolve `datetime.date.today()`. Os comandos a chamam pelo módulo (`prazos.hoje()`), para que um teste a substitua.

```python
from unittest import mock
from datetime import date

with mock.patch("tarefas.prazos.hoje", return_value=date(2030, 1, 20)):
    ...
```

### Comando `atrasadas`

```console
$ python3 -m tarefas atrasadas
1 Pagar a luz (prazo 2030-01-15)
$ python3 -m tarefas atrasadas
Nenhuma tarefa atrasada.
```

## Consome

- `01-prazo`, campo `prazo` da tarefa.
