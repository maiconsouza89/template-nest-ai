# 07-limpar-autenticacao: limpar os e2e repetidos da autenticação e chegar a 5 minutos

## Entrega

A autenticação e os primeiros passos têm uma prova por regra, com testes no Vitest para as ações, e o CI chega a até 5 min.

## Cenários

- CA-20: Limpar os e2e da autenticação
- CA-21: Provar no Vitest as ações de autenticação e dos primeiros passos
- CA-22: Terminar o CI em até 5 minutos

## Dependências

- `04-limpar-conta`, `05-limpar-organizacoes` e `06-limpar-tarefas`, por `merge`: o CA-22 mede o CI depois das quatro limpezas.

## Limites da task

- Só tira ou move testes da própria área e acrescenta testes no Vitest. O código de `src/` que não é teste não muda.
- O caminho feliz de cada ação, um erro por formulário e o que só o navegador mostra ficam, mesmo que pareçam repetidos.
- Uma função de apoio que ficou sem uso sai; uma que outra área usa não muda.
- Se o CA-22 não for atingido, a task não muda os shards: leva os tempos ao usuário.
