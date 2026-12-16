# 06-web-organizacoes: a lista de organizações em tabela e a criação no visual novo

## Entrega

`/organizations`, o destino de "Gerenciar organizações", passa a ser uma tabela com o papel, a quantidade de membros e o badge da organização ativa, com **Carregar mais** e os estados novos; `/organizations/new` passa ao visual novo, com **Cancelar**. A lista também passa a mostrar o aviso de uma organização excluída, que a Zona de perigo usa.

## Cenários

- CA-30: A lista de organizações
- CA-31: Sem nenhuma organização

## Dependências

- `01-design` (merge): os frames `organizations / *` e `new-organization / *`.
- `02-api-listas` (merge): `memberCount` em cada organização da lista.

## Limites da task

- Toca `list/` e `create/` da feature e as duas páginas; não mexe na área da organização, que é da `05-web-area`.
- O cursor sai da URL, como nas tarefas: **Carregar mais** acrescenta as 20 seguintes, e um link antigo com `?cursor=` abre as 20 primeiras.
- O comportamento da criação não muda ([Criar organização](../../../../docs/web/reference/organizacoes.md)); só o visual e o botão **Cancelar**.
- Cria `src/components/identity/organization-avatar.tsx` igual ao da `05-web-area` (`breakdown.md`, Pontos de conflito).
