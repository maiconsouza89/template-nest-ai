---
status: accepted
date: 2026-12-08
title: 'Guardar a sessão do navegador no banco da API'
description: 'Por que o navegador usa uma sessão opaca no banco da API, com o SessionCookieProvider e o web repassando o cookie, em vez de JWT bearer com refresh rotativo guardado num cookie criptografado do web.'
supersedes: '0009, 0021'
superseded-by:
---

# 0023. Guardar a sessão do navegador no banco da API

## Contexto e problema

O [ADR 0009](0009-autenticar-com-os-pacotes-do-nest-jwt-bearer-e-refresh-rotativo-no-banco.md) escolheu JWT bearer de 15 minutos com refresh rotativo porque os clientes seriam programas que não guardam cookies. Depois o [ADR 0018](0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) fez do web, um BFF, o único cliente, e o [ADR 0021](0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md) guardou esses tokens num cookie JWE. Juntos, os dois trouxeram a renovação fora do proxy, um single-flight para trocas simultâneas do mesmo refresh token e sticky session no load balancer: cerca de 680 linhas no web. O JWT não poupava nada, porque o usuário já é lido do banco a cada requisição, e o access token seguia valendo até 15 minutos depois do logout. A skill `nestjs-auth` indica o `SessionCookieProvider` para sessões de navegador, mas a documentação do Nest não trata de um BFF que chama a API do servidor.

## Opções consideradas

- **Sessão opaca no banco da API, com o `SessionCookieProvider`, e o web repassando o cookie**: o que a skill indica para navegador. O spike da issue 76 confirmou que o web consegue repassar o cookie.
- **Manter JWT, refresh rotativo e cookie JWE**: perdeu porque mantém o single-flight, o sticky session e os 15 minutos sem revogação, sem poupar a leitura do banco por requisição.
- **Provider próprio que lê o token da sessão em `Authorization`**: perdeu porque reescreve a expiração e o registro de atividade que o pacote já traz, e o OWASP limita o transporte da sessão a cookie.

## Decisão

Escolhida a **sessão opaca no banco da API**, com `@nestjs/authentication` e `@nestjs/authorization`: `SessionCookieProvider`, store de sessões em Drizzle, `idleTtl` de 1 dia, `absoluteTtl` de 7 dias, `touchInterval` de 1 minuto e `app.enableCsrfProtection()`, que confia só nas origens do CORS. O web guarda no seu cookie `__Host-Http-session` (`HttpOnly`, `Secure`, `SameSite=Lax`, com a validade do `absoluteTtl`, sem criptografia) o token do `Set-Cookie` que a API devolve no login, e o reenvia no header `Cookie` junto com o `X-Forwarded-For`, sem repassar `Origin` nem `Sec-Fetch-Site`. O JWT bearer e o refresh rotativo saem; um cliente que não seja navegador entra pelo `ApiKeyProvider` ou pelo `TokenService` quando existir.

## Consequências

- Bom: logout e reset de senha valem na requisição seguinte, porque não sobra access token vivo depois deles.
- Bom: o cookie do web só é gravado no login e no logout, então saem a renovação, o single-flight e o sticky session, e o web roda em várias instâncias sem afinidade.
- Ruim: cada requisição autenticada lê a sessão no banco e, no máximo uma vez por minuto por sessão, grava a atividade.
- Ruim: o repasse do cookie pelo servidor não está na documentação do Nest e só funciona enquanto a chamada sair sem `Origin` nem `Sec-Fetch-Site`; um teste e2e precisa guardar isso.
- Ruim: 1 dia de inatividade fica acima dos 15 a 30 minutos que o OWASP sugere para aplicações de baixo risco; o projeto derivado ajusta ao seu risco.

## Referências

Consultado em 2026-12-08.

- [Authentication, documentação do NestJS](https://docs.nestjs.com/security/authentication): o `SessionCookieProvider`, os padrões de `idleTtl`, `absoluteTtl` e `touchInterval`, o store em Drizzle que guarda o SHA-256 do token, o reset de senha que encerra as sessões, e o pedido sem `Origin` nem `Sec-Fetch-Site` que fica fora da checagem de origem.
- [OWASP, Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html): a sessão trafega só em cookie, o prefixo `__Host-`, a expiração absoluta imposta pelo servidor e a faixa de 15 a 30 minutos de inatividade.
- [Next.js, Authentication](https://nextjs.org/docs/app/guides/authentication): a sessão no banco como a opção mais segura, e o cookie gravado só em Server Function ou Route Handler.
- [Next.js, Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend): mandar ao backend só os headers e as credenciais de que ele precisa.
- [Issue 76](https://github.com/maiconsouza89/template-nest-ai/issues/76): a análise das fontes, as decisões e o spike, em que o `fetch` do Node não envia `Origin` nem `Sec-Fetch-Site` e o cookie reenviado autentica.
