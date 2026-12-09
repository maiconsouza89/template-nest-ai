# 01-prazo: dar um prazo a uma tarefa

## Entrega

O usuário roda `prazo <id> <AAAA-MM-DD>` e a tarefa passa a ter um prazo; uma data que não existe é recusada sem mudar a tarefa.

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

## Dependências

Nenhuma.

## Limites da task

O comando `listar` continua mostrando o que mostra hoje.
