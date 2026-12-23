# Organização ativa no web

Referência de como o web sabe com qual organização a conta está trabalhando: o cookie, o que `readActiveOrganization()` devolve, quando a organização ativa é definida, trocada e apagada, o modal de escolha e o seletor de organização, no topo do menu lateral. Quem a usa hoje são as páginas de [tarefas](tarefas.md), que mostram sempre as da organização ativa, e a [lista de organizações](organizacoes.md#lista), que a marca com o badge "Ativa".

A organização ativa é só do web: a API não a conhece e confere a participação a cada chamada. O cookie é uma preferência; um id forjado ou velho não dá acesso a nada.

| O quê | Onde |
|---|---|
| O cookie e a decisão | `apps/web/src/lib/session/`: `cookie.ts`, `active-organization.ts` e `active-organization-choice.ts` |
| O seletor de organização, o modal e a ação de escolher | A feature `apps/web/src/features/active-organization/` |
| Onde eles entram na página | O layout do [shell](shell.md), `apps/web/src/app/(app)/layout.tsx` |

A leitura e a escrita ficam em `lib/session/`, e não na feature: o login, o logout, as organizações, os convites e as tarefas as usam, e uma feature não importa outra.

## Cookie

O web guarda a organização ativa no cookie `__Host-Http-organization`, ao lado do [cookie da sessão](sessao.md#cookie).

| Atributo | Valor |
|---|---|
| Valor | O id da organização. |
| `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, sem `Domain` | Os mesmos do cookie da sessão (`SESSION_COOKIE_OPTIONS`). |
| `Max-Age` | 7 dias, o máximo que uma sessão dura, contados de cada gravação. |

- **O cookie é apagado como o da sessão:** regravado com os mesmos atributos e `Max-Age=0` (`EXPIRED_ORGANIZATION_COOKIE`).
- **Nem toda organização ativa tem cookie.** A conta com uma organização só a tem como ativa sem cookie nenhum.
- **O proxy não olha esse cookie.** Só `readActiveOrganization()` o lê.

## Estados

`readActiveOrganization()`, de `active-organization.ts`, pede à API as organizações da conta (`GET /organizations?limit=20`, com timeout de 5 s) e decide com o cookie. O resultado é um `ActiveOrganizationState`:

| `status` | Quando | O que traz |
|---|---|---|
| `active` | O cookie tem o id de uma organização da lista; ou a lista tem uma organização só, com ou sem cookie. | `organization`, a ativa, e `organizations`, as da conta. |
| `choose` | A lista tem mais de uma organização e o cookie não existe ou não é de nenhuma delas. | `organizations`. |
| `none` | A conta não é membro de nenhuma organização. | — |
| `unavailable` | A API não respondeu, ou respondeu um erro que não é 401. | — |
| `signed-out` | Não há cookie de sessão, ou a API recusou a sessão (401). | — |

- **A decisão é uma função pura**, `activeOrganizationOf(organizations, cookieId)`, de `active-organization-choice.ts`, testada sem o Next.
- **Uma vez por renderização:** a função usa o `cache()` do React. O seletor, a navegação principal, o nome na barra do celular, o modal e a página dividem a mesma chamada à API.
- **Não grava cookie**, e por isso um Server Component pode chamá-la. É também o que cobre o membro removido por outra conta: o cookie dele deixa de casar com a lista, e a leitura seguinte cai em `active`, com a única que restou, ou em `choose`.
- **O nome é o que a API devolve agora:** um rename aparece na página seguinte.
- **Sem cookie de sessão, a função não chama a API.**

### As 20 primeiras organizações

A leitura pede só a primeira página das organizações, 20, na ordem da [lista de organizações](organizacoes.md#lista). O modal e o menu mostram essas 20. Para uma conta com mais de 20:

- o cookie com o id de uma organização além das 20 não vale, e a conta cai em `choose`;
- a ação de escolher não grava um id que não está entre as 20.

## Quando a organização ativa muda

| Momento | Quem | O que faz com o cookie |
|---|---|---|
| Login | `login`, com `resetActiveOrganization()` | Ignora o cookie que havia, que pode ser de outra sessão: grava a única organização da conta, ou apaga o cookie com várias ou com nenhuma. Com várias, a página de destino abre o [modal](#modal). |
| Logout | `logout`, com `deleteActiveOrganization()` | Apaga. |
| Escolha no modal ou no menu | `chooseOrganizationAction`, com `writeActiveOrganization()` | Grava a organização escolhida, se a conta é membro dela. |
| Criar uma organização | `createOrganizationAction`, com `syncActiveOrganization(id)` | Grava a organização nova. |
| Aceitar um convite | `acceptInvitation`, com `syncActiveOrganization(id)` | Grava a organização do convite. |
| Sair de uma organização | `leaveOrganizationAction`, com `syncActiveOrganization()` | Mantém a ativa, se a conta ainda é membro dela; senão grava a única que restou; com várias ou nenhuma, apaga. |
| Excluir uma organização | `deleteOrganizationAction`, com `syncActiveOrganization()` | O mesmo da saída: se a excluída era a ativa, grava a única que restou, ou apaga o cookie, e o seletor passa a mostrar a outra, ou "Sem organização". |
| Outra conta remove o membro da ativa, ou exclui a ativa | ninguém | O cookie fica, sem valer: a próxima página decide de novo, como em [Estados](#estados). |

As funções que gravam, todas de `active-organization.ts`:

| Função | O que faz |
|---|---|
| `writeActiveOrganization(id)` | Grava o cookie, sem chamar a API: para quem já sabe que a conta é membro. |
| `deleteActiveOrganization()` | Apaga o cookie. |
| `syncActiveOrganization(preferredId?)` | Põe o cookie em dia depois de uma mudança nas organizações da conta. Fica com `preferredId`, a recém-criada ou a do convite; senão com a do cookie, enquanto a conta for membro dela; senão com a única da conta; e apaga o cookie com várias ou com nenhuma. Devolve o estado de depois. |
| `resetActiveOrganization()` | O mesmo, sem preferida e sem olhar o cookie: é a escolha de depois do login. |

- **As quatro só funcionam onde o Next deixa gravar cookie:** numa Server Action ou num Route Handler.
- **`syncActiveOrganization()` e `resetActiveOrganization()` pedem as organizações à API de novo**, e não usam a resposta guardada da requisição: a lista acabou de mudar. Quando a API não responde, o cookie fica como estava.
- **A regra do que manter é uma função pura**, `organizationToKeep(organizations, preferredId, currentId)`, de `active-organization-choice.ts`.
- **O cadastro não mexe no cookie.** A conta nova tem no máximo uma organização, e a leitura já a dá como ativa.

## Modal

O `ChooseOrganizationGate`, de `choose-organization-gate.tsx`, fica no layout do shell, `(app)/layout.tsx`, depois do shell, no próprio `<Suspense>`. Em qualquer página do shell, quando o estado é `choose`, ele abre o `ChooseOrganizationDialog`, de `choose-organization-dialog.tsx`, sobre o [`Dialog`](componentes.md#shadcnui) do shadcn/ui.

| Parte | O que tem |
|---|---|
| Título | "Escolha a organização" |
| Descrição | "Você é membro de mais de uma organização. Escolha com qual quer trabalhar agora." |
| Opções | Um botão por organização, com o nome, na ordem da lista. Os botões são de um formulário só, da `chooseOrganizationAction`; cada um envia o seu id em `organizationId`. |

- **O modal só fecha com uma escolha.** Ele está sempre aberto (`open`), não tem botão de fechar (`showCloseButton={false}`), e nem a tecla Esc nem o clique fora o fecham (`disablePointerDismissal`).
- **Depois da escolha,** a ação grava o cookie e renderiza a página de novo (`refresh()`): o modal some, e o seletor passa a mostrar o nome.
- **A página atrás dele não mostra dados de organização nenhuma.** As páginas de tarefas mostram só o título; veja [Sem organização ativa](tarefas.md#sem-organização-ativa).
- **Ele aparece logo depois do login**, na página de destino, e em qualquer página seguinte do shell em que a ativa deixe de valer. As páginas fora do shell, como `/accept-invitation`, não o abrem.
- **Enquanto ele está aberto,** o shell atrás sai da árvore de acessibilidade.

## Seletor de organização

O `ActiveOrganizationName`, de `active-organization-name.tsx`, fica no topo do menu lateral, no próprio `<Suspense>`, e mostra o `OrganizationSwitcher`, de `organization-switcher.tsx`:

| Estado | O seletor |
|---|---|
| `active` | O botão com o logo, ou as duas primeiras letras do nome, no avatar, o [`OrganizationAvatar`](componentes.md#pessoas-e-organizações), e o nome, cortado quando é longo, e o nome acessível "Organização ativa: `<nome>`". O menu tem o rótulo "Organizações", as organizações da conta, a ativa marcada (`menuitemradio`), e os itens **Criar organização** e **Gerenciar organizações**. |
| `none` | O botão com "—" no avatar e "Sem organização", e o nome acessível "Organização ativa: Sem organização". O menu tem só **Criar organização** e **Gerenciar organizações**. |
| `choose`, `unavailable` ou `signed-out` | Nada. |

O menu é o [`DropdownMenu`](componentes.md#shadcnui) do shadcn/ui. **Criar organização** leva a `/organizations/new`, e **Gerenciar organizações**, a `/organizations`, a lista de todas; o link **Organização** da [navegação principal](shell.md#navegação-principal) leva à aba Geral da [área](organizacoes.md#área-da-organização) da ativa.

- **Escolher a que já é a ativa** só fecha o menu.
- **Escolher outra** dispara a `chooseOrganizationAction`, com o [destino da troca](#destinos-da-troca) no campo `redirectTo`. Enquanto a troca não termina, o botão fica desabilitado.
- **A conta com uma organização só** também tem o menu, com ela marcada.
- **O menu abre dentro do menu lateral**, e não no `<body>`: o `OrganizationSwitcher` passa um contêiner dele à prop `container` do `DropdownMenuContent`. Veja [o que o template mudou](componentes.md#o-que-o-template-mudou) no componente.
- **No celular,** a barra do celular mostra também o nome da organização ativa, e o seletor fica no painel do menu; veja [Shell](shell.md#celular).

### Destinos da troca

`switchDestination(pathname, search)`, de `src/lib/session/switch-destination.ts`, diz para onde a troca leva, no seletor e na [paleta de comandos](shell.md#trocar-de-organização), pela página em que o navegador está na hora da escolha:

| Página | Destino |
|---|---|
| `/tasks` | `/tasks`, as 20 primeiras tarefas, com a aba (`status`) e a ordenação (`sort`) quando a URL tem um só valor de cada. A busca (`q`), que procurava tarefas da organização de antes, e o aviso da lista ficam de fora. A posição na lista não está na URL: as tarefas trazidas por **Carregar mais** eram da organização de antes, e somem com a leitura nova. |
| `/tasks/<id>` e `/tasks/new` | `/tasks`: a tarefa é da organização de antes. |
| Qualquer outra | Nenhum: a página só renderiza de novo (`refresh()`), com o nome novo no seletor. |

### `chooseOrganizationAction`

A ação do modal e do menu, de `actions.ts`. Lê do formulário `organizationId` e, opcional, `redirectTo`.

| Situação | Resultado |
|---|---|
| A conta é membro da organização, entre as [20 primeiras](#as-20-primeiras-organizações) | Grava o cookie. Depois vai para o `redirectTo`, ou renderiza a página de novo sem ele. |
| A conta não é membro, ou a API não respondeu | Não grava nada. O redirect ou o `refresh()` acontece do mesmo jeito, e a página mostra o estado de agora. |
| Sem sessão, ou 401 | `endRefusedSession()`: apaga o cookie da sessão e vai para o login, que volta ao `redirectTo` ou, sem ele, a `/account`. |

O `redirectTo` só vale quando é um caminho do próprio web, que o [`safeNext()`](sessao.md#parâmetro-next) devolve sem mudar. Outro valor é ignorado.

## Testes

| O quê | Onde |
|---|---|
| A decisão e o que manter no cookie: `activeOrganizationOf()` e `organizationToKeep()` | `src/lib/session/active-organization-choice.spec.ts` |
| Os destinos da troca | `src/lib/session/switch-destination.spec.ts` |
| As ações de criar, de sair e de excluir chamando `syncActiveOrganization()` | `src/features/organizations/create/actions.spec.ts`, `src/features/organizations/leave/actions.spec.ts` e `src/features/organizations/delete/actions.spec.ts` |
| A escolha da organização ativa: `chooseOrganizationAction()`, com o cookie gravado e cada recusa | `src/features/active-organization/actions.spec.ts` |
| O aceite de um convite, que torna a organização dele a ativa | `src/features/invitations/actions.spec.ts` |
| O login com uma e com várias organizações, o modal que não fecha, o link **Tarefas** da navegação principal, o logout e a API fora do ar | `test/e2e/active-organization.e2e-spec.ts` |
| O novo login, criar uma organização e ser removido da ativa | `test/e2e/active-organization-changes.e2e-spec.ts` |
| Excluir a organização ativa: a outra que vira a ativa | `test/e2e/organization-delete.e2e-spec.ts` |
| O seletor: a troca, a aba da lista mantida, a escolha da ativa e o teclado | `test/e2e/active-organization-switch.e2e-spec.ts` |
| O seletor: a lista, a ativa marcada, os atalhos e a conta sem organização | `test/e2e/organization-switcher.e2e-spec.ts` |
| As letras do avatar | `src/components/identity/organization-avatar.spec.tsx` |

As funções que leem ou gravam o cookie só rodam dentro do Next: os e2e as cobrem no navegador, e os `actions.spec.ts`, com o `next/headers` trocado por um mock. Veja [Testes](testes.md#unidade).
