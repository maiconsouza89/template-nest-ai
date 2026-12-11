# Organização ativa e tarefas no web

## Objetivo

Dar ao web uma organização ativa, escolhida ao logar e mostrada no cabeçalho, e as páginas de tarefas dessa organização: listar com filtro por status, criar, ver, editar (inclusive o status) e excluir. A API já tem a feature `tasks` completa ([Tarefas](../../docs/api/reference/tarefas.md)); falta o usuário usá-la no web, sem escolher a organização a cada página.

## Público

Contas com sessão no web. As tarefas são para membros de uma organização, de qualquer papel, com o email verificado.

## Critérios de sucesso

- A conta com uma organização só nunca escolhe organização: ela vira a ativa ao logar.
- A conta com mais de uma escolhe uma vez, logo depois do login, e troca pelo cabeçalho quando quiser.
- O cabeçalho sempre mostra a organização ativa.
- Pelo menu **Tarefas**, o membro lista as tarefas da organização ativa, filtra por status, passa de página, cria, edita, muda o status e exclui.
- Cada recusa da API tem uma mensagem em pt-BR na tela, sem o `detail` em inglês.

## Fora do escopo

- Mudar a API, inclusive para guardar a organização ativa na sessão dela ou para apagar a descrição ou o prazo já gravados (o `PATCH` recusa `null`).
- Ordenar a lista de tarefas por outro critério que não a ordem de criação, ou buscar por texto.
- Mudar o status direto na linha da lista: o status muda no formulário da tarefa.
- Atribuir tarefa a um membro, comentários, anexos e notificações.
- Uma visão de tarefas de várias organizações juntas.
- Mudar a página da organização: ela não ganha link para as tarefas.
- Conta com mais de 20 organizações: o modal e o menu de troca mostram as 20 primeiras, na ordem da lista de organizações.

## Premissas

### Organização ativa

- A organização ativa fica num cookie do próprio web, apagado no logout e trocado a cada login. A API não muda: ela recusa com 404 `organization_not_found` quem não é membro ([Quem pode chamar](../../docs/api/reference/tarefas.md#quem-pode-chamar)), e é isso que diz ao web que a ativa deixou de valer.
- Com sessão e sem organização ativa válida, o web escolhe pelas organizações da conta: com uma, ela vira a ativa sem perguntar; com mais de uma, abre o modal **Escolha a organização**; com nenhuma, não há ativa. Vale logo depois do login e em qualquer página seguinte em que a ativa deixe de valer.
- O modal não fecha sem uma escolha: não tem botão de fechar, e nem a tecla Esc nem o clique fora o fecham.
- O cabeçalho mostra o nome da organização ativa, como a API o devolve agora (um rename aparece na próxima página). Clicar nele abre um menu com as organizações da conta, a ativa marcada; escolher outra a torna ativa e renderiza a página de novo. Numa página de tarefa (`/tasks/<id>` ou `/tasks/new`), a troca leva a `/tasks`.
- Criar uma organização ou aceitar um convite torna essa organização a ativa. Sair da organização ativa, ou ser removido dela, refaz a escolha na próxima página.
- O cabeçalho ganha o menu **Tarefas**, ao lado de **Organizações**, para quem tem sessão.

### Tarefas

- As rotas, os campos, os limites e os erros são os da API: [Tarefas](../../docs/api/reference/tarefas.md). Título de 1 a 200 caracteres sem os espaços das pontas e único na organização; descrição até 2000; status `todo`, `doing` ou `done`.
- Todo membro, de qualquer papel, vê e altera todas as tarefas da organização: o web não esconde nenhuma ação por papel ([Quem pode chamar](../../docs/api/reference/tarefas.md#quem-pode-chamar)).
- Toda rota de tarefas, inclusive a lista, exige o email verificado ([Quem pode chamar](../../docs/api/reference/tarefas.md#quem-pode-chamar)).
- Três páginas, todas com sessão e sempre da organização ativa: a lista `/tasks`, a criação `/tasks/new` e a tarefa `/tasks/<id>`, que mostra a tarefa e o formulário de edição. Uma tarefa de outra organização, inclusive de outra organização da própria conta, aparece como não encontrada.
- Os status aparecem como "A fazer" (`todo`), "Em andamento" (`doing`) e "Concluída" (`done`).
- O prazo é escolhido com data e hora, no horário de Brasília (`America/Sao_Paulo`), e aparece como `dd/mm/aaaa hh:mm` nesse fuso, como as datas de [Organizações no web](../../docs/web/reference/organizacoes.md#organizações-no-web).
- A lista segue a [Paginação](../../docs/web/reference/organizacoes.md#paginação) das listas de organizações: 20 por página, em ordem de criação, com o link **Próxima página**; o filtro por status vai na URL (`?status=`) e continua na página seguinte.
- A exclusão passa por confirmação na URL, sem diálogo, como em [Confirmação](../../docs/web/reference/organizacoes.md#confirmação), e os avisos de sucesso vêm da query string, como em [Avisos da página](../../docs/web/reference/organizacoes.md#avisos-da-página).
- Sem sessão, ou com 401, a página vai para o login e volta depois dele ([Sessão recusada](../../docs/web/reference/sessao.md#sessão-recusada)).
- Nas ações (criar, salvar, excluir), o 403 `email_unverified` mostra o alerta "Confirme seu email para mudar as tarefas.", com o link **Ir para a conta**; o 429 e a API fora do ar mostram as mensagens que todo formulário divide ([Componentes](../../docs/web/reference/componentes.md#erros-de-formulário)).

## Domínio e armadilhas

- "Tarefa" é o registro; "task" no glossário é o script do Turborepo ([Glossário](../../docs/glossario.md)). A interface só diz "tarefa".
- O cookie da organização ativa é só uma preferência: um id forjado ou velho não dá acesso a nada, porque a API confere a participação a cada chamada. O web não confia nele para mostrar dados sem a resposta da API.
- O membro removido por outra conta não recebe aviso nenhum: ele descobre na próxima chamada, pelo 404 `organization_not_found`.
- O título é único por organização, e a API decide: duas criações simultâneas com o mesmo título dão uma tarefa e um 409. O web não confere antes.
- A tarefa de outra organização responde 404 `task_not_found`, igual à que não existe: a página não pode dizer qual dos dois é.
- O `datetime-local` do navegador não tem fuso. Interpretar a hora no fuso do servidor, e não no de Brasília, desloca o prazo em horas sem erro visível.
- O formulário de edição chega com a descrição e o prazo gravados. Mandar no `PATCH` um campo que não mudou é inofensivo; mandar `null` para um campo esvaziado responde 400.

## Limites

- ✅ Sempre: tratar como texto (sem HTML) o nome da organização, o título, a descrição e o título que vem na query string de um aviso.
- ✅ Sempre: manter a API sem mudança; o web usa as rotas e o schema OpenAPI que já existem.
- ✅ Sempre: usar os componentes shadcn de diálogo e de menu para o modal e o menu de troca, adicionados pelo CLI do shadcn ([Componentes](../../docs/web/reference/componentes.md#adicionar-um-componente)).
- ⚠️ Pergunte antes: mudar a página da organização ou o menu do cabeçalho além da organização ativa e do item **Tarefas**.
- ⚠️ Pergunte antes: adicionar ao web uma dependência que não seja um componente shadcn.
- 🚫 Nunca: chamar a API do navegador; as chamadas saem do servidor ([ADR 0018](../../docs/adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md)).
- 🚫 Nunca: mostrar o `detail` em inglês de uma resposta de erro da API.

## Cenários

### CA-01: Login com uma organização a torna ativa

```gherkin
Dado uma conta membro só da organização "Acme"
Quando ela faz login
Então o cabeçalho mostra "Acme"
E nenhum modal de escolha aparece
```

### CA-02: Login com várias organizações abre o modal

```gherkin
Dado uma conta membro das organizações "Acme" e "Globex"
Quando ela faz login
Então a página de destino mostra o modal "Escolha a organização", com as opções "Acme" e "Globex"
E ao escolher "Globex" o modal fecha e o cabeçalho mostra "Globex"
```

### CA-03: O modal não fecha sem escolha

```gherkin
Dado o modal "Escolha a organização" aberto
Quando a conta aperta Esc ou clica fora do modal
Então o modal continua aberto
E ele não tem botão de fechar
```

### CA-04: Novo login refaz a escolha

```gherkin
Dado uma conta membro de "Acme" e "Globex" que escolheu "Globex" e fez logout
Quando ela faz login de novo
Então o modal "Escolha a organização" abre
```

### CA-05: Login sem organização

```gherkin
Dado uma conta que não é membro de nenhuma organização
Quando ela faz login
Então o cabeçalho não mostra organização
E nenhum modal de escolha aparece
```

### CA-06: Trocar a organização pelo cabeçalho

```gherkin
Dado uma conta membro de "Acme" e "Globex", com "Acme" ativa, em /tasks
Quando ela clica em "Acme" no cabeçalho
Então abre um menu com "Acme", marcada como a ativa, e "Globex"
E ao escolher "Globex" o cabeçalho mostra "Globex"
E a lista mostra as tarefas da "Globex"
```

### CA-07: Trocar numa página de tarefa volta à lista

```gherkin
Dado uma conta com "Acme" ativa, na página de uma tarefa da "Acme"
Quando ela troca a organização ativa para "Globex" pelo cabeçalho
Então o navegador vai para /tasks
E a lista mostra as tarefas da "Globex"
```

### CA-08: Criar uma organização a torna ativa

```gherkin
Dado uma conta com "Acme" ativa
Quando ela cria a organização "Initech"
Então o cabeçalho mostra "Initech"
```

### CA-09: Aceitar um convite torna a organização ativa

```gherkin
Dado uma conta com "Acme" ativa e um convite para a "Globex"
Quando ela aceita o convite
Então o cabeçalho mostra "Globex"
```

### CA-10: Sair da organização ativa com uma restante

```gherkin
Dado uma conta membro de "Acme" e "Globex", com "Acme" ativa
Quando ela sai da "Acme"
Então o cabeçalho mostra "Globex"
E nenhum modal de escolha aparece
```

### CA-11: Removido da organização ativa com várias restantes

```gherkin
Dado uma conta membro de "Acme", "Globex" e "Initech", com "Acme" ativa
E outra conta a remove da "Acme"
Quando ela abre /tasks
Então o modal "Escolha a organização" abre, com "Globex" e "Initech"
```

### CA-12: Menu Tarefas no cabeçalho

```gherkin
Dado uma conta com sessão
Quando ela abre qualquer página do web
Então o cabeçalho tem o link "Tarefas" para /tasks, ao lado de "Organizações"
E sem sessão o cabeçalho não tem o link "Tarefas"
```

### CA-13: Listar as tarefas da organização ativa

```gherkin
Dado a organização ativa "Acme" com as tarefas "Escrever o relatório" (status todo, prazo 2026-12-24T12:00:00Z) e "Revisar contrato" (status done, sem prazo), criadas nessa ordem
Quando um membro abre /tasks
Então o título da página é "Tarefas da Acme"
E a lista mostra "Escrever o relatório", "A fazer", "24/12/2026 09:00" e depois "Revisar contrato", "Concluída", sem prazo
E cada título é um link para /tasks/<id da tarefa>
E a página tem o link "Nova tarefa" para /tasks/new
```

### CA-14: Lista sem tarefas

```gherkin
Dado a organização ativa "Acme" sem tarefas
Quando um membro abre /tasks
Então a página mostra "Nenhuma tarefa nesta organização."
E o link "Nova tarefa"
```

### CA-15: Tarefas sem organização

```gherkin
Dado uma conta que não é membro de nenhuma organização
Quando ela abre /tasks
Então a página mostra "Você não é membro de nenhuma organização."
E o link "Criar organização" para /organizations/new
```

### CA-16: Filtrar por status

```gherkin
Dado a organização ativa "Acme" com uma tarefa "A" em todo e uma tarefa "B" em doing
Quando um membro escolhe o filtro "Em andamento" na lista
Então a URL passa a ter ?status=doing
E a lista mostra só a tarefa "B"
E o filtro "Em andamento" aparece como o escolhido
```

### CA-17: Filtro sem tarefas

```gherkin
Dado a organização ativa "Acme" sem tarefas em done
Quando um membro abre /tasks?status=done
Então a página mostra "Nenhuma tarefa com o status Concluída."
```

### CA-18: Status desconhecido na URL

```gherkin
Dado a organização ativa "Acme" com uma tarefa "A" em todo e uma tarefa "B" em done
Quando um membro abre /tasks?status=xyz
Então a lista mostra as tarefas "A" e "B"
E o filtro "Todas" aparece como o escolhido
```

### CA-19: Próxima página mantém o filtro

```gherkin
Dado a organização ativa "Acme" com 21 tarefas em todo
Quando um membro abre /tasks?status=todo
Então a lista mostra as 20 primeiras, em ordem de criação
E o link "Próxima página" leva a /tasks?status=todo&cursor=<id da 20ª tarefa>
E essa página mostra só a 21ª tarefa, sem o link "Próxima página"
```

### CA-20: Lista com o email não verificado

```gherkin
Dado um membro da organização ativa "Acme" com o email não verificado
Quando ele abre /tasks
Então a página mostra "Confirme seu email para ver as tarefas."
E o link "Ir para a conta"
```

### CA-21: API fora do ar na lista

```gherkin
Dado que a API não responde
Quando um membro abre /tasks
Então a página mostra "Não foi possível carregar as tarefas. Tente de novo em instantes."
```

### CA-22: Ir ao login e voltar

```gherkin
Dado um visitante sem sessão
Quando ele abre /tasks
Então vai para o login com next=/tasks
E depois do login volta para /tasks
```

### CA-23: Criar uma tarefa

```gherkin
Dado um membro da organização ativa "Acme" em /tasks/new
Quando ele preenche o título "  Escrever o relatório  ", a descrição "Para a diretoria", o status "Em andamento", o prazo 24/12/2026 09:00 e clica em "Criar tarefa"
Então a API grava na "Acme" a tarefa com o título "Escrever o relatório", status doing e prazo 2026-12-24T12:00:00.000Z
E o navegador vai para /tasks/<id da tarefa nova>
E a página mostra o alerta "Tarefa Escrever o relatório criada"
```

### CA-24: Criar só com o título

```gherkin
Dado um membro da organização ativa "Acme" em /tasks/new
Quando ele preenche só o título "Ligar para o cliente" e clica em "Criar tarefa"
Então a API grava a tarefa com status todo, sem descrição e sem prazo
```

### CA-25: Título vazio

```gherkin
Dado um membro da organização ativa "Acme" em /tasks/new
Quando ele deixa o título só com espaços e clica em "Criar tarefa"
Então o campo Título mostra "Informe o título da tarefa"
E a API não recebe nenhuma chamada de criação
```

### CA-26: Título que já existe

```gherkin
Dado a organização ativa "Acme" com a tarefa "Escrever o relatório"
Quando um membro tenta criar outra tarefa com o título "Escrever o relatório"
Então o campo Título mostra "Já existe uma tarefa com este título na organização"
E os outros campos continuam preenchidos
```

### CA-27: Ver uma tarefa

```gherkin
Dado a tarefa "Escrever o relatório" da organização ativa "Acme", com a descrição "Para a diretoria", status doing, prazo 2026-12-24T12:00:00Z, criada em 2026-12-01T12:00:00Z
Quando um membro abre /tasks/<id da tarefa>
Então o título da página é "Escrever o relatório"
E o formulário traz o título, a descrição "Para a diretoria", o status "Em andamento" e o prazo 24/12/2026 09:00
E a página mostra "Criada em 01/12/2026 09:00"
E o link "Voltar às tarefas" para /tasks
```

### CA-28: Tarefa de outra organização

```gherkin
Dado uma conta membro de "Acme" e "Globex", com "Acme" ativa
E uma tarefa da "Globex"
Quando ela abre /tasks/<id da tarefa da Globex>
Então a página mostra "Tarefa não encontrada"
E o link "Ver as tarefas" para /tasks
```

### CA-29: Editar uma tarefa e mudar o status

```gherkin
Dado a tarefa "Escrever o relatório" da organização ativa "Acme", em todo
Quando um membro muda o título para "Escrever o relatório anual", o status para "Concluída" e clica em "Salvar tarefa"
Então a API grava o título novo e o status done
E o formulário mostra o alerta "Tarefa salva"
E o título da página passa a ser "Escrever o relatório anual"
```

### CA-30: Título de outra tarefa na edição

```gherkin
Dado a organização ativa "Acme" com as tarefas "A" e "B"
Quando um membro muda o título da tarefa "B" para "A" e clica em "Salvar tarefa"
Então o campo Título mostra "Já existe uma tarefa com este título na organização"
E a tarefa "B" continua com o título "B"
```

### CA-31: Esvaziar a descrição ou o prazo gravados

```gherkin
Dado a tarefa "A" da organização ativa "Acme" com a descrição "X" e um prazo
Quando um membro apaga a descrição e o prazo e clica em "Salvar tarefa"
Então o campo Descrição mostra "A descrição gravada não pode ser apagada"
E o campo Prazo mostra "O prazo gravado não pode ser apagado"
E a API não recebe nenhuma chamada de alteração
```

### CA-32: Excluir com confirmação

```gherkin
Dado a tarefa "Escrever o relatório" da organização ativa "Acme"
Quando um membro clica em "Excluir tarefa" na página dela
Então a página mostra "Excluir a tarefa Escrever o relatório?" com os botões "Excluir" e "Voltar"
E ao clicar em "Excluir" a API apaga a tarefa
E o navegador vai para /tasks com o alerta "Tarefa Escrever o relatório excluída"
```

### CA-33: Excluir uma tarefa que já não existe

```gherkin
Dado a confirmação de exclusão da tarefa "A" aberta
E a tarefa "A" excluída por outra aba
Quando o membro clica em "Excluir"
Então o navegador vai para /tasks com o alerta "A tarefa não existe mais."
```

### CA-34: Sem JavaScript

```gherkin
Dado um navegador com o JavaScript desligado
Quando um membro abre /tasks ou a página de uma tarefa
Então a página mostra "Para ver e gerir as tarefas, ligue o JavaScript do navegador."
```
