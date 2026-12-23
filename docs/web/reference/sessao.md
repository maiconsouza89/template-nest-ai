# Sessão do web

Referência de como o web sabe quem está logado: o cookie, o módulo `apps/web/src/lib/session/`, a rota `/session/end`, o proxy, as rotas públicas, o parâmetro `next` e o que o web manda à API. O porquê está no [ADR 0023](../../adr/0023-guardar-a-sessao-do-navegador-no-banco-da-api.md) e em [Por que a sessão fica no banco da API](../explanation/por-que-a-sessao-fica-no-banco-da-api.md).

A sessão é da API: ela a guarda no banco e decide se ainda vale. O web só guarda o token dela num cookie e o repassa a cada chamada. A sessão termina depois de 1 dia sem uso, 7 dias depois do login, no logout ou numa redefinição de senha; veja [Autenticação da API](../../api/reference/autenticacao.md#sessão).

## Cookie

O cookie da sessão é o `__Host-Http-session`. O web guarda mais um, o `__Host-Http-organization`, com a organização ativa, que não diz nada sobre a sessão; veja [Organização ativa](organizacao-ativa.md#cookie).

| Atributo | Valor | Por quê |
|---|---|---|
| Valor | O token da sessão, como a API o grava no `__Host-sid` do login | Opaco: não carrega dados, e a API guarda só o SHA-256 dele. Sem criptografia, como pede o OWASP para um identificador de sessão. |
| `HttpOnly` | sim | O JavaScript do navegador não lê o cookie. O prefixo `__Host-Http-` faz o navegador recusá-lo sem esse atributo. |
| `Secure` | sim | Só trafega por HTTPS. O Chromium e o Firefox também o aceitam em `http://localhost`. |
| `SameSite` | `Lax` | Com `Strict`, quem chega por um link de email pareceria deslogado. |
| `Path` | `/` | |
| `Domain` | ausente | Exigência do prefixo `__Host-`. |
| `Max-Age` | O `Max-Age` do `Set-Cookie` da API no login: os 7 dias da expiração absoluta | O cookie não vive mais que a sessão. Não é regravado depois do login. |

- O cookie não muda enquanto a sessão dura. Quem estende a sessão a cada uso é a API, no banco; o web só grava o cookie no login e o apaga no logout ou quando a API recusa a sessão.
- O prefixo `__Host-` faz o navegador recusar o cookie sem `Secure`, com `Domain` ou com outro `Path`. Por isso o web apaga o cookie regravando-o com os mesmos atributos e `Max-Age=0`: o `cookies().delete()` do Next escreve um `Set-Cookie` sem `Secure`, que o navegador ignora.
- **HTTP fora do `localhost`:** o navegador descarta o cookie, e o login volta à página de login sem erro. Abrir o `pnpm web:dev` pelo IP da máquina, de outro aparelho, cai nesse caso. O Safari pode recusar o cookie também em `http://localhost`.

## Para a API

Toda chamada que o servidor do web faz à API sai do [`getRequestApi()`](cliente-da-api.md#getrequestapi). Com a sessão, ela leva só três headers do navegador:

| Header | Valor | Por quê |
|---|---|---|
| `Cookie` | `__Host-sid=<token>`, o cookie que a API lê | A API autentica pelo [`SessionCookieProvider`](../../api/reference/autenticacao.md#sessão), que só lê cookie. |
| `X-Forwarded-For` | O que o web recebeu | O [limite por IP](../../api/reference/pipeline-http.md#limites) da API vê o usuário, e não o web. |
| `User-Agent` | O do navegador, cortado em 512 caracteres | A sessão que a API abre guarda o navegador e o sistema de quem entrou, e não os do servidor do web; veja [`User-Agent`](#user-agent). |

- **Nada mais do navegador vai à API**, em especial o `Origin` e o `Sec-Fetch-Site`. A API recusa com 403 uma escrita que traga um deles de outro site (`app.enableCsrfProtection()`); o `fetch` do servidor não manda nenhum dos dois, e a chamada passa.
- O contrato do cookie da API fica em `apps/web/src/lib/api/session-cookie.ts`: o nome `__Host-sid`, o que vale como token e a leitura do `Set-Cookie` de uma chamada que abre sessão, o login ou a troca de senha, pelo `issuedSessionOf()`.
- **Token.** O web aceita no cookie só base64url de até 512 caracteres, o que cabe sem risco num header `Cookie`. Se o token é válido, quem diz é a API.

## `src/lib/session/`

Todos os arquivos que leem cookie ou chamam a API são `server-only`.

| Arquivo | O que exporta |
|---|---|
| `cookie.ts` | O nome e os atributos do cookie, `EXPIRED_SESSION_COOKIE` e `sessionStateOf()`, a leitura do proxy; e o nome, a validade e o `EXPIRED_ORGANIZATION_COOKIE` do cookie da organização ativa. Não conhece o Next. |
| `session.ts` | `getSessionToken()`, `writeSession()` e `deleteSession()`, sobre o `cookies()` do Next. |
| `current-user.ts` | `getAuthenticatedApi()`, `fetchUser()`, `getCurrentUser()` e `endRefusedSession()`. |
| `end-session.ts` | `dropRefusedSession()`, de `/session/end`. |
| `sign-in.ts` | `signIn()` e `openSession()`. |
| `sign-out.ts` | `signOut()`. |
| `safe-next.ts` | `safeNext()`, `loginPath()`, `endSessionPath()` e o destino padrão do login. Funções puras. |
| `route-access.ts` | `decideRouteAccess()`, a decisão do proxy. Função pura. |
| `active-organization.ts` | `readActiveOrganization()`, `writeActiveOrganization()`, `deleteActiveOrganization()`, `syncActiveOrganization()` e `resetActiveOrganization()`; veja [Organização ativa](organizacao-ativa.md). |
| `active-organization-choice.ts` | `activeOrganizationOf()` e `organizationToKeep()`, a decisão da organização ativa. Funções puras. |

| Função | O que faz | Chama a API |
|---|---|---|
| `getSessionToken()` | O token do cookie, sem chamar a API. `null` sem cookie, ou com um que não tem a forma de um token. Só diz que o navegador entrou. | não |
| `getCurrentUser(next)` | A conta da sessão, por `GET /users/me`, ou um redirect: para o login sem sessão, e para `/session/end` quando a API a recusa (401). É a checagem que toda página e toda Server Action fechada fazem. | sim |
| `getAuthenticatedApi()` | O [cliente da API](cliente-da-api.md#getrequestapi) com a sessão. `null` sem sessão. | não |
| `fetchUser(token)` | A conta da sessão do token, uma vez por renderização (`cache()` do React). `null` quando a API responde 401; lança quando ela não responde ou responde outro erro. | sim |
| `endRefusedSession(next)` | O que uma Server Action faz quando a API responde 401: apaga o cookie e vai para o login, que volta ao `next`. | não |
| `dropRefusedSession()` | Pergunta à API pela sessão e apaga o cookie só se ela a recusar (401). Devolve se o navegador continua logado. Lança quando a API não responde. | sim |
| `signIn(credentials)` | O login: chama `POST /auth/login` com a sessão que o navegador já tinha, que a API encerra, e grava o cookie da nova. | sim |
| `openSession(api, credentials)` | A chamada de `signIn()`: a sessão do `Set-Cookie` da API, ou a recusa dela. | sim |
| `signOut()` | Encerra a sessão na API (`POST /auth/logout`) e apaga o cookie **mesmo se a API falhar**. Espera a API por até 3 s. | sim |
| `writeSession(session)` | Grava o cookie de uma sessão que a API abriu: a do login, ou a que a [troca de senha](paginas-de-conta.md#trocar-a-senha) devolve no lugar da anterior. | não |
| `deleteSession()` | Apaga o cookie. É o que a [exclusão da conta](paginas-de-conta.md#aba-zona-de-perigo) faz depois do 204, sem chamar o logout: a API já encerrou as sessões. | não |

- `signIn()`, `signOut()`, `writeSession()`, `deleteSession()`, `endRefusedSession()` e `dropRefusedSession()` só funcionam onde o Next deixa gravar cookie: numa Server Action ou num Route Handler. Um Server Component não grava.
- As chamadas a `GET /users/me` de uma renderização, a do menu da conta e a da página, viram uma só (`cache()` do React, pelo token).

## Sessão recusada

A API pode encerrar a sessão sem o web saber: por 1 dia sem uso, pelos 7 dias desde o login, por uma redefinição de senha em outro aparelho. O cookie continua no navegador, e o proxy, que só olha o cookie, o deixa passar. Quem descobre é a primeira chamada à API, que responde 401.

| Onde a API responde 401 | O que o web faz |
|---|---|
| Uma página fechada, por `getCurrentUser()` | Redireciona para `/session/end?next=<página>`: uma página não apaga cookie. |
| Uma Server Action fechada | `endRefusedSession(next)`: apaga o cookie e vai para `/login?next=<next>`. Sem passar por `/session/end`. |
| O menu da conta (`UserMenu`), no menu lateral | Não aparece. A página, que é fechada, leva a `/session/end`, que apaga o cookie. |
| O Início (`HomeGreeting`) | Redireciona para `/session/end?next=%2F`, como `getCurrentUser()`. |

Com a API fora do ar, o menu da conta aparece sem o email, e o logout continua funcionando; o Início mostra a saudação sem o email. Veja [Shell](shell.md#menu-da-conta).

### `/session/end`

`GET /session/end?next=` (`apps/web/src/app/session/end/route.ts`) é pública para o proxy.

| Situação | Resposta |
|---|---|
| Sem sessão | Redireciona para `/login?next=<next>`. |
| A API recusa a sessão (401) | Apaga o cookie e redireciona para `/login?next=<next>`. |
| A API aceita a sessão | Redireciona para o `next` e não mexe no cookie. |
| A API não responde em 5 s | 503 em texto, com o cookie como estava. Recarregar tenta de novo. |

- **Pergunta antes de apagar.** Um link de outro site para `/session/end` não desloga ninguém: com a sessão válida, a rota só volta ao `next`.
- O `next` passa por [`safeNext()`](#parâmetro-next).

## Proxy

`apps/web/src/proxy.ts` roda antes de toda rota, menos `/_next/static`, `/_next/image`, `favicon.ico`, `sitemap.xml` e `robots.txt`. Ele faz só a checagem otimista: lê o cookie, sem chamar a API, e decide com `decideRouteAccess()`.

| Rota | Sem sessão | Com sessão |
|---|---|---|
| Pública: `/health`, `/session/end`, `/verify-email`, `/forgot-password`, `/reset-password` e `/accept-invitation` | passa | passa |
| Só sem sessão: `/login`, `/register` e `/register/invitation` | passa | uma navegação (`GET`) vai para o `next` da URL, ou para `/account` sem ele |
| Qualquer outra | vai para `/login?next=<caminho e query>` | passa |

- **Fechado por padrão.** Uma rota é pública só quando está na lista de `route-access.ts`, com o caminho exato. Uma página nova já nasce fechada; veja [Proteger uma página](../how-to/proteger-uma-pagina.md).
- **Arquivos de `public/`** são rotas como as outras: fechados, salvo se entrarem na lista ou no `matcher` do proxy.
- **"Com sessão" é só a forma do cookie.** Um cookie com algo que não é um token vale como "sem sessão", e a resposta manda o navegador apagá-lo. Se a sessão do token ainda vale, quem diz é a API, na página.
- **Uma rota só sem sessão vai para o `next`.** Com um cookie de uma sessão que a API já encerrou, `/login?next=/tasks` vai para `/tasks`, que a manda a `/session/end` e de volta a `/login?next=/tasks`, já sem o cookie. Ir para `/account` perderia o destino.
- **O `POST` de `/login` e de `/register` passa com sessão.** O formulário de uma aba aberta antes do login ainda chega à Server Action, cujo login encerra na API a sessão que substitui.
- **`/verify-email`** é pública porque o link do email é aberto com ou sem sessão; veja [Páginas de conta](paginas-de-conta.md#verificar-o-email).
- **`/forgot-password` e `/reset-password`** são públicas, e não só para quem não tem sessão: quem esqueceu a senha não precisa sair antes, e o link do email é aberto com ou sem sessão. Veja [Páginas de conta](paginas-de-conta.md#esqueci-a-senha).
- **`/accept-invitation`** é pública: a página decide pelo preview do convite e pela sessão. Veja [Páginas de conta](paginas-de-conta.md#aceitar-convite).
- **`/register?invitation=`** chega ao proxy como `/register`: o rewrite para `/register/invitation` roda depois dele. `/register/invitation` entra na lista só para quem digita esse caminho. Veja [Páginas de conta](paginas-de-conta.md#cadastro-a-convite).
- **Os route groups `(auth)` e `(app)`** não mudam o acesso: o proxy vê a URL, sem o grupo, e as páginas de `(auth)` têm acessos diferentes, umas só sem sessão, outras públicas. A lista de `route-access.ts` continua sendo a fonte.
- **`/` é fechada:** sem sessão, o proxy leva a `/login?next=%2F`. O Início fica no [shell](shell.md#início).
- O proxy não substitui a checagem real: ele só olha o cookie. Quem confere com a API é `getCurrentUser()`.

## Login e logout

O login fica em `apps/web/src/features/auth/login/actions.ts`, e o logout, em `apps/web/src/features/auth/user-menu/actions.ts`.

| Ação | Passos |
|---|---|
| `login` | Confere a forma dos campos com Zod. Chama `signIn()`. Se a API aceitar, escolhe de novo a organização ativa, com `resetActiveOrganization()`, e redireciona para o `next`. |
| `logout` | Chama `signOut()`, apaga o cookie da organização ativa, com `deleteActiveOrganization()`, e redireciona para o login que volta ao Início, `/login?next=%2F`. |

- **Contra fixação de sessão**, o login leva à API o cookie da sessão que o navegador já tinha: a API a encerra ao abrir a nova, e o web grava o cookie novo. Um login recusado não mexe na sessão que o navegador tinha.
- O cadastro, que entra em seguida, faz o mesmo pelo `signIn()`; veja [Páginas de conta](paginas-de-conta.md#cadastro).
- **O login não confia no cookie da organização ativa que o navegador já tinha:** ele pode ser de outra sessão. Com uma organização só, ela vira a ativa; com várias, a página de destino abre o modal de escolha. Veja [Quando a organização ativa muda](organizacao-ativa.md#quando-a-organização-ativa-muda).
- Com a API travada, o logout espera até 3 s antes de apagar o cookie. A sessão que ficou na API termina quando vencer.
- Os erros do formulário seguem o [padrão de erros](componentes.md#erros-de-formulário).
- **A troca de senha mantém a sessão deste navegador.** A API encerra as outras sessões da conta e devolve, no `Set-Cookie`, a deste navegador sob um token novo, que a ação grava com `writeSession()`. Se a resposta vier sem ele, a ação apaga o cookie e vai para o login.
- **A exclusão da conta apaga o cookie** e vai para `/login?notice=account-deleted`.

## Parâmetro `next`

`safeNext()` reduz o `next` do login, de `/session/end` e das rotas só sem sessão a um caminho do próprio web. Qualquer outro valor vira `/account`.

| Valor | Resultado |
|---|---|
| `/tasks?page=2` | aceito |
| Vazio, ausente, ou sem `/` no começo (`https://evil.example.com`) | `/account` |
| Começa com `//` | `/account` |
| Tem `\` ou um caractere de controle (tab, quebra de linha) | `/account`: o navegador lê `\` como `/` e remove os de controle |
| Vira `//...` depois de normalizado (`/.//evil.example.com`) | `/account` |

- Quem valida é quem redireciona: a Server Action de login, `/session/end` e o proxy. As páginas só escrevem o `next`, com `loginPath()` e `endSessionPath()`.
- O `next` chega à ação num campo escondido, que o navegador preenche da URL. Sem JavaScript, a ação o lê do header `Referer`.

## `X-Forwarded-For`

Toda chamada do web à API repete o `X-Forwarded-For` que o web recebeu, inclusive as públicas, como o login.

- Sem o header, a API vê um cliente só, o web, e o [limite por IP](../../api/reference/pipeline-http.md#limites) dela vale para todos os usuários juntos.
- A API só usa o header se confiar no web, pelo `TRUST_PROXY`; veja [Rodar a imagem de produção](../how-to/rodar-a-imagem-de-producao.md#em-produção).
- Sem um proxy na frente, o servidor do Next preenche o header com o endereço da conexão.

## `User-Agent`

Toda chamada do web à API repete o `User-Agent` que o navegador mandou ao web, cortado em 512 caracteres, que é o que a API guarda.

- Sem o header, toda sessão que a API abre seria a do servidor do web: um dispositivo desconhecido na lista de [sessões ativas](paginas-de-conta.md#sessões-ativas).
- A API lê dele o navegador e o sistema de cada sessão; veja [Autenticação](../../api/reference/autenticacao.md).
- Uma requisição sem `User-Agent` não ganha um: o header só vai quando o navegador o mandou.

## Testes

| O quê | Onde |
|---|---|
| O `X-Forwarded-For` e o `User-Agent` repassados, e o corte em 512 caracteres | `src/lib/api/request-api.spec.ts` |
| O contrato do cookie da API: o que vale como token, o header `Cookie` e a leitura do `Set-Cookie` | `src/lib/api/session-cookie.spec.ts` |
| `openSession()` contra a [API falsa](testes.md#api-falsa): a sessão do `Set-Cookie`, a sessão anterior encerrada, a recusa e a API fora do ar | `src/lib/session/sign-in.spec.ts` |
| `safeNext()`, `loginPath()` e `endSessionPath()` | `src/lib/session/safe-next.spec.ts` |
| A decisão do proxy, caso a caso | `src/lib/session/route-access.spec.ts` |
| As ações do login e do logout: o cookie gravado e a validade dele, o `next`, a sessão que o navegador já tinha, cada recusa e a API fora do ar | `src/features/auth/login/actions.spec.ts` e `src/features/auth/user-menu/actions.spec.ts` |
| O login e o logout no navegador: o caminho feliz, a senha errada, o cookie adulterado, sem JavaScript, e a acessibilidade | `test/e2e/auth.e2e-spec.ts` |
| A sessão no navegador: o que vai à API, o cookie que não muda, a sessão recusada numa página, no Início e no login, e `/session/end` | `test/e2e/session.e2e-spec.ts` |
