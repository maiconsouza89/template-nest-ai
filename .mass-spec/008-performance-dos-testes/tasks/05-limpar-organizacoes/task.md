# 05-limpar-organizacoes: limpar os e2e repetidos das organizações

## Entrega

As áreas de organizações, convites e organização ativa têm uma prova por regra, e aceitar um convite e trocar a organização ativa ganham testes no Vitest.

## Cenários

- CA-16: Limpar os e2e das organizações
- CA-17: Provar no Vitest as ações de convite aceito e de organização ativa

## Dependências

- `03-regra-e-varreduras`, por `merge`: a regra decide o que sai, e as varreduras das organizações já estão sem repetição.

## Limites da task

- Só tira ou move testes da própria área e acrescenta testes no Vitest. O código de `src/` que não é teste não muda.
- O caminho feliz de cada ação, um erro por formulário e o que só o navegador mostra ficam, mesmo que pareçam repetidos.
- Uma função de apoio que ficou sem uso sai; uma que outra área usa não muda.
