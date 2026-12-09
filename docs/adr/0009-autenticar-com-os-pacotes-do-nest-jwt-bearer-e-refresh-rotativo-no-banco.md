---
status: superseded
date: 2026-12-08
title: 'Autenticar com os pacotes do Nest, JWT bearer e refresh rotativo no banco'
description: 'Por que a autenticação e a autorização usam @nestjs/authentication e @nestjs/authorization, com access token JWT curto e refresh token rotativo guardado no PostgreSQL, em vez de Passport com @nestjs/jwt ou de sessão em cookie.'
supersedes:
superseded-by: '0023'
---

# 0009. Autenticar com os pacotes do Nest, JWT bearer e refresh rotativo no banco

## Contexto e problema

A API precisa de cadastro, login, rotas fechadas por padrão e permissões por papel e por dono do recurso. Os clientes são outros programas e aplicativos, que não guardam cookies, e a API roda em mais de uma instância. O template existe para ser copiado por agentes de IA: o que ficar montado à mão aqui (hash de senha, comparação em tempo constante, rotação de refresh token) é recopiado, com os erros, em cada projeto. Um access token assinado não pode ser revogado antes de vencer, então a escolha também define quanto tempo um token vazado ou um papel removido continua valendo.

## Opções consideradas

- **`@nestjs/authentication` e `@nestjs/authorization`, com JWT bearer e refresh rotativo no banco**: os pacotes first-party do Nest trazem guard global, hash scrypt, emissão de JWT, rotação de refresh token com detecção de reuso e policies.
- **Passport com `@nestjs/jwt` e bcrypt**: a montagem tradicional; perde porque guard global, `@Public()`, verificação de senha em tempo constante e rotação de refresh ficariam escritos à mão no template, e bcrypt é uma dependência nativa a mais.
- **Sessão em cookie no servidor**: revogação imediata; perde porque os clientes não são navegadores e cada requisição passaria a depender do store de sessões.
- **Refresh token como JWT sem estado**: nada a guardar; perde porque não há como revogar um token roubado nem perceber que ele foi usado duas vezes.

## Decisão

Escolhidos **`@nestjs/authentication` e `@nestjs/authorization`, com JWT bearer e refresh rotativo no banco**, porque entregam prontas as partes em que um erro vira falha de segurança e mantêm o template dentro do que as skills oficiais do Nest ensinam. O access token é um JWT HS256 de 15 minutos que só identifica o usuário; o usuário e o papel são lidos do banco a cada requisição. O refresh token é opaco, de uso único, guardado no PostgreSQL, e o reuso de um já gasto revoga a família inteira. Na data deste registro a aplicação tem o cadastro, o login e o guard global; o refresh token e as policies do `@nestjs/authorization` ainda não estão no código.

## Consequências

- Bom: toda rota nova nasce fechada; esquecer `@Public()` dá 401, e não uma rota aberta.
- Bom: mudar o papel ou apagar o usuário vale na requisição seguinte, porque nada disso está no token; o custo é uma consulta ao banco por requisição autenticada.
- Ruim: os dois pacotes estão em 0.1.x, o primeiro publicado em setembro de 2026; ficam em versão exata e uma atualização pode mudar a API.
- Ruim: um access token roubado vale até vencer, no máximo 15 minutos, mesmo depois de logout ou troca de senha.
- Ruim: cada hash de senha custa cerca de 0,3 s e 128 MiB na threadpool do libuv; cadastro e login precisam de limite de requisições, e os testes trocam o `PasswordHasher` por um mais barato.

## Referências

Consultado em 2026-12-01.

- [Authentication, documentação do NestJS](https://docs.nestjs.com/security/authentication): `accessToken.key` exige 32 bytes ou mais para HS256, `ttl` padrão de 15 minutos, `refreshToken: false` emite só o access token, e o reuso de um refresh token revoga a família.
- [Authorization, documentação do NestJS](https://docs.nestjs.com/security/authorization): policies como providers, `AuthenticationModule` importado antes do `AuthorizationModule`, e rota sem declaração negada por padrão.
- [`@nestjs/authentication` no npm](https://www.npmjs.com/package/@nestjs/authentication): versão 0.1.8, pacote criado em 2026-09-29.
