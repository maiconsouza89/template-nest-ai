# 03-regra-e-varreduras: adotar no web uma prova por regra e conferir cada tela uma vez

## Entrega

Quem escreve um teste no web encontra a regra que diz em que camada ele vai. O axe confere cada combinação de página, estado, tema e largura uma vez, e o teste do menu no tema Escuro deixa de falhar ao acaso.

## Cenários

- CA-11: Documentar a regra das camadas do web
- CA-12: Conferir cada combinação de acessibilidade uma vez
- CA-13: Estabilizar a acessibilidade do menu no tema Escuro
- CA-14: Continuar reprovando um contraste ruim de verdade

## Dependências

- `02-login-e-workers`, por `merge`: as duas mudam as funções de apoio dos e2e.

## Limites da task

- Só tira repetições do axe. Os testes de comportamento são das tasks `04-limpar-conta` a `07-limpar-autenticacao`.
- O inventário das combinações, antes e depois, fica em `evidence/` da task.
- A estratégia da API continua no documento dela; o do web a cita, sem copiar.
