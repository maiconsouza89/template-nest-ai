# 04-recolher-e-celular: recolher o sidebar no computador e abrir o menu no celular

## Entrega

No computador, o sidebar recolhe para uma faixa de ícones, por botão ou Ctrl/Cmd+B, com o nome de cada item num tooltip, e o estado é lembrado entre visitas desde o primeiro quadro. No celular, uma barra no topo com **Abrir menu** e o nome da organização ativa abre o sidebar num painel lateral, que fecha ao navegar.

## Cenários

- CA-10: Recolher o sidebar pelo botão
- CA-11: Recolher e abrir pelo atalho
- CA-12: O sidebar recolhido é lembrado
- CA-13: Barra do celular
- CA-14: Painel do menu no celular

## Dependências

- `01-shell` (merge): muda o layout e o sidebar que a `01` cria.

## Limites da task

- Lembrar o estado sem ler cookie no servidor: o layout continua pré-renderizado (Q-010; [Preventing Flash](../../../../apps/web/node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md)).
- Não muda o conteúdo do seletor de organização nem do menu da conta.
