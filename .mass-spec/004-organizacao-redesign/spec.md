# Fatia Organização do redesign: área com abas, transferir e excluir a organização, e-mails e o bug #79

## Objetivo

Levar a organização ao visual do redesign e completar o que um SaaS B2B oferece para administrá-la. Hoje a organização é uma página só, com seções empilhadas, confirmações que mudam a URL e listas paginadas por link; a API não exclui uma organização nem transfere a propriedade, e quem é removido não fica sabendo. Esta spec desenha o fluxo no arquivo Figma `andaime-ai`, dá à organização uma área com as abas Geral, Membros, Convites e Zona de perigo, leva `/organizations` e `/organizations/new` ao visual novo, cria a transferência da propriedade e a exclusão da organização, com os e-mails "propriedade transferida" e "removido da organização", e corrige o bug #79, do convite que cai na página de erro genérica quando a API está fora do ar. As decisões vêm da conversa com você antes desta spec (`questions.md`, entrada `brief`, O1 a O15) e do roteiro da [spec 002](../002-redesign-saas/questions.md) (brief, Q12, Q16, Q19, Q20 e Q22).

## Público

- Membros de uma organização, de qualquer papel, que a administram ou só a consultam no web, no computador e no celular.
- Quem é convidado e abre o link do convite (bug #79).
- Quem parte do template: membros e convites passam a seguir os padrões de lista das tarefas, e a área com abas é o modelo das próximas áreas, como a Conta.

## Critérios de sucesso

- O fluxo da organização existe no Figma, no computador e no celular, com os estados da Q19 da 002, e você o aprovou antes de o código começar.
- Um `owner` passa a propriedade a outro membro, ou exclui a organização, sem depender de outra pessoa, e o web confirma antes.
- Quem é removido, ou recebe a propriedade, fica sabendo por e-mail.
- Membros e convites seguem os padrões de lista das tarefas: tabela, **Carregar mais** e, nos membros, a busca.
- Nenhuma confirmação muda a URL, e cada ação só aparece para o papel que pode fazê-la.
- Com a API fora do ar, o link do convite continua mostrando o cartão do convite, com um aviso.
- As páginas da organização seguem os frames aprovados.

## Fora do escopo

- Abas por papel, contagem e escolha de ordenação nas listas de membros e de convites (O6).
- Lixeira ou prazo para desfazer a exclusão de uma organização (O4).
- E-mail aos membros quando a organização é excluída (O4).
- E-mail a quem sai da organização por conta própria (O5).
- Logo da organização: entra na fatia de upload (O12).
- Nome da conta: membros e quem convidou continuam aparecendo pelo email até a fatia Conta.
- Limite de requisições próprio para transferir e excluir.
- Exigir a aprovação dos outros `owner`s para excluir ou transferir.

## Premissas

### Design no Figma

- O design é uma task desta spec, a primeira, e as de código esperam o seu gate sobre ele. As regras estão em `.mass-spec/context.md`, Convenções, "design no Figma".
- O fluxo é desenhado nas páginas "Telas no computador" (1440) e "Telas no celular" (390), numa seção própria, seguindo o frame "Conventions" do arquivo. Os componentes já existem na página Componentes (Table, Tabs, Badge, Avatar, Select, Alert Dialog, Empty, InputGroup); um diálogo comum (Dialog) e o menu "⋯" (Dropdown Menu) entram se faltarem.
- Os frames dos e-mails "removido da organização" e "propriedade transferida", na página E-mails, desenhados na etapa 3 da [spec 002](../002-redesign-saas/spec.md), são ajustados aos textos desta spec.
- Os frames que a task de design entrega estão na O15 do brief.
- Fundamentos e Marca não mudam.

### Papéis e propriedade

- Uma organização continua com um ou mais `owner`s, e sempre ao menos um ([O último owner](../../docs/api/reference/organizacoes.md#o-último-owner)). A mudança de papel para `owner`, pela aba Membros, continua existindo (O2).
- **Transferir a propriedade** é passar o seu papel de `owner` a outro membro e virar `admin`, numa operação só (O2, O3).

### Transferir a propriedade (API)

- Uma rota nova: `POST /organizations/:organizationId/transfer`, com `{ userId }`. Responde 200 com a organização, já com o papel novo de quem chamou, `admin` (O3).
- Só um `owner` transfere; outro papel recebe 403 `forbidden`. Exige o email verificado, como as outras mudanças da organização.
- O alvo é outro membro, com o papel `admin` ou `member`. Um alvo que já é `owner` responde 409 `already_owner`; o próprio `userId` de quem chama responde 400 `validation_error`; quem não é membro, 404 `member_not_found`.
- O alvo vira `owner` e quem chamou vira `admin` ao mesmo tempo; os outros `owner`s não mudam. A transferência entra na fila das outras mudanças da organização ([O último owner](../../docs/api/reference/organizacoes.md#o-último-owner), trava).
- Quem transferiu vira `admin`, e os convites como `admin` que enviou saem, pela regra de rebaixamento de hoje ([Convidar](../../docs/api/reference/organizacoes.md#convidar)); os convites como `member` ficam.

### Excluir a organização (API)

- Uma rota nova: `DELETE /organizations/:organizationId`, 204, sem corpo (O4).
- Qualquer `owner` exclui, mesmo com outros `owner`s, sem a aprovação deles; outro papel recebe 403 `forbidden`. Exige o email verificado.
- A exclusão é definitiva e leva junto as tarefas, os vínculos e os convites da organização, pela cascata que o banco já tem (`apps/api/src/tasks/tasks.table.ts`, `apps/api/src/organizations/organizations.table.ts`). Depois dela, a organização responde 404 `organization_not_found` a todos.
- A API não pede o nome da organização: a confirmação por nome é do web.
- A exclusão entra na mesma fila das outras mudanças: uma mudança que chega depois dela recebe 404.

### E-mails

- **Removido da organização**: sai para quem foi removido por um `owner` ou `admin`. Quem sai por conta própria não recebe (O5).
- **Propriedade transferida**: sai só para o novo `owner` (O3).
- Os dois saem depois que a mudança é gravada. Se o envio falha, a falha vai para o log e a mudança continua valendo, com a resposta de sucesso. É o contrário do convite, que é apagado e responde 503 ([Convidar](../../docs/api/reference/organizacoes.md#convidar)), porque o convite não serve sem o e-mail (O5).
- O conteúdo traz o nome da organização e o email de quem fez a ação. A transferência traz também um link para a organização no web, `/organizations/<id>`.
- Assuntos: "Você foi removido da `<organização>`" e "Você agora é proprietário da `<organização>`" (Q-002).

### Listas da API

- A lista de membros aceita a busca `q`: parte do email, sem diferença entre maiúsculas e minúsculas, até 200 caracteres; vazia é o mesmo que não buscar. É a mesma regra da busca das tarefas ([Tarefas](../../docs/api/reference/tarefas.md)) (O6).
- Os membros passam a vir pela entrada na organização, do mais antigo ao mais novo, e a página seguinte, pelo cursor, não repete nem pula ninguém, mesmo com entradas no mesmo instante. Hoje a ordem é a do cadastro da conta ([Listas](../../docs/api/reference/organizacoes.md#listas)).
- Os convites continuam na ordem de criação, sem busca.
- O convite passa a trazer `invitedBy` como `{ id, email }`, em vez do `id` só (O10). É uma quebra de contrato: o commit leva `!`.
- A organização, na lista e no detalhe, passa a trazer `memberCount`, quantos membros ela tem, e `ownerCount`, quantos deles são `owner` (O11, O13).

### Área da organização no web

- Uma rota por aba, com um cabeçalho comum: o avatar com as duas primeiras letras do nome, o nome, o badge do papel de quem vê e as abas (O7, O12).

| Aba | URL | Quem vê |
|---|---|---|
| Geral | `/organizations/<id>` | todos |
| Membros | `/organizations/<id>/members` | todos |
| Convites | `/organizations/<id>/invitations` | `owner` e `admin`; para os outros a aba não aparece e a URL mostra a página "Organização não encontrada" |
| Zona de perigo | `/organizations/<id>/danger` | todos; Transferir e Excluir, só `owner` |

- **Organização**, no menu lateral, continua abrindo a aba Geral da organização ativa.
- A organização que não existe, ou de que a conta não é membro, mostra a página de hoje, "Organização não encontrada", em qualquer aba ([Organizações no web](../../docs/web/reference/organizacoes.md)).
- Toda confirmação é um diálogo sobre a página, sem mudar a URL. `?remove=`, `?leave=1`, `?cancelInvitation=` e `?changeRole=` deixam de existir (O7).
- Os diálogos precisam de JavaScript. Sem ele, as listas e o nome continuam visíveis, e a área mostra "Para gerenciar a organização, ligue o JavaScript do navegador." (O9). O formulário do nome, na aba Geral, funciona sem JavaScript (O12).
- Os avisos de sucesso continuam sendo um alerta no topo da página, vindo de `?notice=` ([Avisos da página](../../docs/web/reference/organizacoes.md#avisos-da-página)). Os erros do servidor aparecem dentro do diálogo, que continua aberto, com as mensagens de hoje ([Organizações no web](../../docs/web/reference/organizacoes.md)) (O9).
- Cada ação aparece só para o papel que pode fazê-la; o que o papel não pode fica escondido, não desabilitado, como hoje.

### Aba Geral

- `owner` e `admin` editam o **Nome**, com o botão **Salvar**, desabilitado enquanto o nome não muda. Depois de salvar, o aviso "Organização salva", e o nome novo no cabeçalho e no seletor de organização (O12).
- `member` vê o nome como texto, sem campo.
- Todos veem "Criada em `<dd/mm/aaaa>`".

### Aba Membros

- Tabela com as colunas Membro (avatar com a inicial do email e o email, cortado com reticências e inteiro num tooltip, como nas tarefas), Papel (badge, com "Proprietário", "Administrador" ou "Membro"), Desde (a data de entrada) e o menu "⋯" das ações (O8).
- No menu, **Mudar papel**, só para `owner`, e **Remover da organização**, para `owner` em qualquer linha e para `admin` só nas linhas de `member`. Sem nenhum item, a linha não tem menu.
- **Mudar papel** abre um diálogo com o papel num Select (Proprietário, Administrador, Membro) e **Salvar**. Na própria linha, rebaixar-se mostra no diálogo o aviso "Deixar de ser proprietário", como a confirmação de hoje.
- **Remover da organização** abre um diálogo de alerta, "Remover `<email>` da `<organização>`?".
- A linha de quem vê leva "(você)" ao lado do email e nunca tem **Remover da organização**: sair fica na Zona de perigo.
- A busca, com o texto de exemplo "Buscar membros", vale ao enviar, por Enter ou pelo botão, e fica na URL (`q`). Sem resultado, "Nenhum membro encontrado", com **Limpar busca** (O6).
- **Carregar mais** acrescenta os 20 seguintes abaixo; sem mais membros, o botão some. O cursor não fica na URL.
- O botão **Convidar**, no topo, só para `owner` e `admin`, abre o diálogo de convite: Email e Papel, com os papéis que quem vê pode convidar, como hoje ([Convidar](../../docs/web/reference/organizacoes.md)).
- No celular, cada membro ocupa duas linhas: o email na primeira, o papel e a data de entrada na segunda, com o menu "⋯" à direita.
- Avisos: "Convite enviado para `<email>`", "`<email>` foi removido da organização", "Papel de `<email>` alterado".

### Aba Convites

- Tabela com as colunas Email, Papel (badge), Convidado por (avatar e email), Vence em (`dd/mm/aaaa`) e o menu "⋯" (O10).
- No menu, **Reenviar** e **Cancelar convite**. **Reenviar** convida de novo o mesmo email com o mesmo papel, o que substitui o convite, com link e vencimento novos, e reenvia o e-mail; aparece só quando quem vê pode convidar com aquele papel. Aviso: "Convite reenviado para `<email>`".
- **Cancelar convite** abre um diálogo de alerta, "Cancelar o convite para `<email>`?". Aviso: "Convite para `<email>` cancelado", como hoje.
- Sem convites: "Nenhum convite pendente", com o botão **Convidar**.
- **Carregar mais**, como na aba Membros, e o botão **Convidar** também no topo.

### Aba Zona de perigo

- Três cartões, cada um com título, explicação e botão (O11).
- **Sair da organização**, para todos: um diálogo de alerta, "Sair da `<organização>`?". Depois de sair, `/organizations` com o aviso de hoje, "Você saiu da `<nome>`".
- Quando quem vê é o único `owner`, o diálogo de sair diz "Você é o único proprietário. Transfira a propriedade ou exclua a organização antes de sair.", com o link **Transferir a propriedade**, que leva ao cartão de transferir, e o botão **Fechar**, sem o botão **Sair** (Q-003).
- **Transferir a propriedade**, só para `owner`: um diálogo com os membros que não são `owner` num Select, até os 100 primeiros, como o seletor de responsável das tarefas, e o botão **Transferir**. Depois, o aviso "A propriedade foi transferida para `<email>`", e a página como `admin`.
- Sem membro que possa receber a propriedade, o cartão diz "Convide alguém ou promova um membro antes de transferir." e não tem o botão.
- **Excluir a organização**, só para `owner`, com o botão destrutivo: um diálogo que diz que as tarefas, os membros e os convites serão apagados para sempre e pede o nome exato da organização. **Excluir** fica desabilitado até o nome digitado ser igual ao da organização. Depois, `/organizations` com o aviso "`<nome>` foi excluída".
- Depois de sair ou de excluir, a organização ativa muda como hoje na saída ([Quando a organização ativa muda](../../docs/web/reference/organizacao-ativa.md#quando-a-organização-ativa-muda)).

### Lista e criação de organizações

- `/organizations`, o destino de "Gerenciar organizações": o título "Organizações", com **Criar organização** no topo, e uma tabela com Organização (avatar e nome, link para a aba Geral), Seu papel (badge) e Membros (a quantidade). A organização ativa leva o badge "Ativa" (O13).
- **Carregar mais** acrescenta as 20 seguintes; "Próxima página" e "Voltar à primeira página" deixam de existir. No celular, cada organização ocupa duas linhas.
- Estados: vazia, "Você não participa de nenhuma organização", com **Criar organização**; carregando, com Skeleton; a API fora do ar, com o alerta de hoje.
- `/organizations/new` mantém o comportamento de hoje ([Criar organização](../../docs/web/reference/organizacoes.md)), no visual novo: o título "Criar organização", o campo Nome e os botões **Criar** e **Cancelar**, que volta a `/organizations`.

### Convite com a API fora do ar (#79)

- Quando a API não responde ao preview do convite (erro 5xx, tempo esgotado ou falha de rede), `/accept-invitation` e `/register?invitation=` mostram o cartão do convite com o alerta "Não foi possível carregar o convite agora. Tente de novo em instantes." e o botão **Tentar de novo**, que recarrega a página (O14). Hoje a página de erro genérica aparece (`apps/web/src/features/invitations/preview-invitation.api.ts`).
- O convite inválido e o limite de requisições continuam como hoje ([Aceitar convite](../../docs/web/reference/paginas-de-conta.md#aceitar-convite)).

## Domínio e armadilhas

- **Transferir não é o mesmo que promover.** Promover a `owner` soma um `owner`; transferir troca quem chama por outro membro. Com vários `owner`s, a transferência não toca nos outros: Ana e Bia `owner`s, Caio `admin`, Ana transfere a Caio, e os `owner`s passam a ser Bia e Caio.
- **"Já é proprietário" não é um caso de transferir.** Para deixar a propriedade com outro `owner`, quem chama se rebaixa pela aba Membros; por isso o alvo `owner` é recusado, e não aceito como um "só se rebaixar".
- **O único `owner` não sai antes de resolver a propriedade.** A regra é da API (409 `last_owner`); o web a mostra antes, no diálogo, para ninguém esbarrar nela depois de confirmar.
- **Excluir apaga o trabalho dos outros membros.** As tarefas de todos vão junto, e eles não são avisados; por isso a confirmação pede o nome, e não só um clique.
- **O e-mail é um aviso, não parte da mudança.** Uma remoção ou transferência sem o e-mail continua certa; um convite sem o e-mail não serve a ninguém.
- **Rebaixar-se pela transferência leva convites junto.** Quem vira `admin` perde os convites como `admin` que enviou; os links deles param de funcionar.
- **A contagem de membros e a lista podem discordar por um instante**: são leituras diferentes, e alguém pode entrar ou sair entre elas.
- **A organização ativa pode ser a excluída por outra pessoa.** O cookie é só uma preferência, e a API confere a participação a cada chamada ([Organização ativa](../../docs/web/reference/organizacao-ativa.md)).

## Limites

- ✅ Sempre: seguir os frames aprovados no Figma. Uma diferença que a implementação exija volta para você antes de entrar.
- ✅ Sempre: texto visível e rótulo acessível em pt-BR, com os termos do [glossário](../../docs/glossario.md).
- ✅ Sempre: componente novo do web entra pelo CLI do shadcn ([Adicionar um componente](../../docs/web/reference/componentes.md#adicionar-um-componente)).
- ✅ Sempre: depois de mudar uma rota, `pnpm generate`; o `apps/api/openapi.json` e o `schema.d.ts` do web andam juntos.
- ✅ Sempre: os e-mails desta spec saem depois de a mudança ser gravada, nunca dentro da transação.
- ⚠️ Pergunte antes: mudar a forma de uma resposta ou de uma rota além do que está em Premissas.
- ⚠️ Pergunte antes: adicionar ao web uma dependência que não seja um componente shadcn ou uma dependência que ele traga.
- ⚠️ Pergunte antes: mudar Fundamentos ou Marca no Figma.
- ⚠️ Pergunte antes: mudar o comportamento das páginas de organização além do que está em Premissas.
- 🚫 Nunca: editar o Figma sem uma versão nomeada salva antes, no histórico do arquivo.
- 🚫 Nunca: mudar ou apagar o que está na página Arquivo do Figma.
- 🚫 Nunca: deixar uma organização sem `owner`, inclusive no meio de uma transferência.
- 🚫 Nunca: desfazer uma remoção ou uma transferência porque o e-mail falhou.

## Cenários

### CA-01: Transferir a propriedade

```gherkin
Dado a organização "Acme" com "ana@example.com" e "bia@example.com" como owner e "caio@example.com" como admin
Quando Ana chama "POST /organizations/<id>/transfer" com o id do Caio
Então a API responde 200 com a organização e "role": "admin"
E a lista de membros mostra Caio e Bia como "owner" e Ana como "admin"
```

### CA-02: Transferir para quem já é owner

```gherkin
Dado a organização "Acme" com "ana@example.com" e "bia@example.com" como owner
Quando Ana chama "POST /organizations/<id>/transfer" com o id da Bia
Então a API responde 409 com o código "already_owner"
E os papéis não mudam
```

### CA-03: Só um owner transfere

```gherkin
Dado a organização "Acme" com "ana@example.com" como owner e "caio@example.com" como admin e "duda@example.com" como member
Quando Caio chama "POST /organizations/<id>/transfer" com o id da Duda
Então a API responde 403 com o código "forbidden"
E os papéis não mudam
```

### CA-04: O e-mail da propriedade transferida

```gherkin
Dado a organização "Acme" com "ana@example.com" como owner e "caio@example.com" como admin
Quando Ana transfere a propriedade a Caio
Então a caixa de "caio@example.com" recebe um e-mail com o assunto "Você agora é proprietário da Acme"
E o e-mail traz "ana@example.com" e o link "/organizations/<id>"
E a caixa de "ana@example.com" não recebe e-mail
```

### CA-05: O envio que falha não desfaz a transferência

```gherkin
Dado a organização "Acme" com "ana@example.com" como owner e "caio@example.com" como admin, e o envio de e-mails falhando
Quando Ana transfere a propriedade a Caio
Então a API responde 200
E Caio é "owner" e Ana é "admin"
```

### CA-06: Excluir a organização

```gherkin
Dado a organização "Acme" com "ana@example.com" e "bia@example.com" como owner, "caio@example.com" como member, duas tarefas e um convite pendente
Quando Ana chama "DELETE /organizations/<id>"
Então a API responde 204
E "GET /organizations/<id>" responde 404 "organization_not_found" a Ana, a Bia e a Caio
E o banco não tem mais as tarefas, os vínculos nem o convite da organização
```

### CA-07: Só um owner exclui

```gherkin
Dado a organização "Acme" com "ana@example.com" como owner e "caio@example.com" como admin
Quando Caio chama "DELETE /organizations/<id>"
Então a API responde 403 com o código "forbidden"
E a organização continua existindo
```

### CA-08: O e-mail de quem é removido

```gherkin
Dado a organização "Acme" com "ana@example.com" como owner e "bia@example.com" e "caio@example.com" como member
Quando Ana remove Bia, e Caio sai da organização por conta própria
Então a caixa de "bia@example.com" recebe um e-mail com o assunto "Você foi removido da Acme", que traz "ana@example.com"
E a caixa de "caio@example.com" não recebe e-mail
```

### CA-09: Buscar membros pelo email

```gherkin
Dado a organização "Acme" com os membros "ana@example.com", "Bianca@example.com" e "caio@example.com"
Quando um membro lista os membros com "?q=BIA"
Então a resposta traz só "Bianca@example.com"
```

### CA-10: Membros pela entrada na organização

```gherkin
Dado a organização "Acme" em que entraram, nessa ordem, "zeca@example.com", "ana@example.com" e "maria@example.com", com a conta do Zeca criada depois das outras
Quando um membro lista os membros com "?limit=2" e segue o "nextCursor" até o fim
Então as páginas trazem Zeca, Ana e Maria, nessa ordem, sem ninguém repetido
```

### CA-11: Contagens e quem convidou na resposta

```gherkin
Dado a organização "Acme" com "ana@example.com" e "bia@example.com" como owner e "caio@example.com" como member, e um convite enviado por Ana
Quando um membro lê "GET /organizations/<id>" e um owner lista os convites
Então a organização traz "memberCount": 3 e "ownerCount": 2
E o convite traz "invitedBy" { id da Ana, "ana@example.com" }
```

### CA-12: As abas por papel

```gherkin
Dado a organização "Acme" com "ana@example.com" como owner e "duda@example.com" como member
Quando Ana e Duda abrem "/organizations/<id>"
Então Ana vê as abas "Geral", "Membros", "Convites" e "Zona de perigo"
E Duda vê "Geral", "Membros" e "Zona de perigo", e "/organizations/<id>/invitations" mostra a ela "Organização não encontrada"
```

### CA-13: Renomear na aba Geral

```gherkin
Dado a organização ativa "Acme", de que "ana@example.com" é owner
Quando Ana muda o nome para "Acme Brasil" na aba "Geral" e clica em "Salvar"
Então a página mostra o aviso "Organização salva"
E o cabeçalho e o seletor de organização mostram "Acme Brasil"
```

### CA-14: A aba Geral para um member

```gherkin
Dado a organização "Acme", criada em 01/12/2026, de que "duda@example.com" é member
Quando Duda abre "/organizations/<id>"
Então a página mostra "Acme" sem campo de nome nem botão "Salvar"
E mostra "Criada em 01/12/2026"
```

### CA-15: A tabela de membros

```gherkin
Dado a organização "Acme" com "ana@example.com" como owner, desde 01/12/2026, e "bia@example.com" como member
Quando Ana abre "/organizations/<id>/members" numa janela de 1440px
Então a tabela tem as colunas "Membro", "Papel" e "Desde"
E a linha de Ana mostra "ana@example.com (você)", "Proprietário" e "01/12/2026", e o menu dela não tem "Remover da organização"
```

### CA-16: Mudar o papel pelo diálogo

```gherkin
Dado a organização "Acme" com "ana@example.com" como owner e "bia@example.com" como member
Quando Ana abre o menu "⋯" da linha de Bia, escolhe "Mudar papel", escolhe "Administrador" e clica em "Salvar"
Então a página mostra o aviso "Papel de bia@example.com alterado"
E a linha de Bia mostra "Administrador"
E a URL nunca teve "changeRole"
```

### CA-17: Remover pelo diálogo

```gherkin
Dado a organização "Acme" com "ana@example.com" como owner e "bia@example.com" como member
Quando Ana escolhe "Remover da organização" no menu da linha de Bia e confirma no diálogo "Remover bia@example.com da Acme?"
Então a página mostra o aviso "bia@example.com foi removido da organização"
E a tabela não tem mais Bia, e a URL nunca teve "remove"
```

### CA-18: O que um admin pode na tabela

```gherkin
Dado a organização "Acme" com "ana@example.com" como owner, "caio@example.com" como admin e "duda@example.com" como member
Quando Caio abre "/organizations/<id>/members"
Então a linha de Duda tem o menu com "Remover da organização" e sem "Mudar papel"
E a linha de Ana não tem menu
```

### CA-19: Convidar pelo diálogo

```gherkin
Dado a organização "Acme" de que "ana@example.com" é owner
Quando Ana clica em "Convidar" na aba "Membros", informa "eva@example.com" e o papel "Membro" e envia
Então o diálogo fecha e a página mostra o aviso "Convite enviado para eva@example.com"
```

### CA-20: O erro fica no diálogo

```gherkin
Dado a organização "Acme" com o member "bia@example.com"
Quando um owner convida "bia@example.com" pelo diálogo "Convidar"
Então o diálogo continua aberto, com o erro "Este email já é de um membro da organização" no campo Email
```

### CA-21: Buscar membros na aba

```gherkin
Dado a organização "Acme" com os membros "ana@example.com", "bianca@example.com" e "caio@example.com"
Quando um membro digita "bia" na busca da aba "Membros" e aperta Enter
Então a tabela mostra só "bianca@example.com", e a URL tem "q=bia"
E buscar "zz" mostra "Nenhum membro encontrado" e o botão "Limpar busca"
```

### CA-22: Carregar mais membros

```gherkin
Dado a organização "Acme" com 25 membros
Quando um membro abre "/organizations/<id>/members" e clica em "Carregar mais"
Então a tabela mostra os 25, sem nenhum repetido, e o botão "Carregar mais" some
E a URL não tem cursor
```

### CA-23: A tabela de convites e o reenvio

```gherkin
Dado a organização "Acme" com o convite para "eva@example.com" como "Membro", enviado por "ana@example.com" e que vence em 22/12/2026
Quando um owner abre "/organizations/<id>/invitations"
Então a linha mostra "eva@example.com", "Membro", "ana@example.com" e "22/12/2026"
E escolher "Reenviar" no menu da linha mostra o aviso "Convite reenviado para eva@example.com", e a linha passa a vencer 7 dias depois de hoje
```

### CA-24: Cancelar um convite pelo diálogo

```gherkin
Dado a organização "Acme" com o convite para "eva@example.com"
Quando um owner escolhe "Cancelar convite" no menu da linha e confirma no diálogo "Cancelar o convite para eva@example.com?"
Então a página mostra o aviso "Convite para eva@example.com cancelado"
E a aba mostra "Nenhum convite pendente" e o botão "Convidar"
```

### CA-25: Sair da organização

```gherkin
Dado a organização "Acme" com "ana@example.com" como owner e "duda@example.com" como member
Quando Duda clica em "Sair da organização" na aba "Zona de perigo" e confirma no diálogo "Sair da Acme?"
Então o navegador vai para "/organizations" com o aviso "Você saiu da Acme"
```

### CA-26: O único owner não sai

```gherkin
Dado a organização "Acme" de que "ana@example.com" é o único owner, com o member "duda@example.com"
Quando Ana clica em "Sair da organização"
Então o diálogo mostra "Você é o único proprietário. Transfira a propriedade ou exclua a organização antes de sair." e o link "Transferir a propriedade"
E o diálogo não tem o botão "Sair"
```

### CA-27: Transferir pelo web

```gherkin
Dado a organização "Acme" com "ana@example.com" como owner e "caio@example.com" como admin
Quando Ana clica em "Transferir a propriedade" na aba "Zona de perigo", escolhe "caio@example.com" e clica em "Transferir"
Então a página mostra o aviso "A propriedade foi transferida para caio@example.com"
E o cabeçalho mostra o papel "Administrador", e a aba não tem mais os cartões "Transferir a propriedade" e "Excluir a organização"
```

### CA-28: Ninguém para receber a propriedade

```gherkin
Dado a organização "Acme" em que "ana@example.com" e "bia@example.com" são os únicos membros, os dois owner
Quando Ana abre a aba "Zona de perigo"
Então o cartão "Transferir a propriedade" mostra "Convide alguém ou promova um membro antes de transferir." e não tem botão
```

### CA-29: Excluir digitando o nome

```gherkin
Dado a organização ativa "Acme" de que "ana@example.com" é owner, e a organização "Beta" de que ela também é membro
Quando Ana clica em "Excluir a organização" e digita "Acm" no diálogo
Então o botão "Excluir" fica desabilitado
E, ao completar "Acme" e clicar em "Excluir", o navegador vai para "/organizations" com o aviso "Acme foi excluída", e o seletor de organização mostra "Beta"
```

### CA-30: A lista de organizações

```gherkin
Dado "ana@example.com" owner da organização ativa "Acme", com 3 membros, e member da "Beta", com 2 membros
Quando Ana abre "/organizations" numa janela de 1440px
Então a tabela tem as colunas "Organização", "Seu papel" e "Membros"
E a linha de "Acme" mostra "Proprietário", "3" e o badge "Ativa", e a de "Beta" mostra "Membro" e "2", sem o badge
```

### CA-31: Sem nenhuma organização

```gherkin
Dado "eva@example.com" sem nenhuma organização
Quando ela abre "/organizations"
Então a página mostra "Você não participa de nenhuma organização" e o botão "Criar organização", que leva a "/organizations/new"
```

### CA-32: A área sem JavaScript

```gherkin
Dado um navegador sem JavaScript, com a sessão de um owner da organização "Acme"
Quando ele abre "/organizations/<id>/members"
Então a página mostra a tabela de membros e "Para gerenciar a organização, ligue o JavaScript do navegador."
```

### CA-33: O convite com a API fora do ar

```gherkin
Dado um link de convite válido e a API respondendo 503 ao preview
Quando alguém abre "/accept-invitation?token=<token>" e "/register?invitation=<token>"
Então as duas páginas mostram "Não foi possível carregar o convite agora. Tente de novo em instantes." e o botão "Tentar de novo"
E nenhuma mostra a página de erro genérica
```

### CA-34: Membros no celular

```gherkin
Dado a organização "Acme" com o member "bia@example.com", desde 01/12/2026
Quando um owner abre "/organizations/<id>/members" numa janela de 390px
Então a página não tem tabela
E Bia aparece num item com "bia@example.com", "Membro", "01/12/2026" e o menu "⋯"
```

### CA-35: Acessibilidade da área da organização

```gherkin
Dado um owner com sessão, membros e convites na organização "Acme"
Quando o axe roda nas quatro abas e em "/organizations" a 1440px e a 390px, e com os diálogos "Convidar", "Mudar papel", "Transferir a propriedade" e "Excluir a organização" abertos, nos temas Claro e Escuro
Então o axe não aponta nenhuma violação
```

### CA-36: O design cobre os cenários e os estados

```gherkin
Dado o fluxo da organização desenhado no arquivo "andaime-ai"
Quando o verificador confere os frames contra este spec.md
Então cada cenário de CA-12 a CA-35 que mostra uma tela tem um frame que o mostra, e os frames da O15 do brief existem, no computador e no celular
E os e-mails "removido da organização" e "propriedade transferida" têm os assuntos e os textos de Premissas, E-mails
```
