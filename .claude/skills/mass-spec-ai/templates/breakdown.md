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

<!-- Modelo de dados, nomes, onde mora uma regra compartilhada: o que mais de uma task precisa decidir igual e nenhum contrato diz. O que é forma de rota, payload ou erro fica no contrato da task dona, citado aqui em uma linha; o que só uma task usa fica no plano dela. Todo subagente lê esta seção. -->

## Plano de integração

<!-- Destino dos merges (preenchido ao iniciar a implementação), o que fazer a cada merge (atualizar com a base, regenerar gerados, trocar stubs pela implementação real, rodar os cenários da task e os das já integradas, rodar os checks) e onde cai cada passo do fluxo de entrega do repositório. -->

## Evidências previstas

<!-- Só os cenários cuja evidência não é um teste automatizado do repositório (uma tela, uma chamada por fora, uma observação): o comando ou a observação de cada um. Os outros ficam na linha abaixo; o teste de cada um é descrito no plano da task. -->

Todos os outros cenários: teste automatizado, descrito no Passo do plano de cada task.

| Cenário | Evidência |
|---|---|
