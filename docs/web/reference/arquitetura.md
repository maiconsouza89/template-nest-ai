# Arquitetura do web

Referência de como o código do web é organizado: as pastas de `apps/web/src/`, o sentido dos imports, o que o lint verifica, o que só roda no servidor e as regras de Cache Components. A sessão e o proxy têm referência própria, em [Sessão](sessao.md), o shell, em [Shell](shell.md), o tema, em [Tema](tema.md), os componentes, em [Componentes](componentes.md), as páginas da autenticação, em [Páginas de conta](paginas-de-conta.md), as de organizações, em [Organizações](organizacoes.md), as de tarefas, em [Tarefas](tarefas.md), e a organização ativa, em [Organização ativa](organizacao-ativa.md). O porquê de o web chamar a API só do servidor está no [ADR 0018](../../adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md).

## Pastas

| Pasta | O que fica | Importa de |
|---|---|---|
| `src/app/` | As rotas, só com os arquivos especiais do Next: `layout.tsx`, `page.tsx`, `route.ts`, `error.tsx`, `not-found.tsx` e `globals.css`. Uma página compõe o que as features exportam. As páginas com sessão ficam no route group `(app)/`, cujo `layout.tsx` é o [shell](shell.md); as [páginas de conta](paginas-de-conta.md), no `(auth)/`, e os [primeiros passos](primeiros-passos.md), no `(onboarding)/`, sem `layout.tsx`: cada página se envolve no `AuthFrame`. Os grupos não entram na URL. O layout raiz só tem o documento e o [script do tema](tema.md). Um Route Handler (`route.ts`) só lê a requisição e responde: a lógica dele fica em `features` ou em `lib`, como a de `session/end/route.ts`, que é o `dropRefusedSession()` de `lib/session`. | `features`, `components`, `lib` (menos `lib/api`) |
| `src/features/<feature>/` | Uma parte do negócio: as funções que chamam a API, as Server Actions, os componentes e os testes dela. Hoje há onze: `health`, `auth` (login, cadastro, verificação de email, redefinição de senha e o menu da conta, cada um num [fluxo](#fluxos-de-uma-feature), e o `AuthPage` e os links `AuthSwitch` e `ForgotPasswordLink`, que as páginas de conta dividem), `account` (a [área da conta](paginas-de-conta.md#área-da-conta), `/account` e as abas dela, em fluxos), `invitations` (o preview e o aceite do convite, e o alerta de `/account` depois do aceite), `organizations` (a lista, a criação e a área de uma [organização](organizacoes.md), com as abas dela, também em fluxos), `active-organization` (o seletor de organização, no menu lateral, e o modal de escolha da [organização ativa](organizacao-ativa.md)), `tasks` (a lista, a criação, a página de uma [tarefa](tarefas.md) e a busca da paleta, em fluxos), `command-palette` (a [paleta de comandos](shell.md#paleta-de-comandos) e os atalhos do teclado), `onboarding` (os [primeiros passos](primeiros-passos.md) e o cartão do menu lateral), `shell` (a navegação principal, o estado do menu lateral, o nome da organização na barra do celular, o logo, o `AuthFrame` e o layout das páginas fora do app; veja [Shell](shell.md)) e `home` (o Início). | `components`, `lib` |
| `src/components/` | Interface que não conhece o domínio. Em `ui/` ficam os [componentes do shadcn/ui](componentes.md), em `form/`, as peças de um [formulário](componentes.md#erros-de-formulário): `form-field.tsx`, `form-textarea.tsx`, `field-select.tsx`, `field-frame.tsx`, `form-alert.tsx`, `next-input.tsx`, `dialog-error.tsx` e `password-input.tsx`, o campo de [mostrar a senha](componentes.md#mostrar-a-senha), em `image-upload/`, o [envio de uma imagem com recorte](componentes.md#envio-de-imagem), em `identity/`, [como uma pessoa e uma organização aparecem](componentes.md#pessoas-e-organizações): `person.tsx`, com as peças dela, e `organization-avatar.tsx`, em `navigation/`, o [`LinkTabs`](componentes.md#abas-que-são-links), as abas que são links, e os [`StatusChips`](componentes.md#chips-de-status), em `layout/`, a [barra e o corpo da página](componentes.md#barra-e-corpo-da-página), o botão de recolher o menu lateral e a leitura do cookie dele, o [cabeçalho de área](componentes.md#cabeçalho-de-área), os [cards de configuração](componentes.md#cards-de-configuração) e a [Zona de perigo](componentes.md#zona-de-perigo), em `feedback/`, o [toast](componentes.md#toast) dos avisos, e em `theme/`, o submenu **Tema** do [tema](tema.md). | `lib` (menos `lib/api`), `hooks` |
| `src/hooks/` | Hooks do React que não conhecem o domínio: o `use-mobile.ts`, que a CLI do shadcn/ui instalou com o `Sidebar` e diz se a janela é de celular, e o `use-hydrated.ts`, que diz se o React já hidratou a página. | nada do app |
| `src/lib/` | Infraestrutura: o ambiente (`env.ts`), o cliente da API e as mensagens dos erros dela (`api/`), a [sessão](sessao.md) (`session/`), o [tema](tema.md) (`theme/`) e o que não conhece o domínio: a query string de uma página (`search-params.ts`), o estado de um formulário (`form/`: `form-state.ts`, `use-field-checks.ts` e `form-data.ts`), os [caminhos com aviso, com token ou de mais de uma feature](#caminhos-com-aviso-ou-com-token) (`navigation.ts`), o script inline que roda antes da hidratação (`inline-script.tsx`) e o papel numa organização, com o `canInvite()` (`organization-roles.ts`). | nada acima |
| `src/instrumentation.ts` | Valida o ambiente quando o servidor sobe. | `lib/env` |
| `src/proxy.ts` | Roda antes de toda rota: a checagem otimista da sessão. Veja [Sessão](sessao.md#proxy). | `lib/session` |
| `test/` | A API falsa, o substituto do `server-only`, o `problem()` dos testes das mensagens e os e2e. | qualquer pasta |

`src/lib/session/` é a única pasta de `lib/` que chama a API, além de `lib/api/`: a sessão é usada por várias features, que não podem importar umas às outras. Pelo mesmo motivo a leitura e a escrita da [organização ativa](organizacao-ativa.md) ficam nela, com o destino de uma troca (`switch-destination.ts`) e o cookie do cartão de primeiros passos fechado: `auth`, `organizations`, `invitations`, `tasks`, `active-organization`, `command-palette`, `onboarding` e `shell` as usam.

- Os imports vão num sentido só: `app` → `features` → `components` e `lib`.
- Uma feature não importa outra. O que duas features dividem vai para `components/` ou `lib/`, ou a página compõe as duas. Quando o que uma mostra depende de um dado da outra, a página passa uma função como `children`: em `/register/invitation`, o `PreviewedInvitation`, de `invitations`, pede o preview e chama `children` com ele, que desenha o `InvitationRegisterForm`, de `auth`. A página compõe do mesmo jeito os fluxos de uma feature, que também não se importam: em `/organizations/[organizationId]`, o `OrganizationTab`, da raiz da feature, chama `children` com a organização, e a página entrega ao `OrganizationGeneral`, do fluxo `detail`, o formulário de `rename`, em `nameForm`; em `/organizations/[organizationId]/members`, o `OrganizationTab` recebe em `actions` o botão **Convidar**, de `invite`, que vai para a barra da página. O layout de `(app)/` faz o mesmo com a paleta: entrega ao `ActiveCommandPalette`, de `command-palette`, a busca de tarefas, de `tasks`, e a troca de organização, de `active-organization`, como Server Actions em props.
- O que duas features mostram do mesmo jeito é uma peça de `components/`: a pessoa (avatar e email) e o avatar da organização ficam em `src/components/identity/`, porque `tasks`, `organizations` e `active-organization` os mostram e não se importam.
- Não há arquivo barril (`index.ts`): quem usa importa o arquivo direto, com o alias `@/`, que aponta para `src/`.
- O que não conhece o domínio vai para `src/components/` ou `src/lib/` desde o primeiro uso, e não quando a segunda feature precisar: a próxima feature usa sem importar de outra. O que conhece o domínio, como as mensagens do campo de email da conta (`features/auth/account-fields.ts`), fica na feature. O porquê está no [ADR 0022](../../adr/0022-organizar-o-web-por-feature-de-dominio-com-fluxos-isolados.md).

## A divisão dentro de uma feature

Toda chamada à API de uma feature fica num **arquivo de dados**, com o sufixo `.api.ts`. Quem o usa é uma Server Action ou um Server Component, que cria o cliente:

| Arquivo | Papel | Teste |
|---|---|---|
| `*.api.ts` | Recebe o `ApiClient`, chama uma rota e devolve um resultado simples. Não conhece o React, o Next, a sessão nem o `FormData`, e declara o próprio timeout. | Vitest, contra a [API falsa](testes.md#api-falsa), em cada resposta que quem o usa distingue. |
| `actions.ts` | Server Action fina: lê o `FormData`, valida, cria o cliente com `getRequestApi()` ou `getAuthenticatedApi()`, chama o arquivo de dados, monta o estado do formulário e redireciona. | e2e, no caminho feliz e num erro por formulário; o resto num `actions.spec.ts`, no Vitest, com a sessão e o `redirect` trocados por mocks, contra a API falsa. Veja [Testes](testes.md#server-actions). |
| Server Component | Cria o cliente, chama o arquivo de dados e entrega o resultado a uma view. | e2e |

O resultado de um arquivo de dados é, quase sempre, um `ApiAnswer`, de `src/lib/api/answer.ts`: o status e o corpo de um sucesso, o status e o problema de uma recusa, ou nenhum status, quando a API não respondeu. O `answerOf()` monta esse resultado da chamada do openapi-fetch, sem lançar; veja [Cliente da API](cliente-da-api.md#apianswer). Uma leitura de que só um aviso depende devolve o valor ou `undefined`, como `findOrganizationName()`. Um arquivo de dados cuja página distingue poucos casos devolve um estado próprio, montado do `ApiAnswer`: `previewInvitation()`, de `invitations`, devolve `pending`, `invalid`, `limited` ou `unavailable`, este quando a API não responde ou responde outro erro, e a página mostra cada um. Nenhum arquivo de dados lança por uma resposta da API.

A feature `health` mostra a divisão com uma view à parte:

| Arquivo | Papel |
|---|---|
| `get-health.api.ts` | O arquivo de dados: lê o `/health` e o `/ready` e devolve `{ api, database }`. |
| `health-status.tsx` | Server Component assíncrono: chama `connection()`, cria o cliente, chama `getHealth()` e entrega o resultado à view. Só o e2e o cobre. |
| `health-status-view.tsx` | Componente síncrono que só recebe o resultado. É testado no Vitest com o Testing Library. |

O porquê está no [ADR 0022](../../adr/0022-organizar-o-web-por-feature-de-dominio-com-fluxos-isolados.md).

## Fluxos de uma feature

Uma feature com dois ou mais fluxos com Server Actions próprias tem uma subpasta para cada fluxo. Hoje `auth`, `account`, `organizations`, `tasks` e `onboarding` têm. Os de `auth`:

| Pasta | O fluxo |
|---|---|
| `features/auth/login/` | O login, o aviso da página e o email que vem do convite. Ação: `login`. |
| `features/auth/register/` | O cadastro e o cadastro a convite. Ações: `register` e `registerFromInvitation`. |
| `features/auth/email-verification/` | A confirmação do email e o reenvio do link. Ações: `verifyEmail` e `resendEmailVerification`. |
| `features/auth/password-reset/` | O pedido do link e a troca da senha. Ações: `requestPasswordReset` e `resetPassword`. |
| `features/auth/user-menu/` | O [menu da conta](shell.md#menu-da-conta), no rodapé do menu lateral. Ação: `logout`. |
| `features/account/profile/` | A [aba Perfil](paginas-de-conta.md#aba-perfil): o formulário do nome e a data de criação. Ação: `saveProfileAction`. |
| `features/account/password/` | A [troca de senha](paginas-de-conta.md#trocar-a-senha), na aba Segurança. Ação: `changePasswordAction`. |
| `features/account/sessions/` | As [sessões ativas](paginas-de-conta.md#sessões-ativas), na aba Segurança, e os dois diálogos de encerrar. Ações: `endSessionAction` e `endOtherSessionsAction`. |
| `features/account/deletion/` | A [aba Zona de perigo](paginas-de-conta.md#aba-zona-de-perigo): a prévia, a linha e o diálogo de excluir a conta. Ação: `deleteAccountAction`. |
| `features/onboarding/steps/` | A página dos [primeiros passos](primeiros-passos.md) e as três etapas. Ações: `organizationStepAction`, `invitationsStepAction` e `taskStepAction`. A raiz de `onboarding` tem o cartão do menu lateral, a leitura do progresso e a ação `closeGettingStartedAction`. |

Os de `organizations` (`list/`, `create/`, `detail/`, `rename/`, `members/`, `invite/`, `leave/`, `transfer/` e `delete/`) e os arquivos da raiz dela estão em [Organizações](organizacoes.md). Os de `tasks` (`list/`, `create/`, `detail/`, `edit/`, `delete/` e `search/`), a pasta `form/` e os arquivos da raiz dela, em [Tarefas](tarefas.md).

- Cada fluxo tem as Server Actions dele num `actions.ts` próprio, e os arquivos de dados, os componentes, o estado do formulário e as mensagens dos erros da API ao lado.
- Um fluxo não importa outro. O que dois fluxos dividem fica num arquivo na raiz da feature, sem pasta `shared/`, e esse arquivo não importa de um fluxo. Em `auth`, a raiz tem:
  - `account-fields.ts`: as mensagens do campo de email, que os formulários importam no navegador;
  - `account-schemas.ts`: o `emailSchema`, do Zod, que só as Server Actions importam. Fica fora de `account-fields.ts` para o Zod não entrar no bundle do navegador;
  - `link-request-problems.ts`: as mensagens de quando se pede um link de novo, e `isRefusedLinkToken()`, que reconhece o token recusado de um link;
  - `auth-page.tsx` e `auth-links.tsx`: o `AuthPage`, o título, a descrição e o conteúdo de uma página de conta, sem cartão, o `AUTH_ACTION_CLASS`, do botão principal, o `AuthSwitch`, o link do alto da coluna para a outra página de conta, e o `ForgotPasswordLink`. Veja [Páginas de conta](paginas-de-conta.md#o-molde-de-duas-metades).

  Em `account`, a raiz tem o que as três abas dividem: `account-header.tsx` e `account-tabs.tsx`, o cabeçalho e as abas; `account-tab.tsx`, a página de uma aba, que monta a barra, o corpo e o resto; `account-notice.tsx`, o aviso da aba; `account-no-script.tsx`; `account-dialog-error.tsx`, o erro dentro de um diálogo; `end-refused-session.tsx`; e `redirect-to-account.ts`.

  O que duas features dividem não fica em nenhuma delas: a regra do Nome da conta, que o cadastro (`auth`) e o Perfil (`account`) usam, a da senha nova, do cadastro, da redefinição e da troca de senha, e o hook `useFieldValue()`, dos formulários do nome da organização e do Perfil, ficam em `src/lib/form/` (`account-name.ts`, `new-password.ts` e `use-field-value.ts`).

  Em `organizations`, o campo Nome saiu de `rename/` para `organization-name.ts`, na raiz, quando o fluxo `create/` passou a usá-lo: a regra `flow-not-to-flow` reprova um fluxo importando do outro.

  A raiz de `organizations` tem também o que toda aba da área divide: a leitura da organização (`read-organization.ts`), o cabeçalho, as abas, o `OrganizationTab`, que cada página de aba compõe e que monta a barra e o corpo da página, e o aviso da página. O `OrganizationDialogError`, o alerta com a recusa da API dentro de um diálogo, fica em `organization-dialog-error.tsx`, na raiz, porque `members/` e `invite/` o usam.

  Em `tasks`, a raiz tem também as peças que a lista e a página da tarefa mostram do mesmo jeito (`task-status-badge.tsx` e `task-due.tsx`) e o `task-page.ts`, com o caminho e a query do modo de edição, que `detail/` e `edit/` leem.

- Os campos que os formulários de uma feature dividem podem ficar numa pasta `form/`, que faz parte da raiz: um fluxo a importa, e ela não importa nenhum fluxo. É a única subpasta que não é um fluxo, e a regra `flow-not-to-flow` a libera pelo nome. Um arquivo solto da raiz não a importa: para a regra `feature-root-not-to-flow`, ela é uma subpasta como as outras. Hoje só `tasks` tem uma, com os campos Status, Responsável e Prazo e a leitura dos membros, que `create/` e `edit/` usam; veja [Tarefas](tarefas.md). Use-a quando os campos divididos são vários arquivos, com componentes e um arquivo de dados; um arquivo só continua solto na raiz, como o `organization-name.ts`.

  O `POST /auth/login`, do login e do login logo depois do cadastro, fica em `src/lib/session/sign-in.ts`: ele grava o cookie da sessão, o que um arquivo de dados não faz.
- Os arquivos têm o nome completo, como `login/login-form.tsx`. Só o `actions.ts` fica curto.
- Uma feature com um fluxo só, como `invitations`, ou com uma Server Action só, como `active-organization`, fica plana.

O porquê está no [ADR 0022](../../adr/0022-organizar-o-web-por-feature-de-dominio-com-fluxos-isolados.md).

## Caminhos com aviso ou com token

Todo caminho que uma feature monta com um aviso (`?notice=`) ou com um token, e todo caminho que mais de uma feature monta, fica em `src/lib/navigation.ts`, agrupado pela página de destino. Os caminhos dos primeiros passos são deste segundo tipo: a confirmação do email (`auth`), o cartão e as etapas (`onboarding`) os montam, e uma feature não importa outra. Assim se vê, num arquivo só, o que cada página precisa saber mostrar: os avisos de `/account` vêm de `auth`, de `invitations` e da própria `account`. Um link simples, como `'/login'`, continua escrito onde é usado. O caminho do login com `next`, `loginPath()`, fica com a sessão, em `src/lib/session/safe-next.ts`.

| Destino | O que `navigation.ts` exporta |
|---|---|
| `/accept-invitation` | `invitationPath(token)` |
| `/account` e as abas dela | `accountTabPath(tab, params?)`, o caminho de uma aba, e o tipo `AccountTabName`; `EMAIL_VERIFIED_ACCOUNT_PATH`, `invitationAcceptedPath(organizationId)` e `PROFILE_SAVED_PATH`, para a aba Perfil; `PASSWORD_CHANGED_PATH`, `SESSION_ENDED_PATH` e `OTHER_SESSIONS_ENDED_PATH`, para a aba Segurança; com os nomes dos avisos |
| `/getting-started` | `gettingStartedPath(step?)`, o caminho de uma etapa, ou da primeira que falta sem `step`; `GETTING_STARTED_STEPS`, as etapas na ordem da trilha, e o tipo `GettingStartedStep` |
| `/login` | `REGISTERED_LOGIN_PATH`, `PASSWORD_RESET_LOGIN_PATH` e `ACCOUNT_DELETED_LOGIN_PATH`, com os nomes dos avisos |
| `/organizations` | `leftOrganizationPath(name)` e `organizationDeletedPath(name)`, com os nomes dos avisos |
| `/organizations/[organizationId]` e as abas dela | `organizationTabPath(organizationId, tab, params?)`, o caminho de uma aba, e o tipo `OrganizationTabName`; `organizationCreatedPath(organizationId, name)` e `organizationSavedPath()`, para a aba Geral; `memberRemovedPath()` e `roleChangedPath()`, para a aba Membros; `invitationSentPath(organizationId, tab, email)`, para a aba de onde o convite saiu; `invitationResentPath()` e `invitationCancelledPath()`, para a aba Convites; `ownershipTransferredPath()`, para a Zona de perigo; e `actionRefusedPath(organizationId, tab, problemCode, email?)`, que troca a aba pela Geral num `forbidden`; todos com os nomes dos avisos |
| `/register` | `invitationRegisterPath(token)` |
| `/tasks` | `taskDeletedPath(title)` e `TASK_GONE_PATH`, com os nomes dos avisos |
| `/tasks/[taskId]` | `taskCreatedPath(taskId, title)`, `taskSavedPath(taskId)` e `taskActionRefusedPath(taskId, problemCode)`, com os nomes dos avisos |

Um aviso novo entra no grupo da página de destino, com o nome (`*_NOTICE`) e o caminho. Em `/account`, o componente do aviso de outra feature o confere com `hasNotice()`, e o da própria área da conta entra no `noticeOf()` de `features/account/account-notice.tsx`; em `/login`, ele entra no `NOTICES` de `features/auth/login/login-notice.tsx`; na área de uma organização, no `noticeOf()` de `features/organizations/organization-notice.tsx`; na lista de organizações, no `organizationListNoticeOf()` de `features/organizations/list/organization-list-notice.ts`; na página de uma tarefa, no `NOTICES` de `features/tasks/detail/task-notice.tsx`; na lista de tarefas, no `taskListNoticeOf()` de `features/tasks/list/task-list-notice.ts`. Veja [Avisos entre páginas](paginas-de-conta.md#avisos-entre-páginas), [Avisos da página](organizacoes.md#avisos-da-página) e [Avisos](tarefas.md#avisos), das tarefas. O link simples para uma tarefa é o `taskPath()`, da feature, e o da edição dela, o `taskEditPath()`: `?edit=1` é um modo da página, e não um aviso.

## Regras do dependency-cruiser

As regras estão em `apps/web/.dependency-cruiser.cjs` e rodam em `pnpm lint`, pela task `lint:arch`. Todas são erro, e não há lista de violações conhecidas: corrija o código, não a regra.

| Regra | O que reprova |
|---|---|
| `not-to-app` | Um import de `src/app/` vindo de fora dela. |
| `feature-not-to-feature` | Uma feature importando outra. |
| `flow-not-to-flow` | Um fluxo, uma subpasta de `src/features/<feature>/`, importando outra subpasta da mesma feature. A exceção é `src/features/<feature>/form/`, os campos que os formulários da feature dividem: qualquer fluxo a importa. A própria `form/` não importa um fluxo. |
| `feature-root-not-to-flow` | Um arquivo na raiz de uma feature importando de um fluxo dela. |
| `components-not-to-features-or-app` | `src/components/` importando de `features/` ou de `app/`. |
| `lib-not-to-upper-layers` | `src/lib/` importando de `features/`, `components/` ou `app/`. |
| `api-client-only-in-features` | `src/lib/api/` importado de fora de `src/features/` e de `src/lib/session/`: uma página ou um componente compartilhado chamando a API direto. |
| `data-file-no-framework` | Um arquivo de dados (`*.api.ts`) importando o React, o Next, `src/lib/session/` ou `getRequestApi()`. |
| `data-file-gets-the-client` | Um arquivo de dados importando de `src/lib/api/client.ts` algo além do tipo: ele recebe o cliente, não o cria. |
| `no-circular` | Dependência circular. |
| `no-orphans` | Arquivo que ninguém importa. Exceções: os arquivos de `src/app/`, o `instrumentation.ts` e o `proxy.ts`, que o Next carrega, os `*.d.ts` e o código de teste. |
| `not-to-dev-dep` | Código do app importando uma dependência de desenvolvimento, salvo só o tipo. |
| `not-to-test-code` | Código do app importando um spec ou um arquivo de `test/`. |
| `no-non-package-json` | Pacote que não está no `apps/web/package.json`. |

O código de teste (`*.spec.ts`, `*.spec.tsx` e `test/`) fica fora das regras de direção: um spec importa o que precisa testar.

Para rodar só as regras: `pnpm --filter web lint:arch`.

## Código só de servidor

`src/lib/env.ts`, `src/lib/api/client.ts`, `src/lib/api/request-api.ts` e os arquivos de `src/lib/session/` que leem o cookie começam com `import 'server-only'`. Um arquivo `'use client'` que os importe, direto ou por outro módulo, quebra o `next build`:

```text
You're importing a module that depends on "server-only" into a React Client Component module.
```

É o que o dependency-cruiser não vê: ele confere pastas, e não se o arquivo roda no navegador. O resultado é que a `API_URL`, o token da sessão e as respostas cruas da API nunca chegam ao bundle do navegador. Um dado que o navegador precisa chega como prop, de um Server Component, já reduzido ao que a tela mostra.

## Cache Components

O `next.config.ts` liga `cacheComponents`. Com ele, o `next build` pré-renderiza tudo o que não depende da requisição e deixa o resto para ser lido a cada requisição, dentro de um `<Suspense>`. Na saída do build, `○` marca a rota toda estática e `◐` a rota com parte dinâmica.

| Regra | Por quê |
|---|---|
| O componente que lê o ambiente ou a API chama `await connection()`, de `next/server`, antes de qualquer leitura. | Sem ele, o build executa o componente. A leitura falha sem `API_URL`, o `try/catch` da feature engole o erro, e a página sai estática com "API indisponível" gravado no HTML. |
| O `connection()` fica no componente, e não na função que chama a API. | A função continua testável no Vitest, fora do Next. |
| O componente dinâmico fica dentro de `<Suspense>`, com um fallback. | Fora dele, o `next build` falha. O fallback é o que vai no HTML pré-renderizado. A exceção é uma [rota bloqueante](#rota-bloqueante). |
| Nada no topo de um módulo lê o ambiente: `loadEnv()`, `createApiClient()` e `getRequestApi()` só são chamados dentro de função. | O `next build` carrega os módulos das páginas sem `API_URL`, e uma leitura no topo quebra o build. |
| Nada que dependa de cookie ou da API entra em `'use cache'`. | O resultado seria guardado e servido a outra requisição. |
| O cliente da API não usa `client.use()`. | O middleware do openapi-fetch chama `Math.random()`, que quebra a pré-renderização; veja [Cliente da API](cliente-da-api.md#sem-clientuse). |

Um `AbortSignal.timeout()` antes do `fetch` não quebra a pré-renderização. `Date.now()` e `Math.random()` fora de um componente dinâmico quebram.

### Rota bloqueante

O que chega por streaming, dentro de `<Suspense>`, não aparece sem JavaScript: o HTML traz o fallback, e um script troca o conteúdo depois. Uma rota que precisa mostrar dados da API sem JavaScript é uma rota bloqueante: lê os dados fora de `<Suspense>`, e o servidor só responde depois de lê-los.

Há três hoje. A [área de uma organização](organizacoes.md#área-da-organização), `/organizations/[organizationId]` e as abas dela: o cabeçalho, as abas, o formulário do nome e as listas vêm no HTML. A [área da conta](paginas-de-conta.md#área-da-conta), `/account` e as abas dela: o cabeçalho, as abas, os formulários do nome e da senha, as sessões e a Zona de perigo. E os [primeiros passos](primeiros-passos.md), `/getting-started`: a trilha e o formulário de cada etapa, o primeiro com o nome da organização.

| O que a rota faz | Detalhe |
|---|---|
| Exporta `instant = false` | De cada `page.tsx`. As três rotas não têm `layout.tsx` próprio: cada página monta a moldura, pelo `OrganizationTab`, pelo `AccountTab` ou pelo `GettingStarted`. É como o Next aceita o dado dinâmico fora de `<Suspense>`. |
| Lê os dados fora de `<Suspense>` | Na área da organização, a organização e a primeira página de cada lista; as páginas seguintes de uma lista vêm por uma Server Action. Na área da conta, a conta, as sessões e a prévia da exclusão. Nos primeiros passos, a organização ativa e, sem etapa na URL, o progresso. |
| Continua chamando `await connection()` | A regra do componente que lê a API não muda. |

O que ela custa:

- **Sem fallback.** Abrir a rota, ou navegar entre as páginas dela, espera a API, sem `Skeleton`.
- **O `notFound()` responde HTTP 200**, e não 404: a conferência roda depois de a resposta começar. A página não encontrada leva a meta `robots` em `noindex`, e sem JavaScript sai em branco, porque o Next a mostra pelo navegador.
- **Um `redirect()` depois de a resposta começar precisa de um `<Suspense>` em volta.** Fora dele, um navegador sem JavaScript recebe a página de erro do Next no lugar do destino. Na área da conta, a ida ao login de uma aba sem sessão (`AccountTab`) e a ida a `/session/end` de um pedaço que recebeu 401 (`EndRefusedSession`) saem de um componente dentro de `<Suspense>`, sem fallback: ali o Next manda um redirecionamento que também funciona sem JavaScript. Nos primeiros passos, toda ida a outra página sai assim, pelo `GoTo`. Na área da organização, a ida ao login sai fora de `<Suspense>`.
- **Uma Server Action que muda o que o shell mostra**, como o nome ou a foto no menu da conta, chama `refresh()` antes do `redirect()`: o redirect sozinho não renderiza o layout de novo.

É uma exceção, e não um segundo padrão: uma página nova fica com o `<Suspense>`, e só vira bloqueante quando precisa aparecer sem JavaScript com dados da API. O porquê está no [ADR 0027](../../adr/0027-servir-como-rota-bloqueante-as-paginas-que-mostram-dados-da-api-sem-javascript.md), que substitui o 0024.

## Antipatterns

| Antipattern | No lugar |
|---|---|
| Chamar a API de uma página, de `src/components/` ou de um Client Component | Uma função em `src/features/<feature>/`, chamada por um Server Component. |
| Ler no servidor uma preferência do navegador, como o tema ou o menu lateral recolhido | Um script inline que aplica a preferência antes da primeira pintura, e o HTML pré-renderizado no padrão. Veja [Por que o tema e o menu lateral não são lidos no servidor](../explanation/por-que-o-tema-e-o-menu-lateral-nao-sao-lidos-no-servidor.md). |
| Variável `NEXT_PUBLIC_*` | Variável de servidor em `env.ts`, entregue ao navegador como prop. Veja [Adicionar uma variável de ambiente](../how-to/adicionar-variavel-de-ambiente.md). |
| `process.env` fora de `src/lib/env.ts` | `loadEnv()`. A exceção é o `NEXT_RUNTIME`, que o Next define, em `instrumentation.ts`. |
| Deixar a exceção da API subir até o `error.tsx` | `try/catch` na feature, devolvendo um estado que a página mostra. |
| Lógica, dados ou componentes próprios em `src/app/` | Numa feature; a página só compõe. |
| `fetch` direto para a API | O cliente tipado, `getRequestApi()`. |
| Proteger uma página só com o proxy | `getCurrentUser()` na página e em cada Server Action fechada. Veja [Proteger uma página](../how-to/proteger-uma-pagina.md). |
| Um formulário dentro de `<Suspense>` | O formulário no HTML pré-renderizado, para funcionar sem JavaScript; só o pedaço que lê a URL fica no `<Suspense>`. Veja [Componentes](componentes.md#erros-de-formulário). As exceções são [`/verify-email`](paginas-de-conta.md#verificar-o-email), [`/reset-password`](paginas-de-conta.md#redefinir-a-senha), [`/accept-invitation`](paginas-de-conta.md#aceitar-convite) e [`/register?invitation=`](paginas-de-conta.md#cadastro-a-convite), cujos formulários dependem do token da URL, e as três páginas de [tarefas](tarefas.md#sem-javascript): a busca da lista depende da aba e da ordenação da URL, o formulário de `/tasks/new`, dos membros da organização, e o de edição e a exclusão, da tarefa. O de `/organizations/new` fica fora do `<Suspense>`. Os formulários dos [primeiros passos](primeiros-passos.md) dependem da organização ativa e funcionam sem JavaScript, porque a página é uma [rota bloqueante](#rota-bloqueante). Na [área de uma organização](organizacoes.md#sem-javascript), o formulário do nome depende da organização que a API devolve e funciona sem JavaScript, porque a área é uma [rota bloqueante](#rota-bloqueante); as ações das abas Membros, Convites e Zona de perigo são diálogos, que precisam de JavaScript, e a área avisa. |
| Validar em runtime a resposta da API | Os tipos gerados já são o contrato, e o CI falha quando ficam para trás do documento OpenAPI. |
