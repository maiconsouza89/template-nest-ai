# Paginação

Referência de como as rotas de lista devolvem os resultados em páginas. Toda lista da API pagina por cursor, do mesmo jeito.

## Contrato

```http
GET /api/v1/users?limit=2&cursor=0198c0de-0000-7000-8000-000000000002
```

| Parâmetro | Regra | Padrão |
|---|---|---|
| `limit` | Inteiro de 1 a 100: o máximo de itens da página. | 20 |
| `cursor` | O `nextCursor` da página anterior. Sem ele, a resposta é a primeira página. | ausente |

```json
{
  "items": [{ "id": "0198c0de-0000-7000-8000-000000000003" }],
  "nextCursor": null
}
```

| Campo | Conteúdo |
|---|---|
| `items` | Os itens da página, em ordem de criação, do mais antigo para o mais novo. Vazio quando não há mais nada. |
| `nextCursor` | O valor a mandar em `cursor` para ler a página seguinte, ou `null` na última página. |

- Para ler a lista inteira, o cliente repete a chamada com o `nextCursor` recebido até vir `null`.
- O cursor é o `id` do último item da página. O cliente o trata como opaco: só devolve o que recebeu.
- `limit` fora da faixa, não inteiro ou vazio, e `cursor` que não é um UUID, respondem 400 [`validation_error`](erros.md#catálogo), com o campo em `errors`.
- A resposta não traz o total de itens nem o número de páginas.

## Como a página é lida

- A lista é ordenada pela chave primária. Os IDs são UUID v7, gerados pelo banco, e por isso seguem a ordem de criação.
- A query pede os registros com `id` maior que o cursor (`WHERE id > $cursor ORDER BY id LIMIT $limit + 1`), sem `OFFSET` e sem `COUNT(*)`. O custo de uma página não cresce com a posição dela na lista.
- A query pede um registro a mais que o `limit`. Ele não entra em `items`: só diz que existe uma página seguinte.
- Nenhum item se repete: cada página começa depois do último item da anterior.
- Um registro criado entre duas chamadas aparece nas páginas seguintes.
- A lista não é uma fotografia do banco. O `id` é gerado no `INSERT`, e o registro só fica visível no `COMMIT`: um registro cuja transação termina depois de a caminhada já ter passado pelo `id` dele não aparece nessa caminhada, só na próxima. Não use a caminhada como sincronização exata.

## Peças

| Peça | Arquivo | Papel |
|---|---|---|
| `pageQuerySchema`, `PageQuery` | `src/http/pagination.ts` | Schema Zod da query string. Usado só por controllers. |
| `PageParams` | `src/database/page.ts` | `{ limit, cursor? }`: o que services e repositórios recebem. A saída do `pageQuerySchema` tem esse formato. |
| `Page<T>` | `src/database/page.ts` | `{ items, nextCursor }`. |
| `toPage(rows, limit)` | `src/database/page.ts` | Monta a página a partir das `limit + 1` linhas da query. As linhas precisam ter `id`. |
| `mapPage(page, fn)` | `src/database/page.ts` | Converte os itens e mantém o cursor. |

Cada camada converte os itens para o seu tipo: o repositório devolve `Page` de linhas da tabela, o service devolve `Page` do tipo que a feature expõe, e o controller devolve `Page` da resposta, pelo mapper.

## Listas paginadas

| Rota | Itens |
|---|---|
| `GET /users` | Contas; veja [Usuários](usuarios.md#rotas). |
| `GET /tasks` | Tarefas da conta, com filtro por `?status=`; veja [Tarefas](tarefas.md#get-tasks). |

Para paginar uma lista nova, veja [Paginar uma lista](../how-to/paginar-uma-lista.md).
