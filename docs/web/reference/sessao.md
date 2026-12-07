# Sessão do web

Referência de como o web sabe quem está logado: o cookie, o módulo `apps/web/src/lib/session/`, o proxy, as rotas públicas, o parâmetro `next` e o `X-Forwarded-For`. O porquê das escolhas está no [ADR 0021](../../adr/0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md), ainda proposto: a renovação da sessão não existe.

Hoje a sessão dura o mesmo que o access token, 15 minutos por padrão. Depois disso, o usuário volta ao login.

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
| `Max-Age` | o `expiresIn` do access token | Sem renovação, a sessão termina com ele. |

O que o JWE guarda:

| Campo | Conteúdo |
|---|---|
| `accessToken` | O JWT que o web manda à API em `Authorization: Bearer`. |
| `refreshToken` | O token que revoga a família no logout. |
| `accessExpiresAt` | Quando o access token vence, em segundos desde 1970. |
| `exp` | Quando a sessão termina. Hoje, o mesmo instante. |

- A chave é a [`SESSION_SECRET`](configuracao.md#variáveis-de-ambiente), o base64 de 32 bytes. Trocá-la desloga todo mundo.
- O prefixo `__Host-` faz o navegador recusar o cookie sem `Secure`, com `Domain` ou com outro `Path`. Por isso o web apaga o cookie regravando-o com os mesmos atributos e `Max-Age=0`: o `cookies().delete()` do Next escreve um `Set-Cookie` sem `Secure`, que o navegador ignora.
- **HTTP fora do `localhost`:** o navegador descarta o cookie, e o login volta à página de login sem erro. Abrir o `pnpm web:dev` pelo IP da máquina, de outro aparelho, cai nesse caso. O Safari pode recusar o cookie também em `http://localhost`.

## `src/lib/session/`

Todos os arquivos que leem cookie ou ambiente são `server-only`.

| Arquivo | O que exporta |
|---|---|
| `cookie.ts` | O nome e os atributos do cookie, `sealSession()` e `unsealSession()`. Não conhece o Next. |
| `session.ts` | `getSession()`, `createSession()` e `deleteSession()`, sobre o `cookies()` do Next. |
| `current-user.ts` | `getAuthenticatedApi()`, `findCurrentUser()` e `getCurrentUser()`. |
| `revoke-session.ts` | `revokeSession()`. |
| `safe-next.ts` | `safeNext()`, `loginPath()` e o destino padrão do login. Funções puras. |
| `route-access.ts` | `decideRouteAccess()`, a decisão do proxy. Função pura. |

| Função | O que faz | Chama a API |
|---|---|---|
| `getSession()` | Lê e descriptografa o cookie. Devolve `null` sem cookie, ou com um que não se descriptografa ou venceu. Só diz que o navegador entrou. | não |
| `findCurrentUser()` | A conta da sessão, por `GET /users/me`, uma vez por requisição (`cache()` do React). `null` sem sessão ou quando a API responde 401. Lança quando a API não responde ou responde outro erro. | sim |
| `getCurrentUser(next)` | A conta da sessão, ou um redirect para `/login?next=<next>&reauth=1`. É a checagem que toda página e toda Server Action fechada fazem. | sim |
| `getAuthenticatedApi()` | O [cliente da API](cliente-da-api.md#getrequestapi) com o access token da sessão. `null` sem sessão. | não |
| `createSession(tokens)` | Grava o cookie de uma sessão nova. | não |
| `deleteSession()` | Apaga o cookie. | não |
| `revokeSession()` | Revoga na API a família de refresh tokens da sessão (`POST /auth/logout`). Nunca lança: com a API fora do ar, a sessão termina só no navegador. | sim |

`createSession()` e `deleteSession()` só funcionam onde o Next deixa gravar cookie: numa Server Action ou num Route Handler. Um Server Component não grava.

## Proxy

`apps/web/src/proxy.ts` roda antes de toda rota, menos `/_next/static`, `/_next/image`, `favicon.ico`, `sitemap.xml` e `robots.txt`. Ele faz só a checagem otimista: descriptografa o cookie, sem chamar a API, e decide com `decideRouteAccess()`.

| Rota | Sem sessão | Com sessão |
|---|---|---|
| Pública: `/` e `/health` | passa | passa |
| Só sem sessão: `/login` | passa | uma navegação (`GET`) vai para `/account` |
| Qualquer outra | vai para `/login?next=<caminho e query>` | passa |

- **Fechado por padrão.** Uma rota é pública só quando está na lista de `route-access.ts`, com o caminho exato. Uma página nova já nasce fechada; veja [Proteger uma página](../how-to/proteger-uma-pagina.md).
- **Arquivos de `public/`** são rotas como as outras: fechados, salvo se entrarem na lista ou no `matcher` do proxy.
- **Cookie inválido.** Um cookie que não se descriptografa, ou vencido, vale como "sem sessão", e a resposta manda o navegador apagá-lo.
- **O `POST` de `/login` passa com sessão.** O formulário de uma aba aberta antes do login ainda chega à Server Action, que revoga a sessão que substitui.
- **`reauth`.** `/login?...&reauth=1` passa mesmo com sessão. É para onde `getCurrentUser()` manda quando o cookie se descriptografa mas a API recusa o token (conta apagada, segredo da API trocado): sem isso, o proxy devolveria o login para `/account`, sem fim.
- O proxy não substitui a checagem real: ele só olha o cookie. Quem confere com a API é `getCurrentUser()`.

## Login e logout

As duas Server Actions ficam em `apps/web/src/features/auth/actions.ts`.

| Ação | Passos |
|---|---|
| `login` | Confere a forma dos campos com Zod. Chama `POST /auth/login`. Se a API aceitar: revoga a sessão que o navegador já tinha, grava o cookie novo e redireciona para o `next`. |
| `logout` | Revoga a sessão na API, apaga o cookie **mesmo se a API falhar** e redireciona para `/`. |

- Um login recusado não mexe na sessão que o navegador já tinha.
- O login sempre grava um cookie novo, contra fixação de sessão.
- Os erros do formulário seguem o [padrão de erros](componentes.md#erros-de-formulário).

## Parâmetro `next`

`safeNext()` reduz o `next` do login a um caminho do próprio web. Qualquer outro valor vira `/account`.

| Valor | Resultado |
|---|---|
| `/tasks?page=2` | aceito |
| Vazio, ausente, ou sem `/` no começo (`https://evil.example.com`) | `/account` |
| Começa com `//` | `/account` |
| Tem `\` ou um caractere de controle (tab, quebra de linha) | `/account`: o navegador lê `\` como `/` e remove os de controle |
| Vira `//...` depois de normalizado (`/.//evil.example.com`) | `/account` |

- A Server Action de login é quem valida. O proxy só escreve o `next`, com `loginPath()`.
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
| `safeNext()` e `loginPath()` | `src/lib/session/safe-next.spec.ts` |
| A decisão do proxy, caso a caso | `src/lib/session/route-access.spec.ts` |
| Os fluxos no navegador, contra a [API falsa](testes.md#api-falsa) | `test/e2e/auth.e2e-spec.ts` |
