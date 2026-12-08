# Sessão do web

Referência de como o web sabe quem está logado: o cookie, o módulo `apps/web/src/lib/session/`, a renovação, o proxy, as rotas públicas, o parâmetro `next` e o `X-Forwarded-For`. O porquê das escolhas está no [ADR 0021](../../adr/0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md) e em [Por que a sessão renova uma troca por vez](../explanation/por-que-a-sessao-renova-uma-troca-por-vez.md).

A sessão dura o mesmo que o refresh token da API: 30 dias a partir da última renovação, até o teto de 90 dias da família. O access token dura 15 minutos, e o web o renova sem o usuário perceber.

## Cookie

O web guarda um cookie só, `__Host-Http-session`.

| Atributo | Valor | Por quê |
|---|---|---|
| Valor | Um JWE do [`jose`](https://github.com/panva/jose), com `alg: 'dir'` e `enc: 'A256GCM'` | Os tokens ficam criptografados: quem lê o cookie não os vê, e quem o altera o invalida. |
| `HttpOnly` | sim | O JavaScript do navegador não lê o cookie. |
| `Secure` | sim | Só trafega por HTTPS. O Chromium e o Firefox também o aceitam em `http://localhost`. |
| `SameSite` | `Lax` | Com `Strict`, quem chega por um link de email pareceria deslogado. |
| `Path` | `/` | |
| `Domain` | ausente | Exigência do prefixo `__Host-`. |
| `Max-Age` | 30 dias, contados de novo a cada renovação | O mesmo prazo do refresh token: sem ele, a sessão não se renova. |

O que o JWE guarda:

| Campo | Conteúdo |
|---|---|
| `accessToken` | O JWT que o web manda à API em `Authorization: Bearer`. |
| `refreshToken` | O token que renova a sessão e que revoga a família no logout. |
| `accessExpiresAt` | Quando o access token vence, em segundos desde 1970. |
| `iat` | Quando os tokens foram emitidos: no login ou na última renovação. |
| `exp` | Quando a sessão termina se não for renovada: 30 dias depois do `iat`. |

- Os 30 dias são a constante `SESSION_TTL_SECONDS`, de `renewal.ts`, que repete o `REFRESH_TOKEN_TTL` de `apps/api/src/config/auth.config.ts`: a API não diz o prazo do refresh token na resposta. Ao mudar um, mude o outro.
- A chave é a [`SESSION_SECRET`](configuracao.md#variáveis-de-ambiente), o base64 de 32 bytes. Trocá-la desloga todo mundo. Trocar sem deslogar exigiria aceitar a chave anterior junto com a nova, pela função que escolhe a chave no `jwtDecrypt`, do `jose`; o web ainda não faz isso.
- O prefixo `__Host-` faz o navegador recusar o cookie sem `Secure`, com `Domain` ou com outro `Path`. Por isso o web apaga o cookie regravando-o com os mesmos atributos e `Max-Age=0`: o `cookies().delete()` do Next escreve um `Set-Cookie` sem `Secure`, que o navegador ignora.
- **HTTP fora do `localhost`:** o navegador descarta o cookie, e o login volta à página de login sem erro. Abrir o `pnpm web:dev` pelo IP da máquina, de outro aparelho, cai nesse caso. O Safari pode recusar o cookie também em `http://localhost`.

## `src/lib/session/`

Todos os arquivos que leem cookie ou ambiente são `server-only`.

| Arquivo | O que exporta |
|---|---|
| `cookie.ts` | O nome e os atributos do cookie, `sealSession()` e `unsealSession()`. Não conhece o Next. |
| `session.ts` | `getSession()`, `createSession()`, `writeSession()` e `deleteSession()`, sobre o `cookies()` do Next. |
| `current-user.ts` | `getAuthenticatedApi()`, `findCurrentUser()`, `getCurrentUser()` e `redirectRefusedSession()`. |
| `renew-session.ts` | `renewSession()`, com o single-flight das trocas. |
| `renewal.ts` | A decisão de renovar: `isAccessTokenDue()`, `wasJustIssued()`, `shouldRenew()`, `sessionOf()` e os prazos. Funções puras. |
| `single-flight.ts` | `createSingleFlight()`: uma tarefa por chave de cada vez, com o resultado guardado por um tempo. Não conhece a sessão. |
| `revoke-session.ts` | `revokeSession()`. |
| `safe-next.ts` | `safeNext()`, `loginPath()`, `refreshPath()` e o destino padrão do login. Funções puras. |
| `route-access.ts` | `decideRouteAccess()`, a decisão do proxy. Função pura. |

| Função | O que faz | Chama a API |
|---|---|---|
| `getSession()` | Lê e descriptografa o cookie, uma vez por valor em cada renderização. Devolve `null` sem cookie, ou com um que não se descriptografa ou venceu. Só diz que o navegador entrou. | não |
| `getCurrentUser(next)` | A conta da sessão, por `GET /users/me`, ou um redirect: para o login sem sessão, e para `/session/refresh` com o access token [na hora de renovar](#quando-renovar) ou recusado pela API. É a checagem que toda página e toda Server Action fechada fazem. | sim |
| `getAuthenticatedApi(next)` | O [cliente da API](cliente-da-api.md#getrequestapi) com o access token da sessão. `null` sem sessão. Com o access token na hora de renovar, redireciona para `/session/refresh`. | não |
| `redirectRefusedSession(next)` | O que uma página faz quando a API responde 401 a uma chamada do `getAuthenticatedApi()`: vai para `/session/refresh`, ou para o login com `reauth=1` se os tokens são de menos de 30 s atrás. | não |
| `findCurrentUser()` | A conta da sessão, para quem só a mostra: não redireciona nem renova. `null` sem sessão, quando a API responde 401 e enquanto o access token está na hora de renovar. Lança quando a API não responde ou responde outro erro. | sim |
| `renewSession()` | A sessão com um access token dentro do prazo: se está na hora, troca o refresh token e regrava o cookie. `null` sem sessão, ou quando a API recusa o refresh token, e aí apaga o cookie. Lança quando a API não responde. | sim |
| `createSession(tokens)` | Grava o cookie de uma sessão nova. | não |
| `writeSession(session)` | Grava o cookie de uma sessão já montada. Quem a usa é a renovação. | não |
| `deleteSession()` | Apaga o cookie. | não |
| `revokeSession()` | Renova a sessão, se está na hora, e revoga na API a família de refresh tokens dela (`POST /auth/logout`). Nunca lança: com a API fora do ar, a sessão termina só no navegador. | sim |

- `renewSession()`, `createSession()`, `writeSession()`, `deleteSession()` e `revokeSession()` só funcionam onde o Next deixa gravar cookie: numa Server Action ou num Route Handler. Um Server Component não grava.
- As duas chamadas a `GET /users/me` de uma renderização, a do cabeçalho e a da página, viram uma só (`cache()` do React, pelo access token).

## Renovação

O web troca o refresh token por um par novo (`POST /auth/refresh`) e regrava o cookie, com mais 30 dias. O usuário não vê nada além de, no máximo, um redirecionamento.

### Quando renovar

`isAccessTokenDue()` decide, antes de qualquer chamada à API:

| Access token | Renova |
|---|---|
| Venceu | sim |
| Falta menos de 60 s | sim |
| Falta 60 s ou mais | não |

A margem nunca passa da metade da vida do token. Com um access token de 1 minuto ou menos, a regra dos 60 s o daria como vencido assim que fosse emitido, e a renovação não teria fim.

### Onde a renovação roda

Uma página não grava cookie, e o proxy não chama a API. A troca roda em três lugares:

| Onde | Quando | Como |
|---|---|---|
| `GET /session/refresh?next=` (Route Handler) | Uma página fechada encontra o access token na hora de renovar, ou a API o recusa (401) | `getCurrentUser()` e `getAuthenticatedApi()` redirecionam para lá. A rota renova, grava o cookie e redireciona para o `next`, validado por [`safeNext()`](#parâmetro-next). |
| Server Action fechada | A ação começa com o access token na hora de renovar | A ação chama `renewSession()` no começo, e segue com o token novo. Sem redirecionamento: ele jogaria fora o formulário enviado. |
| Cabeçalho de uma página pública | A página é aberta com o access token na hora de renovar | O `UserMenu` rende o `SessionRenewer`, que chama a Server Action `renew` uma vez e depois o `router.refresh()`, que rende o cabeçalho de novo, com o email. Sem JavaScript, o cabeçalho fica sem o email até uma página fechada renovar. |

`/session/refresh`:

| Situação | Resposta |
|---|---|
| Sem sessão | Redireciona para `/login?next=<next>`. |
| A API troca o refresh token | Grava o cookie novo e redireciona para o `next`. |
| A API recusa o refresh token (401 `invalid_refresh_token`) | Apaga o cookie e redireciona para `/login?next=<next>`. É o que acontece depois de uma redefinição de senha em outro aparelho. |
| Os tokens são de menos de 30 s atrás e o access token está no prazo | Não troca: outra requisição do navegador acabou de renovar. Redireciona para o `next`. |
| A API não responde em 10 s | 503 em texto, com o cookie como estava. Recarregar tenta de novo. |

- A rota é pública para o proxy, e aceita `GET` porque só mexe na sessão do cookie que recebe.
- Ela renova também um access token dentro do prazo, quando os tokens têm mais de 30 s: é para onde vai a página cuja chamada a API recusou.
- **401 logo depois de renovar.** Se a API recusa um access token emitido há menos de 30 s, `redirectRefusedSession()` manda ao login com `reauth=1`, e não de novo a `/session/refresh`: renovar duas vezes seguidas não teria fim.

### Uma troca por vez

A API revoga a família de um refresh token que recebe duas vezes. `renewSession()` passa toda troca por um single-flight em memória, com o refresh token como chave:

- as chamadas que chegam durante uma troca esperam por ela e recebem a mesma sessão;
- o resultado fica guardado por 30 s, para as requisições que ainda trazem o cookie anterior;
- uma falha (a API não respondeu) chega a todos que esperavam e não fica guardada: a próxima chamada tenta de novo;
- o mapa fica no `globalThis`, porque o bundler pode carregar o módulo uma vez para os Route Handlers e outra para as páginas.

**Uma troca que o navegador não recebe custa a sessão.** Se a API troca o token e a resposta não chega ao navegador (o web desistiu aos 10 s, ou a aba fechou no meio), o cookie fica com um refresh token gasto. Dentro dos 30 s, a próxima requisição recebe o resultado guardado; depois, a API vê um reuso, e o usuário faz login de novo. Só uma janela de tolerância na API resolveria, e ela depende do `@nestjs/authentication`; veja [Por que a sessão renova uma troca por vez](../explanation/por-que-a-sessao-renova-uma-troca-por-vez.md#com-várias-instâncias).

**Só vale dentro de uma instância do web.** Com mais de uma, o load balancer precisa de sticky session; veja [Rodar a imagem de produção](../how-to/rodar-a-imagem-de-producao.md#em-produção).

## Proxy

`apps/web/src/proxy.ts` roda antes de toda rota, menos `/_next/static`, `/_next/image`, `favicon.ico`, `sitemap.xml` e `robots.txt`. Ele faz só a checagem otimista: descriptografa o cookie, sem chamar a API, e decide com `decideRouteAccess()`.

| Rota | Sem sessão | Com sessão |
|---|---|---|
| Pública: `/`, `/health`, `/session/refresh`, `/verify-email`, `/forgot-password`, `/reset-password` e `/accept-invitation` | passa | passa |
| Só sem sessão: `/login`, `/register` e `/register/invitation` | passa | uma navegação (`GET`) vai para `/account` |
| Qualquer outra | vai para `/login?next=<caminho e query>` | passa |

- **Fechado por padrão.** Uma rota é pública só quando está na lista de `route-access.ts`, com o caminho exato. Uma página nova já nasce fechada; veja [Proteger uma página](../how-to/proteger-uma-pagina.md).
- **Arquivos de `public/`** são rotas como as outras: fechados, salvo se entrarem na lista ou no `matcher` do proxy.
- **Cookie inválido.** Um cookie que não se descriptografa, ou vencido, vale como "sem sessão", e a resposta manda o navegador apagá-lo.
- **O proxy não renova.** Com o access token vencido e o cookie dentro dos 30 dias, a sessão existe e a requisição passa: quem renova é a página, pelo redirecionamento.
- **O `POST` de `/login` e de `/register` passa com sessão.** O formulário de uma aba aberta antes do login ainda chega à Server Action, que revoga a sessão que substitui.
- **`/verify-email`** é pública porque o link do email é aberto com ou sem sessão; veja [Páginas de conta](paginas-de-conta.md#verificar-o-email).
- **`/forgot-password` e `/reset-password`** são públicas, e não só para quem não tem sessão: quem esqueceu a senha não precisa sair antes, e o link do email é aberto com ou sem sessão. Veja [Páginas de conta](paginas-de-conta.md#esqueci-a-senha).
- **`/accept-invitation`** é pública: a página decide pelo preview do convite e pela sessão. Veja [Páginas de conta](paginas-de-conta.md#aceitar-convite).
- **`/register?invitation=`** chega ao proxy como `/register`: o rewrite para `/register/invitation` roda depois dele. `/register/invitation` entra na lista só para quem digita esse caminho. Veja [Páginas de conta](paginas-de-conta.md#cadastro-a-convite).
- **`reauth`.** `/login?...&reauth=1` passa mesmo com sessão. É para onde `getCurrentUser()` manda quando o cookie se descriptografa mas a API recusa um access token recém-emitido: sem isso, o proxy devolveria o login para `/account`, sem fim.
- **O route group `(auth)`** não muda o acesso: o proxy vê a URL, sem o grupo, e as páginas dele têm acessos diferentes, umas só sem sessão, outras públicas. A lista de `route-access.ts` continua sendo a fonte.
- O proxy não substitui a checagem real: ele só olha o cookie. Quem confere com a API é `getCurrentUser()`.

## Login e logout

O login fica em `apps/web/src/features/auth/login/actions.ts`, e o logout, em `apps/web/src/features/auth/user-menu/actions.ts`.

| Ação | Passos |
|---|---|
| `login` | Confere a forma dos campos com Zod. Chama `POST /auth/login`. Se a API aceitar: revoga a sessão que o navegador já tinha, grava o cookie novo e redireciona para o `next`. |
| `logout` | Renova a sessão, se está na hora, revoga-a na API, apaga o cookie **mesmo se a API falhar** e redireciona para `/`. |
| `renew` | Renova a sessão, se está na hora. É a ação do `SessionRenewer`, do cabeçalho. Nunca lança. |

- O logout renova antes porque `POST /auth/logout` exige um access token dentro do prazo. Com a API travada, ele espera até 10 s pela renovação e 3 s pela revogação antes de apagar o cookie.
- Um login recusado não mexe na sessão que o navegador já tinha.
- O login sempre grava um cookie novo, contra fixação de sessão. O cadastro, que entra em seguida, faz o mesmo; veja [Páginas de conta](paginas-de-conta.md#cadastro).
- Os erros do formulário seguem o [padrão de erros](componentes.md#erros-de-formulário).

## Parâmetro `next`

`safeNext()` reduz o `next` do login e de `/session/refresh` a um caminho do próprio web. Qualquer outro valor vira `/account`.

| Valor | Resultado |
|---|---|
| `/tasks?page=2` | aceito |
| Vazio, ausente, ou sem `/` no começo (`https://evil.example.com`) | `/account` |
| Começa com `//` | `/account` |
| Tem `\` ou um caractere de controle (tab, quebra de linha) | `/account`: o navegador lê `\` como `/` e remove os de controle |
| Vira `//...` depois de normalizado (`/.//evil.example.com`) | `/account` |

- Quem valida é quem redireciona: a Server Action de login e `/session/refresh`. O proxy e as páginas só escrevem o `next`, com `loginPath()` e `refreshPath()`.
- O `next` chega à ação num campo escondido, que o navegador preenche da URL. Sem JavaScript, a ação o lê do header `Referer`.

## `X-Forwarded-For`

Toda chamada do web à API repete o `X-Forwarded-For` que o web recebeu, inclusive as públicas, como o login. Quem faz isso é o [`getRequestApi()`](cliente-da-api.md#getrequestapi).

- Sem o header, a API vê um cliente só, o web, e o [limite por IP](../../api/reference/pipeline-http.md#limites) dela vale para todos os usuários juntos.
- A API só usa o header se confiar no web, pelo `TRUST_PROXY`; veja [Rodar a imagem de produção](../how-to/rodar-a-imagem-de-producao.md#em-produção).
- Sem um proxy na frente, o servidor do Next preenche o header com o endereço da conexão.

## Testes

| O quê | Onde |
|---|---|
| O cookie: volta igual; adulterado, vencido ou com outro segredo vira "sem sessão" | `src/lib/session/cookie.spec.ts` |
| `safeNext()`, `loginPath()` e `refreshPath()` | `src/lib/session/safe-next.spec.ts` |
| O single-flight: uma tarefa para as chamadas simultâneas, a janela do resultado, a falha que não fica guardada | `src/lib/session/single-flight.spec.ts` |
| A decisão de renovar e a duração da sessão | `src/lib/session/renewal.spec.ts` |
| A decisão do proxy, caso a caso | `src/lib/session/route-access.spec.ts` |
| O login e o logout no navegador, contra a [API falsa](testes.md#api-falsa) | `test/e2e/auth.e2e-spec.ts` |
| A renovação no navegador: ao abrir uma página, numa ação, com várias abas, com o refresh recusado e com a API fora do ar | `test/e2e/session.e2e-spec.ts` |
