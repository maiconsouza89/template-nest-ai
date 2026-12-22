# 02-login-e-workers: começar os testes já autenticados e rodá-los com três workers locais

## Entrega

Cada teste que não é sobre login começa autenticado, e quem roda o e2e do web na própria máquina usa 3 workers sem configurar nada.

## Cenários

- CA-06: Começar um teste já autenticado
- CA-07: Entrar com uma conta de várias organizações
- CA-08: Continuar provando o login pelo formulário
- CA-09: Rodar o e2e do web com três workers na máquina local
- CA-10: Ajustar os workers e as portas

## Dependências

- `01-shards`, por `merge`: as duas mudam a configuração do Playwright, e o ganho desta se mede sobre os quatro shards.

## Limites da task

- O número de shards e o worker único do CI não mudam.
- A função de login que os testes chamam mantém o nome e os argumentos: um arquivo só muda se precisa do formulário.
- A sugestão de portas para uma segunda worktree muda em `docs/web/reference/testes.md` e onde mais ela aparecer.
