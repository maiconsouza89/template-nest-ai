---
status: superseded
date: 2026-12-02
title: 'Usar PostgreSQL 19 com Drizzle atrás de repositório com token'
description: 'Por que a persistência usa PostgreSQL 19 e Drizzle 1.0 rc, com as queries em repositórios injetados por token, em vez de TypeORM ou de Drizzle direto nos services.'
supersedes:
superseded-by: '0012'
---

# 0006. Usar PostgreSQL 19 com Drizzle atrás de repositório com token

## Contexto e problema

O template precisa de um banco relacional e de uma forma única de acessá-lo, porque cada feature copia o padrão da anterior. O Nest tem integração própria com mais de um ORM, e a escolha define como se escrevem tabelas, queries, migrations e testes: trocar depois é reescrever toda a camada de dados. O Drizzle 1.0 ainda é release candidate e o `@nestjs/drizzle` está na versão 0.0.2, então a API pode mudar antes da versão estável. Os IDs do template são UUID v7 gerados pelo banco.

## Opções consideradas

- **PostgreSQL 19 + Drizzle 1.0 rc (`@nestjs/drizzle`, driver `pg`), com repositório atrás de token**: tabelas como objetos TypeScript, queries próximas do SQL, e os services dependem de uma interface de repositório injetada por token.
- **TypeORM (`@nestjs/typeorm`)**: entidades em classes decoradas e repositórios prontos; perde porque `save()` insere a linha quando ela não existe mais, o que faz um PATCH concorrente com um DELETE recriar o registro apagado, e porque traz de volta as classes com decorators que a validação com Zod dispensou.
- **Drizzle direto nos services**: sem a camada de repositório; perde porque espalha a API de um pacote em release candidate por toda a regra de negócio e obriga a mockar o query builder encadeado em cada teste unitário.

## Decisão

Escolhido **PostgreSQL 19 com Drizzle 1.0 rc atrás de repositório com token**, porque o Drizzle escreve o `UPDATE ... WHERE ... RETURNING` que a query pede, sem ler e regravar a entidade, e o repositório confina `drizzle-orm` e `pg` a poucos arquivos por feature. As migrations são SQL gerado por `drizzle-kit generate`, versionado em `drizzle/` e aplicado por comando próprio, nunca no boot.

## Consequências

- Bom: uma mudança de API entre o rc e a versão estável do Drizzle toca `src/database/` e os arquivos `*.repository.ts`, `*.table.ts` e `*.store.ts`; uma regra de arquitetura reprova o import em qualquer outro lugar.
- Bom: `DEFAULT uuidv7()` funciona no PostgreSQL 19 sem extensão, então os IDs são ordenáveis por tempo e gerados pelo banco.
- Bom: várias instâncias podem subir ao mesmo tempo sem disputar a aplicação das migrations, porque a aplicação não migra no boot.
- Ruim: `drizzle-orm`, `drizzle-kit` e `@nestjs/drizzle` ficam com versão exata no `package.json`, e cada atualização é manual e pode quebrar a API.
- Ruim: cada feature escreve uma interface de repositório, um token e a implementação, mesmo quando a query é um `SELECT` simples.

## Referências

Consultado em 2026-12-01.

- [Drizzle, documentação do NestJS](https://docs.nestjs.com/data/drizzle): `DrizzleModule.forRootAsync`, um pool por aplicação fechado no shutdown, Drizzle v1 publicado na tag `rc`, e migrations como passo de release quando várias instâncias sobem juntas.
- [Repository APIs, documentação do TypeORM](https://typeorm.io/docs/working-with-entity-manager/repository-api/): `save` insere a entidade quando ela não existe no banco.
