# 07-web-membros: a aba Membros com tabela, mudar papel e remover por diálogo, busca, carregar mais e o celular

## Entrega

A aba Membros passa ao visual novo: uma tabela com o avatar, o papel em badge e a data de entrada, o menu "⋯" de cada linha com **Mudar papel** e **Remover da organização** por diálogo, a busca por email, **Carregar mais** e, no celular, a lista de duas linhas. As confirmações deixam de mudar a URL.

## Cenários

- CA-15: A tabela de membros
- CA-16: Mudar o papel pelo diálogo
- CA-17: Remover pelo diálogo
- CA-18: O que um admin pode na tabela
- CA-21: Buscar membros na aba
- CA-22: Carregar mais membros
- CA-34: Membros no celular

## Dependências

- `05-web-area` (merge): a rota da aba e o layout. Pela `05`, também já estão na integração o design (`01-design`) e as listas da API (`02-api-listas`).

## Teto de cenários

São 7 cenários, acima do teto de 5. Todos são da mesma tabela e da mesma página: uma quebra serializaria duas tasks sobre os mesmos arquivos e atrasaria a aba Convites, que depende desta, em uma onda. Veja a pergunta do gate do breakdown.

## Limites da task

- `?remove=` e `?changeRole=` deixam de existir; os e2e de membros e de papéis (`organization-members`, `organization-roles`) são reescritos para os diálogos.
- Move a pessoa das tarefas (`apps/web/src/features/tasks/task-person.tsx`) para `src/components/identity/`, sem mudar o que as tarefas mostram (`breakdown.md`, Decisões transversais); os testes das tarefas continuam passando.
- Deixa no topo da aba um lugar para o botão **Convidar**, que a `09-web-convites` preenche; não cria o diálogo de convite.
- Não toca a aba Zona de perigo nem a de Convites.
