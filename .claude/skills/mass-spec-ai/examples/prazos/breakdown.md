# Breakdown: prazos na lista de tarefas

## Grafo

<!-- mass-spec:graph:start -->
| Task | Cenários | Depende de | Onda | Lote | Áreas |
|---|---|---|---|---|---|
| `01-prazo` | CA-01, CA-02 | — | 1 | 1 | tarefas/cli.py, README.md |
| `02-atrasadas` | CA-03, CA-04 | 01-prazo (contract) | 1 | 1 | tarefas/cli.py, README.md |
| `03-resumo` | CA-05 | 01-prazo (merge), 02-atrasadas (merge) | 2 | 1 | tarefas/cli.py, README.md |

Ordem dos merges: `01-prazo` → `02-atrasadas` → `03-resumo`
<!-- mass-spec:graph:end -->

## Pontos de conflito

- `tarefas/cli.py`: `01-prazo` e `02-atrasadas` acrescentam, na mesma onda, uma função `cmd_*`, uma entrada em `COMANDOS` e um subparser. Saída: cada task acrescenta a sua função no fim do bloco de comandos e a sua linha no fim de `COMANDOS` e dos subparsers; no merge de `02-atrasadas`, o conflito se resolve mantendo as duas adições.
- `README.md`, seção Comandos: mesma regra, uma linha por comando, as duas mantidas.

## Recursos isolados

Não se aplica: os testes usam um arquivo temporário cada um; não há porta nem banco.

## Decisões transversais

- O prazo é o campo `prazo` da tarefa, uma string `AAAA-MM-DD`. Sem prazo, o campo não existe; nenhum código grava `null`.
- A regra de atraso mora numa função só, `esta_atrasada(tarefa, hoje)`, em `tarefas/prazos.py`, criada por `02-atrasadas` e usada por `03-resumo`.
- "Hoje" entra por uma função `hoje()` em `tarefas/prazos.py`, que os testes substituem.

## Plano de integração

- Destino dos merges: preenchido ao iniciar a implementação.
- A cada merge: atualizar a branch da task com a integração; rodar os cenários da task e os das já integradas; rodar os checks.
- No merge de `02-atrasadas`: os testes dela passam a criar as tarefas com o comando `prazo`, no lugar das tarefas gravadas à mão.
- Passos de qualidade: por task, na rodada do implementador. Documentação (`README.md`, seção Comandos): cada task acrescenta a linha do seu comando, porque a convenção do repositório põe o comando novo no README; não há changelog.

## Evidências previstas

| Cenário | Evidência |
|---|---|
| CA-01 | o teste do cenário; `prazo 1 2030-01-15` num arquivo temporário, seguido da leitura do arquivo |
| CA-02 | o teste do cenário; `prazo 1 2030-02-30`, com o código de saída |
| CA-03 | o teste do cenário, com "hoje" fixado |
| CA-04 | o teste do cenário; `atrasadas` num arquivo sem prazos |
| CA-05 | o teste do cenário, com "hoje" fixado |
