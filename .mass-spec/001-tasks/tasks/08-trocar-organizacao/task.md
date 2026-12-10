# 08-trocar-organizacao: trocar a organização ativa pelo cabeçalho

## Entrega

A conta com mais de uma organização troca a ativa pelo nome no cabeçalho, sem sair da página; numa página de tarefa, a troca leva à lista.

## Cenários

- CA-06: Trocar a organização pelo cabeçalho
- CA-07: Trocar numa página de tarefa volta à lista

## Dependências

- `01-organizacao-ativa` (merge): o nome no cabeçalho, o componente de menu e a ação de escolher.
- `06-ver-e-editar` (merge): o CA-07 parte da página de uma tarefa.

## Limites da task

- Usa a ação de escolher do contrato de `01-organizacao-ativa`, sem mudá-la.
- Adiciona o componente shadcn de menu, pelo CLI do shadcn.
