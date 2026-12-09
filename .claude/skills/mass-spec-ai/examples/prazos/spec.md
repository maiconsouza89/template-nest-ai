# Prazos na lista de tarefas

## Objetivo

Dar prazo às tarefas e mostrar o que está atrasado, para que o usuário veja o que venceu sem ler a lista inteira.

## Público

Quem usa a lista de tarefas pela linha de comando.

## Critérios de sucesso

- O usuário dá um prazo a uma tarefa com um comando.
- O usuário vê só as atrasadas com um comando.
- O usuário vê a contagem de concluídas, pendentes e atrasadas com um comando.

## Fora do escopo

- Hora no prazo: o prazo é um dia.
- Remover o prazo de uma tarefa.
- Mostrar o prazo no comando `listar`.

## Premissas

- As tarefas ficam num arquivo JSON, uma lista de objetos (`tarefas/store.py`).
- Cada comando é uma função `cmd_<nome>` registrada em `COMANDOS` (`tarefas/cli.py`, `AGENTS.md`).
- Erros vão para a saída de erro com código de saída 1 (`AGENTS.md`, Convenções).

## Domínio e armadilhas

- Uma tarefa **atrasada** tem prazo anterior a hoje e não está concluída. Prazo igual a hoje não é atraso.
- Tarefas gravadas antes desta mudança não têm o campo `prazo`: a ausência do campo significa sem prazo.
- "Hoje" precisa ser injetável nos testes; um teste que lê o relógio quebra com o passar dos dias.
- No `resumo`, uma tarefa atrasada também é pendente: as contagens se sobrepõem.

## Limites

- ✅ Sempre: ler tarefas antigas, sem o campo `prazo`, sem erro.
- ⚠️ Pergunte antes: mudar o formato de um campo que já existe no arquivo de tarefas.
- 🚫 Nunca: adicionar dependência fora da biblioteca padrão.

## Cenários

### CA-01: Definir o prazo de uma tarefa

```gherkin
Dado uma tarefa 1 sem prazo
Quando o usuário roda `prazo 1 2030-01-15`
Então a saída é "Tarefa 1 com prazo em 2030-01-15."
E a tarefa 1 fica gravada com o prazo "2030-01-15"
```

### CA-02: Recusar data inválida

```gherkin
Dado uma tarefa 1 sem prazo
Quando o usuário roda `prazo 1 2030-02-30`
Então a saída de erro contém "Data inválida"
E o código de saída é 1
E a tarefa 1 continua sem prazo
```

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

### CA-05: Resumir as contagens

```gherkin
Dado que hoje é 2030-01-20
E há 1 tarefa concluída
E há 2 tarefas não concluídas, uma delas com prazo em 2030-01-15
Quando o usuário roda `resumo`
Então a saída é "Concluídas: 1 | Pendentes: 2 | Atrasadas: 1"
```
