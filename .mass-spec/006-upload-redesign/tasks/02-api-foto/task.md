# 02-api-foto: o armazenamento S3 e a foto da conta na API

## Entrega

A API passa a guardar arquivos num bucket compatível com S3, com o RustFS no `docker compose` e nos testes, e a conta envia, troca e remove a própria foto. A API trata toda imagem (tipo pelos bytes, 256×256, WebP, sem metadados) e devolve `photoUrl` em toda pessoa e `logoUrl` em toda organização, este ainda sempre `null`. O `apps/api/openapi.json` e o `schema.d.ts` do web saem regenerados.

## Cenários

- CA-01: Enviar a foto
- CA-02: A foto gravada é um WebP de 256×256 público
- CA-03: A foto gravada não tem metadados
- CA-04: Foto que não é quadrada é cortada no centro
- CA-05: Trocar a foto apaga a anterior
- CA-06: Remover a foto
- CA-07: Remover sem foto
- CA-08: Arquivo que não é JPEG, PNG nem WebP é recusado
- CA-09: Arquivo maior que 2 MB é recusado
- CA-10: Envio sem o campo image
- CA-11: Conta sem email verificado não envia nem remove
- CA-24: A foto aparece em toda pessoa
- CA-28: O ambiente local fica pronto pelo Compose

## Dependências

Nenhuma. Roda na onda 1, ao lado da `01-design`; a API não tem texto que dependa dos frames.

## Limites da task

- Cria a feature de armazenamento e o fluxo de troca de imagem que a `03-api-falhas` e a `04-api-logo` usam (`breakdown.md`, Decisões transversais). As falhas do bucket, a trava dos envios simultâneos e a prontidão são da `03-api-falhas`; o logo, da `04-api-logo`.
- Uma migration só, gerada pelo `pnpm db:generate`, com as duas colunas: a chave da foto e a do logo.
- Bibliotecas novas: o `@nestjs/storage` e o `sharp`, conferidos no Context7 antes, na versão estável mais recente. O ADR do armazenamento é escrito na fase `integrate`, não por esta task.
- A versão do RustFS é a mesma no `docker-compose.yml` e no container dos testes, conferida no repositório oficial dele.
- O web continua compilando e passando: a API falsa (`apps/web/test/fake-api.ts`) devolve `photoUrl` e `logoUrl` `null`, sem rota nova e sem mudar nada que o usuário vê.
- Os campos novos não quebram o contrato: o commit não leva `!`.
