---
status: accepted
date: 2026-12-01
title: 'Usar NodeAdapter em vez de Express'
description: 'Por que o adaptador HTTP é o NodeAdapter (node:http) em vez do Express, que ainda é o padrão do Nest 12.'
supersedes:
superseded-by:
---

# 0002. Usar NodeAdapter em vez de Express

## Contexto e problema

O Nest fala com o servidor HTTP por um adaptador, e o projeto gerado pelo CLI usa o Express quando nenhum é passado. A partir do Nest 12.3 a documentação recomenda o `NodeAdapter`, que roda direto sobre `node:http`, e anuncia que ele será o padrão no Nest 13. O adaptador define os tipos de requisição e resposta que middleware, filtros e testes e2e enxergam, então trocá-lo depois de existirem features obriga a revisar tudo isso. Um template precisa fixar a escolha antes da primeira feature.

## Opções consideradas

- **`NodeAdapter` (`@nestjs/platform-node`)**: Nest sobre `node:http`, com helpers no estilo Express em `req` e `res`.
- **`ExpressAdapter` (`@nestjs/platform-express`)**: padrão atual do Nest 12; perde por ser o mais lento dos três e por deixar de ser o padrão no Nest 13.
- **`FastifyAdapter` (`@nestjs/platform-fastify`)**: perde por ser um pouco mais lento que o `NodeAdapter` e por exigir plugins próprios no lugar de middleware Express como o `helmet`.

## Decisão

Escolhido o **`NodeAdapter`**, porque é o adaptador recomendado e o futuro padrão do Nest, é o mais rápido nos benchmarks do framework e aceita o middleware Express que o template usa. `main.ts` e os testes e2e criam a aplicação com `new NodeAdapter()`, e `@nestjs/platform-express` não é instalado.

## Consequências

- Bom: a migração para o Nest 13 não troca o adaptador, porque o projeto já está no que será o padrão.
- Bom: nos benchmarks do Nest, cerca de 50% mais requisições por segundo que no Express e 5% mais que no Fastify.
- Ruim: teste e2e que chama `createNestApplication()` sem `new NodeAdapter()` falha, porque o Nest tenta carregar o Express, que não está instalado.
- Ruim: APIs do Express como `res.download()`, `res.format()`, `req.accepts()` e `app.set()` não existem; proxy confiável vira opção do construtor (`trustProxy`), sem contagem de saltos.
- Ruim: rotas casam por especificidade e com diferença de maiúsculas, e o adaptador não gera `ETag`, o que diverge de exemplos escritos para Express.

## Referências

Consultado em 2026-12-01.

- [HTTP adapters, documentação do NestJS](https://docs.nestjs.com/http/performance): recomendação do `NodeAdapter` desde a v12.3, padrão na v13, números do benchmark, lista de middleware compatível e de APIs do Express ausentes.
