# 02-api: responsável, busca, ordenação e contagem na API de tarefas

## Entrega

A API de tarefas passa a ter o responsável, a referência embutida ao autor e ao responsável, a busca pelo título, as três ordenações com cursor que não repete nem pula e a rota de contagem por status. É tudo o que o web desta spec chama; o `apps/api/openapi.json` e o `schema.d.ts` do web saem regenerados.

## Cenários

- CA-01: Criar uma tarefa com responsável
- CA-02: Responsável de fora da organização
- CA-03: Tirar o responsável
- CA-04: O responsável que sai deixa as tarefas sem responsável
- CA-05: Buscar pelo título
- CA-06: Ordenar por prazo sem repetir nem pular
- CA-07: Contagem por status com a busca

## Dependências

Nenhuma. Roda na onda 1, ao lado da `01-design`.

## Teto de cenários

São 7 cenários, acima do teto de 5: a quebra em duas tasks serializaria as duas (os mesmos arquivos da feature `tasks`, a mesma regeneração do contrato) e atrasaria o web em uma onda. Veja a pergunta do gate do breakdown.

## Limites da task

- A quebra de contrato (`createdBy` sai) leva `!` no commit e `pnpm generate` antes dos checks.
- O web tem de continuar compilando e passando nos testes com a resposta nova: a task troca o que lê `createdBy` em `apps/web/src/features/tasks/` e na API falsa (`apps/web/test/fake-api.ts`) pelo formato novo, sem mudar nada que o usuário vê. A API falsa passa a responder o formato completo do contrato abaixo (`author`, `assignee`, `assigneeId`, `q`, `sort` e a contagem), com uma linha por rota no comentário do topo, para as tasks do web usarem.
- A regra de "quem sai deixa de ser responsável" mora no banco ou na transação que tira o vínculo, nunca num job: ao fim da saída ou da remoção, nenhuma tarefa da organização aponta para a conta.
- Não muda a forma da resposta paginada (`{ items, nextCursor }`) nem as rotas de organizações.
