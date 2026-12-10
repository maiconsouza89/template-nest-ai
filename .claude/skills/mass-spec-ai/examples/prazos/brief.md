# Brief

> Quero prazos na lista de tarefas. Três coisas: (1) um comando `prazo <id> <AAAA-MM-DD>` que dá um prazo a uma tarefa e recusa data inválida; (2) um comando `atrasadas` que lista só as tarefas com prazo vencido e ainda não concluídas, e avisa quando não há nenhuma; (3) um comando `resumo` que mostra quantas tarefas estão concluídas, pendentes e atrasadas. Quero o que der em paralelo.

O que este exemplo mostra, além da forma dos arquivos:

- **Cenário bem recortado**: um comportamento observável por cenário, com o valor exato que o teste vai afirmar. "Recusa data inválida" e "aceita data válida" são dois cenários, não um.
- **Task vertical**: cada task entrega um comando que o usuário roda. "Camada de armazenamento" não é task; o campo `prazo` nasce na task que primeiro o entrega ao usuário.
- **`contract` ou `merge`**: `02-atrasadas` só precisa saber a forma do campo `prazo`, então depende por `contract` e roda junto com `01-prazo`, contra tarefas gravadas à mão no formato do contrato. `03-resumo` chama a função de atraso que `02-atrasadas` implementa, então depende por `merge`.
- **Cada fato numa casa só**: o gherkin está só no `spec.md` e o `task.md` lista ID e título; as Decisões transversais citam os contratos em vez de resumi-los; o plano de `02-atrasadas` não repete as convenções da área, que estão no `context.md`.
- **Cenário que atravessa tasks**: CA-05 conta atrasadas e fica com `03-resumo`, a task que o completa.
