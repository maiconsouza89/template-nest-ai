---
status: superseded
date: 2026-12-08
title: 'Guardar a sessão do web num cookie criptografado e renovar fora do proxy'
description: 'Por que os tokens da API ficam num cookie JWE renovado uma troca por vez fora do proxy, em vez de cookies com os tokens sem criptografia, de uma sessão guardada no servidor do web ou da renovação no proxy.'
supersedes:
superseded-by: '0023'
---

# 0021. Guardar a sessão do web num cookie criptografado e renovar fora do proxy

## Contexto e problema

O [ADR 0018](0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) fez do web o único que fala com a API, e por isso é ele quem guarda os tokens do usuário. O refresh token da API é de uso único, e duas trocas simultâneas do mesmo token revogam a família, por desenho do `@nestjs/authentication` ([ADR 0009](0009-autenticar-com-os-pacotes-do-nest-jwt-bearer-e-refresh-rotativo-no-banco.md)). No Next 16.5, só Server Functions, Route Handlers e o proxy gravam cookie, e a documentação do proxy diz que ele não é para gestão de sessão. O limite por IP da API também precisa enxergar o usuário, e não o servidor do web.

## Opções consideradas

- **Um cookie com um JWE, renovado uma troca por vez fora do proxy**: os dois tokens num cookie `__Host-Http-session` criptografado com o `jose`; o proxy só descriptografa, e a renovação roda num Route Handler e nas Server Actions.
- **Dois cookies com os tokens sem criptografia**: perdeu porque o RFC 10017 manda criptografar os tokens guardados no cookie, para não ficarem em texto puro no disco do navegador.
- **Sessão guardada no servidor do web, com só um id no cookie**: perdeu porque traz Redis ou banco para o web operar.
- **Renovar no proxy**: perdeu porque a documentação do proxy o reserva para checagens otimistas, e ele rodaria a troca também nos prefetches.

## Decisão

Escolhido **um cookie JWE (`dir` + `A256GCM`), `HttpOnly`, `Secure`, `SameSite=Lax`, que dura o mesmo que o refresh token, renovado fora do proxy com uma troca por vez por refresh token em memória (single-flight)**. O web repassa o `X-Forwarded-For` que recebe, e a API confia nele por `TRUST_PROXY`. A plataforma suportada é a AWS com ALB.

## Consequências

- Bom: os tokens não chegam ao JavaScript nem ficam legíveis no disco do navegador, e um cookie adulterado ou de outro segredo vale como "sem sessão".
- Bom: várias abas e os prefetches de uma instância fazem uma troca só, e a família não é revogada.
- Ruim: o single-flight só vale dentro de uma instância do web: com várias, o load balancer precisa de sticky session, ou a corrida volta.
- Ruim: `SameSite=Lax`, e não o `Strict` que o RFC prefere, para quem chega por um link de email não parecer deslogado; a defesa contra CSRF fica com a checagem de `Origin` das Server Actions.
- Ruim: a Vercel não é suportada: as funções chamam a API de IPs dinâmicos, e a API não tem como confiar no `X-Forwarded-For` delas.

## Referências

Consultado em 2026-12-07.

- [RFC 10017, OAuth 2.0 for Browser-Based Applications](https://www.rfc-editor.org/rfc/rfc10017.html): o BFF, o cookie criptografado (SHOULD), os atributos e a duração da sessão igual à do refresh token.
- [RFC 9700, OAuth 2.0 Security BCP](https://www.rfc-editor.org/rfc/rfc9700.html): a rotação com revogação no reuso, sem tratar de trocas simultâneas.
- [Auth.js, Refresh Token Rotation](https://authjs.dev/guides/refresh-token-rotation): a corrida de trocas simultâneas, sem solução pronta.
- [Auth0, Configure Refresh Token Rotation](https://auth0.com/docs/secure/tokens/refresh-tokens/configure-refresh-token-rotation): a janela de tolerância no servidor, que o `@nestjs/authentication` não oferece.
- [Next.js, Proxy](https://nextjs.org/docs/app/getting-started/proxy): o proxy não é para buscas lentas nem para gestão de sessão.
- [Next.js, cookies](https://nextjs.org/docs/app/api-reference/functions/cookies): onde um cookie pode ser gravado.
- [Next.js, Data Security](https://nextjs.org/docs/app/guides/data-security): a checagem de `Origin` contra `Host` nas Server Actions.
- [AWS, HTTP headers and Application Load Balancers](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/x-forwarded-headers.html): o ALB acrescenta o IP do cliente ao `X-Forwarded-For`.
- [Vercel, Can I get a fixed IP address?](https://vercel.com/kb/guide/can-i-get-a-fixed-ip-address): as funções saem de IPs dinâmicos.
