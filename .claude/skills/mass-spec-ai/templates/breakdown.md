# Breakdown: <spec>

<!-- Rígido: os marcadores do grafo (a tabela entre eles é gerada por `waves` a partir do breakdown.json) e os títulos "## Decisões transversais", "## Plano de integração" e "## Evidências previstas". O resto é livre; uma seção que não se aplica fica com "Não se aplica: <motivo>". -->

## Grafo

<!-- mass-spec:graph:start -->
<!-- mass-spec:graph:end -->

## Pontos de conflito

<!-- Arquivos que várias tasks tendem a tocar (migrations, registros de rotas ou módulos, arquivos gerados, lockfile, config), cada um com uma saída: serializar, eleger dona ou regra de regeneração no merge. -->

## Recursos isolados

<!-- Portas e bancos por worktree, quando o repositório não resolve. -->

## Decisões transversais

<!-- Modelo de dados, contratos compartilhados, nomes: o que tasks planejadas em separado precisam decidir igual. Vai inteiro para os briefings. -->

## Plano de integração

<!-- Destino dos merges (preenchido ao iniciar a implementação), o que fazer a cada merge (atualizar com a base, regenerar gerados, trocar stubs pela implementação real, rodar os cenários da task e os das já integradas, rodar os checks) e onde cai cada passo do fluxo de entrega do repositório. -->

## Evidências previstas

<!-- Por cenário: o comando ou a observação que o evidencia. -->

| Cenário | Evidência |
|---|---|
