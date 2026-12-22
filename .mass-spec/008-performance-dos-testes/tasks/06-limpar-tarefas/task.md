# 06-limpar-tarefas: limpar os e2e repetidos das tarefas

## Entrega

A área de tarefas tem uma prova por regra, e criar e excluir uma tarefa ganham testes no Vitest.

## Cenários

- CA-18: Limpar os e2e das tarefas
- CA-19: Provar no Vitest as ações de criar e excluir tarefa

## Dependências

- `03-regra-e-varreduras`, por `merge`: a regra decide o que sai.

## Limites da task

- Só tira ou move testes da própria área e acrescenta testes no Vitest. O código de `src/` que não é teste não muda.
- O caminho feliz de cada ação, um erro por formulário e o que só o navegador mostra ficam, mesmo que pareçam repetidos.
- Uma função de apoio que ficou sem uso sai; uma que outra área usa não muda.
