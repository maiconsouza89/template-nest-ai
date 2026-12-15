# 03-api-propriedade: transferir a propriedade, excluir a organização e os e-mails de remoção e de transferência, na API

## Entrega

Um `owner` passa a poder transferir a propriedade a outro membro e excluir a organização pela API, e quem é removido, ou recebe a propriedade, recebe um e-mail. É tudo o que a Zona de perigo do web chama; o `apps/api/openapi.json` e o `schema.d.ts` do web saem regenerados.

## Cenários

- CA-01: Transferir a propriedade
- CA-02: Transferir para quem já é owner
- CA-03: Só um owner transfere
- CA-04: O e-mail da propriedade transferida
- CA-05: O envio que falha não desfaz a transferência
- CA-06: Excluir a organização
- CA-07: Só um owner exclui
- CA-08: O e-mail de quem é removido

## Dependências

Nenhuma. Roda na onda 1, ao lado da `02-api-listas`, que mexe na mesma feature; as regras da divisão estão no `breakdown.md`, Pontos de conflito.

## Teto de cenários

São 8 cenários, acima do teto de 5. Uma quebra em "transferir" e "excluir e remover" poria duas tasks a mais editando o mesmo service, o mesmo controller e o mesmo envio de e-mail depois do commit na mesma onda que a `02-api-listas`, ou atrasaria a Zona de perigo em uma onda. Veja a pergunta do gate do breakdown.

## Limites da task

- Os e-mails saem depois do commit, nunca dentro da transação; uma falha do envio vai para o log e não muda a resposta (`spec.md`, E-mails e Limites).
- A transferência e a exclusão travam a organização como as outras mudanças de membros ([O último owner](../../../../docs/api/reference/organizacoes.md#o-último-owner)); a concorrência com outra mudança é coberta no teste de integração.
- O erro novo `already_owner` entra no catálogo do [Pipeline HTTP](../../../../docs/api/reference/pipeline-http.md#catálogo).
- A API falsa do web (`apps/web/test/fake-api.ts`) ganha as duas rotas novas, no formato do contrato abaixo, com uma linha cada no comentário do topo; a `08-web-zona-de-perigo` as usa.
- Não muda as listas nem a forma das respostas de hoje, que são da `02-api-listas`.
