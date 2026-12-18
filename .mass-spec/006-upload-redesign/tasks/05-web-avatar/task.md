# 05-web-avatar: a foto e o logo em todo avatar do web

## Entrega

Todo avatar do web passa a mostrar a foto da conta ou o logo da organização, quando a API os devolve, e volta às iniciais quando falta a imagem ou ela não carrega. A imagem é decorativa. A API falsa ganha o que os e2e precisam para dar uma foto a uma conta e um logo a uma organização sem o envio, que é das tasks seguintes.

## Cenários

- CA-44: Imagem que não carrega volta às iniciais
- CA-45: Foto e logo nas listas do web
- CA-46: A imagem do avatar é decorativa

## Dependências

- `01-design` (merge): o Avatar com imagem e as amostras de Membros, do menu lateral e da lista.
- `02-api-foto` (contract): `photoUrl` e `logoUrl` nas respostas.

## Limites da task

- Muda o avatar nas peças compartilhadas de `src/components/identity/`; as telas que já usam essas peças recebem a imagem por elas, sem avatar novo em cada feature.
- Um `<img>` simples, sem o `next/image`.
- Não cria o bloco de envio nem rotas de envio na API falsa.
