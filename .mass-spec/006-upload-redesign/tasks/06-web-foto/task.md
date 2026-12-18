# 06-web-foto: enviar, recortar, trocar e remover a foto na aba Perfil

## Entrega

A aba Perfil ganha o bloco da foto: o envio com o diálogo de recorte, a troca, a remoção, os erros do navegador e da API, a conta sem verificação e a frase sem JavaScript. O componente de recorte e o bloco ficam prontos para o logo da `07-web-logo`.

## Cenários

- CA-30: Enviar a foto pelo web
- CA-31: O diálogo da foto mostra o envio em andamento
- CA-32: Com foto, os botões são Trocar foto e Remover
- CA-33: Remover a foto pelo web
- CA-34: Arquivo recusado no navegador
- CA-35: Imagem recusada pela API fica no diálogo
- CA-36: Bucket fora do ar fica no diálogo
- CA-37: Conta sem email verificado não vê os botões da foto
- CA-38: O recorte da foto cobre a moldura
- CA-43: Sem JavaScript, o bloco pede o JavaScript

## Dependências

- `05-web-avatar` (merge): o avatar com imagem e os controles da API falsa.
- `02-api-foto` (contract): as rotas da foto e o `invalid_image`.
- `03-api-falhas` (contract): o `storage_unavailable`.

## Limites da task

- A biblioteca de recorte, se houver, é escolhida no plano, com o Context7 e a skill `shadcn`, e passa pelo gate da onda (`spec.md`, Limites).
- O componente de recorte e o bloco do envio ficam em `src/components/`, com a moldura e os textos por parâmetro: a `07-web-logo` os reaproveita sem copiar.
- O limite do corpo da Server Action sobe para 2 MB no `next.config.ts`.
- A API falsa ganha as duas rotas da foto e um controle para a próxima resposta do envio (422, 503 ou demora), no bloco desta task.
