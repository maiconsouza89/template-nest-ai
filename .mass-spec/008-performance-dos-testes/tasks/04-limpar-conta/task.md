# 04-limpar-conta: limpar os e2e repetidos da conta

## Entrega

A área da conta tem uma prova por regra: o que o Vitest já prova sai do navegador.

## Cenários

- CA-15: Limpar os e2e da conta

## Dependências

- `03-regra-e-varreduras`, por `merge`: a regra decide o que sai, e as varreduras da conta já estão sem repetição.

## Limites da task

- Só tira ou move testes da própria área e acrescenta testes no Vitest. O código de `src/` que não é teste não muda.
- O caminho feliz de cada ação, um erro por formulário e o que só o navegador mostra ficam, mesmo que pareçam repetidos.
- Uma função de apoio que ficou sem uso sai; uma que outra área usa não muda.
