# 03-resumo: resumir concluídas, pendentes e atrasadas

## Entrega

O usuário roda `resumo` e vê, numa linha, quantas tarefas estão concluídas, pendentes e atrasadas.

## Cenários

### CA-05: Resumir as contagens

```gherkin
Dado que hoje é 2030-01-20
E há 1 tarefa concluída
E há 2 tarefas não concluídas, uma delas com prazo em 2030-01-15
Quando o usuário roda `resumo`
Então a saída é "Concluídas: 1 | Pendentes: 2 | Atrasadas: 1"
```

## Dependências

- `01-prazo`, por `merge`: os testes criam os prazos com o comando real.
- `02-atrasadas`, por `merge`: a contagem de atrasadas chama `esta_atrasada`, implementada lá.

## Limites da task

Nenhum além dos da spec.
