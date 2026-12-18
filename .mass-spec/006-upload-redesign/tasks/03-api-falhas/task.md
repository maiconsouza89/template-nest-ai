# 03-api-falhas: o armazenamento que falha sem perder a mudança

## Entrega

A API trata as falhas do bucket como o `spec.md` manda: o envio com o bucket fora do ar responde 503 `storage_unavailable` sem mudar nada, a remoção vale mesmo assim, a falha ao apagar vai para o log com a chave, o arquivo novo sai quando o banco falha, dois envios ao mesmo tempo deixam uma imagem só, a prontidão ignora o bucket e a imagem de produção trata uma imagem.

## Cenários

- CA-13: Bucket fora do ar no envio
- CA-14: Remover com o bucket fora do ar
- CA-15: Falha ao apagar a foto antiga não desfaz a troca
- CA-16: Falha no banco depois do upload apaga o arquivo novo
- CA-17: Envios simultâneos deixam uma foto só
- CA-18: A prontidão ignora o bucket
- CA-29: A imagem de produção trata a imagem

## Dependências

- `02-api-foto` (merge): muda o fluxo de troca de imagem que ela cria.

## Limites da task

- As regras valem no fluxo de troca compartilhado, para a foto e o logo: a `04-api-logo` as herda sem reescrevê-las.
- O teste de imagem (`apps/api/test/image/smoke.sh`) ganha o RustFS e um envio de foto; o `Dockerfile` só muda se o `sharp` não rodar na imagem.
- Não muda a forma das rotas da `02-api-foto`, só acrescenta o 503.
