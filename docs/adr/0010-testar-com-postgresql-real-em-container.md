---
status: accepted
date: 2026-12-02
title: 'Testar com PostgreSQL real em container'
description: 'Por que todo teste com banco roda num PostgreSQL 19 em container (Testcontainers), com um banco por arquivo clonado de um modelo, em vez de PGlite em processo.'
supersedes: '0008'
superseded-by:
---

# 0010. Testar com PostgreSQL real em container

## Contexto e problema

O ADR 0008 pôs os testes de integração e e2e no PGlite e reservou o PostgreSQL em container para uma quarta camada, a de concorrência. Na prática, o PGlite pediu um adaptador próprio para o `pg` (um patch no `parse` da conexão), um banco modelo gravado em arquivo, um prazo para a preparação e testes da própria infraestrutura de teste. A conexão única escondia corridas nas camadas que mais rodam e travava código que consulta fora de uma transação aberta. O caminho do container, com um banco modelo clonado por `CREATE DATABASE ... TEMPLATE`, já existia e funcionava na suíte de concorrência.

## Opções consideradas

- **PostgreSQL 19 em container (Testcontainers) para int e e2e, com um banco por arquivo clonado do modelo**: um banco só, o de produção, com várias conexões.
- **Manter o PGlite com a camada de concorrência (ADR 0008)**: dispensa Docker em int e e2e; perde pela infraestrutura própria e pelos dois bancos com comportamentos diferentes.
- **O PostgreSQL do `docker-compose.yml`**: perde pelo mesmo motivo do ADR 0008: depende de um serviço que o desenvolvedor precisa lembrar de subir e divide o servidor com os dados de desenvolvimento.

## Decisão

Escolhido o **PostgreSQL 19 em container para int e e2e**, porque os testes passam a rodar no mesmo banco de produção, com corridas incluídas, e a infraestrutura de teste se reduz a um global setup e um helper. A camada de concorrência deixa de existir: os casos de corrida ficam no `*.int-spec.ts` do repositório ou store.

## Consequências

- Bom: uma corrida aparece no teste de integração, porque o pool do arquivo tem várias conexões; não há camada separada para lembrar.
- Bom: medido nesta máquina, com a imagem em cache: `npm run test:int` caiu de 24,9 s para 8,3 s e `npm run test:e2e`, de 14,1 s para 11,8 s.
- Ruim: `npm run test:int` e `npm run test:e2e` exigem Docker, na máquina e no CI; sem ele, só a camada unitária roda.
- Ruim: cada projeto (`int`, `e2e`) sobe o seu container, então uma execução com os dois (`npm run test:cov`) sobe dois.

## Referências

Consultado em 2026-12-02.

- [Global setup, documentação do Testcontainers para Node.js](https://github.com/testcontainers/testcontainers-node/blob/main/docs/quickstart/global-setup.md): um container por execução, iniciado no `globalSetup` do Vitest e parado no teardown.
- [Projects, documentação do Vitest](https://github.com/vitest-dev/vitest/blob/main/docs/guide/projects.md): um projeto por camada, com `globalSetup` próprio e seleção por `--project`.
