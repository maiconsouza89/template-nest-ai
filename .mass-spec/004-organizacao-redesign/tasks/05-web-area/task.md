# 05-web-area: a área da organização com cabeçalho, abas por papel e a aba Geral

## Entrega

A organização deixa de ser uma página só e vira uma área: o cabeçalho com o avatar, o nome e o papel, as abas Geral, Membros, Convites e Zona de perigo, cada uma na sua rota, visíveis pelo papel, e a aba Geral no visual novo, com o nome editável por `owner` e `admin` e "Criada em". As outras abas recebem o conteúdo de hoje, sem mudança, até as tasks seguintes as redesenharem.

## Cenários

- CA-12: As abas por papel
- CA-13: Renomear na aba Geral
- CA-14: A aba Geral para um member
- CA-32: A área sem JavaScript

## Dependências

- `01-design` (merge): os frames da área e da aba Geral.
- `02-api-listas` (merge): a resposta da organização com as contagens, que o cabeçalho e as abas recebem.

## Limites da task

- Move as seções de hoje para as abas delas (membros para Membros, convites e o formulário de convite para Convites, sair para Zona de perigo), com o comportamento e os textos de hoje; os e2e dessas seções passam a abrir a aba certa e continuam passando. O redesenho delas é da `07`, da `08` e da `09`.
- É dona do layout da área, do cabeçalho, das abas, do aviso sem JavaScript e da peça do avatar da organização em `src/components/identity/` (`breakdown.md`, Decisões transversais).
- O seletor de organização passa a usar a peça do avatar, sem mudar o que mostra.
- Não muda `/organizations` nem `/organizations/new`, que são da `06-web-organizacoes`.
