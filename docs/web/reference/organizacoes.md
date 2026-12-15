# Organizações no web

Referência das três páginas de organizações do web: o que cada uma mostra, e a cada papel na organização, as Server Actions que disparam e o que aparece em cada resposta da API. As rotas, os papéis e os erros são os de [Organizações](../../api/reference/organizacoes.md), na API; o aceite de convite está em [Páginas de conta](paginas-de-conta.md#aceitar-convite).

| Página | Caminho | Acesso | Server Actions |
|---|---|---|---|
| Lista | `/organizations` | exige sessão | nenhuma |
| Criar organização | `/organizations/new` | exige sessão | `createOrganizationAction` |
| Organização | `/organizations/<id>` | exige sessão | `renameOrganizationAction`, `changeRoleAction`, `removeMemberAction`, `inviteAction`, `cancelInvitationAction` e `leaveOrganizationAction` |

As páginas abrem dentro do [shell](shell.md). O link **Organização** da navegação principal leva à página da [organização ativa](organizacao-ativa.md), ou a `/organizations` sem ela, e o [seletor de organização](organizacao-ativa.md#seletor-de-organização), no topo do menu lateral, leva a `/organizations`, por **Gerenciar organizações**, e a `/organizations/new`, por **Criar organização**. As páginas daqui não dependem da organização ativa e mostram todas as organizações da conta.

O código fica na feature `apps/web/src/features/organizations/`, com um [fluxo](arquitetura.md#fluxos-de-uma-feature) por pasta. As páginas, em `apps/web/src/app/organizations/`, só compõem o que os fluxos exportam.

| Pasta | O fluxo | Ação |
|---|---|---|
| `list/` | A lista de `/organizations`, com o link para a criação, e o aviso de saída. | — |
| `create/` | O formulário de `/organizations/new` e a conferência da sessão da página. | `createOrganizationAction` |
| `detail/` | A organização, o cabeçalho dela, a lista de membros e o aviso da página. | — |
| `rename/` | O formulário do nome. | `renameOrganizationAction` |
| `change-role/` | A mudança de papel, na linha do membro. | `changeRoleAction` |
| `remove-member/` | A remoção, na linha do membro. | `removeMemberAction` |
| `invite/` | O formulário de convite, a lista de convites pendentes e o cancelamento. | `inviteAction` e `cancelInvitationAction` |
| `leave/` | A seção **Sair da organização**. | `leaveOrganizationAction` |

Na raiz da feature fica o que os fluxos dividem:

| Arquivo | O que tem |
|---|---|
| `organization.ts` | Os tipos `Organization`, `Member` e `Invitation`, do schema da API; `organizationPath(id, params?)`; `roleLabel()` e `ORGANIZATION_ROLES`; `formatDate()`. |
| `organization-abilities.ts` | O que cada papel vê; veja [O que cada papel vê](#o-que-cada-papel-vê). |
| `organization-name.ts` | O campo Nome, que os formulários de criar e de renomear dividem: `NAME_FIELDS`, o tipo `NameField`, `NAME_LABELS`, `NAME_LIMITS` e `NAME_MESSAGES`. |
| `organization-problems.ts` | `ORGANIZATION_PROBLEMS`, o tipo `OrganizationActionState`, `refusedState()` e `redirectIfForbidden()`; veja [Mensagens dos erros da API](#mensagens-dos-erros-da-api). |
| `organization-action-error.tsx` | `OrganizationActionError`, o erro de um formulário, com o link **Ir para a conta** quando o email não está verificado. |
| `organization-cursors.ts` | `cursorsOf(searchParams)`: os cursores das listas que estão na URL; veja [Paginação](#paginação). |
| `organization-viewer.ts` | `viewerIdOf()`: o id da conta que vê a página, ou `null` sem sessão ou com `GET /users/me` fora do ar. |

- **Papéis.** `owner` aparece como "proprietário", `admin` como "administrador" e `member` como "membro".
- **Datas.** `formatDate()` mostra o dia no Brasil (`America/Sao_Paulo`), como `dd/mm/aaaa`.
- **A feature não importa `invitations` nem `auth`.** Os rótulos "administrador" e "membro" se repetem em `features/invitations/invitation.ts`, de propósito: uma feature não importa outra.

## Lista

`/organizations` mostra as organizações de que a conta é membro, 20 por página, na ordem dos ids. O componente é o `OrganizationList`, de `list/organization-list.tsx`, que chama `GET /organizations` a cada requisição.

| Estado | O que aparece |
|---|---|
| Na primeira página, com ou sem organizações | O link **Criar organização**, para [`/organizations/new`](#criar-organização), acima da lista. Depois de um cursor ele não aparece. |
| Com organizações | Uma linha por organização: o nome, que é um link para `/organizations/<id>`, e o papel da conta nela. |
| Há mais páginas | O link **Próxima página**, para `/organizations?cursor=<id da última da página>`. |
| Nenhuma organização | "Você não é membro de nenhuma organização.", abaixo do link **Criar organização**. |
| Página vazia depois de um cursor | "Não há mais organizações." e o link **Voltar à primeira página**. Acontece quando a conta saiu das organizações que vinham depois do cursor. |
| `?notice=left-organization&name=<nome>` | O alerta "Você saiu da `<nome>`", acima da lista. |
| A API não responde, ou recusa o cursor | O alerta "Não foi possível carregar as organizações. Tente de novo em instantes." |
| Sem sessão, ou 401 | Vai para o login, com `next=/organizations`; veja [Sessão recusada](sessao.md#sessão-recusada). |

## Criar organização

`/organizations/new` cria uma organização de que a conta é proprietária, por `POST /organizations`. Quem não é membro de nenhuma organização, como quem saiu da única que tinha, chega a ela pelo link da lista vazia. O formulário é o `create/create-organization-form.tsx`, com o campo vazio e o botão **Criar organização**.

| Campo | Atributos | Mensagens |
|---|---|---|
| Nome | `autocomplete="organization"`, até 100 caracteres | "Informe o nome da organização", "Use um nome de 1 a 100 caracteres" |

O campo é o do [rename](#renomear), de `organization-name.ts`. A Server Action só recusa o nome vazio ou só de espaços, sem chamar a API; as outras regras são da API, e o 400 dela vira o erro do campo.

| Situação | Resultado |
|---|---|
| 201 | Vai para `/organizations/<id>?notice=organization-created&name=<nome>`, a página da organização nova, com o alerta "Organização `<nome>` criada". O formulário não mostra o sucesso. |
| 400 `validation_error` | O erro no campo Nome. |
| 403 `email_unverified` | O alerta "Confirme seu email para criar uma organização.", com o link **Ir para a conta**. |
| 429 `too_many_requests` | O alerta "Muitas tentativas. Aguarde um minuto e tente de novo." |
| Outra recusa, ou a API não responde | O alerta do formulário, com a mensagem do código. |
| Sem sessão, ou 401 | Vai para o login, com `next=/organizations/new`, e volta para a página depois do login. |

- **O título do alerta** é "Não foi possível criar a organização"; com erro de campo, "Corrija o campo para criar a organização".
- **O nome do aviso é o que a API devolveu**, já sem os espaços das pontas.
- **A organização nova vira a [organização ativa](organizacao-ativa.md#quando-a-organização-ativa-muda):** a ação chama `syncActiveOrganization()` com o id dela antes de redirecionar, e o seletor de organização já mostra o nome novo.
- **O nome não é único:** enviar duas vezes o mesmo nome cria duas organizações.
- **A sessão é conferida por um componente à parte**, o `CreateOrganizationSession`, de `create/create-organization-session.tsx`, dentro de um `<Suspense>`: ele chama `GET /users/me` e não mostra nada. O formulário fica fora do `<Suspense>`; veja [Sem JavaScript](#sem-javascript).

## Organização

`/organizations/<id>` mostra uma organização e, conforme o papel de quem vê, as ações sobre ela. O `OrganizationDetail`, de `detail/organization-detail.tsx`, chama `GET /organizations/<id>` a cada requisição e entrega a organização às seções, que a página passa como uma função em `children`.

| Estado | O que aparece |
|---|---|
| A conta é membro | O nome no título, "Seu papel: `<papel>`" e as seções abaixo. |
| 404 `organization_not_found`, ou o 400 de um id que não é UUID | "Organização não encontrada", com "Ela não existe ou você não é membro dela." e o link **Ver suas organizações**. A página é o `not-found.tsx` da rota, que o `notFound()` do Next serve com a meta `robots` em `noindex`. Ela não diz se a organização existe. |
| A API não responde | O título "Organização" e "Não foi possível carregar a organização. Tente de novo em instantes." |
| Sem sessão, ou 401 | Vai para o login, com `next` de volta para a página. |

As seções, na ordem da página:

| Seção | Quem vê | Componente |
|---|---|---|
| Aviso da página | todos, quando a URL tem `notice` | `OrganizationNotice`, de `detail/` |
| Nome da organização | `owner` e `admin` | `RenameOrganization`, de `rename/` |
| Membros | todos | `OrganizationMembers`, de `detail/`, com as ações de `remove-member/` e `change-role/` em cada linha |
| Convites pendentes | `owner` e `admin` | `OrganizationInvitations`, de `invite/`, com a ação de cancelar em cada linha |
| Sair da organização | todos | `LeaveOrganization`, de `leave/` |

A organização, os membros e os convites chegam cada um no seu `<Suspense>`: o cabeçalho não espera as listas. Se a lista de membros ou a de convites falhar, a seção mostra "Não foi possível carregar os membros." ou "Não foi possível carregar os convites.", e o resto da página continua.

### O que cada papel vê

A visibilidade sai só de `organization-abilities.ts`, que espelha a `OrganizationsPolicy` da API. Ela só escolhe o que mostrar: quem decide é a API, a cada ação.

| Função | `owner` | `admin` | `member` |
|---|---|---|---|
| `canRename(role)` | sim | sim | não |
| `canChangeRoles(role)` | sim | não | não |
| `canRemove(role, memberRole)` | qualquer membro | só `member` | não |
| `invitableRoles(role)` | `admin` e `member` | `member` | nenhum |
| `canManageInvitations(role)` | sim | sim | não |

O papel vem de `GET /organizations/<id>`, e não da sessão: o papel da conta na API (`user` ou `admin`) não vale dentro de uma organização.

Um `member` vê o nome, os membros e **Sair da organização**. A linha de quem vê a página nunca tem **Remover**: tirar a si mesmo é sair.

### Renomear

O formulário `rename/rename-organization-form.tsx`, com o nome atual no campo e o botão **Salvar nome**. O campo vem de `organization-name.ts`, na raiz da feature, e é o mesmo de [Criar organização](#criar-organização).

| Campo | Atributos | Mensagens |
|---|---|---|
| Nome | `autocomplete="organization"`, até 100 caracteres | "Informe o nome da organização", "Use um nome de 1 a 100 caracteres" |

A Server Action só recusa o nome vazio; as outras regras são da API, e o 400 dela vira o erro do campo.

| Situação | Resultado |
|---|---|
| 200 | O alerta "Nome da organização alterado", no formulário, e a página renderizada de novo (`refresh()`), com o nome novo no título. |
| 400 `validation_error` | O erro no campo Nome. |
| 403 `email_unverified` | O alerta "Confirme seu email para mudar a organização.", com o link **Ir para a conta**. |
| 403 `forbidden` | Vai para a página com o aviso "Você não tem mais permissão para isso."; veja [Quando o estado mudou](#quando-o-estado-mudou). |
| Outra recusa, ou a API não responde | O alerta do formulário, com a mensagem do código. |

### Mudar o papel

Só o `owner` vê. Cada linha de membro tem a lista **Papel de `<email>`**, um `<select>` nativo com os três papéis, e o botão **Mudar papel**.

- **Na linha de outro membro**, o formulário dispara `changeRoleAction` direto.
- **Na própria linha**, o formulário é um `GET` para a página, com `?changeRole=<userId>&role=<papel>`. Com `role` igual a `admin` ou `member`, a linha mostra a confirmação "Deixar de ser proprietário da `<organização>`?", com os botões **Deixar de ser proprietário** e **Voltar**. Quem deixa de ser `owner` perde o que o papel permitia, e por isso a página pergunta antes. A regra está em `change-role/step-down.ts`.
- **Na linha com a confirmação de remoção aberta**, a lista de papéis não aparece: a linha mostra só a confirmação.

| Situação | Resultado |
|---|---|
| 200 | `?notice=role-changed&email=<email>`: o alerta "Papel de `<email>` alterado". |
| 409 `last_owner` | O alerta "A organização precisa de outro proprietário. Promova outro membro antes." |
| Outra recusa | `?notice=action-refused&problem=<código>`, com a mensagem do código. |

O web não calcula quem é o último `owner`: a lista de membros é paginada e pode não ter todos. A API responde 409.

### Remover um membro

O `owner` vê **Remover** em todas as linhas menos a dele; o `admin`, só nas linhas de `member`. O link leva a `?remove=<userId>`, e a linha passa a mostrar a confirmação "Remover `<email>` da `<organização>`?", com os botões **Remover** e **Voltar**.

| Situação | Resultado |
|---|---|
| 204 | `?notice=member-removed&email=<email>`: o alerta "`<email>` foi removido da organização". |
| 404 `member_not_found` | O alerta "`<email>` não está mais na organização.", e a lista sem o membro. |
| 403 `forbidden` | O alerta "Você não tem mais permissão para isso.", e a página com o papel de agora. |
| 409 `last_owner` | O alerta do último proprietário. |

### Convidar

O formulário `invite/invite-form.tsx` fica no topo da seção **Convites pendentes**, com o botão **Convidar**.

| Campo | Atributos | Mensagens |
|---|---|---|
| Email | `type="email"`, `autocomplete="off"`, até 254 caracteres | "Informe o email", "Informe um email válido" |
| Papel | `<select>` nativo, com os papéis de `invitableRoles()` | — |

O `owner` escolhe entre "administrador" e "membro"; o `admin` só tem "membro".

| Situação | Resultado |
|---|---|
| 201 | O alerta "Convite enviado para `<email>`", o campo Email vazio e a lista renderizada de novo, com o convite. |
| 409 `already_member` | O erro "Este email já é de um membro da organização", no campo Email. |
| 503 `email_delivery_failed` | O alerta "Não foi possível enviar o convite. Tente de novo.", com o email ainda no campo. A lista é renderizada de novo: a API apagou o convite pendente do email, se havia. |
| 429 `too_many_requests` | O alerta "Muitas tentativas. Aguarde um minuto e tente de novo." |
| 403 `email_unverified` | O alerta "Confirme seu email para mudar a organização.", com o link **Ir para a conta**. |
| 403 `forbidden` | Vai para a página com o aviso "Você não tem mais permissão para isso." |

- **A ação espera até 30 s pelo convite**, como o cadastro: a API só responde depois de tentar enviar o email.
- **Convidar de novo o mesmo email substitui o convite**, com outro id e o papel novo. Na lista, o email aparece uma vez.

### Convites pendentes

A lista mostra, de cada convite, o email, o papel e "vence em `<dd/mm/aaaa>`", 20 por página, com o link **Mais convites**. Sem convites: "Nenhum convite pendente."

Cada convite tem o link **Cancelar**, para `?cancelInvitation=<id>`, que abre a confirmação "Cancelar o convite para `<email>`?", com os botões **Cancelar convite** e **Voltar**.

| Situação | Resultado |
|---|---|
| 204 | `?notice=invitation-cancelled&email=<email>`: o alerta "Convite para `<email>` cancelado". |
| 404 `invitation_not_found` | O alerta "O convite não existe mais." |
| Outra recusa | `?notice=action-refused&problem=<código>`, com a mensagem do código. |

### Sair da organização

Todo papel vê a seção. O link **Sair da organização** leva a `?leave=1`, e a seção passa a mostrar a confirmação "Sair da `<organização>`?", com os botões **Sair** e **Voltar**.

| Situação | Resultado |
|---|---|
| 204 | Vai para `/organizations?notice=left-organization&name=<nome>`, com o alerta "Você saiu da `<nome>`". |
| 404 `organization_not_found` | O mesmo: a conta já tinha saído, por outra aba, e a página da organização só mostraria "não encontrada". |
| 409 `last_owner` | Fica na página da organização, com o alerta do último proprietário. |

Sair não exige o email verificado.

No 204 e no 404, a ação chama `syncActiveOrganization()` antes de redirecionar: se a organização era a [ativa](organizacao-ativa.md#quando-a-organização-ativa-muda), a única que restou vira a ativa, e com várias a página seguinte abre o modal de escolha.

## Confirmação

Remover um membro, cancelar um convite, sair e deixar de ser proprietário passam por um passo de confirmação. O passo é um estado da URL, sem diálogo: a página renderiza de novo com um parâmetro, e o [`ConfirmCard`](componentes.md#confirmação) aparece no lugar da ação.

| Parâmetro | O que abre |
|---|---|
| `remove=<userId>` | A remoção do membro, na linha dele. |
| `changeRole=<userId>&role=<admin\|member>` | O rebaixamento de quem vê a página, na linha dele. |
| `cancelInvitation=<id>` | O cancelamento do convite, na linha dele. |
| `leave=1` | A saída, na seção **Sair da organização**. |

- **O texto da confirmação vem da API, e não da URL.** O email e o nome são os que a página acabou de ler; um link forjado mostra o que de fato vai fazer.
- **Um parâmetro de alvo que a página não tem não mostra nada.** Um `remove` de um `userId` que não está na lista, ou que o papel não pode remover, não abre a confirmação.
- **Voltar é um link** para a página sem o parâmetro, com os cursores das listas.
- **Os links e as confirmações não rolam a página** (`scroll={false}`): a linha continua à vista.

## Avisos da página

Uma ação confirmada redireciona para a página com o nome do aviso na query string. Os nomes e os caminhos ficam em `apps/web/src/lib/navigation.ts`, como em [Arquitetura](arquitetura.md#caminhos-com-aviso-ou-com-token). Na página da organização, quem os lê é o `OrganizationNotice`, de `detail/organization-notice.tsx`; na lista, o `leftNoticeOf()`, de `list/left-notice.ts`.

| Caminho | Aviso | Quem redireciona |
|---|---|---|
| `/organizations?notice=left-organization&name=<nome>` | "Você saiu da `<nome>`" | `leaveOrganizationAction` |
| `/organizations/<id>?notice=organization-created&name=<nome>` | "Organização `<nome>` criada" | `createOrganizationAction` |
| `/organizations/<id>?notice=member-removed&email=<email>` | "`<email>` foi removido da organização" | `removeMemberAction` |
| `/organizations/<id>?notice=role-changed&email=<email>` | "Papel de `<email>` alterado" | `changeRoleAction` |
| `/organizations/<id>?notice=invitation-cancelled&email=<email>` | "Convite para `<email>` cancelado" | `cancelInvitationAction` |
| `/organizations/<id>?notice=action-refused&problem=<código>&email=<email>` | A mensagem do código, como erro | as ações confirmadas e, no `forbidden`, `renameOrganizationAction` e `inviteAction` |

- **O email e o nome do aviso vêm da query string** e aparecem só como texto: o alvo já saiu da organização, e a página não tem como pedi-lo à API. O nome do aviso de criação também vem dela, e não do título da página. Uma query forjada mostra um texto falso de sucesso e não tem outro efeito.
- **Só o código do problema vai na query.** O `detail` da API, em inglês, nunca chega à tela.
- **Renomear e convidar mostram o sucesso e os erros no próprio formulário**, sem redirecionar. A exceção é o `forbidden`. Criar mostra os erros no formulário e o sucesso na página da organização nova.
- Um aviso de sucesso sem o email ou sem o nome, ou um `notice` que a página não conhece, não mostra nada.

## Mensagens dos erros da API

As mensagens ficam em `ORGANIZATION_PROBLEMS`, de `organization-problems.ts`, para o `problemMessage()` de [Componentes](componentes.md#erros-de-formulário). Os códigos que todo formulário divide, como `too_many_requests`, continuam em `apps/web/src/lib/api/problems.ts`.

| Código | Mensagem |
|---|---|
| `email_unverified` | "Confirme seu email para mudar a organização.", com o link **Ir para a conta**. Na criação, "Confirme seu email para criar uma organização." |
| `forbidden` | "Você não tem mais permissão para isso." |
| `organization_not_found` | "Organização não encontrada" |
| `last_owner` | "A organização precisa de outro proprietário. Promova outro membro antes." |
| `member_not_found` | "`<email>` não está mais na organização."; sem o email, "O membro não está mais na organização." |
| `already_member` | "Este email já é de um membro da organização" |
| `email_delivery_failed` | "Não foi possível enviar o convite. Tente de novo." |
| `invitation_not_found` | "O convite não existe mais." |

Criar, renomear, mudar papel, remover, convidar e cancelar um convite exigem o email verificado. Listar e sair, não.

`refusedState()` monta o estado de um formulário recusado: os erros de campo de um `validation_error` ou o erro do formulário, com `unverified` quando o código é `email_unverified`. O último parâmetro, `problems`, é opcional e troca o mapa de mensagens, que por padrão é o `ORGANIZATION_PROBLEMS`. A criação passa o `CREATE_PROBLEMS`, de `create/create-form-state.ts`: o mesmo mapa, com o texto próprio do `email_unverified`, porque criar não é mudar uma organização.

## Quando o estado mudou

O papel de quem vê, um membro ou um convite podem mudar entre abrir a página e enviar a ação. A API recusa com 403 `forbidden`, 404 `member_not_found` ou 404 `invitation_not_found`, e a ação redireciona para a página, que lê a organização e as listas de novo. O alerta aparece ao lado do estado de agora, e não do da página antiga.

Renomear e convidar respondem no próprio formulário, mas no `forbidden` também redirecionam, por `redirectIfForbidden()`: o formulário que mostraria o erro deixa de existir para quem virou `member`, e o `OrganizationNotice` continua na página.

## Paginação

As três listas usam a [paginação por cursor](../../api/reference/banco-de-dados.md#paginação) da API, com 20 itens por página, e o link da página seguinte é um link comum.

| Lista | Parâmetro | Link | O cursor |
|---|---|---|---|
| Organizações | `cursor` | **Próxima página** | o id da última organização da página |
| Membros | `membersCursor` | **Mais membros** | o `userId` do último membro: a lista é ordenada por ele, e não pela data de entrada |
| Convites | `invitationsCursor` | **Mais convites** | o id do último convite |

`cursorsOf()` é o único lugar que lê `membersCursor` e `invitationsCursor`. Os links que abrem uma confirmação e os **Voltar** levam os dois, para as listas continuarem na mesma página. Um parâmetro repetido na URL não vale como cursor.

## Sem JavaScript

A lista e a página de uma organização precisam de JavaScript: tudo o que mostram depende da API e chega por streaming, dentro de `<Suspense>`. Sem JavaScript, cada uma mostra "Para ver e gerir as organizações, ligue o JavaScript do navegador.", num `<noscript>` fora do `<Suspense>`, como [`/verify-email`](paginas-de-conta.md#verificar-o-email).

`/organizations/new` não depende de nada da API para mostrar o formulário: ele fica fora do `<Suspense>`, no HTML pré-renderizado, e não tem `<noscript>`. A Server Action confere a sessão antes de chamar a API.

## Testes

| O quê | Onde |
|---|---|
| Os arquivos de dados, contra a [API falsa](testes.md#api-falsa) | `*.api.spec.ts`, ao lado de cada um |
| O que cada papel vê | `organization-abilities.spec.ts` |
| Os cursores, quem vê a página, as mensagens (com o mapa de `problems`) e os avisos | `organization-cursors.spec.ts`, `organization-viewer.spec.ts`, `organization-problems.spec.ts`, `detail/organization-notice.spec.tsx` e `list/left-notice.spec.ts` |
| O link **Criar organização** na view da lista | `list/organization-list-view.spec.tsx` |
| As Server Actions de criar, renomear, convidar e sair, com o `redirect`, o cliente e a sincronização da organização ativa trocados por mocks | `create/actions.spec.ts`, `rename/actions.spec.ts`, `invite/actions.spec.ts` e `leave/actions.spec.ts` |
| A lista no navegador | `test/e2e/organizations-list.e2e-spec.ts` |
| Criar: o link na lista vazia, o sucesso com o aviso, o nome de espaços, o email não verificado, o limite e a ida ao login e a volta | `test/e2e/organization-create.e2e-spec.ts` |
| A organização, a lista de membros e a não encontrada | `test/e2e/organization-detail.e2e-spec.ts` |
| Renomear | `test/e2e/organization-rename.e2e-spec.ts` |
| Mudar o papel e remover | `test/e2e/organization-members.e2e-spec.ts` |
| Convidar, listar e cancelar convites | `test/e2e/organization-invitations.e2e-spec.ts` |
| Sair | `test/e2e/organization-leave.e2e-spec.ts` |
| O que cada papel vê, o estado que mudou e a página sem JavaScript | `test/e2e/organization-roles.e2e-spec.ts` |

A API falsa não apaga os convites enviados por quem é rebaixado, removido ou sai, o que a [API faz](../../api/reference/organizacoes.md#convites). Nenhum teste depende disso.
