# Testes do web

Referência das camadas de teste do web, do que vai em cada uma, da API falsa que a unidade e o e2e usam, das jornadas, do teste de acessibilidade e do que cada ferramenta não cobre. Os nomes dos arquivos seguem os da API.

| Camada | Arquivos | Ferramenta | Comando da raiz | Precisa de |
|---|---|---|---|---|
| Unidade | `src/**/*.spec.ts` e `src/**/*.spec.tsx`, ao lado do código | Vitest e Testing Library | `pnpm test` | nada |
| e2e | `test/e2e/*.e2e-spec.ts` | Playwright, no Chromium | `pnpm test:e2e` | o navegador do Playwright |
| [Jornada](#jornadas) | `test/journey/*.journey-spec.ts` | Playwright, no Chromium | `pnpm test:journey` | o navegador do Playwright e Docker |

A unidade e o e2e não usam Docker, banco nem a API de verdade. Só as jornadas rodam o web e a API juntos.

## O que vai em cada camada

O web segue a regra **uma regra, uma prova**, da [estratégia de testes](../../api/explanation/estrategia-de-testes.md#uma-regra-uma-prova) da API: cada regra é testada uma vez, na camada mais barata em que pode falhar. No web, uma regra é provada no e2e ou no Vitest. As [jornadas](#jornadas) não provam regras: provam que os dois apps funcionam juntos.

Fica no e2e:

- o caminho feliz de cada ação;
- um erro por formulário, que prova que a mensagem chega ao campo ou ao alerta;
- foco e teclado, layout, acessibilidade e funcionamento sem JavaScript;
- o que um Server Component assíncrono mostra.

Vai para o Vitest:

- as outras mensagens de erro da API e as outras validações;
- os redirecionamentos e os avisos que a Server Action decide.

Um teste e2e só sai depois que outro teste provar a mesma regra: quebre a regra de propósito e veja falhar o teste que fica.

## Unidade

O `apps/web/vitest.config.ts` tem dois projetos, separados pela extensão do arquivo:

| Projeto | Arquivos | Ambiente | Para quê |
|---|---|---|---|
| `node` | `src/**/*.spec.ts` | Node.js | Funções: `env.ts`, o contrato do cookie da API e as decisões da sessão, as mensagens dos erros da API, o `openSession()` e os arquivos de dados (`*.api.ts`), que chamam a API. |
| `jsdom` | `src/**/*.spec.tsx` | jsdom | Componentes síncronos, com o Testing Library. |

- `globals: true`, como na API: `describe`, `it`, `expect` e `vi` não são importados. É também o que faz o Testing Library desmontar os componentes entre os testes.
- O alias `@/` vem do `tsconfig.json`, por `resolve.tsconfigPaths`.
- **`server-only`:** o pacote lança erro quando importado fora do servidor do Next. O `vitest.config.ts` troca o import por `apps/web/test/server-only.ts`, um módulo vazio, para os testes de `env.ts` e das features poderem importar o código de servidor.
- **`problem()`:** `apps/web/test/problem.ts` monta um problema da API com o código dado, para os testes das mensagens dos erros, como `link-request-problems.spec.ts`.
- Um arquivo de dados é testado contra a API falsa, e não com um mock do cliente, em cada resposta que quem o usa distingue: a de sucesso, cada recusa e a API fora do ar. O `useFakeApi()`, de `apps/web/test/unit-api.ts`, chamado no topo do `describe`, sobe a API falsa numa porta livre para o arquivo, aponta a `API_URL` para ela e a zera antes de cada teste. Ele devolve:
  - `client(sessionToken?)`, o cliente que o teste passa à função, com a sessão do token no cookie `__Host-sid`;
  - `setState(estado)`, com `offline` para a API fora do ar;
  - `signIn(email)`, o token da sessão de um login de uma conta do início, lido do `Set-Cookie`;
  - `invite(email)`, o token de um convite novo;
  - `addMember(email, role, organizationId?)`, que põe o email como membro de uma organização, a Acme por padrão;
  - `lastToken(kind, to)`, o token do último email de um tipo;
  - `drive(method, path, body?)`, para as outras rotas de `/__`.
- O que lê cookie ou headers (`getSessionToken()`, `getRequestApi()`, `signIn()`) só roda dentro do Next: é coberto pelo e2e e, com o `cookies()` e o `headers()` trocados, pelo teste das Server Actions que o usam. Por isso a lógica fica em funções que recebem o que precisam, testadas aqui: `sessionOfSetCookie()`, `isSessionToken()`, `openSession()`, `safeNext()` e `decideRouteAccess()`. Uma Server Action também lê a sessão; veja [Server Actions](#server-actions).

Outros comandos:

```bash
pnpm --filter web test:watch                      # em watch
pnpm --filter web test src/lib/env.spec.ts        # um arquivo
pnpm --filter web exec vitest run --project jsdom # um projeto
```

### Server Actions

O e2e prova o caminho feliz da Server Action e um erro por formulário, pelo formulário ou pelo botão, dentro do Next. O `actions.spec.ts` prova o resto: as outras mensagens de erro, as outras validações, os redirecionamentos e os avisos; veja [O que vai em cada camada](#o-que-vai-em-cada-camada). Ele roda no Vitest, no projeto `node`, e fica ao lado do `actions.ts`: um `actions.spec.ts`, ou, quando o `actions.ts` reúne ações de assuntos diferentes, um arquivo por assunto, como o `photo-actions.spec.ts` ao lado do `actions.spec.ts` do nome, na aba Perfil. Hoje têm:

| Arquivo | O que prova |
|---|---|
| `features/organizations/`: `create/actions.spec.ts`, `rename/actions.spec.ts`, `members/actions.spec.ts`, `invite/actions.spec.ts`, `leave/actions.spec.ts`, `transfer/actions.spec.ts` e `delete/actions.spec.ts` | O que cada ação faz com a resposta da API e com a organização ativa: para onde redireciona no sucesso, o que fica no diálogo e o que volta para a aba, lida de novo. |
| `features/organizations/list/actions.spec.ts`, e os casos de **Carregar mais** de `members/actions.spec.ts` e de `invite/actions.spec.ts` | **Carregar mais** das três listas de organizações: a página depois do cursor, os argumentos do navegador, a API fora do ar e a sessão. |
| `features/invitations/actions.spec.ts` | Aceitar um convite: o sucesso, com a organização que vira a ativa e o aviso, o convite que não vale mais, o de outra conta, a API fora do ar e a sessão recusada. E sair da conta para aceitar com outra. |
| `features/active-organization/actions.spec.ts` | Escolher a organização ativa: a troca, a primeira escolha, o `redirectTo`, a organização de que a conta não é membro, a API fora do ar e a sessão recusada. |
| `features/account/`: `profile/actions.spec.ts`, `password/actions.spec.ts`, `sessions/actions.spec.ts` e `deletion/actions.spec.ts` | O nome, a senha, as sessões e a exclusão da conta: o redirecionamento com o aviso no sucesso, cada validação, que não chama a API, cada recusa da API no campo ou no diálogo, a sessão que já tinha terminado, as organizações que bloqueiam a exclusão, a sessão recusada e a API que não responde. |
| `features/account/profile/photo-actions.spec.ts` | O envio e a remoção da foto: o redirecionamento com o aviso no sucesso, a mensagem de `invalid_image` e de `storage_unavailable` no diálogo, o corpo sem o `image`, que não chama a API, a sessão recusada e a API que não responde. |
| `features/organizations/logo/logo-actions.spec.ts` | O envio e a remoção do logo, com o id da organização que a página liga à ação (`.bind`): o mesmo da foto, mais o `forbidden`, que volta para a aba Geral com o aviso, e o `email_unverified` no diálogo. |
| `features/tasks/create/actions.spec.ts` | O que vai no `POST`, sem os campos vazios, e a ida à página da tarefa com o aviso; o título de espaços e o prazo inválido, que não chamam a API; cada recusa da API no campo ou no formulário; e a sessão recusada. |
| `features/tasks/edit/actions.spec.ts` | O que vai no `PATCH`: o responsável como `id` ou `null`, o prazo com e sem hora, a descrição e o prazo gravados que não se apagam; o título de espaços, o responsável que saiu, a tarefa que não existe mais e a sessão recusada. |
| `features/tasks/delete/actions.spec.ts` | Para onde a exclusão vai: a lista com o aviso, a lista quando a tarefa ou a organização não existe mais, a tarefa com o motivo da recusa, e a sessão recusada. |
| `features/tasks/list/actions.spec.ts` | **Carregar mais**: a página depois do cursor, os argumentos do navegador lidos como a URL, a API fora do ar, a sessão e a organização ativa que mudou. |
| `features/tasks/search/actions.spec.ts` | A busca da [paleta](shell.md#buscar-tarefas): as tarefas da organização ativa com o texto e o status a mostrar, o texto aparado e cortado, o `from` lido como um caminho do web, sem organização ativa, a API fora do ar e a sessão recusada. |
| `features/auth/login/actions.spec.ts` e `features/auth/user-menu/actions.spec.ts` | O login: o cookie da sessão com a validade da API, a organização ativa escolhida de novo, o `next` do formulário e o do `Referer`, o que não leva a outro site, a sessão que o navegador já tinha, o IP repassado, cada recusa da API e a API fora do ar. E o logout, também com a API fora do ar. |
| `features/auth/register/actions.spec.ts` | O cadastro e o cadastro a convite: a conta criada com a sessão aberta, a ida ao login quando só o login falha, os campos vazios, que não chamam a API, o email que já tem conta, o convite que não vale mais, o de outro email e a API fora do ar. |
| `features/auth/password-reset/actions.spec.ts` | Pedir o link, com a mesma resposta para um email sem conta, e trocar a senha: a sessão do navegador encerrada, a confirmação diferente, o link que não vale mais, o limite de pedidos, cada recusa da API no campo e a API fora do ar. |
| `features/auth/email-verification/actions.spec.ts` | Confirmar o email: para onde vai o `owner` da organização ativa e quem não é, o link de outra conta, o link que não vale mais e o sem token. E pedir outro link: o limite, a sessão recusada e a API fora do ar. |
| `features/onboarding/actions.spec.ts` | Fechar o [cartão de primeiros passos](primeiros-passos.md#fechar-o-cartão): o cookie gravado só numa organização de que a conta é `owner`, os ids fechados antes mantidos, a escolha pendente da organização ativa e a sessão recusada, sem gravar nada. |
| `features/onboarding/steps/actions.spec.ts` | As três etapas dos [primeiros passos](primeiros-passos.md): o que cada uma grava e para onde vai, os valores que não chamam a API, os convites que param ou seguem depois de uma recusa, o email não verificado, a organização de que a conta não é membro, o papel que mudou, a sessão recusada e a API fora do ar. |

- O teste troca por `vi.mock()` só o que roda dentro do Next: `next/navigation` (o `redirect` lança, como no Next, e o teste confere o destino), `next/cache`, `next/headers` (os cookies), `@/lib/session/current-user` e `@/lib/session/active-organization`.
- A API não é um mock: `getAuthenticatedApi()` devolve o `client()` do `useFakeApi()`, e o arquivo de dados da ação chama a [API falsa](#api-falsa). O teste confere o que ela recebeu e o que a ação devolveu.
- As ações de `auth` e as três etapas dos primeiros passos provam a própria sessão. Nelas, `@/lib/session` roda de verdade, e o teste troca só o `cookies()`, com o token de uma sessão aberta na API falsa, e o `headers()`.
- Um caso que só o navegador mostra, como o foco no alerta ou o aviso na página de destino, continua no e2e.

### O que o Vitest não cobre

O Vitest não renderiza Server Components assíncronos. Por isso a feature separa o componente em dois: o assíncrono, que chama a API (`health-status.tsx`), só é coberto pelo e2e, e o síncrono, que só recebe o resultado (`health-status-view.tsx`), tem teste de unidade.

## e2e

Os e2e rodam num navegador o servidor standalone do web, o mesmo que a imagem de produção roda, contra a API falsa.

Antes da primeira execução, instale o navegador, uma vez:

```bash
pnpm --filter web exec playwright install --only-shell chromium
```

No Linux, acrescente `--with-deps` para instalar também as bibliotecas do sistema, o que pede `sudo`.

O `apps/web/playwright.config.ts`:

| Opção | Valor | Por quê |
|---|---|---|
| `testDir`, `testMatch` | `test/e2e`, `**/*.e2e-spec.ts` | O padrão do Playwright só encontra `*.spec.*` e `*.test.*`. |
| `webServer` | Dois processos por worker: a API falsa, `node test/fake-api.ts`, e o web, `pnpm run prepare:standalone && node .next/standalone/apps/web/server.js`, com `API_URL` apontando para a API falsa do mesmo worker. As portas estão no item Portas, abaixo | O teste não depende da API de verdade nem de Docker, e exercita o artefato da imagem. |
| `reuseExistingServer` | Ligado fora do CI | Um servidor já de pé nessas portas é reaproveitado. |
| `use.baseURL` | O web do worker: `http://localhost:3901` no primeiro, `3902` no segundo | O Playwright carrega a configuração de novo em cada worker, com o índice dele em `TEST_PARALLEL_INDEX`. O `FAKE_API_URL` sai do mesmo índice. |
| `projects` | Só Chromium | |
| `workers` | 3, ou o número de `E2E_WORKERS`; no CI, sempre 1 | A API falsa guarda um estado só, e por isso cada worker tem a sua. |

- **`prepare:standalone`:** o `next build` não põe o `.next/static` nem o `public` dentro da saída standalone. O script `apps/web/scripts/prepare-standalone.mjs` os copia para `.next/standalone/apps/web/`, os mesmos passos do `apps/web/Dockerfile`. Assim um erro nessa cópia aparece no e2e de todo pull request, e não só na tag. Com `output: 'standalone'`, o `next start` ainda funciona, mas avisa que não é o servidor certo.
- O `next build` não está no `webServer`: a task `test:e2e` do web depende da `build` no turbo. Ao rodar o Playwright direto (`pnpm --filter web test:e2e`), rode `pnpm build` antes.
- Cada worker tem a sua API falsa e o seu servidor do web. Um arquivo roda inteiro num worker, e os testes dele dividem a API falsa e rodam em série (`test.describe.configure({ mode: 'serial' })`). Cada teste define o estado de que precisa antes de abrir a página.
- `test/e2e/support.ts` tem o que os arquivos dividem: o que dirige a API falsa (`setApiState()`, `resetAuth()`, `endSessions()`, `readAuth()`, `requestsTo()` e `emailsTo()`, que filtra pelo destinatário e pelo tipo do email), o login (`signIn()`, o atalho, que abre a sessão direto na API falsa, `signInWithForm()`, que entra pelo formulário, `fillLogin()` e os campos do formulário; veja [Entrar com uma conta](#entrar-com-uma-conta)), o cadastro (`signUp()`, `fillSignUp()`, que preenche o Nome, o Email e a Senha, `signUpWithoutOrganization()`, que cadastra e tira a conta da "Minha organização" que o cadastro lhe deu, para uma conta sem nenhuma, e `verificationLink()`, o link do último email de verificação), a conta (`nameAccount()`, que dá um nome a uma conta ou o tira, com `null`, `openOtherSession()`, que abre mais uma sessão dela, como de outro navegador, com o navegador, o sistema e o último acesso dados, `readSessions()`, toda sessão com o `User-Agent` do login dela, `minutesAgo()` e `signInWithoutJavaScript()`, o login pelo formulário num navegador sem JavaScript), as pessoas (`expectBelow()`, que confere que um elemento está abaixo de outro, como o email abaixo do nome), a redefinição de senha (`requestResetLink()`, que pede o link direto à API falsa, e `resetLink()`, o link do último email de redefinição), o convite (`invite()`, que convida o email dado, bia por padrão, e devolve a página do link, `invitationRegisterPath()`, o cadastro a partir desse link, `hasAccount()`, se uma conta entra com a senha dela, `cancelInvitations()`, `makeInvitationPreviewsUnavailable()`, que faz o preview responder 503 ou voltar a responder, `unverifyEmail()` e `membersOfAcme()`), as organizações (`createOrganization()`, que cria uma com os membros dados e devolve o id, `addMember()`, `setMemberRole()` e `dropMember()`, que mudam o papel de um membro e o tiram por fora da página, `membersOf()` e `invitationsOf()`, o que a API tem de uma organização, `failNextInvitation()`, que faz o email do próximo convite falhar, e as opções de `invite()`: a organização, o papel e o vencimento), a área de uma organização (`memberMenuButton()`, `openMemberMenu()` e `openMemberDialog()`, o menu "⋯" da linha de um membro e o diálogo que um item dele abre; `inviteButton()`, `openInviteDialog()` e `inviteFromDialog()`, o botão **Convidar**, o diálogo dele e um convite enviado por ele; `invitationMenuButton()`, `openInvitationMenu()` e `openCancelInvitationDialog()`, o menu de um convite e o diálogo de cancelar; `dangerCard()` e `openDangerDialog()`, uma linha da Zona de perigo, achada como região pelo título, e o diálogo que o botão dela abre; `activeOrganization()`, o nome da organização ativa no menu lateral; e `expectListByField()`, que abre a lista do `Select` de um campo de um diálogo, a 390px e a 1440px, e confere que ela fica junto do campo e dentro do diálogo), as tarefas (`createTask()`, que cria uma sem passar pela página, na Acme por padrão, criada por ana e, com `assignee`, com o membro desse email como responsável, e devolve o id, `deleteTaskBehind()`, que exclui uma por fora da página, `readTasks()`, as tarefas que a API tem, de todas as organizações, e `yesterday()`, um prazo que já passou), os controles do Base UI (`openSelect()`, `chooseOption()` e `chosenOption()`, a lista, a escolha e o valor do `Select` de um campo, `openDueCalendar()`, o calendário do campo Prazo, e `openDeleteDialog()`, o diálogo que confirma a exclusão de uma tarefa; os três que abrem repetem o clique até o alvo aparecer, porque um clique antes de o React assumir a página não faz nada), os erros de um formulário (`formAlert()`, `fieldError()` e `fieldHref()`), `field()`, um campo visível pelo rótulo, o [shell](shell.md) (`sidebar()`, o menu lateral, achado pelo papel `complementary` e pelo nome "Menu lateral", e `header()`, o nome que os testes mais antigos dão a ele; `mainNav()`, a navegação principal; `accountMenu()` e `openAccountMenu()`, o botão do menu da conta e o clique que o abre, repetido até o React assumir a página; `menuItem()`; `signOut()`, o **Sair** do menu da conta; e `signedOutView()`, o que a página mostra a quem não tem sessão), o [tema](tema.md) (`openThemeMenu()`, que abre o submenu **Tema**, `themeOption()`, uma opção dele, e `storeTheme()`, que guarda uma escolha antes de a página abrir, com o sistema operacional no outro tema), `sessionCookie()`, `main()`, `visibleText()` e `violationsOf()`, o que o axe encontra na página, com `animationsEnd()`, a espera da página parada (veja [Acessibilidade](#acessibilidade)). Do layout do redesign: `boxOf()`, a caixa de um elemento na tela, `inDays()`, um instante a tantos dias de hoje, e `openTasks()`, que abre a lista de tarefas da Acme e espera a lista, e não o Skeleton; `taskDescription()`, a descrição da tarefa em leitura; `toasts()`, `noticeToast()` e `successToast()`, os [toasts](componentes.md#toast) na tela, o de um texto e o texto do mais novo; `avatarButton()`, `openAvatarMenu()`, `imageLine()` e `chooseImageFrom()`, o botão sobre o avatar do cabeçalho, o menu dele, a linha abaixo do nome e a escolha de um arquivo por **Enviar** ou **Trocar**; e `readOrganization()`, uma organização como ana a lê na API falsa.
- **Seletores visíveis:** com Cache Components, a página anterior continua no DOM, escondida, depois de uma navegação no navegador. Um seletor de texto ou de rótulo pode casar com as duas: filtre por visibilidade, como o `visibleText()` e os campos de `support.ts`.
- **Campos sem `id` fixo:** os `id` dos campos vêm do `useId()`. Um teste acha o erro de um campo com `fieldError(page, 'Email')` e o destino de um link do alerta com `fieldHref()`.
- **Espere o fim de uma ação antes de navegar:** um `page.goto()` logo depois do clique em **Sair** cancela a resposta da ação, e o cookie fica como estava.
- **Cookie `Secure`:** o Chromium aceita o cookie da sessão em `http://localhost`. Por isso o `baseURL` usa `localhost`, e não `127.0.0.1`.
- **Sem JavaScript:** `test.use({ javaScriptEnabled: false })` cobre os formulários como o servidor os entrega.
- **Sessão recusada:** um teste encerra as sessões na API falsa, com `endSessions()`, ou a faz esquecer tudo, com `resetAuth()`. O cookie continua no navegador, como depois de 1 dia sem uso ou de uma redefinição de senha em outro aparelho.
- **O que a API recebeu:** `requestsTo(path)` devolve as requisições de uma rota, com os headers: é como `session.e2e-spec.ts` confere que o web manda o cookie `__Host-sid` e nenhum `Origin`.
- **Sem JavaScript, o que chega por streaming fica escondido:** o seletor de organização e o menu da conta não aparecem. Um teste sem JavaScript confere a URL e o que a API recebeu, ou o aviso do `<noscript>`, como o da [lista de organizações](organizacoes.md#sem-javascript). As exceções são a área de uma organização, a área da conta e os primeiros passos, [rotas bloqueantes](arquitetura.md#rota-bloqueante): o cabeçalho, os formulários e as listas vêm no HTML, e o teste os confere. Os avisos de sucesso das páginas do shell, que com JavaScript viram toast, ficam no `<noscript>`, e o teste sem JavaScript os confere ali. Para conferir que um aviso do `<noscript>` não está na página, procure o texto exato, como faz o `visibleText()`: a busca por parte do texto nunca entra num `<noscript>`, e o teste passaria sempre. O axe não roda nesses testes: ele é um script injetado na página.
- **O estado que muda por fora:** para o papel que muda, ou o membro que sai, entre abrir a página e enviar a ação, o teste abre a página e o diálogo, muda a API falsa com `setMemberRole()` ou `dropMember()` e só então confirma. Abrir um diálogo não lê a página de novo: o estado velho continua na tela até a ação responder.
- **O login de uma conta com várias organizações** abre o modal de escolha sobre qualquer página do shell. Enquanto ele está aberto, o shell sai da árvore de acessibilidade, e o `sidebar()` não acha nada: é o que o `signInWithForm()` espera para saber que a escolha terminou. O `signIn()` não passa pelo modal; veja [Entrar com uma conta](#entrar-com-uma-conta). Um teste que quer o modal aberto preenche o login com `fillLogin()`.
- **Portas:** cada worker usa um par de portas, e o worker seguinte usa as portas seguintes: com os 3 workers padrão, de 3901 a 3903 para o web e de 4901 a 4903 para a API falsa. O que muda isso:

  | Variável | Padrão | O que dá |
  |---|---|---|
  | `E2E_WORKERS` | 3; no CI, sempre 1 | O número de workers |
  | `E2E_WEB_PORT` | 3901 | A primeira porta do web |
  | `E2E_FAKE_API_PORT` | 4901 | A primeira porta da API falsa |

  Mude o número de workers por `E2E_WORKERS`, e não pelo `--workers` do Playwright, que não sobe os servidores dos workers a mais. As portas são da máquina, e duas execuções ao mesmo tempo nas mesmas portas colidem: para rodar em duas worktrees, dê outras faixas a uma delas, com `E2E_WEB_PORT=3911 E2E_FAKE_API_PORT=4911 pnpm test:e2e`, e, se faltar memória, `E2E_WORKERS=1`. O `apps/web/turbo.json` repassa as variáveis `E2E_*` à task `test:e2e`. Sem elas, rode uma execução de cada vez, por exemplo com `flock /tmp/web-e2e.lock pnpm test:e2e`.
- **Build de outra branch:** o `.next/` de `apps/web` não é limpo quando o `web#build` vem do cache do Turborepo: os arquivos do cache são gravados por cima dos que já estavam lá. Depois de trocar de branch ou de um merge, um `.next/` de outro build fica misturado ao restaurado, e os e2e falham sem motivo no código. Apague a pasta antes de rodar: `rm -rf apps/web/.next && pnpm test:e2e`.

### Entrar com uma conta

Um teste entra por uma de duas funções de `test/e2e/support.ts`. As duas terminam com o email da conta no menu lateral.

| Função | O que faz | Quando usar |
|---|---|---|
| `signIn(page, conta)` | Abre a sessão na API falsa, com `POST /__sessions`, grava no navegador os cookies que o formulário deixaria, o da sessão e o da [organização ativa](organizacao-ativa.md), a mais antiga da conta, abre `/account` e espera o React assumir a página | Em todo teste que só precisa de uma sessão |
| `signInWithForm(page, conta)` | Preenche o formulário de `/login`, ou o da página em que o navegador está, como `/login?next=...`; numa conta com várias organizações, escolhe a mais antiga no [modal](organizacao-ativa.md#modal) | No teste que prova o login, a sessão ou a escolha da organização ativa, que confere para onde o login leva ou que lê o que o web manda à API nele, como o `User-Agent` |

- A conta padrão das duas é `ana@example.com`.
- O atalho só existe nos testes: o web não tem um caminho de login para eles.
- A sessão do atalho não tem `User-Agent`.
- O nome e os atributos dos dois cookies estão repetidos em `support.ts`, porque `src/lib/session/cookie.ts` é `server-only`. O `sign-in-shortcut.e2e-spec.ts` compara os cookies do atalho com os do formulário e falha se os dois se afastarem.
- Sem JavaScript, um teste usa `signInWithoutJavaScript()` ou `fillLogin()`: as duas funções acima esperam o menu lateral, que chega por streaming.

### Acessibilidade

O `@axe-core/playwright` roda em cada página de formulário, sem erro, com erros de campo e com erro do formulário, nas páginas com alerta ou confirmação, e com cada modal ou menu aberto. O teste falha com qualquer violação:

```ts
expect(await violationsOf(page)).toEqual([]);
```

**Cada combinação é lida uma vez.** Uma combinação é a página, o estado, o tema e a largura. O estado é o que está aberto, marcado, com erro ou sob o ponteiro, e o que a página mostra: sem nome, com foto e com erro no campo são três estados. Antes de acrescentar uma leitura, procure a combinação no arquivo dono da página:

| Páginas | Arquivo dono | O que ele lê |
|---|---|---|
| O [shell](shell.md) no início, e o login a 1280px | `shell-a11y.e2e-spec.ts` | O menu lateral aberto e recolhido, o menu da conta com o submenu **Tema** e, a 390px, o painel do menu, nos temas Claro e Escuro |
| Os dois cadastros e as três abas da conta | `account-a11y.e2e-spec.ts` | Uma conta sem nome e sem foto, com os diálogos de encerrar e de excluir, a 1440px e a 390px, nos dois temas |
| As abas Perfil e Geral com foto e com logo | `upload-a11y.e2e-spec.ts` | As abas e os dois diálogos de recorte, a 1440px e a 390px, nos dois temas |
| A lista de organizações e as quatro abas da área | `organization-a11y.e2e-spec.ts` | As páginas e os diálogos **Convidar**, **Mudar papel**, **Transferir a propriedade** e **Excluir a organização**, a 1440px e a 390px, nos dois temas |
| As tarefas | `tasks-a11y.e2e-spec.ts` | A lista a 1440px e a 390px, a criação com o calendário e a tarefa com o diálogo de exclusão, nos dois temas |
| As páginas de conta no [molde de duas metades](paginas-de-conta.md#o-molde-de-duas-metades) | `auth-layout.e2e-spec.ts` | As sete páginas a 800px e, a 1440px, as que o `account-a11y.e2e-spec.ts` não lê |

Um estado que nenhum desses arquivos lê é do e2e da própria tela: os alertas, os erros de campo, os menus "⋯", as listas dos `Select`, os outros diálogos, a [paleta de comandos](shell.md#paleta-de-comandos) (`command-palette.e2e-spec.ts`), o modal e o seletor da organização ativa e os [primeiros passos](primeiros-passos.md) (`getting-started.e2e-spec.ts` e `getting-started-card.e2e-spec.ts`).

O `violationsOf()`, de `support.ts`, espera duas coisas antes de rodar o axe:

- **O `<title>` da página.** Depois de uma navegação no navegador, o Next entrega o título por streaming, e ele pode chegar depois do conteúdo. Uma página sem título falha aqui.
- **A página parada.** Um painel ou um menu aparece com fade, e o axe leria as cores no meio do caminho. O `animationsEnd()` espera o fim das animações finitas e também as que ainda vão começar: o Base UI mostra o elemento com `data-starting-style` e só inicia a transição no quadro seguinte. Nesse intervalo, o `document.getAnimations()` não a lista. Uma animação interrompida por outra é esperada até o fim da outra. Um contraste ruim depois da animação continua reprovando.

O `violationsOf()` não tira o ponteiro do lugar. Depois de um clique que troca a página, o ponteiro fica onde o botão estava e pode cair sobre um botão da página nova, e o axe lê as cores do hover dele. Não é preciso afastá-lo: o hover dos botões também passa no contraste AA. O `violationsOnHover(page, alvo)`, de `support.ts`, confere isso: põe o ponteiro sobre o alvo, espera a cor do hover e roda o axe. O `tasks-a11y.e2e-spec.ts` o usa sobre o botão primário, e o `account-danger.e2e-spec.ts`, sobre o botão destrutivo **Excluir conta**, no cartão e no diálogo, nos dois temas. Um hover novo que fique abaixo do AA falha ali, e a correção é no estilo, não no teste: foi assim com a variante `destructive`, em [Componentes](componentes.md#o-que-o-template-mudou).

### O primeiro quadro

Conferir o estado final não pega um flash: a página pode aparecer no tema errado, ou com o menu lateral aberto, e mudar antes da asserção. Os testes do tema lembrado (`theme.e2e-spec.ts`, CA-16) e do menu recolhido lembrado (`shell-collapse.e2e-spec.ts`, CA-12) conferem cada quadro:

1. Um `page.addInitScript()` grava, a cada `requestAnimationFrame`, o que importa no quadro: a classe do `<html>` e a cor do fundo, ou o `data-state` e a largura do menu lateral.
2. A rede fica limitada a cerca de 400 kbps, com 150 ms de latência, pelo Chrome DevTools Protocol (`Network.emulateNetworkConditions`): o HTML chega em pedaços, e o navegador pinta entre eles.
3. A página carrega três vezes, e o teste confere que nenhum quadro gravado mostra o outro estado, e que o console não teve erro nem aviso, como o de hidratação.

O CA-16 anexa ao relatório a captura da primeira pintura do login.

## API falsa

`apps/web/test/fake-api.ts` é um servidor `node:http` que responde as rotas que o web chama, com os corpos da API, tipados pelo `schema.d.ts`.

| Rota | O que responde |
|---|---|
| `GET /health`, `GET /ready` | As verificações de vida e de prontidão. |
| `POST /api/v1/auth/register` | 201 com a conta nova, com o `name`, de email não verificado, e um email de verificação registrado. Sem `invitationToken`, a conta nasce `owner` de uma organização com o nome de `organizationName` ou, sem ele, "Minha organização", como na API. Com `invitationToken`, a conta nasce verificada e membro da Acme, sem email, e o convite é gasto; 422 `invalid_invitation_token` e 403 `invitation_email_mismatch` como no aceite. 400 `validation_error` com os campos fora das regras da API, 409 `email_already_registered`, que deixa o convite pendente. |
| `POST /api/v1/auth/login` | 200 com a conta e o cookie de uma sessão nova no `Set-Cookie` (`__Host-sid`, `Max-Age` de 7 dias), ou o 401 `invalid_credentials`. A sessão do cookie da requisição, se houver, termina. A sessão nova guarda o `User-Agent` da requisição, e não tem navegador nem sistema na lista de sessões. |
| `POST /api/v1/auth/logout` | 204, a sessão do cookie termina e o `Set-Cookie` a apaga. 401 sem uma sessão válida. |
| `POST /api/v1/auth/email/verify` | 200, e o email da conta do token fica verificado. 422 `invalid_email_verification_token` para um token desconhecido, usado ou trocado por um mais novo. |
| `POST /api/v1/auth/email/verification` | 202 e um email novo, que invalida os anteriores. 429 `too_many_requests` depois de 3 pedidos da mesma conta. 401 sem uma sessão válida. |
| `POST /api/v1/auth/password/forgot` | 202, e um email de redefinição registrado quando o email tem conta. 400 `validation_error` sem email, 429 `too_many_requests` depois de 5 pedidos. |
| `POST /api/v1/auth/password/reset` | 200: troca a senha, marca o email como verificado, invalida os outros links da conta, encerra as sessões dela e registra o aviso de senha alterada. 400 `validation_error` sem token ou com a senha fora das regras, sem gastar o token; 422 `invalid_password_reset_token` para um token desconhecido ou usado. |
| `GET /api/v1/users/me` | A conta da sessão do cookie, com o `name`, `null` para uma sem nome, e o `photoUrl`, ou 401 `missing_credentials` quando ela é desconhecida ou terminou. |
| `PATCH /api/v1/users/me` | Dá à conta da sessão o nome de `{ name }`, sem os espaços das pontas, e responde a conta. 400 `validation_error` para um nome vazio ou com mais de 100 caracteres. |
| `PUT /api/v1/users/me/photo` | O `image` de um corpo `multipart/form-data` vira a última imagem recebida, e a conta ganha um `photoUrl` novo sob `/__images/`: 200 com a conta. Na ordem da API: 401 sem uma sessão válida, 403 `email_unverified` para uma conta não verificada, 400 sem o campo, e então o que `/__uploads/next` pediu. Os bytes não são decodificados: quem os confere é a API. |
| `DELETE /api/v1/users/me/photo` | 204, e a conta fica sem foto, também quando não tinha; 403 `email_unverified` para uma conta não verificada. |
| `POST /api/v1/users/me/password` | 204, com a senha atual da conta: a senha passa a ser a nova, a sessão da requisição continua sob um cookie novo, as outras sessões da conta terminam, e o aviso de senha alterada é registrado. 422 `invalid_password` com outra senha atual. |
| `GET /api/v1/users/me/sessions` | As sessões vivas da conta, com `browser`, `os` e `current`: a da requisição primeiro, depois as outras, do `lastActiveAt` mais novo para o mais velho. |
| `DELETE /api/v1/users/me/sessions/:sessionId` | 204, e a sessão termina. 400 `current_session` para a da requisição; 404 `session_not_found` para a de outra conta, a que já terminou e a desconhecida; 400 para um id que não tem a forma de um id de sessão. |
| `DELETE /api/v1/users/me/sessions` | 204, e toda sessão da conta termina, menos a da requisição. |
| `GET /api/v1/users/me/deletion` | A prévia da exclusão, calculada dos membros: `blockingOrganizations`, as organizações de que a conta é a única proprietária, com outros membros, e `organizationsToDelete`, as de que ela é a única integrante. |
| `DELETE /api/v1/users/me` | 204, com a senha da conta: ela some; as organizações de que era a única integrante somem, com as tarefas e os convites; ela sai das outras; as tarefas dela ficam sem autor; os convites que enviou ficam com `invitedBy: null`; as sessões terminam, o `Set-Cookie` apaga o cookie, e o email de conta excluída é registrado. 422 `invalid_password` com outra senha; 409 `sole_owner` enquanto uma organização bloqueia. |
| `POST /api/v1/organizations/invitations/preview` | 200 com a organização, o email, o papel e o vencimento do convite do token, sem gastá-lo, ou 422 `invalid_invitation_token`. 429 `too_many_requests` depois de `POST /__invitations/limit`; 503 `service_unavailable` depois de `POST /__invitations/unavailable`. |
| `POST /api/v1/organizations/invitations/accept` | 200 com a organização: o convite é gasto, a conta vira membro, se ainda não era, e o email dela fica verificado. 403 `invitation_email_mismatch` para outra conta, sem gastar o convite; 422 `invalid_invitation_token`; 401 sem uma sessão válida. |
| `POST /api/v1/organizations` | 201 com a organização nova, com o nome sem os espaços das pontas e a conta como `owner`. Na ordem da API: 401 sem uma sessão válida, 403 `email_unverified` para uma conta não verificada, 429 `too_many_requests` depois de `POST /__organizations/limit`, 400 `validation_error` para um nome fora das regras. |
| `GET /api/v1/organizations` | Uma página das organizações da conta, por `?limit=&cursor=`, na ordem dos ids. 400 para um cursor que não é UUID; 401 sem uma sessão válida. Toda organização respondida, aqui e nas outras rotas, traz `memberCount` e `ownerCount`, contados dos membros dela, e o `logoUrl`. |
| `GET /api/v1/organizations/:organizationId` | A organização, com o papel da conta, ou 404 `organization_not_found` quando ela não é membro. 400 para um id que não é UUID; 401 sem uma sessão válida. |
| `DELETE /api/v1/organizations/:organizationId` | 204, para um `owner`: a organização some, com os membros, os convites e as tarefas. Na ordem da API: 401, 403 `email_unverified`, 404 `organization_not_found`, 403 `forbidden` para outro papel. |
| `POST /api/v1/organizations/:organizationId/transfer` | 200 com a organização e `role: "admin"`: o membro de `{ userId }` vira `owner`, quem chama vira `admin`, e os convites como `admin` que ele enviou somem. 400 `validation_error` para um `userId` que não é UUID ou que é o de quem chama; 403 `forbidden` para outro papel; 404 `member_not_found`; 409 `already_owner`. |
| `PATCH /api/v1/organizations/:organizationId` | Renomeia. 400 `validation_error` para um nome fora das regras, 403 `email_unverified` para uma conta não verificada, 403 `forbidden` para um `member`. |
| `PUT /api/v1/organizations/:organizationId/logo` | O `image` de um corpo `multipart/form-data` vira a última imagem recebida, e a organização ganha um `logoUrl` novo sob `/__images/`: 200 com ela, como o `PATCH`. 403 `email_unverified`, 400 sem o campo, 404 `organization_not_found` para quem não é membro, 403 `forbidden` para um `member`, e então o que `/__uploads/next` pediu. |
| `DELETE /api/v1/organizations/:organizationId/logo` | 204, e a organização fica sem logo, também quando não tinha; os mesmos 403 e 404. |
| `GET /api/v1/organizations/:organizationId/members` | Uma página dos membros, por `?q=&limit=&cursor=`: `q` é uma parte do email, sem diferença entre maiúsculas e minúsculas; a ordem é a da entrada na organização, com o `userId` desempatando. O cursor é o texto opaco da API, que o `memberCursor()` de `fake-api.ts` monta para um teste. 400 para uma busca com mais de 200 caracteres, um limite ou um cursor fora das regras. |
| `PATCH /api/v1/organizations/:organizationId/members/:userId` | Dá ao membro o papel de `{ role }`, para um `owner`. 409 `last_owner` quando o único `owner` deixaria de ser; 404 `member_not_found`. |
| `DELETE /api/v1/organizations/:organizationId/members/:userId` | Remove o membro: um `owner`, qualquer um; um `admin`, só `member`. As tarefas da organização de que ele era responsável ficam sem responsável. 409 `last_owner`; 404 `member_not_found`. |
| `DELETE /api/v1/organizations/:organizationId/membership` | A conta sai, com o email verificado ou não, e deixa de ser responsável pelas tarefas da organização. 409 `last_owner`. |
| `POST /api/v1/organizations/:organizationId/invitations` | Convida um email como `admin` ou `member`, no lugar do convite pendente dele, e registra o email do convite. 409 `already_member`; 503 `email_delivery_failed` depois de `POST /__invitations/fail-next`. |
| `GET /api/v1/organizations/:organizationId/invitations` | Uma página dos convites pendentes que não venceram, na ordem dos ids. Cada convite, aqui e no `POST`, traz `invitedBy` como `{ id, email, name, photoUrl }`, ou `null` quando quem o enviou excluiu a conta. |
| `DELETE /api/v1/organizations/:organizationId/invitations/:invitationId` | Cancela o convite, para um `owner` ou um `admin`. 404 `invitation_not_found` para outro id. |
| `GET /api/v1/organizations/:organizationId/tasks` | Uma página das tarefas da organização, por `?status=&q=&sort=&limit=&cursor=`: `q` é uma parte do título, sem diferença entre maiúsculas e minúsculas; `sort`, `newest` (o padrão), `oldest` ou `due`, com as sem prazo no fim e o id desempatando. O cursor é o texto opaco da API, que o `taskCursor()` de `fake-api.ts` monta para um teste. 400 para um status, uma ordenação, uma busca, um limite ou um cursor fora das regras, e para o cursor de outra ordenação. |
| `GET /api/v1/organizations/:organizationId/tasks/counts` | `{ all, todo, doing, done }` das tarefas que `?q=` acha, em qualquer status. |
| `POST /api/v1/organizations/:organizationId/tasks` | 201 com a tarefa nova: o título sem os espaços das pontas, `todo` por padrão, a conta em `author` e o membro de `assigneeId` em `assignee`. 400 `validation_error` para um campo fora das regras ou `null`; 409 `task_title_taken`; 422 `assignee_not_member` para um `assigneeId` que não é de um membro. |
| `GET /api/v1/organizations/:organizationId/tasks/:taskId` | A tarefa, ou 404 `task_not_found`, também para a de outra organização. 400 para um id que não é UUID. |
| `PATCH /api/v1/organizations/:organizationId/tasks/:taskId` | Muda os campos do corpo; `assigneeId: null` tira o responsável. 400 `validation_error` sem nenhum campo, ou com outro `null`; 404 `task_not_found`; 409 `task_title_taken`, salvo o título que a tarefa já tem; 422 `assignee_not_member`. |
| `DELETE /api/v1/organizations/:organizationId/tasks/:taskId` | 204, e a tarefa some. 404 `task_not_found`. |

As rotas de tarefas respondem, antes do resto e na ordem da API: 401 sem uma sessão válida, 403 `email_unverified` para uma conta não verificada e 404 `organization_not_found` para quem não é membro.

A autenticação tem estado: contas são criadas, sessões abrem e terminam, e emails são enviados. Como a API, a API falsa responde 403 a uma escrita (`POST`, `PATCH` ou `DELETE`) com `Origin` ou `Sec-Fetch-Site`: o servidor do web não deve repassá-los. As contas que existem desde o começo são as dos cenários das specs, em `FAKE_ACCOUNTS`: `ana@example.com` e `bia@example.com`, com o email verificado. A organização também: `FAKE_ORGANIZATION`, a Acme, de que `ana@example.com` é `owner`, desde 01/12/2026, sem nenhuma tarefa. As tarefas são as que o teste cria, pelo controle `POST /__tasks` ou pela rota de criação. As outras organizações são as que o teste cria, pelo controle `POST /__organizations` ou pela rota `POST /api/v1/organizations`. As contas de `FAKE_ACCOUNTS` começam sem nome: um teste que quer um nome o dá com `nameAccount()`. Toda pessoa respondida, o membro, o autor e o responsável de uma tarefa e quem enviou um convite, traz o `name`, `null` para uma conta sem nome, e o `photoUrl`, `null` para uma conta sem foto. As contas e as organizações começam sem foto e sem logo: um teste os dá com `setPhoto()` e `setLogo()`, ou pelas rotas de envio. As imagens ficam no "bucket" da própria API falsa, `GET /__images/<nome>.webp`, que serve a mesma imagem de amostra para qualquer nome: os testes do web não usam o RustFS. O cadastro sem convite cria a organização da conta, como a API: um teste que quer uma conta sem nenhuma, como o e2e da lista vazia, usa o `signUpWithoutOrganization()`. Um membro é um email e não precisa de conta: `caio@example.com` e `carla@example.com` entram nas listas sem fazer login. A API falsa apaga os convites como `admin` de quem transfere a propriedade, mas não os de quem é rebaixado pela mudança de papel, removido ou sai, o que a API faz. Ela também não registra os emails de aviso de remoção e de transferência.

Os testes a dirigem pelas rotas sob `/__`:

| Rota | Efeito |
|---|---|
| `POST /__state` com `{ "state" }` | O que a API inteira responde: `ok`; `database-down`, em que `/ready` responde o problema 503; `offline`, em que o socket fecha sem resposta, como com a API fora do ar. |
| `POST /__auth` com `{ "refuseNextLogin": true }` | O próximo login responde 429 `too_many_requests`. |
| `POST /__auth/revoke` | Encerra todas as sessões, como uma redefinição de senha. |
| `POST /__auth/unverify` com `{ "email" }` | O email da conta deixa de estar verificado. |
| `POST /__invitations` com `{ "email", "organizationId"?, "role"?, "expiresAt"?, "invitedBy"? }` | `ana@example.com` convida o email, por padrão para a Acme, como `member`, por 7 dias, no lugar do convite que ele já tinha. Com `"invitedBy": null`, é o convite de uma conta que foi excluída depois. Registra o email do convite e responde 201 `{ id, token }`. |
| `PATCH /__accounts` com `{ "email", "name"?, "role"?, "photoUrl"? }` | A conta passa a ter o nome, ou nenhum, com `null`; com `role`, `user` ou `admin`, o papel dela no sistema; com `photoUrl`, uma URL ou `null`, a foto dela em toda pessoa respondida. Com `role` ou `photoUrl`, o `name` pode faltar. 400 para um email sem conta. |
| `POST /__sessions` com `{ "email", "browser"?, "os"?, "lastActiveAt"? }` | Abre mais uma sessão da conta, como de outro navegador, com o navegador e o sistema que a API leria, e responde 201 `{ id, token }`. |
| `GET /__sessions` | Toda sessão, como `{ email, userAgent }`: o `User-Agent` com que veio o login dela, ou a troca de senha que a abriu. |
| `POST /__invitations/fail-next` | O email do próximo convite falha: a rota responde 503 `email_delivery_failed`, e nenhum convite fica. |
| `POST /__invitations/cancel` | Cancela todos os convites. |
| `POST /__invitations/limit` | O preview responde 429 `too_many_requests`, até o próximo `DELETE /__auth`. |
| `POST /__invitations/unavailable` | O preview responde 503, até o `DELETE /__invitations/unavailable`, que mantém os convites, ou o próximo `DELETE /__auth`. |
| `POST /__organizations` com `{ "name", "members": [{ "email", "role", "joinedAt"? }] }` | Cria uma organização com esses membros e responde 201 `{ id }`. Os ids crescem na ordem de criação, que é a ordem da lista. |
| `PATCH /__organizations` com `{ "name", "logoUrl" }` | A organização do nome passa a ter o logo, uma URL ou `null`: 204. 400 sem uma organização com esse nome. |
| `GET /__images/<nome>.webp` | O bucket: um WebP de 256×256, o mesmo para qualquer nome, em qualquer estado da API. 404 para outro caminho sob `/__images/`, como o `goneImageUrl()` de `support.ts`, uma imagem que não carrega. |
| `POST /__uploads/next` com `{ "status": 422 \| 503 }` ou `{ "delayMs" }` | O próximo envio, de uma foto ou de um logo, responde 422 `invalid_image` ou 503 `storage_unavailable`, ou responde depois de `delayMs`: vale uma vez, ou até o próximo `DELETE /__auth`. |
| `GET /__uploads/last` | Os bytes da última imagem recebida, com o `Content-Type` dela; 404 sem nenhuma. |
| `POST /__organizations/limit` | A próxima criação de uma organização responde 429 `too_many_requests`: vale uma vez, ou até o próximo `DELETE /__auth`. |
| `POST /__organizations/:id/members` com `{ "email", "role" }` | O email entra na organização com o papel. |
| `PATCH /__organizations/:id/members` com `{ "email", "role" }` | O membro passa a ter o papel, como se outra página o tivesse mudado. |
| `DELETE /__organizations/:id/members` com `{ "email" }` | O membro sai, como se outra página o tivesse tirado, e deixa de ser responsável pelas tarefas da organização. |
| `POST /__tasks` com `{ "title", "organizationId"?, "description"?, "status"?, "dueAt"?, "createdAt"?, "assignee"?, "author"? }` | Cria uma tarefa, por padrão da Acme, em `todo`, criada em 01/12/2026 por `ana@example.com`, ou pela conta do email `author`, ou, com `author: null`, por uma conta excluída, com o membro do email `assignee` como responsável, e responde 201 `{ id }`. Os ids crescem na ordem de criação; a lista mostra a mais nova primeiro. |
| `DELETE /__tasks/:id` | A tarefa some, como se outra página a tivesse excluído. |
| `GET /__tasks` | As tarefas de todas as organizações, cada uma com o `organizationId`. |
| `GET /__auth` | As sessões (`email`, `ended`), os emails enviados (`kind`, que é `email-verification`, `password-reset`, `password-changed`, `account-deleted` ou `invitation`; `to`; e `token`, salvo nos avisos de senha alterada e de conta excluída), os membros de cada organização (`organizationId`, `email`, `role`) e as requisições recebidas (`method`, `path`, `headers`). |
| `DELETE /__auth` | Esquece sessões, emails, convites, requisições, as contas, as organizações e as tarefas criadas, os membros que entraram na Acme, o pedido de `/__uploads/next` e a última imagem recebida. |

- **Num teste de unidade:** `startFakeApi()` sobe o servidor numa porta livre e devolve `url`, `setState(estado)` e `close()`. O `useFakeApi()`, de `test/unit-api.ts`, faz isso por um arquivo de specs.
- **Como processo** (`node test/fake-api.ts`): escuta na porta de `PORT` e, se `HOST` estiver definida, nesse endereço; o padrão é `127.0.0.1`.
- **Num e2e:** o Playwright sobe o arquivo como processo, e o teste usa as funções de `test/e2e/support.ts`, no endereço de `FAKE_API_URL`.
- Uma rota nova da API que o web passa a chamar ganha a sua resposta aqui, com o tipo do schema, e uma linha no comentário do topo do arquivo, que lista as rotas e os controles. O contrato em si não é testado contra a API falsa: quem o garante são os tipos gerados e o check do documento no CI.
- O arquivo só importa tipos do `schema.d.ts`: o teste de fumaça o roda sozinho num container, sem o resto do repositório.

## Jornadas

Um teste de jornada percorre um fluxo inteiro como o usuário, num navegador, com o build de produção do web e o da API, um PostgreSQL, um servidor de email (Mailpit) e um bucket (RustFS) de verdade. Ele pega o que a API falsa não mostra: um contrato que os dois lados entendem de modos diferentes, um link de email errado, uma migration que falta.

| Arquivo | Jornada |
|---|---|
| `sign-up.journey-spec.ts` | Cadastrar-se e confirmar o email pelo link recebido |
| `invitation.journey-spec.ts` | Convidar uma pessoa, que cria a conta pelo link do email e entra na organização |
| `task.journey-spec.ts` | Criar uma tarefa e concluí-la |

São só três. Os erros e as variações desses fluxos ficam nas outras camadas, e uma jornada nova é uma decisão a tomar com o usuário.

```bash
pnpm test:journey
```

O comando constrói os dois apps e roda `apps/web/test/journey/run.ts`, que:

1. sobe os containers de `apps/web/test/journey/compose.yml`, com um nome de projeto próprio de cada execução, `journey-<sufixo>`;
2. aplica as migrations e sobe a API e o web em portas livres;
3. roda o Playwright com `apps/web/test/journey/playwright.config.ts`, com 1 worker;
4. encerra os dois servidores e remove os containers com os dados, também quando um teste falha ou com o Ctrl-C.

- **Nada do ambiente de desenvolvimento é usado.** O `run.ts` não usa o `docker-compose.yml` da raiz nem lê um `.env`: ele passa à API e ao web o ambiente inteiro, com os endereços dos containers das jornadas. O ambiente de desenvolvimento pode ficar de pé.
- **As imagens são as do `docker-compose.yml`.** Ao mudar a versão de uma, mude nos dois arquivos.
- **Uma variável nova e obrigatória da API** entra também no `apiEnv` de `run.ts`. Sem ela, o comando para nas migrations e mostra qual falta.
- **Cada jornada começa do zero.** O `emptyStack()`, de `support.ts`, apaga todas as contas e todos os emails antes de cada teste. A ordem dos arquivos não importa, e uma nova tentativa no CI não encontra a conta da anterior.
- **Não há atalho de login.** O `signIn()` dos e2e fala com a API falsa e não serve aqui: a conta é criada pelo formulário, com `signUpAndConfirm()`. As funções de `test/e2e/support.ts` que só mexem na página servem.
- **O email é lido no Mailpit**, por `linkEmailedTo(email)`, de `mailbox.ts`: espera o email chegar e devolve o link do mais recente.
- **O limite de cadastros por IP não atrapalha execuções seguidas.** A API o guarda na memória, e cada execução sobe uma API nova.
- **Quando uma jornada falha**, o comando mostra o fim do log da API e o do web depois do relatório do Playwright.

## Imagem

O teste de fumaça da imagem de produção, `apps/web/test/image/smoke.sh`, usa a mesma API falsa, num container. Veja [Entrega](../../reference/entrega.md#teste-de-fumaça-do-web).

## No CI

Os e2e do web rodam em quatro jobs ao mesmo tempo, `Test (e2e web 1/4)` a `Test (e2e web 4/4)`. Cada um instala o Chromium do Playwright, sobe o seu servidor do web e a sua API falsa e roda uma parte da suíte, com `--shard=N/4` e 1 worker.

A divisão é por arquivo, porque o `playwright.config.ts` não liga o `fullyParallel`: um arquivo novo entra numa parte sem configuração e pode mudar outros de parte. Como rodar uma parte na própria máquina e como mudar o número de partes estão em [Entrega](../../reference/entrega.md#partes-do-e2e-do-web).

As jornadas rodam num job próprio, `Test (journey)`, também quando só a API muda; veja [Entrega](../../reference/entrega.md#jornadas).
