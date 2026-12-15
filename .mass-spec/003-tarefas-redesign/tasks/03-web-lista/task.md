# 03-web-lista: a lista de tarefas em tabela, com abas, contagem e busca

## Entrega

`/tasks` passa ao design aprovado na `01-design`: a tabela com título, status, responsável, prazo e autor, as abas de status com a contagem, a busca pelo título e os estados vazios. Quem usa a lista vê de relance quem é o responsável de cada tarefa e acha uma pelo título.

## Cenários

- CA-08: A tabela da lista
- CA-09: Abas com a contagem
- CA-10: Buscar na lista
- CA-11: Busca sem resultado
- CA-12: Lista vazia de primeiro uso

## Dependências

- `01-design` (merge): segue os frames `tasks / …` aprovados.
- `02-api` (merge): usa o `schema.d.ts` regenerado e a API falsa com `q` e a contagem.

## Limites da task

- A paginação desta task continua a de hoje (o link **Próxima página**, com o cursor na URL) até a `05-web-lista-ordem` trocá-la por **Carregar mais**. O controle de ordenação também é da `05`; esta task só lê o `sort` da URL, se vier.
- Cria o que a `05` e a `06` usam, pelo `contract.md`: a exibição do prazo e do vencido, e a pessoa com avatar e email.
- O estado carregando (Skeleton) é do `<Suspense>` da lista.
