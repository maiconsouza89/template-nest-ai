# 04-web-criar: criar uma tarefa com responsável e o seletor de data

## Entrega

`/tasks/new` passa ao design aprovado: o responsável num Select com os membros da organização, o Status no mesmo Select, e o prazo num seletor de data com o campo de hora opcional ao lado. Quem cria a tarefa já a atribui e escolhe o dia com um clique.

## Cenários

- CA-17: Criar com responsável e prazo sem hora
- CA-18: Criar com prazo e hora
- CA-19: O seletor de responsável
- CA-20: Nova tarefa sem JavaScript

## Dependências

- `01-design` (merge): segue os frames `new-task / …` aprovados e os componentes DatePicker e TimeInput.
- `02-api` (merge): usa `assigneeId`, o 422 `assignee_not_member` e o `schema.d.ts` regenerado.

## Limites da task

- Os campos que a edição também usa (Status, Responsável, Prazo e a leitura dos membros) ficam em `features/tasks/form/`, na raiz da feature, pelo `contract.md`: a `06-web-tarefa` os usa sem reescrever.
- O formulário de edição de hoje continua funcionando com os campos de hoje até a `06`; esta task não muda `edit/`.
- Os componentes entram pelo CLI do shadcn (`select`, `popover`, `calendar`); a dependência que o Calendar traz é a única nova do `package.json`.
- `/tasks/new` sai da lista de páginas cujo formulário fica fora do `<Suspense>`; a mudança na documentação é da fase `integrate`.
