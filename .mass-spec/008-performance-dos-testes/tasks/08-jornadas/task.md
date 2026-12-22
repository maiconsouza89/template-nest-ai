# 08-jornadas: provar três jornadas com o web, a API e o banco de verdade

## Entrega

Um comando e um job do CI provam que o web e a API funcionam juntos, com banco e email de verdade.

## Cenários

- CA-23: Cadastrar e confirmar o email na pilha real
- CA-24: Convidar e aceitar o convite na pilha real
- CA-25: Criar e concluir uma tarefa na pilha real
- CA-26: Rodar as jornadas sem tocar o ambiente de desenvolvimento
- CA-27: Exigir as jornadas no CI dentro da meta

## Dependências

- `07-limpar-autenticacao`, por `merge`: é a última entrega (Q-012), e o CA-27 mede o CI já com a suíte limpa.

## Limites da task

- Só três jornadas. Uma quarta é outra decisão.
- As jornadas não repetem os erros e as variações que as outras camadas provam.
- O comando entra na lista de checks do `AGENTS.md` da raiz e na seção Checks do `context.md`.
