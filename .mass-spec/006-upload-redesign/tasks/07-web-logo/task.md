# 07-web-logo: o logo na aba Geral e a acessibilidade do envio

## Entrega

A aba Geral da organização ganha o bloco do logo, com o recorte que deixa um logo largo inteiro, para `owner` e `admin`; o `member` vê o logo sem os botões. O axe confere as duas abas e os dois diálogos de recorte.

## Cenários

- CA-39: O recorte do logo mostra o logo largo inteiro
- CA-40: Enviar o logo pelo web
- CA-41: Remover o logo pelo web
- CA-42: Member vê o logo sem os botões
- CA-47: Acessibilidade das abas e do recorte

## Dependências

- `06-web-foto` (merge): o bloco do envio e o diálogo de recorte.
- `04-api-logo` (contract): as rotas do logo.

## Limites da task

- Usa o bloco e o recorte da `06-web-foto` com `kind="logo"`, sem copiá-los.
- Os botões seguem as habilidades de papel que a área da organização já usa para o nome.
- A API falsa ganha as duas rotas do logo, no bloco desta task.
