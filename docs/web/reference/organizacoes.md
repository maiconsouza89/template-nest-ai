# Organizações no web

Referência das páginas de organizações do web: a lista, a criação e a área de uma organização, com as abas Geral, Membros, Convites e Zona de perigo. Diz o que cada uma mostra, e a cada papel na organização, as Server Actions que disparam e o que aparece em cada resposta da API. As rotas, os papéis e os erros são os de [Organizações](../../api/reference/organizacoes.md), na API; o aceite de convite está em [Páginas de conta](paginas-de-conta.md#aceitar-convite).

| Página | Caminho | Quem vê | Server Actions |
|---|---|---|---|
| Lista | `/organizations` | toda conta com sessão | `loadMoreOrganizationsAction` |
| Criar organização | `/organizations/new` | toda conta com sessão | `createOrganizationAction` |
| Aba Geral | `/organizations/<id>` | todo membro | `renameOrganizationAction`, `uploadLogoAction` e `removeLogoAction` |
| Aba Membros | `/organizations/<id>/members` | todo membro | `loadMoreMembersAction`, `changeRoleAction`, `removeMemberAction` e `inviteAction` |
| Aba Convites | `/organizations/<id>/invitations` | `owner` e `admin` | `inviteAction`, `resendInvitationAction`, `cancelInvitationAction` e `loadMoreInvitationsAction` |
| Aba Zona de perigo | `/organizations/<id>/danger` | todo membro; transferir e excluir, só `owner` | `leaveOrganizationAction`, `transferOwnershipAction` e `deleteOrganizationAction` |

As páginas abrem dentro do [shell](shell.md) e exigem sessão. O link **Organização** da navegação principal leva à aba Geral da [organização ativa](organizacao-ativa.md), ou a `/organizations` sem ela, e o [seletor de organização](organizacao-ativa.md#seletor-de-organização), no topo do menu lateral, leva a `/organizations`, por **Gerenciar organizações**, e a `/organizations/new`, por **Criar organização**. As páginas daqui não dependem da organização ativa e mostram todas as organizações da conta.

O código fica na feature `apps/web/src/features/organizations/`, com um [fluxo](arquitetura.md#fluxos-de-uma-feature) por pasta. As páginas, em `apps/web/src/app/(app)/organizations/`, só compõem o que os fluxos exportam.

| Pasta | O fluxo | Ações |
|---|---|---|
| `list/` | A lista de `/organizations`: a tabela, a lista do celular, o Skeleton, o aviso e **Carregar mais**. | `loadMoreOrganizationsAction` |
| `create/` | O formulário de `/organizations/new` e a conferência da sessão da página. | `createOrganizationAction` |
| `detail/` | O conteúdo da aba Geral: o nome, em formulário ou em texto, e a data de criação. | — |
| `rename/` | O formulário do nome, da aba Geral. | `renameOrganizationAction` |
| `logo/` | O bloco do logo, no cabeçalho da aba Geral, e as chamadas de envio e de remoção. | `uploadLogoAction` e `removeLogoAction` |
| `members/` | A aba Membros: a busca, a tabela, a lista do celular, o menu "⋯" de cada linha e os diálogos de mudar o papel e de remover. | `loadMoreMembersAction`, `changeRoleAction` e `removeMemberAction` |
| `invite/` | O botão **Convidar**, com o diálogo dele, e a aba Convites: a tabela, a lista do celular, o menu "⋯", o reenvio e o diálogo de cancelar. | `inviteAction`, `resendInvitationAction`, `cancelInvitationAction` e `loadMoreInvitationsAction` |
| `leave/` | A linha **Sair da organização**, da Zona de perigo, e os dois diálogos dela. | `leaveOrganizationAction` |
| `transfer/` | A linha **Transferir a propriedade**, com o diálogo e a leitura dos membros que podem recebê-la. | `transferOwnershipAction` |
| `delete/` | A linha **Excluir a organização**, com o diálogo que pede o nome. | `deleteOrganizationAction` |

Na raiz da feature fica o que os fluxos dividem:

| Arquivo | O que tem |
|---|---|
| `organization.ts` | Os tipos `Organization`, `OrganizationRole`, `Member` e `Invitation`, do schema da API; `organizationPath(id, params?)`, o caminho da aba Geral, e `organizationTabPath(id, tab, params?)`, o de qualquer aba, este reexportado de `src/lib/navigation.ts`; `organizationsCrumb(linked)`, o primeiro item do breadcrumb, "Organizações", com ou sem o link para a lista; `roleLabel()`, `roleBadgeLabel()` e `ORGANIZATION_ROLES`; `formatDate()`. |
| `organization-abilities.ts` | O que cada papel vê; veja [O que cada papel vê](#o-que-cada-papel-vê). |
| `read-organization.ts` e `find-organization.api.ts` | `readOrganization(id)`, a leitura da organização da URL, uma vez por requisição, e o `GET` que ela faz; veja [Área da organização](#área-da-organização). |
| `organization-header.tsx` e `organization-tabs.tsx` | O `OrganizationHeader`, sobre o `AreaHeader` de `src/components/layout/`, e as `OrganizationTabs`, sobre o [`LinkTabs`](componentes.md#abas-que-são-links), com os nomes das abas em `ORGANIZATION_TAB_LABELS`. |
| `organization-tab.tsx` | `OrganizationTab`, que toda página de aba compõe: lê a organização e confere o papel, e monta a barra da página e o corpo, com o cabeçalho, as abas, o aviso da página, o aviso sem JavaScript e o conteúdo da aba. |
| `organization-notice.tsx` | `OrganizationNotice` e `noticeOf()`; veja [Avisos da página](#avisos-da-página). |
| `organization-no-script.tsx` | `OrganizationNoScript`; veja [Sem JavaScript](#sem-javascript). |
| `organization-name.ts` | O campo Nome, que os formulários de criar e de renomear dividem: `NAME_FIELDS`, o tipo `NameField`, `NAME_LABELS`, `NAME_LIMITS` e `NAME_MESSAGES`. |
| `organization-problems.ts` | `ORGANIZATION_PROBLEMS`, o tipo `OrganizationActionState`, `refusedState()`, `redirectToArea()` e `redirectIfForbidden()`; veja [Mensagens dos erros da API](#mensagens-dos-erros-da-api) e [Diálogos](#diálogos). |
| `organization-action-error.tsx` | `OrganizationActionError`, o erro de um formulário ou de um diálogo, com o link **Ir para a conta** quando o email não está verificado. |
| `organization-dialog-error.tsx` | `OrganizationDialogError`, o alerta com a recusa da API dentro de um diálogo, o tipo `DialogActionState` e o `INITIAL_DIALOG_STATE`, de um diálogo sem campos. |
| `organization-viewer.ts` | `viewerIdOf()`: o id da conta que vê a página, ou `null` sem sessão ou com `GET /users/me` fora do ar. |
| `append-page.ts` | `appendPage(shown, page, idOf)`: junta uma página trazida por **Carregar mais** às que já estão na tela, sem repetir item; veja [Carregar mais](#carregar-mais). |
| `transfer-card-id.ts` | O `TRANSFER_CARD_ID`, o `id` da linha de transferir, para onde o diálogo de sair leva. A linha em si, o `DangerZoneRow` da [Zona de perigo](componentes.md#zona-de-perigo), fica em `src/components/layout/danger-card.tsx`, porque a área da conta também a usa. |

- **Papéis.** Num badge e numa opção de `Select`, `owner` aparece como "Proprietário", `admin` como "Administrador" e `member` como "Membro" (`roleBadgeLabel()`). Numa frase, em minúsculas (`roleLabel()`).
- **Datas.** `formatDate()` mostra o dia no Brasil (`America/Sao_Paulo`), como `dd/mm/aaaa`.
- **Pessoas e avatares.** O membro e quem convidou aparecem pelo `Person`, com a foto ou as letras, e a organização, pelo `OrganizationAvatar`, com o logo ou as letras, os dois de [`src/components/identity/`](componentes.md#pessoas-e-organizações).
- **A feature não importa `invitations`, `auth`, `tasks` nem `active-organization`.** Os rótulos "administrador" e "membro" se repetem em `features/invitations/invitation.ts`, de propósito: uma feature não importa outra.
- **Quem pode convidar mora em `src/lib/organization-roles.ts`**: o `canInvite(role)`, com o tipo `OrganizationRole` escrito à mão, porque a paleta de comandos e os primeiros passos também oferecem convidar. `organization-abilities.ts` o usa como `canManageInvitations`.

## Lista

`/organizations` mostra as organizações de que a conta é membro, na ordem dos ids, as 20 primeiras e as que [**Carregar mais**](#carregar-mais) acrescenta. O componente é o `OrganizationList`, de `list/organization-list.tsx`, que chama `GET /organizations` e lê a [organização ativa](organizacao-ativa.md#estados) a cada requisição, e entrega o resultado ao `OrganizationListView`.

A página tem no alto a barra da página (`PageBar`), com o breadcrumb só com "Organizações", sem link, e abaixo dela o corpo (`PageBody`) na largura de lista, até 1240px.

| Estado | O que aparece |
|---|---|
| Com organizações | O título "Organizações", com o botão **Criar organização**, para [`/organizations/new`](#criar-organização), ao lado, e a tabela. |
| Há mais páginas | O botão **Carregar mais**, abaixo da tabela. |
| Nenhuma organização | O título, sem o botão, e o estado vazio: "Você não participa de nenhuma organização", "Crie uma organização para dividir as tarefas com outras pessoas." e o botão **Criar organização**. |
| Enquanto a API responde | O `OrganizationListSkeleton`: o título, o botão e seis linhas da tabela em `Skeleton`, com "Carregando…" para o leitor de tela. |
| `?notice=left-organization&name=<nome>` | O toast "Você saiu da `<nome>`"; veja [Avisos da página](#avisos-da-página). |
| `?notice=organization-deleted&name=<nome>` | O toast "`<nome>` foi excluída". |
| A API não responde | O título, sem o botão, e o alerta "Não foi possível carregar as organizações. Tente de novo em instantes." |
| Sem sessão, ou 401 | Vai para o login, com `next=/organizations`; veja [Sessão recusada](sessao.md#sessão-recusada). |

A tabela é o `OrganizationTable`, de `list/organization-table.tsx`:

| Coluna | O que mostra |
|---|---|
| Organização | O avatar e o nome, que é um link para a aba Geral dela. Um nome longo é cortado com reticências. A organização ativa leva o badge "Ativa". |
| Seu papel | O papel da conta nela, num badge. |
| Membros | Quantos membros ela tem, o `memberCount` da API. |

- **No celular**, abaixo de 768px, a tabela dá lugar ao `OrganizationCards`: um item de duas linhas por organização, com o avatar, o nome e "Ativa" na primeira, e o papel e "3 membros" (ou "1 membro") na segunda. O item inteiro abre a organização: o nome continua o único link dele, e o `::after` do link cobre o item (`stretched`, no `OrganizationName`), como o item da lista de tarefas. **Criar organização** tem 44px de altura no celular.
- **O badge "Ativa"** só aparece quando a conta tem uma organização ativa (`active`). Com a escolha pendente, ou com a leitura dela fora do ar, a lista aparece sem o badge.
- **A contagem e a lista de membros são leituras diferentes**: alguém pode entrar ou sair entre as duas.
- **Um `?cursor=` de um link antigo** abre as 20 primeiras: a página não lê mais o cursor.

## Criar organização

`/organizations/new` cria uma organização de que a conta é proprietária, por `POST /organizations`. Quem não é membro de nenhuma organização, como quem saiu da única que tinha, chega a ela pelo botão da lista vazia. A barra da página tem o breadcrumb "Organizações / Criar organização", o primeiro com o link para a lista, que no celular vira o link **Voltar às organizações** no alto do conteúdo, e o corpo, na largura de formulário, até 760px, tem o título "Criar organização" e o formulário `create/create-organization-form.tsx`, com o campo vazio, o botão **Criar** e o link **Cancelar**, que volta a `/organizations`. No celular, o campo, **Criar** e **Cancelar** têm 44px de altura; no computador, 32px.

| Campo | Atributos | Mensagens |
|---|---|---|
| Nome | `autocomplete="organization"`, até 100 caracteres | "Informe o nome da organização", "Use um nome de 1 a 100 caracteres" |

O campo é o do [rename](#aba-geral), de `organization-name.ts`. A Server Action só recusa o nome vazio ou só de espaços, sem chamar a API; as outras regras são da API, e o 400 dela vira o erro do campo.

| Situação | Resultado |
|---|---|
| 201 | Vai para `/organizations/<id>?notice=organization-created&name=<nome>`, a aba Geral da organização nova, com o toast "Organização `<nome>` criada". O formulário não mostra o sucesso. |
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

## Área da organização

`/organizations/<id>` e as três rotas abaixo dela formam a área de uma organização: a barra da página, um cabeçalho e as abas, comuns, e uma página por aba. A área não depende da organização ativa: mostra a organização da URL.

| Aba | Caminho | Quem vê | O que tem |
|---|---|---|---|
| Geral | `/organizations/<id>` | todos | O logo, no cabeçalho, e o nome, que `owner` e `admin` editam, e a data de criação; veja [Aba Geral](#aba-geral). |
| Membros | `/organizations/<id>/members` | todos | A tabela de membros, a busca e as ações sobre cada um; veja [Aba Membros](#aba-membros). |
| Convites | `/organizations/<id>/invitations` | `owner` e `admin` | Os convites pendentes; veja [Aba Convites](#aba-convites). |
| Zona de perigo | `/organizations/<id>/danger` | todos | Sair, transferir a propriedade e excluir; veja [Aba Zona de perigo](#aba-zona-de-perigo). |

A área não tem `layout.tsx`: cada `page.tsx` de aba compõe a `OrganizationTab`, de `organization-tab.tsx`, com o nome da aba (`tab`), e ela monta a página inteira. As peças, de cima para baixo:

| Peça | Onde | O que faz |
|---|---|---|
| `OrganizationTab` | Cada `page.tsx` de aba | Lê a organização e confere o papel; monta a barra da página e, abaixo dela, o corpo, com as peças abaixo e o conteúdo, que a página passa como uma função em `children`, com a organização. As ações da barra vêm de `actions`, e o bloco do logo, na aba Geral, de `image`, também funções da organização. |
| `PageBar` | No alto da página, de `src/components/layout/page-bar.tsx` | O breadcrumb "Organizações / `<nome>` / `<aba>`", com o link para a lista no primeiro e para a aba Geral no segundo, e à direita as ações da aba, como [**Convidar**](#convidar) nas abas Membros e Convites. No celular, a barra não tem o breadcrumb: no alto do conteúdo, o link **Voltar às organizações**, para `/organizations`, e a linha das ações, nenhuma numa aba sem ações. |
| `PageBody` | Abaixo da barra, de `src/components/layout/page-body.tsx` | Uma coluna centrada, na largura da aba: até 760px (`form`) em Geral e Zona de perigo, até 1240px (`list`) em Membros e Convites. |
| `OrganizationHeader` | No alto do corpo | Sobre o `AreaHeader`, o mesmo da área da conta: o avatar de 64px à esquerda, com o logo ou as duas primeiras letras do nome, e ao lado o nome, no `<h1>`, cortado com reticências quando é longo, com o papel de quem vê num badge. Na aba Geral, o avatar é o [bloco do logo](#logo-da-organização), com o botão sobre o canto e a linha abaixo do nome. |
| `OrganizationTabs` | Abaixo do cabeçalho | Um `<nav>` com o nome "Seções da organização" e um link por aba que o papel vê, sobre o [`LinkTabs`](componentes.md#abas-que-são-links): abas sublinhadas, sem fundo, a da página com a linha de 2px da cor primária e `aria-current="page"`, as outras em cinza. Têm 36px de altura no computador e 44px no celular, e rolam para o lado quando não cabem. |
| `OrganizationNotice` e `OrganizationNoScript` | Abaixo das abas | O [aviso da página](#avisos-da-página), quando é uma recusa, e o [aviso sem JavaScript](#sem-javascript), salvo na aba Geral. O aviso de sucesso é um toast, fora do corpo. |

O que a área mostra em cada estado, igual em toda aba:

| Estado | O que aparece |
|---|---|
| A conta é membro, e o papel vê a aba | A barra, o cabeçalho, as abas e o conteúdo da aba. |
| 404 `organization_not_found`, o 400 de um id que não é UUID, ou a aba Convites para um `member` | A barra só com "Organizações", sem link, e "Organização não encontrada", com "Ela não existe ou você não é membro dela." e o botão **Ver suas organizações**, sem o cabeçalho e sem as abas. A página não diz se a organização existe. |
| A API não responde | A barra só com "Organizações", sem link, o título "Organização" e "Não foi possível carregar a organização. Tente de novo em instantes.", sem o cabeçalho e sem as abas. |
| Sem sessão, ou 401 | Vai para o login, com `next` de volta para a aba. |

- **A organização é lida uma vez por requisição.** A `OrganizationTab` a pede a `readOrganization(id)`, de `read-organization.ts`, que usa o `cache()` do React: um `GET /organizations/<id>` só, mesmo que outro componente da requisição a peça. Ela devolve `found`, `not-found`, `signed-out` ou `unavailable`, e quem a mostra decide o que fazer.
- **A área é uma [rota bloqueante](arquitetura.md#rota-bloqueante).** As quatro páginas exportam `instant = false`, e a organização e a primeira página de cada lista são lidas fora de `<Suspense>`: a barra, o cabeçalho, as abas, o formulário do nome e as listas vêm no HTML e aparecem sem JavaScript. Em troca, abrir a área ou trocar de aba espera a API, sem `Skeleton`.
- **A aba marcada vem da página**: cada `page.tsx` passa a sua à `OrganizationTab`, que a dá às abas, ao breadcrumb e à largura do corpo. Sem layout comum, trocar de aba monta de novo a barra, o cabeçalho e as abas, com a organização lida de novo.
- **No breadcrumb, o nome da organização fica inteiro enquanto cabe** e encolhe antes do nome da aba; "Organizações" nunca é cortado. Um item que não cabe é cortado com reticências e continua com o texto inteiro como nome acessível.
- **As ações da barra são montadas de novo a cada leitura da página**: depois da ação de um diálogo, como o de convidar, o diálogo fecha.
- **As ações da área terminam em `redirectToArea(path)`**, de `organization-problems.ts`, que chama `refresh()` antes do `redirect()`: o menu lateral do shell mostra o nome da organização ativa, que a ação pode ter mudado, e o layout do shell não renderiza de novo sozinho. A barra, o cabeçalho e as abas vêm com a página, já com o nome e o papel de agora.
- **"Organização não encontrada" é o `not-found.tsx` de `(app)/organizations/`**, um nível acima da área: ele toma o lugar da página inteira, com a barra e o corpo próprios. O `notFound()` do Next o serve com a meta `robots` em `noindex`.
- **A página não encontrada responde HTTP 200**, e não 404: numa rota bloqueante com Cache Components, a conferência roda depois de a resposta começar. Sem JavaScript, ela sai em branco: o Next a mostra pelo navegador.
- **O `<title>` das quatro abas é "Organização".**

### O que cada papel vê

A visibilidade sai só de `organization-abilities.ts`, que espelha a `OrganizationsPolicy` da API. Ela só escolhe o que mostrar: quem decide é a API, a cada ação. O que o papel não pode fica escondido, e não desabilitado.

| Função | `owner` | `admin` | `member` |
|---|---|---|---|
| `canRename(role)` | sim | sim | não |
| `canChangeRoles(role)` | sim | não | não |
| `canRemove(role, memberRole)` | qualquer membro | só `member` | não |
| `invitableRoles(role)` | `admin` e `member` | `member` | nenhum |
| `canManageInvitations(role)`, o `canInvite()` de `src/lib/organization-roles.ts` | sim | sim | não |
| `canManageOwnership(role)` | sim | não | não |
| `canSeeTab(role, tab)` | as quatro abas | as quatro abas | todas menos Convites |

O papel vem de `GET /organizations/<id>`, e não da sessão: o papel da conta na API (`user` ou `admin`) não vale dentro de uma organização.

Um `member` vê o logo, sem o botão, o nome, como texto, os membros, sem menu em nenhuma linha e sem **Convidar**, e a linha **Sair da organização**.

## Aba Geral

`/organizations/<id>`. O conteúdo é o `OrganizationGeneral`, de `detail/organization-general.tsx`, que recebe da página o formulário do nome: o card de configuração "Nome" (`SettingsCard`, de `src/components/layout/settings-card.tsx`; veja [Cards de configuração](componentes.md#cards-de-configuração)) e, abaixo dele, "Criada em `<dd/mm/aaaa>`". O logo fica no cabeçalho; veja [Logo da organização](#logo-da-organização).

| Quem vê | O que aparece |
|---|---|
| `owner` e `admin` | No card, o formulário `rename/rename-organization-form.tsx`: o campo com o nome atual, no conteúdo do card, e o botão **Salvar**, no rodapé. |
| `member` | No card, o nome, como texto, sem campo e sem rodapé. |

| Campo | Atributos | Mensagens |
|---|---|---|
| Nome | `autocomplete="organization"`, até 100 caracteres | "Informe o nome da organização", "Use um nome de 1 a 100 caracteres" |

O campo vem de `organization-name.ts`, na raiz da feature, e é o mesmo de [Criar organização](#criar-organização). A Server Action só recusa o nome vazio; as outras regras são da API, e o 400 dela vira o erro do campo.

| Situação | Resultado |
|---|---|
| 200 | Vai para a aba Geral com `?notice=organization-saved`: o toast "Organização salva", e o nome novo no breadcrumb, no cabeçalho e no seletor de organização. |
| 400 `validation_error` | O erro no campo Nome. |
| 403 `email_unverified` | O alerta "Confirme seu email para mudar a organização.", com o link **Ir para a conta**. |
| 403 `forbidden` | Vai para a aba Geral com o aviso "Você não tem mais permissão para isso."; veja [Quando o estado mudou](#quando-o-estado-mudou). |
| Outra recusa, ou a API não responde | O alerta do formulário, com a mensagem do código. |

- **O título do alerta** é "Não foi possível salvar o nome"; com erro de campo, "Corrija o campo para salvar o nome".
- **Salvar fica desabilitado enquanto o nome não muda**, depois que o React assume a página. No HTML do servidor o botão vem habilitado: o formulário funciona sem JavaScript.
- **Depois de salvar, o formulário é montado de novo**, com o nome novo no campo: a página dá ao formulário o nome como `key`.
- **O formulário envolve o conteúdo e o rodapé do card**, com `className="contents"`: o botão do rodapé fica dentro dele.
- **O card não tem descrição nem dica.** O campo tem 36px de altura no computador e 44px no celular, até 360px de largura; o botão do rodapé tem 44px no celular.

### Logo da organização

Na aba Geral, o avatar do cabeçalho é o bloco do logo: o `OrganizationLogo`, de `logo/organization-logo.tsx`, sobre o [`ImageUploadBlock`](componentes.md#envio-de-imagem), com o `OrganizationAvatar` de 64px (tamanho `xl`) e os textos do logo. O bloco ocupa duas células do `AreaHeader`: a do avatar, com um botão redondo sobre o canto dele, e a linha abaixo do nome. Nas outras abas, o cabeçalho mostra só o avatar, sem botão.

| Quem vê | O que o bloco mostra |
|---|---|
| `owner` e `admin`, sem logo | O avatar com as letras e o botão **Enviar logo**, que escolhe o arquivo. |
| `owner` e `admin`, com logo | O avatar com o logo e o botão **Alterar logo**, que abre um menu com **Trocar logo**, que escolhe outro arquivo, e **Remover**, que remove o logo, sem confirmação. |
| `member` | Só o avatar, com o logo ou as letras, sem botão. É o `canRename(role)`. |
| Sem JavaScript | O avatar, sem o botão, e "Para enviar uma imagem, ligue o JavaScript do navegador." na linha abaixo do nome; o formulário do nome continua funcionando. |

- **A nota "JPEG, PNG ou WebP, até 10 MB." é o tooltip do botão** e a descrição dele, para o leitor de tela.
- **Um arquivo que o navegador recusa**, como um GIF, não abre o diálogo: "Use uma imagem JPEG, PNG ou WebP de até 10 MB." aparece na linha abaixo do nome, na cor destrutiva.
- **O botão tem 28px no computador e 32px no celular**, com uma área de toque de 44px em volta; no celular, cada item do menu tem 44px de altura. Enquanto a remoção não termina, o botão fica desabilitado, com o `Spinner`.

Escolher o arquivo abre o diálogo "Recortar o logo", com a moldura quadrada e o fundo quadriculado: um logo largo cabe inteiro, e a sobra fica transparente. As ações ficam em `logo/actions.ts` e recebem o id da organização ligado pelo bloco (`uploadLogoAction.bind(null, organization.id)`), como os diálogos das outras abas. **Salvar** chama `uploadLogoAction`, que manda o recorte em `PUT /organizations/<id>/logo`, por `logo/upload-logo.api.ts`; **Remover** chama `removeLogoAction`, que chama `DELETE /organizations/<id>/logo`, por `logo/remove-logo.api.ts`.

| Situação | Resultado |
|---|---|
| 200 no envio | Vai para a aba Geral com `?notice=logo-saved`: o toast "Logo salvo", e o logo novo no cabeçalho da área e no seletor de organização. |
| 204 na remoção | Vai para a aba Geral com `?notice=logo-removed`: o toast "Logo removido", e as letras no lugar do logo. |
| 422 `invalid_image` | "Use uma imagem JPEG, PNG ou WebP." no diálogo, que fica aberto. |
| 503 `storage_unavailable` | "Não foi possível salvar a imagem agora. Tente de novo em instantes." no diálogo. |
| 403 `email_unverified` | "Confirme seu email para mudar a organização." no diálogo. |
| 403 `forbidden` | Vai para a aba Geral com o aviso "Você não tem mais permissão para isso."; veja [Quando o estado mudou](#quando-o-estado-mudou). |
| Sem sessão, ou 401 | Vai para o login, com `next` de volta para a aba. |
| Outra recusa, ou a API não responde | A mensagem do código, no diálogo, ou, na remoção, na linha abaixo do nome, na cor destrutiva. |

O alerta do diálogo tem o título "Não foi possível salvar o logo". As mensagens do diálogo juntam `ORGANIZATION_PROBLEMS` e `IMAGE_PROBLEMS`, de `components/image-upload/image-kind.ts`, as mesmas da foto da conta.

## Aba Membros

`/organizations/<id>/members`. O `OrganizationMembers`, de `members/organization-members.tsx`, lê a primeira página dos membros, com a busca da URL, e quem vê a página (`viewerIdOf()`), e entrega tudo ao `OrganizationMembersView`. Os membros vêm na ordem em que entraram na organização, do mais antigo ao mais novo, 20 por página.

Acima da lista fica a busca. O botão [**Convidar**](#convidar), para `owner` e `admin`, fica na barra da página, à direita do breadcrumb; no celular, na linha de ações do alto do conteúdo, acima do cabeçalho.

| Estado | O que aparece |
|---|---|
| Com membros | A tabela, ou a lista do celular. |
| Há mais páginas | O botão [**Carregar mais**](#carregar-mais). |
| Busca sem resultado | "Nenhum membro encontrado", "Nenhum email da organização tem “`<busca>`”." e o botão **Limpar busca**, para a aba sem `q`. |
| A lista de membros falhou | "Não foi possível carregar os membros.", com o cabeçalho e as abas ainda na página. |

### Busca

O campo tem o texto de exemplo e o nome acessível "Buscar membros", e o botão **Buscar**. É um formulário `GET` (`next/form`) para a própria aba: a busca vale ao enviar, por Enter ou pelo botão, e não a cada tecla, e fica na URL, em `q`.

- `q` procura uma parte do email, sem diferença entre maiúsculas e minúsculas; a regra é a da [API](../../api/reference/organizacoes.md#listas).
- `memberSearchOf()`, de `members/member-list-query.ts`, lê o `q` da URL: tira os espaços das pontas e corta em 200 caracteres, o limite da API. Um `q` repetido na URL, ou vazio, não vale como busca.
- Buscar de novo abre a primeira página da busca nova.
- O campo ocupa a largura da tela no celular e tem 320px no computador; o campo e o botão têm 44px de altura no celular e 36px no computador.

### Tabela e lista do celular

| Coluna | O que mostra |
|---|---|
| Membro | O avatar de duas letras, o nome e, embaixo, o email, cortados com reticências e inteiros num tooltip, como nas [tarefas](tarefas.md#pessoas). Sem nome, "Sem nome" em cinza. A linha de quem vê a página leva o badge "Você" ao lado da pessoa. |
| Papel | O papel, num badge. |
| Desde | A data de entrada na organização, `dd/mm/aaaa`. |
| (sem título visível) | O menu "⋯" das ações, quando há alguma. |

No celular, abaixo de 768px, o `MemberCards` mostra cada membro num item de duas linhas: a pessoa, com o nome e o email, o badge "Você" na linha de quem vê, e o menu "⋯" na primeira, o papel e "Desde `<data>`" na segunda. A primeira linha, o "⋯" e **Carregar mais** têm 44px de altura no celular. O badge e a pessoa ficam em `members/member-person.tsx`, que a tabela e a lista dividem.

### Menu das ações

O botão "⋯" de uma linha tem o nome acessível "Ações de `<email>`" e abre um [`DropdownMenu`](componentes.md#shadcnui). O que ele oferece sai de `memberActionsOf()`, de `members/member-actions.ts`:

| Item | Quem vê |
|---|---|
| **Mudar papel** | O `owner`, em toda linha, inclusive a dele. |
| **Remover da organização** | O `owner`, em toda linha menos a dele; o `admin`, só nas linhas de `member`. |

- **Uma linha sem nenhum item não tem menu.** Um `admin` não vê menu nas linhas de `owner` e de `admin`; um `member`, em nenhuma.
- **A linha de quem vê a página nunca tem Remover da organização:** tirar a si mesmo é sair, na [Zona de perigo](#sair-da-organização).
- **Sem saber quem vê a página**, com `GET /users/me` fora do ar, nenhuma linha tem menu.
- **O menu abre dentro do `<main>`**, fora da tabela, pela prop `container`: no `<body>` ficaria fora de todo landmark, e numa célula a tabela o cortaria.

### Mudar o papel

**Mudar papel** abre o `ChangeRoleDialog`, um [diálogo](#diálogos) com o título "Mudar papel de `<email>`", o campo **Papel**, um `Select` com Proprietário, Administrador e Membro, e os botões **Cancelar** e **Salvar**.

- **Salvar fica desabilitado enquanto o papel escolhido é o que o membro já tem.**
- **Na própria linha**, quando o `owner` escolhe outro papel, o diálogo mostra o aviso "Deixar de ser proprietário", com "Você passa a ser `<papel>` e deixa de poder mudar papéis, transferir e excluir a `<organização>`."

| Situação | Resultado |
|---|---|
| 200 | Vai para a aba Membros com `?notice=role-changed&email=<email>`: o toast "Papel de `<email>` alterado", e a linha com o papel novo. |
| 409 `last_owner` | O diálogo continua aberto, com "A organização precisa de outro proprietário. Promova outro membro antes." |
| 403 `forbidden` | Vai para a aba Geral com o aviso "Você não tem mais permissão para isso." |
| 404 `member_not_found` | Vai para a aba Membros com o aviso "`<email>` não está mais na organização.", e a lista sem o membro. |
| Outra recusa, ou a API não responde | O diálogo continua aberto, com a mensagem do código. |

O título do alerta do diálogo é "Não foi possível mudar o papel". O web não calcula quem é o último `owner` na lista, que é paginada: a API responde 409.

### Remover um membro

**Remover da organização** abre o `RemoveMemberDialog`, um [diálogo de alerta](componentes.md#diálogo-de-alerta) com a pergunta "Remover `<email>` da `<organização>`?", a consequência "`<email>` deixa de ver as tarefas e os membros da `<organização>` e recebe um e-mail avisando." e os botões **Cancelar** e **Remover**.

| Situação | Resultado |
|---|---|
| 204 | Vai para a aba Membros com `?notice=member-removed&email=<email>`: o toast "`<email>` foi removido da organização", e a tabela sem o membro. |
| 409 `last_owner` | O diálogo continua aberto, com o texto do último proprietário. |
| 403 `forbidden` | Vai para a aba Geral com o aviso "Você não tem mais permissão para isso." |
| 404 `member_not_found` | Vai para a aba Membros com o aviso "`<email>` não está mais na organização." |
| Outra recusa, ou a API não responde | O diálogo continua aberto, com a mensagem do código. |

- **O título do alerta do diálogo** é "Não foi possível remover o membro".
- **A ação espera até 30 s pela remoção:** a API só responde depois de tentar enviar o [email a quem foi removido](../../api/reference/organizacoes.md#emails-de-aviso).

## Convidar

O botão **Convidar** fica na barra da página das abas Membros e Convites, e também no estado vazio desta, só para `owner` e `admin`. No celular, onde a barra não tem o breadcrumb, ele fica na linha de ações do alto do conteúdo, com 44px de altura. É o `InviteDialogButton`, de `invite/invite-dialog.tsx`, e abre um [diálogo](#diálogos) com o título "Convidar para a `<organização>`" e "A pessoa recebe um e-mail com o link do convite, que vence em 7 dias."

| Campo | Atributos | Mensagens |
|---|---|---|
| Email | `type="email"`, `autocomplete="off"`, até 254 caracteres | "Informe o email", "Informe um email válido" |
| Papel | `Select`, com os papéis de `invitableRoles()`; começa em "Membro" | — |

O `owner` escolhe entre "Administrador" e "Membro"; o `admin` só tem "Membro". Os botões são **Cancelar** e **Convidar**.

| Situação | Resultado |
|---|---|
| 201 | O diálogo fecha, e a aba de onde ele foi aberto mostra, com `?notice=invitation-sent&email=<email>`, o toast "Convite enviado para `<email>`". |
| 409 `already_member` | O diálogo continua aberto, com o erro "Este email já é de um membro da organização" no campo Email. |
| 503 `email_delivery_failed` | O diálogo continua aberto, com o alerta "Não foi possível enviar o convite. Tente de novo." e o email ainda no campo. |
| 429 `too_many_requests` | O alerta "Muitas tentativas. Aguarde um minuto e tente de novo.", no diálogo. |
| 403 `email_unverified` | O alerta "Confirme seu email para mudar a organização.", com o link **Ir para a conta**, no diálogo. |
| 403 `forbidden` | Vai para a aba Geral com o aviso "Você não tem mais permissão para isso." |

- **O título do alerta** é "Não foi possível convidar"; com erro de campo, "Corrija os campos para convidar".
- **O aviso aparece na aba de onde o convite saiu:** o diálogo manda a aba num campo escondido, `tab`, e a ação redireciona para ela.
- **A ação espera até 30 s pelo convite**, como o cadastro: a API só responde depois de tentar enviar o email.
- **Convidar de novo o mesmo email substitui o convite**, com outro id e o papel novo. Na lista, o email aparece uma vez.
- **Depois de um 503, a lista não é lida de novo:** isso fecharia o diálogo e o erro dele. A API apagou o convite pendente do email, se havia, e a linha dele continua na aba Convites até a próxima leitura.

## Aba Convites

`/organizations/<id>/invitations`, só para `owner` e `admin`: para um `member`, a aba não aparece, e a URL mostra "Organização não encontrada". O `OrganizationInvitations`, de `invite/organization-invitations.tsx`, lê a primeira página dos convites pendentes, na ordem dos ids, 20 por página.

| Estado | O que aparece |
|---|---|
| Com convites | A tabela, ou a lista do celular. |
| Há mais páginas | O botão [**Carregar mais**](#carregar-mais). |
| Nenhum convite | "Nenhum convite pendente", "Os convites aparecem aqui até serem aceitos ou vencerem." e outro botão **Convidar**, além do da barra. |
| A lista de convites falhou | "Não foi possível carregar os convites." |

Em todo estado, o botão [**Convidar**](#convidar) fica na barra da página.

| Coluna | O que mostra |
|---|---|
| Email | O email convidado, cortado com reticências quando não cabe. |
| Papel | O papel do convite, num badge. |
| Convidado por | Quem convidou, com o avatar, o nome e o email, pelo `invitedBy` da API. Quando ele é `null`, porque quem convidou excluiu a conta, "Conta excluída", em cinza, sem email. |
| Vence em | O vencimento, `dd/mm/aaaa`. |
| (sem título visível) | O menu "⋯" das ações. |

No celular, o `InvitationCards` mostra cada convite num item de três linhas: o email e o menu na primeira, o papel e "Vence em `<data>`" na segunda, e "Convidado por" com a pessoa na terceira. A primeira linha, o "⋯" e **Carregar mais** têm 44px de altura no celular.

O botão "⋯" tem o nome acessível "Ações do convite para `<email>`". O que o menu oferece sai de `invitationActionsOf()`, de `invite/invitation-actions.ts`:

| Item | Quem vê |
|---|---|
| **Reenviar** | Quem pode convidar com o papel do convite: o `owner`, sempre; o `admin`, só nos convites como `member`. |
| **Cancelar convite** | `owner` e `admin`. |

### Reenviar

**Reenviar** convida de novo o mesmo email com o mesmo papel, pela mesma rota do convite (`POST .../invitations`): a API substitui o convite, com link e vencimento novos, e envia o email de novo. Não há diálogo: o item dispara a `resendInvitationAction` direto.

| Situação | Resultado |
|---|---|
| 201 | A aba Convites com `?notice=invitation-resent&email=<email>`: o toast "Convite reenviado para `<email>`", e a linha com o vencimento novo. |
| 403 `forbidden` | Vai para a aba Geral com o aviso "Você não tem mais permissão para isso." |
| Outra recusa, como 503 `email_delivery_failed`, 409 `already_member` ou 429 | A aba Convites com `?notice=action-refused&problem=<código>`, e a mensagem do código no alerta da página: não há diálogo que a segure. |
| A ação não chega ao servidor | O alerta "Algo deu errado. Tente de novo.", acima da lista. |

Enquanto o reenvio não termina, os menus da aba ficam desabilitados, e a linha do convite mostra o `Spinner` no lugar do "⋯".

### Cancelar um convite

**Cancelar convite** abre o `CancelInvitationDialog`, um [diálogo de alerta](componentes.md#diálogo-de-alerta) com a pergunta "Cancelar o convite para `<email>`?", "O link do convite deixa de funcionar." e os botões **Voltar** e **Cancelar convite**.

| Situação | Resultado |
|---|---|
| 204 | A aba Convites com `?notice=invitation-cancelled&email=<email>`: o toast "Convite para `<email>` cancelado". |
| 404 `invitation_not_found` | A aba Convites com o aviso "O convite não existe mais.", e a lista sem ele. |
| 403 `forbidden` | Vai para a aba Geral com o aviso "Você não tem mais permissão para isso." |
| Outra recusa, ou a API não responde | O diálogo continua aberto, com a mensagem do código. |

O título do alerta do diálogo é "Não foi possível cancelar o convite". Aqui o botão que fecha o diálogo é **Voltar**, e não **Cancelar**, como nos outros.

## Aba Zona de perigo

`/organizations/<id>/danger`. As ações ficam numa caixa só, com a borda destrutiva, o `DangerZone`, uma por linha, separadas por um traço, cada uma um `DangerZoneRow`, os dois de `src/components/layout/danger-card.tsx` (veja [Zona de perigo](componentes.md#zona-de-perigo)): o título e a explicação à esquerda, e à direita o botão que abre o diálogo dela, ou embaixo, quando não cabe. Todo papel vê a aba; **Transferir a propriedade** e **Excluir a organização** só aparecem para o `owner` (`canManageOwnership()`), e uma linha que não aparece não deixa traço.

| Linha | Quem vê | Botão |
|---|---|---|
| Sair da organização | todos | **Sair da organização** |
| Transferir a propriedade | `owner` | **Transferir a propriedade**, quando há quem possa recebê-la |
| Excluir a organização | `owner` | **Excluir a organização**, na variante `destructive` |

- **Cada linha é uma região** (`<section>` com `aria-labelledby`), com o nome do título dela; a caixa não tem papel nem nome.
- **Os botões têm 44px de altura no celular.**

### Sair da organização

A linha diz "Você deixa de ver as tarefas e os membros da `<organização>`. Para voltar, alguém precisa convidar você de novo." O botão abre um [diálogo de alerta](componentes.md#diálogo-de-alerta) com a pergunta "Sair da `<organização>`?", a mesma frase e os botões **Cancelar** e **Sair**.

| Situação | Resultado |
|---|---|
| 204 | Vai para `/organizations?notice=left-organization&name=<nome>`, com o toast "Você saiu da `<nome>`". |
| 404 `organization_not_found` | O mesmo: a conta já tinha saído, por outra aba do navegador, e a área só mostraria "não encontrada". |
| 409 `last_owner` | O diálogo continua aberto, com o texto do último proprietário. |
| Outra recusa, ou a API não responde | O diálogo continua aberto, com a mensagem do código. |

- **O título do alerta do diálogo** é "Não foi possível sair da organização".
- **Sair não exige o email verificado.**
- **No 204 e no 404, a ação chama `syncActiveOrganization()` antes de redirecionar:** se a organização era a [ativa](organizacao-ativa.md#quando-a-organização-ativa-muda), a única que restou vira a ativa, e com várias a página seguinte abre o modal de escolha.

**O único `owner` não sai antes de resolver a propriedade.** Quando quem vê é `owner` e o `ownerCount` da organização é 1 (`isOnlyOwner()`, de `leave/only-owner.ts`), o botão abre outro diálogo, sem o botão **Sair**:

- o título "Sair da `<organização>`?" e "Você é o único proprietário. Transfira a propriedade ou exclua a organização antes de sair.";
- o link **Transferir a propriedade**, que fecha o diálogo e leva à linha de transferir, na mesma aba;
- o botão **Fechar**.

A regra é da API, que responde 409 `last_owner`; o web a mostra antes, para ninguém esbarrar nela depois de confirmar. Quando outro `owner` deixa de ser um depois de a página abrir, o diálogo comum ainda aparece, e o 409 fica nele.

### Transferir a propriedade

Só o `owner` vê. O `TransferOwnership`, de `transfer/transfer-ownership.tsx`, lê os membros que podem receber a propriedade, com `listTransferCandidates()`: os que não são `owner`, entre os 100 primeiros membros da organização, na ordem dos emails. O limite é o do seletor de responsável das [tarefas](tarefas.md#responsável).

| Estado | O que a linha mostra |
|---|---|
| Há quem possa receber | "Passe o seu papel de proprietário a outro membro. Você passa a ser administrador da `<organização>`." e o botão **Transferir a propriedade**. |
| Ninguém pode receber | "Convide alguém ou promova um membro antes de transferir.", sem botão. |
| A leitura dos membros falhou | "Não foi possível carregar os membros.", sem botão. |

O botão abre um [diálogo](#diálogos) com o título "Transferir a propriedade da `<organização>`", "Quem você escolher vira proprietário, e você passa a ser administrador.", o campo **Novo proprietário**, um `Select` com um membro por opção, o nome, ou "Sem nome", e o email embaixo, que começa no primeiro, e os botões **Cancelar** e **Transferir**.

| Situação | Resultado |
|---|---|
| 200 | A aba Zona de perigo com `?notice=ownership-transferred&email=<email>`: o toast "A propriedade foi transferida para `<email>`". O cabeçalho mostra "Administrador", e as linhas de transferir e de excluir somem. |
| 404 `member_not_found` | A aba Zona de perigo com o aviso "`<email>` não está mais na organização.", e os candidatos de agora. |
| 409 `already_owner` | A aba Zona de perigo com o aviso "Este membro já é proprietário da organização." |
| 403 `forbidden` | Vai para a aba Geral com o aviso "Você não tem mais permissão para isso." |
| Outra recusa, ou a API não responde | O diálogo continua aberto, com a mensagem do código. |

- **O título do alerta do diálogo** é "Não foi possível transferir a propriedade".
- **O email do aviso vem do formulário:** cada candidato tem o email num campo escondido próprio (`email:<userId>`, de `transfer/transfer-form.ts`), e a ação lê o do `userId` escolhido.
- **A ação espera até 30 s pela transferência:** a API só responde depois de tentar enviar o [email ao novo proprietário](../../api/reference/organizacoes.md#emails-de-aviso).
- **Quem transferiu perde os convites como `admin` que enviou**, e os links deles param de funcionar; a regra é da [API](../../api/reference/organizacoes.md#transferir-a-propriedade).

### Excluir a organização

Só o `owner` vê. A linha diz "Apaga a `<organização>`, com as tarefas, os membros e os convites, para sempre. Não dá para desfazer." O botão abre um [diálogo](#diálogos) com o título "Excluir a `<organização>`?", "As tarefas, os membros e os convites da `<organização>` serão apagados para sempre. Não dá para desfazer.", o campo "Digite `<organização>` para confirmar" e os botões **Cancelar** e **Excluir**.

- **Excluir fica desabilitado até o nome digitado ser igual ao da organização**, letra por letra: maiúsculas, minúsculas e espaços contam.
- **Só o navegador confere o nome.** A API não o recebe: a confirmação por nome existe porque excluir apaga as tarefas de todos os membros, que não são avisados.
- **Fechar o diálogo esquece o nome digitado.**

| Situação | Resultado |
|---|---|
| 204 | Vai para `/organizations?notice=organization-deleted&name=<nome>`, com o toast "`<nome>` foi excluída". |
| 404 `organization_not_found` | O mesmo: outro `owner` a excluiu antes, ou a conta saiu dela. |
| 403 `forbidden` | Vai para a aba Geral com o aviso "Você não tem mais permissão para isso." |
| Outra recusa, ou a API não responde | O diálogo continua aberto, com a mensagem do código. |

- **O título do alerta do diálogo** é "Não foi possível excluir a organização".
- **No 204 e no 404, a ação chama `syncActiveOrganization()`**, como na saída: se a excluída era a ativa, o seletor de organização passa a mostrar a única que restou, ou "Sem organização".
- **A organização ativa pode ser a que outra pessoa excluiu.** O cookie é só uma preferência: a página seguinte decide de novo; veja [Organização ativa](organizacao-ativa.md#quando-a-organização-ativa-muda).

## Diálogos

Toda confirmação e todo formulário de ação da área é um diálogo sobre a página, sem mudar a URL: um [`Dialog`](componentes.md#shadcnui), quando tem campos ou só informa, ou um [diálogo de alerta](componentes.md#diálogo-de-alerta), quando só pergunta antes de uma ação destrutiva.

| Diálogo | Componente | Tipo |
|---|---|---|
| Convidar | `invite/invite-dialog.tsx` | `Dialog` |
| Mudar papel | `members/change-role-dialog.tsx` | `Dialog` |
| Remover da organização | `members/remove-member-dialog.tsx` | `AlertDialog` |
| Cancelar convite | `invite/cancel-invitation-dialog.tsx` | `AlertDialog` |
| Sair da organização | `leave/leave-organization.tsx` | `AlertDialog`; para o único `owner`, `Dialog` |
| Transferir a propriedade | `transfer/transfer-ownership-dialog.tsx` | `Dialog` |
| Excluir a organização | `delete/delete-organization.tsx` | `Dialog` |

O padrão, igual em todos:

- **Cada diálogo é um Client Component com uma Server Action**, por `useActionState()`. Enquanto a ação é enviada, o botão que confirma fica desabilitado, com o `Spinner`.
- **Na recusa, o diálogo continua aberto** e mostra, num alerta, a mensagem que `organization-problems.ts` dá ao código, com o link **Ir para a conta** quando o email não está verificado. Os diálogos de `members/` e o de cancelar um convite montam esse alerta com o `OrganizationDialogError`; os de `leave/`, `transfer/` e `delete/`, com o `Alert` e o `OrganizationActionError` direto; o de convidar, com o `FormAlert`, por ter um campo que o navegador confere.
- **No sucesso, a ação redireciona para a aba com `?notice=`**, pelo `organizationTabPath()`, e o aviso aparece num toast. A aba lida de novo fecha o diálogo.
- **A recusa que diz que a página envelheceu também redireciona:** `forbidden`, e o alvo que não existe mais; veja [Quando o estado mudou](#quando-o-estado-mudou).
- **O título e a pergunta são montados com dados da API**, o email e o nome que a página leu, e nunca com a query string.
- **O diálogo é montado de novo a cada abertura:** o erro de uma tentativa, ou o que foi digitado, não aparece na seguinte.
- **A lista de um `Select` abre junto do campo, dentro do diálogo.** Para isso o `Dialog` e o `AlertDialog` são centralizados pelas margens, e não por um `transform`; veja [o que o template mudou](componentes.md#o-que-o-template-mudou).
- **Os diálogos precisam de JavaScript;** veja [Sem JavaScript](#sem-javascript).

## Avisos da página

Uma ação que deu certo redireciona para a página com o nome do aviso na query string. Os nomes e os caminhos ficam em `apps/web/src/lib/navigation.ts`, como em [Arquitetura](arquitetura.md#caminhos-com-aviso-ou-com-token). Na área de uma organização, quem os lê é o `OrganizationNotice`, de `organization-notice.tsx`, na raiz da feature; na lista, o `organizationListNoticeOf()`, de `list/organization-list-notice.ts`, e quem o mostra é o `OrganizationListView`.

| Aviso | Como aparece |
|---|---|
| De sucesso | Um toast, o `NoticeToast`, de `src/components/feedback/notice-toast.tsx` (veja [Toast](componentes.md#toast)), que o `NoticeToaster` do layout de `(app)` mostra no canto inferior direito, por 5 s, sem tirar o foco. Depois de mostrado, o aviso sai da URL: o `notice` e o `email` ou o `name` dele, e o resto da query fica. Sem JavaScript, ele fica na página, num alerta dentro de `<noscript>`, entre as abas e o conteúdo. |
| `action-refused` | Um alerta destrutivo na página, entre as abas e o conteúdo, com o link **Ir para a conta** quando o código é `email_unverified`. Ele fica na URL. |

| Caminho | Aviso | Quem redireciona |
|---|---|---|
| `/organizations?notice=left-organization&name=<nome>` | "Você saiu da `<nome>`" | `leaveOrganizationAction` |
| `/organizations?notice=organization-deleted&name=<nome>` | "`<nome>` foi excluída" | `deleteOrganizationAction` |
| `/organizations/<id>?notice=organization-created&name=<nome>` | "Organização `<nome>` criada" | `createOrganizationAction` |
| `/organizations/<id>?notice=organization-saved` | "Organização salva" | `renameOrganizationAction` |
| `/organizations/<id>?notice=logo-saved` | "Logo salvo" | `uploadLogoAction` |
| `/organizations/<id>?notice=logo-removed` | "Logo removido" | `removeLogoAction` |
| `/organizations/<id>/members?notice=role-changed&email=<email>` | "Papel de `<email>` alterado" | `changeRoleAction` |
| `/organizations/<id>/members?notice=member-removed&email=<email>` | "`<email>` foi removido da organização" | `removeMemberAction` |
| `/organizations/<id>/members?notice=invitation-sent&email=<email>`, ou em `/invitations` | "Convite enviado para `<email>`" | `inviteAction`, para a aba de onde o diálogo foi aberto |
| `/organizations/<id>/invitations?notice=invitation-resent&email=<email>` | "Convite reenviado para `<email>`" | `resendInvitationAction` |
| `/organizations/<id>/invitations?notice=invitation-cancelled&email=<email>` | "Convite para `<email>` cancelado" | `cancelInvitationAction` |
| `/organizations/<id>/danger?notice=ownership-transferred&email=<email>` | "A propriedade foi transferida para `<email>`" | `transferOwnershipAction` |
| `<aba>?notice=action-refused&problem=<código>&email=<email>` | A mensagem do código, como erro | as ações da área, quando a recusa não fica no diálogo; veja [Quando o estado mudou](#quando-o-estado-mudou) |

- **O email e o nome do aviso vêm da query string** e aparecem só como texto: o alvo já saiu da organização, ou ela não existe mais, e a página não tem como pedi-los à API. O nome do aviso de criação também vem dela, e não do cabeçalho. Uma query forjada mostra um texto falso de sucesso e não tem outro efeito.
- **Só o código do problema vai na query.** O `detail` da API, em inglês, nunca chega à tela.
- **O aviso de recusa de um `forbidden` vai sempre para a aba Geral**, a que todo papel vê: o `actionRefusedPath()` troca a aba. O papel mudou, e a aba de origem pode ter sumido.
- **Os erros ficam no formulário ou no diálogo**, salvo os de [Quando o estado mudou](#quando-o-estado-mudou). Renomear mostra os erros no formulário e o sucesso no toast; criar, os erros no formulário e o sucesso na aba Geral da organização nova.
- Um aviso de sucesso sem o email ou sem o nome que ele pede, ou um `notice` que a página não conhece, não mostra nada.
- **Recarregar a página não mostra o toast de novo:** o aviso já saiu da URL, sem que a página seja pedida de novo ao servidor. O mesmo aviso, quando volta, como ao salvar o nome duas vezes, aparece de novo. O alerta de recusa, que fica na URL, aparece de novo ao recarregar.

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
| `already_owner` | "Este membro já é proprietário da organização." |
| `email_delivery_failed` | "Não foi possível enviar o convite. Tente de novo." |
| `invitation_not_found` | "O convite não existe mais." |

Criar, renomear, mudar papel, remover, convidar, reenviar e cancelar um convite, transferir a propriedade e excluir exigem o email verificado. Listar e sair, não.

`refusedState()` monta o estado de um formulário ou de um diálogo recusado: os erros de campo de um `validation_error` ou o erro do formulário, com `unverified` quando o código é `email_unverified`. O último parâmetro, `problems`, é opcional e troca o mapa de mensagens, que por padrão é o `ORGANIZATION_PROBLEMS`. A criação passa o `CREATE_PROBLEMS`, de `create/create-form-state.ts`: o mesmo mapa, com o texto próprio do `email_unverified`, porque criar não é mudar uma organização.

## Quando o estado mudou

O papel de quem vê, um membro ou um convite podem mudar entre abrir a página e enviar a ação. A página na tela deixou de valer, e mostrar o erro no diálogo deixaria o estado velho atrás dele. Nesses casos a ação redireciona, por `redirectToArea()`, para uma aba lida de novo, com o aviso `action-refused`:

| Recusa | Quem a recebe | Para onde vai |
|---|---|---|
| 403 `forbidden` | Renomear, enviar e remover o logo, mudar papel, remover, convidar, reenviar, cancelar um convite, transferir e excluir | A aba Geral, com "Você não tem mais permissão para isso." e o papel de agora no cabeçalho. É o `redirectIfForbidden()`. |
| 404 `member_not_found` | Mudar papel e remover | A aba Membros, com "`<email>` não está mais na organização." |
| 404 `member_not_found` e 409 `already_owner` | Transferir | A aba Zona de perigo, com a mensagem do código e os candidatos de agora. |
| 404 `invitation_not_found` | Cancelar um convite | A aba Convites, com "O convite não existe mais." |
| 404 `organization_not_found` | Sair e excluir | `/organizations`, com o aviso de sucesso: a organização já não é da conta. |

- **O `forbidden` vai para a aba Geral porque a aba de origem pode ter sumido** para o papel novo, como a de Convites para quem virou `member`.
- **As outras recusas ficam no diálogo**, que continua aberto, como `last_owner`, `email_unverified`, `email_delivery_failed`, `already_member`, o limite de requisições e a API fora do ar.
- **Carregar mais** também percebe: quando a conta deixou de ser membro, ou de ver os convites, a ação redireciona para a aba, que mostra "Organização não encontrada".

## Carregar mais

As três listas usam a [paginação por cursor](../../api/reference/banco-de-dados.md#paginação) da API, com 20 itens por página, pelo padrão da [lista de tarefas](tarefas.md#carregar-mais): o servidor lê a primeira página, e o botão **Carregar mais** acrescenta as seguintes abaixo, por uma Server Action.

| Lista | Server Action | Componente da lista | O cursor |
|---|---|---|---|
| Organizações | `loadMoreOrganizationsAction(cursor)` | `list/organization-list-items.tsx` | o id da última organização da página |
| Membros | `loadMoreMembersAction(organizationId, q, cursor)` | `members/member-list-items.tsx` | o texto opaco da API, que leva a entrada do último membro |
| Convites | `loadMoreInvitationsAction(organizationId, cursor)` | `invite/invitation-list-items.tsx` | o id do último convite |

- **O cursor não fica na URL.** Ele é estado do componente da lista, que é do navegador. Um `?cursor=`, um `?membersCursor=` ou um `?invitationsCursor=` de um link antigo é ignorado, e a página abre na primeira.
- **O botão some na última página**, quando o `nextCursor` vem `null`. Enquanto a página seguinte carrega, ele fica desabilitado, com o `Spinner`.
- **Nenhum item se repete:** o `appendPage()`, da raiz da feature, junta a página nova às que já estão na tela pelo id, e um item que mudou de lugar entre duas leituras fica onde estava.
- **Quando a página seguinte não vem**, os itens na tela ficam, e um alerta aparece acima do botão: "Não foi possível carregar as organizações. Tente de novo em instantes.", "Não foi possível carregar os membros." ou "Não foi possível carregar os convites."
- **Os argumentos da ação vêm do navegador**, e ela os lê como a URL: um cursor que não é texto não faz chamada, e a busca dos membros passa pelo mesmo `memberSearchOf()`.
- **Cada leitura da primeira página descarta as páginas acrescentadas:** depois de uma ação, ou de uma busca nova, a lista volta às 20 primeiras. A view da lista recebe uma `key` nova a cada leitura.

## Sem JavaScript

| Página | Sem JavaScript |
|---|---|
| `/organizations` | Só "Para ver e gerir as organizações, ligue o JavaScript do navegador.", num `<noscript>` fora do `<Suspense>`: a lista depende da API e chega por streaming, como [`/verify-email`](paginas-de-conta.md#verificar-o-email). |
| `/organizations/new` | O formulário funciona: ele não depende da API, fica fora do `<Suspense>`, no HTML pré-renderizado, e não tem `<noscript>`. A Server Action confere a sessão antes de chamar a API. |
| Aba Geral | A barra, o cabeçalho, as abas, o logo, o nome e a data aparecem, e o formulário do nome funciona, com o botão **Salvar** habilitado. O avatar fica sem o botão do logo, e a linha abaixo do nome pede o JavaScript; não há o aviso da área. O aviso de sucesso aparece num alerta, no lugar do toast. |
| Abas Membros, Convites e Zona de perigo | A barra, o cabeçalho, as abas e as listas aparecem, com "Para gerenciar a organização, ligue o JavaScript do navegador." acima do conteúdo, num `<noscript>` (`OrganizationNoScript`). Os botões, inclusive **Convidar**, na barra, e os menus "⋯" aparecem e não fazem nada: os diálogos são componentes do navegador. **Carregar mais** também não funciona; a busca dos membros, um formulário `GET`, funciona. |
| "Organização não encontrada" | A página sai em branco; veja [Área da organização](#área-da-organização). |

A área aparece sem JavaScript porque é uma [rota bloqueante](arquitetura.md#rota-bloqueante): nada dela fica dentro de `<Suspense>`.

## Testes

| O quê | Onde |
|---|---|
| Os arquivos de dados, contra a [API falsa](testes.md#api-falsa) | `*.api.spec.ts`, ao lado de cada um |
| O que cada papel vê, inclusive as abas | `organization-abilities.spec.ts` |
| Os rótulos dos papéis, os caminhos das abas e os caminhos com aviso | `organization.spec.ts` e `src/lib/navigation.spec.ts` |
| A leitura da organização da área, quem vê a página, o cabeçalho, as mensagens (com o mapa de `problems`), os avisos e a junção das páginas | `read-organization.spec.ts`, `organization-viewer.spec.ts`, `organization-header.spec.tsx`, `organization-problems.spec.ts`, `organization-notice.spec.tsx`, `list/organization-list-notice.spec.ts` e `append-page.spec.ts` |
| A lista: a view, a tabela, a lista do celular e **Carregar mais** | `list/organization-list-view.spec.tsx`, `list/organization-table.spec.tsx`, `list/organization-cards.spec.tsx` e `list/organization-list-items.spec.tsx` |
| A aba Geral para cada papel | `detail/organization-general.spec.tsx` |
| O bloco do logo para cada papel, as ações e as chamadas | `logo/organization-logo.spec.tsx`, `logo/logo-actions.spec.ts`, `logo/upload-logo.api.spec.ts` e `logo/remove-logo.api.spec.ts` |
| A aba Membros: a busca da URL, o que o menu oferece, a view, a tabela, a lista do celular e o diálogo do papel | `members/member-list-query.spec.ts`, `members/member-actions.spec.ts`, `members/organization-members-view.spec.tsx`, `members/member-table.spec.tsx`, `members/member-cards.spec.tsx` e `members/change-role-dialog.spec.tsx` |
| A aba Convites: o que o menu oferece, a view, a tabela, a lista do celular e a resposta do convite | `invite/invitation-actions.spec.ts`, `invite/organization-invitations-view.spec.tsx`, `invite/invitation-table.spec.tsx`, `invite/invitation-cards.spec.tsx` e `invite/invite-answer.spec.ts` |
| A Zona de perigo: o único `owner`, os diálogos de sair e de excluir e a linha de transferir | `leave/only-owner.spec.ts`, `leave/leave-organization.spec.tsx`, `delete/delete-organization.spec.tsx` e `transfer/transfer-ownership-card.spec.tsx` |
| As Server Actions, com o `redirect`, o `refresh`, o cliente e a sincronização da organização ativa trocados por mocks | `actions.spec.ts` de `create/`, `rename/`, `list/`, `members/`, `invite/`, `leave/`, `transfer/` e `delete/` |
| Fora da feature, o que as páginas usam: a barra, o corpo, os cards de configuração, a Zona de perigo, as abas, o toast e o `canInvite()` | `src/components/layout/page-bar.spec.tsx`, `page-body.spec.tsx`, `settings-card.spec.tsx` e `danger-card.spec.tsx`, `src/components/navigation/link-tabs.spec.tsx`, `src/components/feedback/notice-toast.spec.tsx` e `src/lib/organization-roles.spec.ts` |
| A lista no navegador: a tabela, o badge "Ativa", a lista vazia, **Carregar mais**, o celular e os avisos | `test/e2e/organizations-list.e2e-spec.ts` |
| Criar: o botão na lista vazia, o sucesso com o aviso, o nome de espaços, o email não verificado, o limite, **Cancelar** e a ida ao login e a volta | `test/e2e/organization-create.e2e-spec.ts` |
| A área: as abas por papel, a aba Geral de um `member`, a não encontrada, a API fora do ar, a sessão e a área sem JavaScript | `test/e2e/organization-detail.e2e-spec.ts` |
| Renomear, com e sem JavaScript | `test/e2e/organization-rename.e2e-spec.ts` |
| O logo no navegador: o logo largo inteiro na moldura quadrada, enviado com as faixas transparentes, o envio com o logo no cabeçalho e no seletor, a remoção e o `member` sem **Alterar logo**, sem o menu e sem a nota | `test/e2e/organization-logo.e2e-spec.ts` |
| O layout da área, ao lado do da conta: as abas sublinhadas, o badge "Você", o card "Nome" com o botão no rodapé, **Enviar logo** sobre o canto do avatar, a Zona de perigo numa caixa só, o `member` sem botão e com o nome como texto, sem JavaScript, e o axe nos temas Claro e Escuro | `test/e2e/organization-account-layout.e2e-spec.ts` |
| O breadcrumb da área, com os links, e um nome longo inteiro nele | `test/e2e/shell-layout.e2e-spec.ts` e `test/e2e/tasks-layout.e2e-spec.ts` |
| Os alvos de 44px no celular: a busca, **Buscar**, **Convidar**, os "⋯" e os itens das abas Membros e Convites; o formulário de criar; os diálogos; **Criar organização** e o item inteiro da lista; **Ver suas organizações** da organização não encontrada | `test/e2e/mobile-targets.e2e-spec.ts` |
| A varredura do celular: todo controle de toda página do shell, nos menus, diálogos e estados, com 44px | `test/e2e/mobile-sweep.e2e-spec.ts`; veja [Shell](shell.md#celular) |
| O toast de "Organização salva", mostrado de novo ao salvar outra vez, e o aviso fora da URL | `test/e2e/toasts.e2e-spec.ts` |
| A aba Membros: a tabela, a busca, **Carregar mais**, o celular, mudar o papel e remover pelos diálogos | `test/e2e/organization-members.e2e-spec.ts` |
| Convidar pelo diálogo, a aba Convites, reenviar e cancelar | `test/e2e/organization-invitations.e2e-spec.ts` |
| Sair, e o diálogo do único `owner` | `test/e2e/organization-leave.e2e-spec.ts` |
| Transferir a propriedade, e a linha sem quem a receba | `test/e2e/organization-transfer.e2e-spec.ts` |
| Excluir digitando o nome, e a organização ativa depois | `test/e2e/organization-delete.e2e-spec.ts` |
| O que cada papel vê e o estado que mudou | `test/e2e/organization-roles.e2e-spec.ts` |
| O axe nas quatro abas e na lista, a 1440px e a 390px, com os diálogos abertos, nos temas Claro e Escuro | `test/e2e/organization-a11y.e2e-spec.ts` |

A API falsa apaga os convites como `admin` de quem transfere a propriedade, mas não os de quem é rebaixado pela mudança de papel, removido ou sai, o que a [API faz](../../api/reference/organizacoes.md#convites). Nenhum teste depende disso. Ela também não registra os emails de aviso de remoção e de transferência: quem os testa é o e2e da API.
