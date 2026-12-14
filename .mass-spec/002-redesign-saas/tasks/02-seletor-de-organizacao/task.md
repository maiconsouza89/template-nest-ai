# 02-seletor-de-organizacao: trocar e gerenciar a organização pelo topo do sidebar

## Entrega

O topo do sidebar vira o seletor de organização do Figma: avatar com as duas primeiras letras do nome e o nome da organização ativa (Q-021); o menu lista as organizações da conta, com a ativa marcada, e ganha **Criar organização** e **Gerenciar organizações**. A conta sem organização vê "Sem organização" e os dois atalhos. A troca mantém os destinos de hoje.

## Cenários

- CA-04: O seletor lista as organizações e os atalhos
- CA-05: Trocar a organização pelo seletor
- CA-06: Conta sem organização

## Dependências

- `01-shell` (merge): parte do shell já integrado: o encaixe do topo do sidebar e os componentes `avatar` e `sidebar`, como no contrato da `01` (Q-016).

## Limites da task

- Só muda `src/features/active-organization/` e os e2e dela. O lugar do seletor no layout é da `01-shell`.
- A escolha, o cookie e os destinos da troca não mudam ([Organização ativa no web](../../../../docs/web/reference/organizacao-ativa.md)).
- O modal **Escolha a organização** não muda.
