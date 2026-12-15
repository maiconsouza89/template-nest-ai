# Fatia de Tarefas do redesign: design no Figma, responsável, busca, ordenação e contagem

## Objetivo

Levar as tarefas ao visual do redesign e aos padrões de lista de um SaaS B2B: o fluxo de tarefas ganha telas no arquivo Figma `andaime-ai`, a tarefa ganha um responsável, e a lista ganha busca, ordenação, contagem por status e "Carregar mais". Hoje o Figma não tem telas de tarefas, a lista do web é uma coluna de links com paginação por página, e a API só filtra por status. A feature `tasks` é a [feature de referência](../../docs/glossario.md) do template: o que ela ganha aqui é o exemplo que membros e convites vão copiar. As decisões vêm da conversa com você antes desta spec (`questions.md`, entrada `brief`, G1 a G23) e do roteiro da [spec 002](../002-redesign-saas/questions.md) (brief, Q12, Q14, Q15, Q19 e Q22).

## Público

- Membros de uma organização, de qualquer papel, que usam as tarefas no web, no computador e no celular.
- Quem parte do template: a feature de tarefas é o modelo de lista, busca, ordenação, contagem e referência a outra conta que as próximas features copiam.

## Critérios de sucesso

- O fluxo de tarefas existe no Figma, no computador e no celular, com os estados da Q19, e você o aprovou antes de o código começar.
- Uma tarefa pode ter um responsável, e a lista mostra quem é, sem abrir a tarefa.
- A lista acha uma tarefa pelo título, ordena por criação ou por prazo e mostra quantas tarefas há em cada status.
- "Carregar mais" acrescenta tarefas sem repetir nem pular nenhuma, em qualquer ordenação.
- As páginas de tarefas seguem os frames aprovados.

## Fora do escopo

- Filtro por responsável e "Minhas tarefas" (G14).
- Busca na descrição, busca sem acentos e ordenação por título (G11, G12).
- Combobox ou busca de membros no seletor de responsável (G15).
- E-mail ou notificação ao atribuir uma tarefa.
- Nome e imagem da conta: entram nas fatias Conta e upload (G6).
- Apagar a descrição ou o prazo gravados: a regra de hoje fica ([Editar](../../docs/web/reference/tarefas.md#editar)).
- O bug #79, do convite com a API fora do ar (G23).

## Premissas

### Design no Figma

- O design é uma task desta spec, a primeira, e as de código esperam o seu gate sobre ele. As regras estão em `.mass-spec/context.md`, Convenções, "design no Figma" (Q-002).
- O fluxo de tarefas é desenhado nas páginas "Telas no computador" (1440) e "Telas no celular" (390), numa seção própria, seguindo o frame "Conventions" do arquivo. O F09 Notas, na página Arquivo, é a referência de estados e não muda.
- Entram os componentes que faltam: o seletor de data (Popover e Calendar) e o campo de hora ao lado dele. Os demais já existem na página Componentes: Table, Empty, InputGroup de busca, Badge, Tabs, Alert Dialog, Avatar e Select.
- Fundamentos e Marca não mudam.

### Responsável

- Uma tarefa tem no máximo um responsável, que é um membro da organização dela. É opcional: a tarefa nasce sem, a menos que quem a cria escolha um (G7).
- Qualquer membro escolhe, troca ou tira o responsável, como muda os outros campos; o papel na organização não muda nada ([Quem pode chamar](../../docs/api/reference/tarefas.md#quem-pode-chamar)).
- Escolher uma conta que não é membro da organização responde 422, com o código `assignee_not_member`.
- Tirar o responsável é mandar o responsável vazio (`assigneeId: null`) na alteração. É o único campo da alteração que aceita vazio (G7).
- Quando o responsável sai da organização, é removido dela ou tem a conta excluída, a tarefa fica sem responsável. O autor não muda nesses casos ([Quando um membro sai](../../docs/api/reference/tarefas.md#quando-um-membro-sai)).
- As tarefas que já existem ficam sem responsável.

### Resposta da tarefa

- A tarefa passa a trazer `author` e `assignee`, cada um `{ id, email }` ou `null`; `createdBy` sai (G16). É uma quebra de contrato: o commit leva `!`.
- `author` é `null` quando a conta que criou a tarefa foi excluída, como o `createdBy` de hoje. O email do autor aparece mesmo depois que ele sai da organização.

### Lista na API

- **Busca** (`q`): procura só no título, por "contém", sem diferença entre maiúsculas e minúsculas; acentos contam. Até 200 caracteres; vazia é o mesmo que não buscar. Vale junto com o status e o cursor (G11).
- **Ordenação** (`sort`): `newest`, o padrão, da criação mais nova para a mais antiga; `oldest`, a ordem de hoje; `due`, as tarefas com prazo do mais próximo ao mais distante, e as sem prazo no fim (G12). Um valor desconhecido responde 400.
- Em qualquer ordenação, a página seguinte, pelo cursor, não repete nem pula tarefas, mesmo com prazos iguais ou ausentes.
- **Contagem**: uma rota própria, `GET /tasks/counts`, aceita `q` e responde `{ all, todo, doing, done }`. Respeita a busca e ignora o status. A resposta paginada da lista não muda de forma (G13).

### Lista no web

- No computador, uma tabela com as colunas Título (link para a tarefa), Status (badge), Responsável, Prazo e Autor (Q14 da 002).
- No celular, uma lista em que cada tarefa ocupa duas linhas: o título e o status na primeira, o responsável e o prazo na segunda (Q14 da 002).
- Acima da lista: as abas **Todas**, **A fazer**, **Em andamento** e **Concluída**, cada uma com a contagem ao lado; a busca, com o texto de exemplo "Buscar tarefas"; e a ordenação, com **Mais recentes**, **Mais antigas** e **Prazo mais próximo**. O link **Nova tarefa** continua.
- A aba, a busca e a ordenação ficam na URL (`status`, `q`, `sort`); o cursor não fica. Recarregar volta às 20 primeiras (G20).
- A busca vale ao enviar, por Enter ou pelo botão, e não a cada tecla (G11).
- Abaixo da lista, **Carregar mais** acrescenta as 20 seguintes abaixo das que já estão na tela. Sem mais tarefas, o botão some (G20).
- Responsável e autor aparecem como um avatar com a inicial do email e o email ao lado; na tabela, o email longo é cortado com reticências e aparece inteiro num tooltip (G6). Sem responsável, "Sem responsável"; autor com a conta excluída, "Conta excluída".
- Estados (Q19 da 002): carregando, com Skeleton; vazia de primeiro uso, "Nenhuma tarefa ainda", com o botão **Nova tarefa**; vazia por busca ou aba, "Nenhuma tarefa encontrada", com **Limpar busca** quando há busca.
- Os estados de hoje que dependem do cursor na URL ("Não há mais tarefas.", **Voltar à primeira página**, **Próxima página**) deixam de existir.

### Prazo

- O prazo se escolhe num seletor de data (Calendar num Popover) e num campo de hora ao lado, opcional e vazio por padrão (G8, G9).
- Sem hora, o prazo é às 23:59 do dia escolhido, no horário de Brasília. Um prazo às 23:59 de Brasília aparece só com a data (`dd/mm/aaaa`), e o campo de hora volta vazio ao editar; qualquer outra hora aparece com a data e a hora (`dd/mm/aaaa hh:mm`), como hoje (Q-005).
- **Vencido**: o prazo já passou e a tarefa não está Concluída. O "agora" é o instante em que o servidor monta a página. O prazo vencido aparece em vermelho e com o texto "Vencido" ao lado, na tabela, na lista do celular e na página da tarefa (G22).

### Formulário

- Criar e editar têm os campos Título, Descrição, Status, Responsável e Prazo. Status e Responsável usam o Select do Figma; Responsável começa em "Sem responsável" e lista os membros pelo email (G15, Q-004).
- O seletor de responsável mostra até os 100 primeiros membros da organização; uma organização com mais membros não oferece os outros. É um limite documentado do exemplo (G15).
- `/tasks/new` passa a precisar de JavaScript. Sem ele, mostra "Para criar uma tarefa, ligue o JavaScript do navegador." (G10).
- Os textos, as mensagens e os avisos de hoje continuam ([Tarefas no web](../../docs/web/reference/tarefas.md)), salvo o que esta seção e as seguintes mudam. A recusa de `assignee_not_member` aparece no campo Responsável: "Escolha um membro da organização" (Q-007).

### Página da tarefa

- `/tasks/<id>` abre em leitura: título, status, responsável, prazo, descrição, autor e data de criação, com os botões **Editar** e **Excluir** (Q15 da 002).
- **Editar** leva a `/tasks/<id>?edit=1`, com o formulário. **Salvar** volta a `/tasks/<id>` com o aviso "Tarefa salva"; **Cancelar** volta sem mudar nada (G21, Q-006).
- **Excluir** abre um diálogo de alerta na própria página, "Excluir a tarefa `<título>`?", com **Excluir** e **Cancelar**. Excluir leva a `/tasks` com o aviso de hoje. `?delete=1` deixa de existir (G21).

## Domínio e armadilhas

- **Autor e Responsável são papéis diferentes.** O autor é quem criou e fica para sempre, mesmo fora da organização; o responsável é quem faz, e por isso tem de ser membro. Uma tarefa pode ter autor e responsável iguais.
- **O responsável não dá direito nenhum.** Todo membro continua mudando toda tarefa, inclusive a de que é responsável outra pessoa.
- **O responsável que sai deixa a tarefa sem dono de execução, não sem histórico.** Ninguém de fora fica atribuído a uma tarefa da organização, mas o autor continua aparecendo.
- **O prazo "sem hora" é o fim do dia em Brasília, não à meia-noite.** "Vence hoje" só é vencido depois das 23:59 de hoje. Num prazo do mesmo dia com hora escolhida, vale a hora.
- **"Prazo mais próximo" põe as vencidas primeiro**: um prazo que já passou é o menor de todos.
- **A contagem das abas e a lista podem discordar por um instante**: são duas leituras, e outra pessoa pode criar ou excluir uma tarefa entre elas.
- **Sem o cursor na URL, um link da lista sempre abre as 20 primeiras.** Quem compartilha a lista compartilha a aba, a busca e a ordenação, não a posição.

## Limites

- ✅ Sempre: seguir os frames aprovados no Figma. Uma diferença que a implementação exija volta para você antes de entrar.
- ✅ Sempre: texto visível e rótulo acessível em pt-BR, com os termos do [glossário](../../docs/glossario.md).
- ✅ Sempre: componente novo do web entra pelo CLI do shadcn ([Adicionar um componente](../../docs/web/reference/componentes.md#adicionar-um-componente)).
- ✅ Sempre: depois de mudar uma rota, `pnpm generate`; o `apps/api/openapi.json` e o `schema.d.ts` do web andam juntos.
- ⚠️ Pergunte antes: mudar a forma de uma resposta ou de uma rota além do que está em Premissas.
- ⚠️ Pergunte antes: adicionar ao web uma dependência que não seja um componente shadcn ou uma dependência que ele traga.
- ⚠️ Pergunte antes: mudar Fundamentos ou Marca no Figma.
- ⚠️ Pergunte antes: mudar o comportamento das páginas de tarefas além do que está em Premissas.
- 🚫 Nunca: editar o Figma sem uma versão nomeada salva antes, no histórico do arquivo (Q-003).
- 🚫 Nunca: mudar ou apagar o que está na página Arquivo do Figma.
- 🚫 Nunca: deixar uma tarefa com um responsável que não é membro da organização dela.

## Cenários

### CA-01: Criar uma tarefa com responsável

```gherkin
Dado a organização "Acme" com os membros "ana@example.com" e "bia@example.com"
Quando "ana@example.com" cria a tarefa "Escrever o relatório" com o responsável "bia@example.com"
Então a API responde 201 com "author" { id da Ana, "ana@example.com" } e "assignee" { id da Bia, "bia@example.com" }
E a resposta não tem o campo "createdBy"
```

### CA-02: Responsável de fora da organização

```gherkin
Dado a organização "Acme" e a conta "eva@example.com", que não é membro dela
Quando um membro cria ou altera uma tarefa de "Acme" com o responsável "eva@example.com"
Então a API responde 422 com o código "assignee_not_member"
E nada é gravado
```

### CA-03: Tirar o responsável

```gherkin
Dado uma tarefa de "Acme" com o responsável "bia@example.com"
Quando um membro a altera com "assigneeId": null
Então a API responde 200 com "assignee": null
```

### CA-04: O responsável que sai deixa as tarefas sem responsável

```gherkin
Dado "bia@example.com" responsável por duas tarefas de "Acme", uma delas criada por ela
Quando ela sai da organização "Acme"
Então as duas tarefas vêm com "assignee": null
E a que ela criou continua com "author" { id da Bia, "bia@example.com" }
```

### CA-05: Buscar pelo título

```gherkin
Dado as tarefas "Escrever o Relatório", "Revisar relatório" e "Pagar contas" em "Acme"
Quando um membro lista as tarefas com "?q=relat"
Então a resposta traz "Escrever o Relatório" e "Revisar relatório", e não "Pagar contas"
```

### CA-06: Ordenar por prazo sem repetir nem pular

```gherkin
Dado 5 tarefas em "Acme": duas com o prazo 10/01/2027, uma com 05/01/2027 e duas sem prazo
Quando um membro lista com "?sort=due&limit=2" e segue o "nextCursor" até o fim
Então as páginas trazem, em ordem, a de 05/01, as duas de 10/01 e as duas sem prazo
E nenhuma tarefa aparece duas vezes
```

### CA-07: Contagem por status com a busca

```gherkin
Dado em "Acme" as tarefas "Relatório A" (A fazer), "Relatório B" (Concluída) e "Contas" (A fazer)
Quando um membro chama "GET /tasks/counts?q=relat"
Então a API responde 200 com { "all": 2, "todo": 1, "doing": 0, "done": 1 }
```

### CA-08: A tabela da lista

```gherkin
Dado em "Acme" a tarefa "Escrever o relatório", A fazer, criada por "ana@example.com", com o responsável "bia@example.com" e o prazo 24/12/2026 às 23:59 de Brasília
Quando um membro abre "/tasks" numa janela de 1440px, em 20/12/2026
Então a tabela tem as colunas "Título", "Status", "Responsável", "Prazo" e "Autor"
E a linha da tarefa mostra o link "Escrever o relatório", o status "A fazer", o avatar "B" com "bia@example.com", "24/12/2026" e "ana@example.com"
```

### CA-09: Abas com a contagem

```gherkin
Dado em "Acme" 2 tarefas A fazer, 1 Em andamento e 1 Concluída
Quando um membro abre "/tasks" e escolhe a aba "A fazer"
Então as abas mostram "Todas 4", "A fazer 2", "Em andamento 1" e "Concluída 1"
E a lista mostra só as 2 tarefas A fazer, e a URL tem "status=todo"
```

### CA-10: Buscar na lista

```gherkin
Dado em "Acme" as tarefas "Escrever o relatório" (A fazer), "Revisar relatório" (Concluída) e "Pagar contas" (A fazer)
Quando um membro digita "relat" na busca de "/tasks" e aperta Enter
Então a lista mostra só "Escrever o relatório" e "Revisar relatório", e a URL tem "q=relat"
E as abas mostram "Todas 2", "A fazer 1", "Em andamento 0" e "Concluída 1"
```

### CA-11: Busca sem resultado

```gherkin
Dado em "Acme" a tarefa "Pagar contas"
Quando um membro busca "relatório" em "/tasks"
Então a página mostra "Nenhuma tarefa encontrada" e o botão "Limpar busca"
E "Limpar busca" leva a "/tasks" com a lista inteira
```

### CA-12: Lista vazia de primeiro uso

```gherkin
Dado a organização "Acme" sem nenhuma tarefa
Quando um membro abre "/tasks"
Então a página mostra "Nenhuma tarefa ainda" e o botão "Nova tarefa", que leva a "/tasks/new"
E não mostra a tabela
```

### CA-13: Ordenar a lista por prazo

```gherkin
Dado em "Acme" as tarefas "Sem prazo", "Prazo em 10/01" e "Prazo em 05/01", criadas nessa ordem
Quando um membro abre "/tasks" e escolhe a ordenação "Prazo mais próximo"
Então a lista mostra "Prazo em 05/01", "Prazo em 10/01" e "Sem prazo", nessa ordem
E a URL tem "sort=due"
```

### CA-14: Carregar mais

```gherkin
Dado 25 tarefas em "Acme"
Quando um membro abre "/tasks" e clica em "Carregar mais"
Então a lista mostra as 25 tarefas, sem nenhuma repetida, e o botão "Carregar mais" some
E a URL não tem "cursor"
```

### CA-15: Prazo vencido

```gherkin
Dado em "Acme", em 20/12/2026, a tarefa "Atrasada", A fazer, e a tarefa "Feita", Concluída, as duas com o prazo 19/12/2026
Quando um membro abre "/tasks"
Então a linha de "Atrasada" mostra "Vencido" ao lado do prazo
E a linha de "Feita" não mostra "Vencido"
```

### CA-16: A lista no celular

```gherkin
Dado em "Acme" a tarefa "Escrever o relatório", com o responsável "bia@example.com"
Quando um membro abre "/tasks" numa janela de 390px
Então a página não tem tabela
E a tarefa aparece num item com o link "Escrever o relatório", o status, "bia@example.com" e o prazo
```

### CA-17: Criar com responsável e prazo sem hora

```gherkin
Dado a organização ativa "Acme", com os membros "ana@example.com" e "bia@example.com"
Quando "ana@example.com" cria em "/tasks/new" a tarefa "Escrever o relatório", com o responsável "bia@example.com" e o dia 24/12/2026 no seletor de data, sem hora
Então a API recebe "assigneeId" da Bia e "dueAt" "2026-12-25T02:59:00.000Z"
E o navegador vai para a página da tarefa, com o aviso "Tarefa Escrever o relatório criada"
```

### CA-18: Criar com prazo e hora

```gherkin
Dado a organização ativa "Acme"
Quando um membro cria em "/tasks/new" uma tarefa com o dia 24/12/2026 e a hora 09:00
Então a API recebe "dueAt" "2026-12-24T12:00:00.000Z"
```

### CA-19: O seletor de responsável

```gherkin
Dado a organização ativa "Acme", com os membros "ana@example.com" e "bia@example.com"
Quando um membro abre o campo "Responsável" em "/tasks/new"
Então as opções são "Sem responsável", "ana@example.com" e "bia@example.com"
E "Sem responsável" vem escolhida
```

### CA-20: Nova tarefa sem JavaScript

```gherkin
Dado um navegador sem JavaScript, com sessão e a organização ativa "Acme"
Quando ele abre "/tasks/new"
Então a página mostra "Para criar uma tarefa, ligue o JavaScript do navegador."
```

### CA-21: A tarefa em leitura

```gherkin
Dado a tarefa "Escrever o relatório", Em andamento, criada por "ana@example.com", com o responsável "bia@example.com", o prazo 24/12/2026 às 09:00 de Brasília e a descrição "Até sexta"
Quando um membro abre "/tasks/<id>"
Então a página mostra o título, "Em andamento", "bia@example.com", "24/12/2026 09:00", "Até sexta" e "ana@example.com", sem campos de formulário
E os botões "Editar" e "Excluir"
```

### CA-22: Editar e salvar

```gherkin
Dado a tarefa "Escrever o relatório", A fazer, sem responsável, em "/tasks/<id>"
Quando um membro clica em "Editar", escolhe o status "Concluída" e o responsável "bia@example.com" e clica em "Salvar"
Então o navegador vai para "/tasks/<id>", em leitura, com o aviso "Tarefa salva"
E a página mostra "Concluída" e "bia@example.com"
```

### CA-23: Cancelar a edição

```gherkin
Dado a tarefa "Escrever o relatório" em "/tasks/<id>?edit=1"
Quando um membro muda o título para "Outro título" e clica em "Cancelar"
Então o navegador vai para "/tasks/<id>", em leitura
E a tarefa continua "Escrever o relatório"
```

### CA-24: Tirar o responsável pelo web

```gherkin
Dado a tarefa "Escrever o relatório" com o responsável "bia@example.com"
Quando um membro a edita, escolhe "Sem responsável" e salva
Então a API recebe "assigneeId": null
E a página da tarefa mostra "Sem responsável"
```

### CA-25: Excluir pelo diálogo

```gherkin
Dado a tarefa "Escrever o relatório" em "/tasks/<id>"
Quando um membro clica em "Excluir" e confirma em "Excluir" no diálogo "Excluir a tarefa Escrever o relatório?"
Então o navegador vai para "/tasks" com o aviso "Tarefa Escrever o relatório excluída"
E a URL nunca teve "delete=1"
```

### CA-26: Acessibilidade das páginas de tarefas

```gherkin
Dado um membro com sessão e tarefas na organização ativa
Quando o axe roda na lista a 1440px e a 390px, em "/tasks/new" com o seletor de data aberto e em "/tasks/<id>" com o diálogo de exclusão aberto, nos temas Claro e Escuro
Então o axe não aponta nenhuma violação
```

### CA-27: O design cobre os cenários e os estados

```gherkin
Dado o fluxo de tarefas desenhado no arquivo "andaime-ai"
Quando o verificador confere os frames contra este spec.md
Então cada cenário de CA-08 a CA-26 tem um frame que o mostra, no computador, e a lista e as três páginas têm o frame padrão no celular
E a lista, o formulário e a página da tarefa têm os estados da Q19 da spec 002, nomeados como no frame "Conventions"
```
