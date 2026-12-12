# 02-acompanhar-mudancas: a organização ativa acompanha login, criação, convite, saída e remoção

## Entrega

A organização ativa nunca aponta para uma organização de que a conta não é membro: o login refaz a escolha, criar ou aceitar um convite torna a nova a ativa, e sair ou ser removido da ativa refaz a escolha.

## Cenários

- CA-04: Novo login refaz a escolha
- CA-08: Criar uma organização a torna ativa
- CA-09: Aceitar um convite torna a organização ativa
- CA-10: Sair da organização ativa com uma restante
- CA-11: Removido da organização ativa com várias restantes

## Dependências

- `01-organizacao-ativa` (merge): usa a leitura e a escrita da organização ativa.
- `03-listar-tarefas` (merge): o CA-11 abre `/tasks`.

## Limites da task

- Muda as Server Actions de login, de criar organização, de aceitar convite e de sair só para chamar `syncActiveOrganization()` (contrato de `01-organizacao-ativa`), que grava ou apaga a organização ativa; o resto do comportamento delas fica como está.
