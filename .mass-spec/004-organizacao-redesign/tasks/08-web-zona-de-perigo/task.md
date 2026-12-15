# 08-web-zona-de-perigo: sair, transferir a propriedade e excluir a organização

## Entrega

A aba Zona de perigo passa a ter os três cartões: sair, com o aviso antecipado para o único `owner`; transferir a propriedade, com o Select dos membros que podem recebê-la; e excluir a organização, digitando o nome. É onde o web passa a usar as rotas novas da `03-api-propriedade`.

## Cenários

- CA-25: Sair da organização
- CA-26: O único owner não sai
- CA-27: Transferir pelo web
- CA-28: Ninguém para receber a propriedade
- CA-29: Excluir digitando o nome

## Dependências

- `03-api-propriedade` (merge): as rotas de transferir e excluir, na API e na API falsa.
- `05-web-area` (merge): a rota da aba, o layout e `canManageOwnership`.
- `06-web-organizacoes` (merge): o aviso "`<nome>` foi excluída" em `/organizations`, para onde a exclusão leva.

## Limites da task

- `?leave=1` deixa de existir; o e2e de sair (`organization-leave`) é reescrito para o diálogo.
- O único `owner` é o que tem `role: "owner"` numa organização com `ownerCount: 1`: o web não lê a lista de membros para saber isso.
- Os membros que podem receber a propriedade vêm de uma página de 100 membros, filtrada aos que não são `owner`, como o seletor de responsável das tarefas.
- Depois de sair ou de excluir, a organização ativa muda como hoje na saída ([Quando a organização ativa muda](../../../../docs/web/reference/organizacao-ativa.md#quando-a-organização-ativa-muda)).
- Não toca as abas Membros nem Convites.
