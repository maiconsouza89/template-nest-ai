# 03-resumo: resumir concluídas, pendentes e atrasadas

## Entrega

O usuário roda `resumo` e vê, numa linha, quantas tarefas estão concluídas, pendentes e atrasadas.

## Cenários

- CA-05: Resumir as contagens

## Dependências

- `01-prazo`, por `merge`: os testes criam os prazos com o comando real.
- `02-atrasadas`, por `merge`: a contagem de atrasadas chama `esta_atrasada`, implementada lá.

## Limites da task

Nenhum além dos da spec.
