# Breakdown: do `spec.md` às tasks

## Índice

- Passos
- Recortar as tasks
- Dependências: `contract` ou `merge`
- O `task.md`
- Contratos
- O `breakdown.md`
- Fim da fase

## Passos

1. Faça a descoberta desta fase: estrutura do código, áreas que várias tasks tocariam, ferramentas de teste e de evidência, fluxo de git.
2. Recorte as tasks e escreva o `breakdown.json` (formato em `references/state.md`).
3. `ms waves`: calcula ondas, lotes e ordem dos merges, cria o estado das tasks e aponta, em `same_wave_shared_areas`, áreas que duas tasks da mesma onda tocam.
4. Por task, escreva `task.md` e `contract.md`. Escreva o `breakdown.md` pelo template e rode `ms waves` de novo para gravar a tabela.
5. `ms ready breakdown`, corrija o que ele apontar, e leve ao gate (no modo enxuto não há gate: `transition --to plan`).

## Recortar as tasks

Uma task é um corte **vertical**: quando ela termina, o usuário tem algo que não tinha, e os cenários dela provam isso. O teste: "o que o usuário consegue fazer depois desta task?". Se a resposta é "nada ainda", é uma camada, não uma task; junte-a à primeira task que a usa.

- Uma task é definida pelos cenários que entrega. Todo cenário pertence a exatamente uma task.
- Um cenário que atravessa tasks fica com a que o completa, a que depende das outras.
- Acima do teto de cenários, `validate` sinaliza: proponha a quebra ao usuário; ele pode manter.
- O id é `NN-<slug>`, na ordem em que você imagina a entrega.

## Dependências: `contract` ou `merge`

Pergunte, para cada dependência: a task precisa do **código** da outra rodando, ou só precisa saber a **forma** do que a outra expõe?

- Só a forma: `contract`. As duas rodam na mesma onda; a dependente trabalha contra um stub ou dados no formato do contrato, e o plano de integração diz como o stub é trocado no merge.
- O código: `merge`. A dependente vai para a onda seguinte.

Prefira `contract`: é ele que dá o paralelismo. Use `merge` quando um stub mentiria, isto é, quando o comportamento da outra task, e não só o formato, decide os cenários desta.

## O `task.md`

A seção Cenários lista só o ID e o título de cada cenário, uma linha por cenário (`- CA-01: Definir o prazo de uma tarefa`). O gherkin mora no `spec.md`; `validate` confere que cada ID existe lá e que o título é o mesmo.

## Contratos

Toda task tem `contract.md`. Cada item exposto leva ao menos um exemplo concreto, com valores reais: requisição e resposta, payload, chamada. Se o repositório tem o contrato em formato de máquina (OpenAPI, schema, tipo), aponte o arquivo e o trecho; o verificador compara com o gerado. Um contrato compartilhado mora na primeira task que o implementa; as outras o referenciam pelo id da task, entre crases. Uma task que não expõe nada a outra tem o arquivo com a linha `Sem contrato: <motivo>`.

## O `breakdown.md`

- **Pontos de conflito**: os arquivos que várias tasks vão tocar (migrations, registros de rotas ou módulos, arquivos gerados, lockfile, config). Cada um sai com uma decisão: serializar as tasks (vira dependência `merge`), eleger uma dona, ou uma regra de regeneração no merge.
- **Recursos isolados**: portas e bancos por worktree, quando os testes de duas tasks colidiriam.
- **Decisões transversais**: o que mais de uma task precisa decidir igual e nenhum contrato diz (modelo de dados, nomes, onde mora uma regra compartilhada). Todo subagente lê a seção inteira, então ela não repete outro arquivo:
  - forma de rota, payload ou erro fica no contrato da task dona; aqui, uma linha que o cita ("Rota de criação: contrato de `01-api`");
  - uma decisão que só uma task usa fica no plano dela;
  - uma decisão que vale para o projeto inteiro vira ADR, se o repositório usa ADRs.
- **Plano de integração**: o que fazer a cada merge (atualizar com a base, regenerar gerados, renumerar migrations, trocar stubs pela implementação real, rodar os cenários da task e os das já integradas, rodar os checks) e onde cai cada passo do fluxo de entrega do repositório: passos de qualidade, por task; documentação e changelog, uma vez, na fase `integrate` (no modo enxuto, no fim da task).
- **Evidências previstas**: responda, para cada cenário, "o repositório consegue evidenciar isto?". O teste automatizado de um cenário é descrito no plano da task, não aqui: a tabela lista só os cenários cuja evidência é outra coisa (uma tela, uma chamada por fora, uma observação), com o comando ou a observação. O que o repositório não tem como evidenciar é pergunta desta fase.

## Fim da fase

`ready breakdown` passa; o usuário aprovou o gate `breakdown` vendo a tabela do grafo, as ondas e os contratos; `transition --to plan`.
