# 08-paleta: a paleta ⌘K e os atalhos de teclado

## Entrega

A paleta ⌘K em toda página do shell, aberta pelo teclado ou pelo botão "Buscar ou executar…" do menu lateral, com páginas, ações, troca de organização, tema e busca de tarefas da organização ativa, mais os atalhos C e ? e a lista de atalhos.

## Cenários

- CA-43: Abrir a paleta pelo teclado
- CA-44: Fechar a paleta devolve o foco
- CA-45: A paleta sem texto
- CA-46: A paleta para quem não pode convidar
- CA-47: Buscar tarefa na paleta
- CA-48: No máximo cinco tarefas na paleta
- CA-49: Trocar de organização pela paleta
- CA-50: Trocar o tema pela paleta
- CA-51: A paleta sem organização ativa
- CA-52: Atalho C cria tarefa
- CA-53: Atalho C não dispara num campo
- CA-54: Lista de atalhos

## Dependências

- `02-shell` (merge): o menu lateral e o layout onde a paleta é montada.

## Limites da task

- A busca de tarefas usa a busca que a API já tem, chamada pelo servidor; o navegador não chama a API.
- Trocar de organização e trocar o tema usam as ações que já existem ([Organização ativa](../../../../docs/web/reference/organizacao-ativa.md), [Tema](../../../../docs/web/reference/tema.md)).
- Sem JavaScript não há paleta nem atalhos, e o botão do menu lateral não aparece.
