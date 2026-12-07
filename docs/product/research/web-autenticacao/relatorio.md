# Autenticação no web: sessão em cookie, renovação e fluxos de conta

Pesquisa feita em 2026-12-07 para a [spec da autenticação no web](../../specs/web-autenticacao/README.md). Levanta o que as fontes oficiais e as boas práticas dizem sobre cada decisão que a autenticação no web pede: onde guardar os tokens, como renovar sem perder a sessão, como o limite por IP da API enxerga o usuário, como os fluxos de conta se protegem e como os erros dos formulários aparecem.

**Como foi feita.**

- **Next.js:** a documentação empacotada no `next@16.5.1`, em `apps/web/node_modules/next/dist/docs/`: os guias `authentication.md`, `authentication-with-cache-components.md`, `data-security.md`, `forms.md` e `backend-for-frontend.md`, a página `getting-started/proxy.md` e a referência de `cookies`.
- **A API do template:** [Autenticação](../../../api/reference/autenticacao.md), [Organizações](../../../api/reference/organizacoes.md), [Pipeline HTTP](../../../api/reference/pipeline-http.md) e os tipos do `@nestjs/authentication@1.0.0` instalado (`dist/jwt/token.service.d.ts`).
- **RFCs:** o texto original do RFC 9700 (§4.14.2) e do RFC 10017 (§6.1.2.2), baixados do rfc-editor.org. As demais seções do RFC 10017 citadas abaixo foram lidas por um resumo da página.
- **OWASP, artigos e fornecedores:** páginas lidas na web. As das duas cheat sheets de autenticação e de sessão foram lidas em parte no texto original e em parte por resumo; o que veio de resumo está marcado.
- **Bibliotecas:** shadcn/ui e `jose` pelo Context7.

## Resumo

| Pergunta | Conclusão | Fontes |
|---|---|---|
| Onde ficam os tokens | Num cookie só, `__Host-Http-session`, criptografado (JWE), `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, sem `Domain` | RFC 10017 §6.1.3.2; guia de autenticação do Next |
| Como renovar sem revogar a família | Uma troca por vez por refresh token (single-flight em memória), fora do proxy | `@nestjs/authentication`; Auth.js; guia do proxy do Next |
| Onde renovar | Num Route Handler e nas Server Actions, que podem gravar cookie. O proxy só faz a checagem otimista | Referência de `cookies` e página do proxy do Next |
| IP do cliente para o limite da API | O web repassa o `X-Forwarded-For`, e a API confia no web por `TRUST_PROXY` | Pipeline HTTP da API; ALB da AWS; Vercel |
| Login automático depois do cadastro | Aceitável, ao custo de manter o 409 que revela quais emails têm conta | OWASP Authentication; artigo de contas pré-sequestradas |
| Redefinição de senha | Sem login automático, com `Referrer-Policy: no-referrer` e email de aviso | OWASP Forgot Password |
| Erros de formulário | Alerta no topo com links para os campos, mais mensagem inline, sem os balões do navegador | GOV.UK; WCAG 3.3.1; NN/g; MDN; shadcn/ui |

## Onde guardar os tokens

O web é um BFF: o servidor do Next guarda os tokens e fala com a API, e o navegador só tem um cookie. É o modelo do [RFC 10017](https://www.rfc-editor.org/rfc/rfc10017.html) (OAuth 2.0 for Browser-Based Applications, ago/2026), §6.1: o BFF "manages OAuth access and refresh tokens in the context of a cookie-based session, avoiding the direct exposure of any tokens to the browser-based application".

O RFC descreve duas formas de guardar a sessão (§6.1.2.3, por resumo): no servidor, com só um identificador no cookie, ou no próprio cookie, "in a signed, and optionally encrypted, object". Para a segunda, §6.1.3.2 (por resumo):

- o BFF **SHOULD** criptografar o conteúdo do cookie, para que os tokens nunca fiquem gravados em texto puro no disco do navegador. O RFC reconhece que isso não impede o reuso de um cookie roubado;
- **MUST** `Secure` e `HttpOnly`; **SHOULD** `SameSite=Strict`, `Path=/`, sem `Domain`, e um prefixo que indique que o cookie veio por HTTP, com o exemplo `__Host-Http-`;
- §6.1.3.3: **MUST** uma defesa contra CSRF. O `SameSite` basta se o BFF não for "same site" com outra aplicação.

**`SameSite=Lax` em vez de `Strict`.** Com `Strict`, quem chega por um link de email (convite, verificação) abre a primeira página sem o cookie e parece deslogado. A defesa contra CSRF continua garantida com `Lax`: o [guia de segurança de dados](https://nextjs.org/docs/app/guides/data-security) do Next diz que as Server Actions só aceitam `POST` e comparam o `Origin` com o `Host` (ou o `X-Forwarded-Host`), e abortam a requisição quando não batem. O web não terá Route Handler que mude estado além de `/session/refresh`, que só renova a sessão do próprio cookie.

**Criptografar, e não só assinar.** O guia de autenticação do Next chama as funções do exemplo de `encrypt` e `decrypt`, mas usa `SignJWT` com HS256, que só assina: o conteúdo fica legível em base64. O `jose` criptografa com `EncryptJWT` e `jwtDecrypt` (JWE), e `alg: 'dir'` com `enc: 'A256GCM'` usa um segredo de 32 bytes direto como chave (Context7, `/panva/jose`).

**Duração.** O RFC 10017 §6.1.2.2 (texto original): "it makes sense to configure the lifetime of the cookie-based session managed by the BFF to be equal to the maximum lifetime of the refresh token", e "when the BFF learns that a refresh token for an active session is no longer valid, it also makes sense to invalidate the session".

**Sessão no servidor do web (Redis ou banco).** É a forma que o RFC descreve como a que expõe menos. Ficou de fora porque traz infraestrutura nova para o web operar, e o cookie criptografado atende ao SHOULD.

## A corrida do refresh

A API emite refresh tokens de uso único, em famílias, e o reuso de um token gasto revoga a família inteira ([Autenticação](../../../api/reference/autenticacao.md#refresh-token)). Duas trocas simultâneas do mesmo token contam como reuso. É o comportamento pretendido do pacote; o `TokenService.refresh()` do `@nestjs/authentication` diz: "Like any two refreshes of one token, a switch and a refresh sent at the same time count as a reuse". O pacote não tem janela de tolerância, e a nossa referência da API já pede ao cliente: "O cliente deve fazer uma troca por vez e esperar a resposta".

No web, a corrida acontece quando várias requisições do mesmo navegador chegam com o access token vencido: os prefetches dos links, ou duas abas.

O que as fontes dizem:

| Fonte | Sobre trocas simultâneas |
|---|---|
| [RFC 9700 §4.14.2](https://www.rfc-editor.org/rfc/rfc9700.html) (texto original) | Nada. Exige, para clientes públicos, rotação ou token preso ao cliente. No reuso, o servidor "will revoke the active refresh token", o que "stops the attack at the cost of forcing the legitimate client to obtain a fresh authorization grant". |
| [RFC 10017 §6.1.2.2](https://www.rfc-editor.org/rfc/rfc10017.html) (texto original) | Nada sobre concorrência. O BFF renova "inline when handling an API call from the frontend". |
| `@nestjs/authentication` | O reuso revoga, por desenho. O cliente faz uma troca por vez. |
| [Auth.js](https://authjs.dev/guides/refresh-token-rotation) | "a race-condition might occur if multiple requests will try to refresh the token at the same time". Sem solução pronta; cita uma trava, com o custo de "potentially creating a bottleneck". |
| [Auth0](https://auth0.com/docs/secure/tokens/refresh-tokens/configure-refresh-token-rotation) | "Rotation Overlap Period" (`leeway`), "to avoid concurrency issues when exchanging the rotating refresh token multiple times within a given timeframe". Desligado por padrão; só o token imediatamente anterior pode ser reusado. |
| [Okta](https://developer.okta.com/docs/guides/refresh-tokens/refresh-token-rotation/) | "Grace period for token rotation", 30 s por padrão, de 0 a 60, pensado para clientes em rede ruim. |
| [Lista do grupo de trabalho OAuth da IETF](https://mailarchive.ietf.org/arch/msg/oauth/X2S1otBruLSligdwp6vPs_WyZzo/) | Discute o risco de uma janela no servidor, mas a aceita como política. |

**Conclusão.** Nenhuma norma resolve a corrida. A fonte nº 1 do `AGENTS.md` para a autenticação é o pacote, e ele deixa a solução com o cliente: uma troca por vez. No web, isso é um single-flight por refresh token, em memória: a primeira requisição faz a troca, e as que chegam enquanto ela anda, ou logo depois, recebem o mesmo par novo. Só vale dentro de uma instância do web. Os fornecedores resolvem com várias instâncias por uma janela no servidor de autorização, que aqui é a API; escrevê-la à mão, ao redor do `TokenService`, seria reescrever a parte de segurança que o [ADR 0009](../../../adr/0009-autenticar-com-os-pacotes-do-nest-jwt-bearer-e-refresh-rotativo-no-banco.md) entregou ao pacote.

## Onde a renovação roda

A [referência de `cookies`](https://nextjs.org/docs/app/api-reference/functions/cookies) do Next diz que um cookie só se grava numa Server Function ou num Route Handler: "Setting cookies is not supported during Server Component rendering", e "HTTP does not allow setting cookies after streaming starts". O proxy também grava cookie, pela resposta.

A página do [proxy](https://nextjs.org/docs/app/getting-started/proxy), na seção *Limitations*: "Proxy is _not_ intended for slow data fetching. While Proxy can be helpful for optimistic checks such as permission-based redirects, it should not be used as a full session management or authorization solution". O [guia de autenticação](https://nextjs.org/docs/app/guides/authentication) mostra o proxy só com a checagem otimista, que lê o cookie sem ir ao banco, porque ele roda em toda rota, inclusive nos prefetches.

**Conclusão.** O proxy descriptografa o cookie, uma operação local, e redireciona quem não tem sessão. A renovação, que chama a API, fica num Route Handler para o qual a página redireciona quando o access token vence, e nas Server Actions, que podem gravar cookie direto. O custo é um redirecionamento a cada 15 minutos por sessão.

## O IP do cliente e o limite por IP da API

Login, cadastro e "esqueci a senha" são limitados por IP na API ([Pipeline HTTP](../../../api/reference/pipeline-http.md#limite-de-requisições)). Com todas as chamadas saindo do servidor do web, todos os usuários dividiriam o IP dele.

A API já trata proxies: com `TRUST_PROXY` listando os endereços confiáveis, o `req.ip` sai do `X-Forwarded-For`, pelo modelo do `trust proxy` do Express que o `NodeAdapter` segue ([Proxies confiáveis](../../../api/reference/pipeline-http.md#proxies-confiáveis)). O App Router do Next não expõe o endereço da conexão, e a documentação empacotada não trata do IP do cliente: o web só pode repassar o `X-Forwarded-For` que o proxy da frente escreveu.

| Plataforma | Situação |
|---|---|
| **AWS com ALB** | O ALB acrescenta o IP do cliente ao `X-Forwarded-For` por padrão, no modo `append` ([doc](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/x-forwarded-headers.html)). A API confia na faixa da VPC, que cobre o ALB e o web. Com CloudFront na frente, as faixas do CloudFront também precisam entrar no `TRUST_PROXY`. O ALB tem sticky session, que resolve o limite do single-flight com várias instâncias. |
| **Vercel** | Sobrescreve o `X-Forwarded-For` com o IP real na entrada ([doc](https://vercel.com/docs/headers/request-headers)), mas as funções chamam a API de IPs dinâmicos, sem faixa publicada ([doc](https://vercel.com/kb/guide/can-i-get-a-fixed-ip-address)). Os [Static IPs](https://vercel.com/docs/networking/static-ips) (Pro) são um par compartilhado da região; o IP dedicado vem com o [Secure Compute](https://vercel.com/docs/networking/secure-compute) (Enterprise, a partir de US$ 6,5 mil por ano). Sem sticky session, o single-flight em memória quase nunca junta duas requisições. Não foi confirmado se o `proxy.ts` do Next 16 roda como Routing Middleware na Vercel, para o qual os IPs estáticos não valem. |

**Conclusão.** A AWS atende sem mudança na API. A Vercel pediria um header próprio com o IP do cliente, assinado com um segredo compartilhado entre o web e a API, e a janela de tolerância de reuso na API: dois códigos de segurança escritos à mão. O [ADR 0018](../../../adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) já diz que a Vercel "não é o caminho testado".

## Cadastro com login automático

O [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) pede a mesma resposta genérica no cadastro, exista a conta ou não: "The account registration feature should also be taken into consideration, and the same approach of a generic error message can be applied regarding the case in which the user exists". Por resumo, a mensagem recomendada é do tipo "A link to activate your account has been emailed to the address provided". A página não trata de login automático depois do cadastro.

Na API, o login (`invalid_credentials`) e o "esqueci a senha" (sempre 202) não revelam se o email tem conta; o cadastro revela, com o 409 `email_already_registered`, contido pelo limite de 10 por minuto por IP. Fechar essa brecha e logar automaticamente não cabem juntos: se o cadastro loga o usuário, a resposta revela que a conta foi criada.

O artigo [Pre-hijacked accounts](https://arxiv.org/abs/2205.10174) (Sudhodanan e Paverd, USENIX Security 2022) descreve cinco ataques em que alguém cria a conta antes do dono do email. O que se aplica ao login automático é o da sessão que não vence (§4.2): o atacante cria a conta com o email da vítima, mantém a sessão aberta, e ela sobrevive à recuperação da conta. A mitigação do artigo (§6.2.2, por resumo) é derrubar as outras sessões e tokens na redefinição de senha, e a API já revoga todas as famílias da conta nesse momento. A API não tem login social nem troca de email, e os outros quatro ataques não se aplicam.

O [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), por resumo: o identificador da sessão é trocado no login, e o anterior é destruído, contra fixação de sessão. No web, o login e o cadastro gravam sempre um cookie novo e revogam a família de uma sessão anterior.

## Redefinição de senha

O [OWASP Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html), conferido contra a API:

| Recomendação | Na API |
|---|---|
| "Return a consistent message for both existent and non-existent accounts", em tempo constante | Cumpre: responde 202 antes de procurar a conta. |
| Token "Single use and expire after an appropriate period" | Cumpre: uso único, 1 hora. |
| "invalidate existing sessions" | Cumpre: revoga todas as famílias. |
| "Don't automatically log the user in" | Cumpre: a redefinição não faz login. O web também não faz. |
| "Send the user an email informing them that their password has been reset" | **Não cumpre.** Não há template. A spec o acrescenta. |
| "Ensure that the reset password page adds the Referrer Policy tag with the `no-referrer` value" | Cabe ao web, nas três páginas que recebem token na URL. |

## Erros de formulário

O [guia de formulários](https://nextjs.org/docs/app/guides/forms) do Next valida com atributos HTML no navegador e com Zod na Server Action, e mostra os erros com `useActionState`. As fontes de acessibilidade e de experiência:

- **[WCAG 2.2, critério 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html):** "the item that is in error is identified and the error is described to the user in text"; a cor sozinha não basta. A página lista os problemas dos balões nativos do navegador: somem sozinhos, não acompanham o zoom, são genéricos e mostram um erro por vez.
- **[GOV.UK, resumo de erros](https://design-system.service.gov.uk/components/error-summary/):** "Always show an error summary when there is a validation error, even if there's only one", no topo, com o foco movido para ele e um link para cada campo. O `role="alert"` vai num elemento interno.
- **[GOV.UK, mensagem de erro](https://design-system.service.gov.uk/components/error-message/):** a mensagem fica junto ao campo, ligada por `aria-describedby`, com o prefixo "Error:" visível só para leitor de tela, e "Do not clear any form fields when showing the Error message component".
- **[NN/g](https://www.nngroup.com/articles/errors-forms-design-guidelines/):** mensagem junto ao campo, cor mais ícone, e "avoid showing an error until the user has finished with the field". O resumo "shouldn't be used as the only form of error indication". Toast ou tooltip para o erro é "generally not recommended".
- **[MDN, validação de restrições](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation):** com `novalidate` no `<form>`, "interactive validation of the constraints doesn't happen", e os atributos continuam disponíveis para `validity` e `checkValidity()`. "you should always validate form data on the server side".
- **Badge:** nenhuma das fontes o recomenda para erro.

**shadcn/ui** (Context7, `/websites/ui_shadcn`):

- O guia [forms/next](https://ui.shadcn.com/docs/forms/next) usa `useActionState` com `Field`, `FieldLabel` e `FieldError`, `data-invalid` no `Field` e `aria-invalid` no campo, e desliga a validação do navegador de propósito.
- Desde julho de 2026 a CLI inicia projetos com o [Base UI por padrão](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default), e a documentação abre na aba do Base UI.
- Num [monorepo](https://ui.shadcn.com/docs/monorepo), cada workspace tem o próprio `components.json`, e com Tailwind 4 a chave `tailwind.config` fica vazia.
- Há uma [skill](https://ui.shadcn.com/docs/skills) (`npx skills add shadcn/ui`) e um [MCP](https://ui.shadcn.com/docs/mcp) (`shadcn mcp`) para agentes.

## Não verificado

- Se o `proxy.ts` do Next 16 roda como Routing Middleware na Vercel.
- O texto original das seções do RFC 10017 sobre o cookie (§6.1.3.2 e §6.1.3.3) e das partes das cheat sheets de autenticação e de sessão marcadas como resumo.
