# Organizações no web

## Objetivo

Levar ao web o que a API de organizações já faz e o web ainda não mostra: ver as organizações de que se é membro, renomear, ver e gerir os membros e os papéis, sair e convidar, listar e cancelar convites. Hoje, depois do cadastro, ninguém vê nem gere a própria organização pela interface: só o aceite de convite existe no web. A API não muda.

## Público

Quem usa o web logado e é membro de uma ou mais organizações, com o papel na organização `owner`, `admin` ou `member`.

## Critérios de sucesso

- Toda rota da API de organizações que exige sessão tem uma ação no web; o preview e o aceite de convite, que já têm, continuam como estão.
- Cada papel vê só as ações que a `OrganizationsPolicy` lhe permite.
- Cada erro de domínio dessas rotas aparece com uma mensagem em pt-BR, nunca com o `detail` da API.
- Sem JavaScript, as páginas de organizações mostram o aviso para ligá-lo, como `/verify-email`; o passo de confirmação é um estado da URL, sem diálogo (Q-014).

## Fora do escopo

- Mudanças na API: criar organização depois do cadastro e excluir organização não existem nela e ficam para outra spec (Q-005).
- Organização ativa, seletor de organização e as tarefas no web.
- Mudar o aviso "Você entrou na `<organização>`" de `/account`, que o aceite de convite e o cadastro a convite já mostram.
- Reenviar um convite como ação própria: convidar de novo o mesmo email já substitui o convite.

## Premissas

- A API de organizações está completa e é a fonte das regras: rotas, papéis, erros e a ordem das respostas em [Organizações](../../docs/api/reference/organizacoes.md).
- As páginas são `/organizations` (a lista) e `/organizations/[organizationId]` (o detalhe, com os membros e os convites), com o link **Organizações** no cabeçalho (Q-006).
- Ações que o papel não permite ficam escondidas; a API continua decidindo (Q-007).
- Remover membro, sair, cancelar convite e rebaixar a si mesmo passam por um passo de confirmação, um estado da URL da página, sem diálogo (Q-008). As páginas precisam de JavaScript: o que depende da API chega por streaming dentro de `<Suspense>` e, sem JavaScript, fica escondido ([Testes do web](../../docs/web/reference/testes.md#e2e); Q-014).
- As regras do web valem como estão: a API só se chama do servidor, por `*.api.ts` de `src/features/<feature>/`; toda página nasce fechada; formulário fora de `<Suspense>`; erros como em [Componentes](../../docs/web/reference/componentes.md#erros-de-formulário) (`apps/web/AGENTS.md`, [Arquitetura do web](../../docs/web/reference/arquitetura.md)).
- Os papéis aparecem como no convite, `admin` como "administrador" e `member` como "membro" (`apps/web/src/features/invitations/invitation.ts`); `owner`, que o web ainda não nomeia, aparece como "proprietário".
- As datas aparecem como em `/account`, com `Intl.DateTimeFormat('pt-BR')` (`apps/web/src/features/account/account-details-view.tsx`).
- As listas usam a paginação por cursor da API, de 20 itens ([Paginação](../../docs/api/reference/banco-de-dados.md#paginação)); a página seguinte é um link comum, com `?cursor=` na URL.
- O e2e do web roda contra a API falsa, `apps/web/test/fake-api.ts`, que já tem a Acme (`FAKE_ORGANIZATION`, de que `ana@example.com` é dona) e as contas dos cenários ([Testes do web](../../docs/web/reference/testes.md)); as rotas novas entram nela.
- Conflito com o repositório registrado em Q-003/Q-004: o `AGENTS.md` guarda specs de mudança grande em `docs/product/specs/`; por decisão do usuário, esta spec fica só em `.mass-spec/`. O fluxo de entrega do `AGENTS.md` (`/simplify`, `/code-review`, `/documentation-writer` e os checks) vale para cada task.

## Domínio e armadilhas

- **O papel vem da resposta, não da sessão.** `GET /organizations/:organizationId` traz o `role` de quem chama; o papel do sistema (`users.role`) não dá nada dentro de uma organização.
- **404 igual para quem não é membro e para id que não existe** (`organization_not_found`): a página não pode distinguir os dois. Um id que não é UUID responde 400 e também é "não encontrada".
- **O papel pode mudar entre abrir a página e enviar a ação**: a API responde 403 `forbidden`, 404 `member_not_found` ou `invitation_not_found`. A tela mostra o erro e o estado de agora, não o da página velha.
- **Último owner**: rebaixar ou remover o último `owner`, ou ele sair, responde 409 `last_owner`. O web não pré-calcula isso: a lista de membros é paginada e pode não ter todos os owners.
- **`admin` remove só `member`**; `owner` remove qualquer um. `admin` convida só como `member`; `owner`, como `admin` ou `member`. Mudar papel é só do `owner`.
- **Email verificado**: renomear, mudar papel, remover, convidar e cancelar respondem 403 `email_unverified` para conta não verificada. Sair e listar não exigem.
- **Convidar de novo o mesmo email substitui o convite**: id novo, papel novo, o antigo para de funcionar. Na lista, o convite aparece uma vez.
- **Convidar responde 503 `email_delivery_failed`** quando o email não sai, e o convite é apagado; o limite é de 10 convites a cada 10 minutos por usuário (429).
- **Remover a si mesmo** é sair: a linha de quem vê não tem **Remover**, só a ação **Sair da organização** existe para ele.
- **A lista de membros é ordenada por `userId`**, não por data de entrada; o `nextCursor` é o `userId` do último membro.
- **`problemMessage` e `problemFieldErrors`** (`apps/web/src/lib/api/problems.ts`) dão as mensagens; `too_many_requests` já tem o texto que todo formulário divide.

## Limites

- ✅ Sempre: cada página nova chama `getCurrentUser()` ou usa `getAuthenticatedApi()` com o tratamento do 401 ([Sessão](../../docs/web/reference/sessao.md)); o e2e roda o axe em cada página nova, com e sem erro, sem violação; `pnpm generate` não muda nada (a API não muda).
- ⚠️ Pergunte antes: mudar uma rota, um schema ou uma resposta da API; mudar uma página ou um fluxo que já existe no web (cadastro, aceite de convite, `/account`), além de acrescentar o link no cabeçalho; adicionar uma dependência ou um componente shadcn novo.
- 🚫 Nunca: chamar a API do navegador; mostrar o `detail` em inglês de um problema; decidir uma permissão só no web sem a API decidir também.

## Cenários

### CA-01: Link de organizações no cabeçalho

```gherkin
Dado que ana@example.com está logada
Quando ela abre a página inicial
Então o cabeçalho tem o link "Organizações", que leva a /organizations
```

### CA-02: Listar as organizações com o papel

```gherkin
Dado que ana@example.com é proprietária da Acme e membro da Globex
Quando ela abre /organizations
Então a página lista "Acme" com o papel "proprietário" e "Globex" com o papel "membro"
E cada nome é um link para /organizations/<id da organização>
```

### CA-03: Paginar a lista de organizações

```gherkin
Dado que ana@example.com é membro de 21 organizações
Quando ela abre /organizations
Então a página lista 20 organizações e o link "Próxima página"
E o link leva a /organizations?cursor=<id da 20ª>, que lista só a 21ª e não tem o link "Próxima página"
```

### CA-04: Nenhuma organização

```gherkin
Dado que carla@example.com não é membro de nenhuma organização
Quando ela abre /organizations
Então a página mostra "Você não é membro de nenhuma organização."
```

### CA-05: Ver uma organização

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela abre /organizations/<id da Acme>
Então a página tem o título "Acme" e mostra "Seu papel: proprietário"
```

### CA-06: Organização não encontrada

```gherkin
Dado que bia@example.com não é membro da Globex
Quando ela abre /organizations/<id da Globex>, ou /organizations/<um UUID que não existe>, ou /organizations/abc
Então a página mostra "Organização não encontrada" e tem a meta robots "noindex"
E não diz se a organização existe
```

### CA-07: Listar os membros

```gherkin
Dado que a Acme tem ana@example.com como proprietária, desde 01/12/2026, e bia@example.com como membro
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Membros" lista ana@example.com com "proprietário" e "01/12/2026", e bia@example.com com "membro"
```

### CA-08: Paginar os membros

```gherkin
Dado que a Acme tem 21 membros
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Membros" lista 20 e o link "Mais membros"
E o link leva a /organizations/<id da Acme>?membersCursor=<userId do 20º>, que lista só o 21º
```

### CA-09: Renomear a organização

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela troca o nome para "Acme Brasil" e clica em "Salvar nome"
Então a página mostra o título "Acme Brasil" e o alerta "Nome da organização alterado"
```

### CA-10: Recusar nome vazio

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela apaga o nome e clica em "Salvar nome"
Então o campo Nome mostra "Informe o nome da organização"
E a organização continua "Acme"
```

### CA-11: O membro só vê e sai

```gherkin
Dado que bia@example.com é membro da Acme
Quando ela abre /organizations/<id da Acme>
Então a página mostra o nome, os membros e o botão "Sair da organização"
E não mostra o formulário de nome, o de convite, a seção "Convites pendentes", a mudança de papel nem o botão "Remover"
```

### CA-12: O admin gere só os membros

```gherkin
Dado que a Acme tem ana@example.com como proprietária, bia@example.com como administradora e caio@example.com como membro
Quando bia@example.com abre /organizations/<id da Acme>
Então o botão "Remover" aparece só na linha de caio@example.com
E nenhuma linha tem a mudança de papel
E o convite oferece só o papel "membro"
```

### CA-13: Mudar o papel de um membro

```gherkin
Dado que ana@example.com é proprietária da Acme e bia@example.com é membro
Quando ana escolhe "administrador" na linha de bia@example.com e clica em "Mudar papel"
Então a linha de bia@example.com mostra "administrador"
E a página mostra o alerta "Papel de bia@example.com alterado"
```

### CA-14: Deixar de ser proprietário com confirmação

```gherkin
Dado que a Acme tem ana@example.com e caio@example.com como proprietários
Quando ana escolhe "membro" na própria linha, clica em "Mudar papel" e confirma em "Deixar de ser proprietário da Acme?"
Então a linha de ana@example.com mostra "membro"
E a página não mostra mais a mudança de papel nem o formulário de convite
```

### CA-15: Recusar o rebaixamento do último proprietário

```gherkin
Dado que ana@example.com é a única proprietária da Acme
Quando ela escolhe "administrador" na própria linha, clica em "Mudar papel" e confirma
Então a página mostra o alerta "A organização precisa de outro proprietário. Promova outro membro antes."
E a linha de ana@example.com continua "proprietário"
```

### CA-16: Remover pede confirmação

```gherkin
Dado que ana@example.com é proprietária da Acme e bia@example.com é membro
Quando ana clica em "Remover" na linha de bia@example.com
Então a página mostra "Remover bia@example.com da Acme?" com os botões "Remover" e "Voltar"
E bia@example.com continua na lista de membros
```

### CA-17: Remover um membro

```gherkin
Dado que ana@example.com está na confirmação "Remover bia@example.com da Acme?"
Quando ela clica em "Remover"
Então bia@example.com não está mais na lista de membros
E a página mostra o alerta "bia@example.com foi removido da organização"
```

### CA-18: Voltar da confirmação não muda nada

```gherkin
Dado que ana@example.com está na confirmação "Remover bia@example.com da Acme?"
Quando ela clica em "Voltar"
Então a página volta a /organizations/<id da Acme> sem alerta
E bia@example.com continua na lista de membros
```

### CA-19: Sair da organização

```gherkin
Dado que bia@example.com é membro da Acme
Quando ela clica em "Sair da organização" e confirma em "Sair da Acme?"
Então ela está em /organizations, com o alerta "Você saiu da Acme"
E a Acme não está na lista
```

### CA-20: Recusar a saída do último proprietário

```gherkin
Dado que ana@example.com é a única proprietária da Acme
Quando ela clica em "Sair da organização" e confirma
Então a página mostra o alerta "A organização precisa de outro proprietário. Promova outro membro antes."
E ela continua em /organizations/<id da Acme>, como proprietária
```

### CA-21: Convidar

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela preenche o email "carla@example.com", escolhe "administrador" e clica em "Convidar"
Então a página mostra o alerta "Convite enviado para carla@example.com"
E a seção "Convites pendentes" lista carla@example.com com "administrador"
```

### CA-22: Recusar convite para quem já é membro

```gherkin
Dado que bia@example.com é membro da Acme
Quando ana@example.com convida "bia@example.com"
Então o campo Email mostra "Este email já é de um membro da organização"
E nenhum convite novo aparece em "Convites pendentes"
```

### CA-23: Falha no envio do convite

```gherkin
Dado que a API responde 503 email_delivery_failed ao convite
Quando ana@example.com convida "carla@example.com"
Então a página mostra o alerta "Não foi possível enviar o convite. Tente de novo."
E o email continua preenchido no formulário
```

### CA-24: Listar os convites pendentes

```gherkin
Dado que a Acme tem um convite pendente para carla@example.com, como membro, que vence em 15/12/2026
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Convites pendentes" lista carla@example.com com "membro" e "vence em 15/12/2026"
```

### CA-25: Paginar os convites

```gherkin
Dado que a Acme tem 21 convites pendentes
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Convites pendentes" lista 20 e o link "Mais convites"
E o link leva a /organizations/<id da Acme>?invitationsCursor=<id do 20º>, que lista só o 21º
```

### CA-26: Cancelar um convite

```gherkin
Dado que a Acme tem um convite pendente para carla@example.com
Quando ana@example.com clica em "Cancelar" nele e confirma em "Cancelar o convite para carla@example.com?"
Então carla@example.com não está mais em "Convites pendentes"
E a página mostra o alerta "Convite para carla@example.com cancelado"
```

### CA-27: Exigir email verificado

```gherkin
Dado que ana@example.com é proprietária da Acme e o email dela não está verificado
Quando ela troca o nome e clica em "Salvar nome"
Então a página mostra o alerta "Confirme seu email para mudar a organização.", com o link "Ir para a conta" para /account
E a organização continua "Acme"
```

### CA-28: Ação negada por papel que mudou

```gherkin
Dado que bia@example.com abriu a Acme como administradora e depois foi rebaixada a membro
Quando ela clica em "Remover" na linha de caio@example.com e confirma
Então a página mostra o alerta "Você não tem mais permissão para isso."
E a página mostra a Acme como membro, sem o botão "Remover"
```

### CA-29: Alvo que não existe mais

```gherkin
Dado que ana@example.com está na confirmação "Remover bia@example.com da Acme?" e bia@example.com já saiu da Acme
Quando ana clica em "Remover"
Então a página mostra o alerta "bia@example.com não está mais na organização."
E a lista de membros não tem bia@example.com
```

### CA-30: Pedir JavaScript

```gherkin
Dado que o navegador está com o JavaScript desligado
E ana@example.com é proprietária da Acme
Quando ela abre /organizations e depois /organizations/<id da Acme>
Então cada página mostra "Para ver e gerir as organizações, ligue o JavaScript do navegador."
```
