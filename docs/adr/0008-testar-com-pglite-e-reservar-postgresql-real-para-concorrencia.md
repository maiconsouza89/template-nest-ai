---
status: superseded
date: 2026-12-02
title: 'Testar com PGlite e reservar o PostgreSQL real para concorrência'
description: 'Por que os testes de integração e e2e rodam em PGlite, em processo, e só a suíte de concorrência sobe um PostgreSQL em container.'
supersedes:
superseded-by: '0010'
---

# 0008. Testar com PGlite e reservar o PostgreSQL real para concorrência

## Contexto e problema

Repositórios e rotas precisam ser testados com o SQL e as migrations de verdade, no PostgreSQL 19 de produção: constraints, tipos e códigos de erro não aparecem com o repositório mockado. Esses testes são a maior parte da suíte e rodam a cada mudança, então não podem depender de um serviço no ar nem pagar a subida de um servidor. Parte do comportamento, porém, só existe com várias conexões ao mesmo tempo: corridas, locks e transações que se cruzam. Os arquivos de teste rodam em paralelo, e um não pode ver as linhas do outro.

## Opções consideradas

- **PGlite nos testes de integração e e2e, PostgreSQL em container só na suíte de concorrência**: o PostgreSQL 19 compilado para WebAssembly roda dentro do processo de teste, e os poucos testes de corrida usam um servidor real via Testcontainers.
- **PostgreSQL em container (Testcontainers) para todo teste com banco**: um único banco para todas as camadas; perde porque todo teste com banco passaria a exigir Docker e a esperar o container.
- **O PostgreSQL do `docker-compose.yml`**: nada a instalar; perde porque os testes dependeriam de um serviço que o desenvolvedor precisa lembrar de subir e dividiriam o servidor com os dados de desenvolvimento.
- **Repositório mockado ou SQLite em memória**: os mais rápidos; perdem porque não executam o SQL nem as migrations do PostgreSQL.

## Decisão

Escolhido o **PGlite nos testes de integração e e2e, com PostgreSQL em container só na suíte de concorrência**, porque dá a mesma versão do PostgreSQL de produção sem Docker e sem rede para quase toda a suíte, e mantém um servidor real exatamente onde uma conexão única não basta. As migrations são aplicadas uma vez por execução a um banco modelo, e cada arquivo de teste recebe uma cópia dele.

## Consequências

- Bom: `npm run test:int` e `npm run test:e2e` rodam sem Docker e sem serviço no ar; cada arquivo carrega a sua cópia do modelo em cerca de 0,3 s, contra cerca de 2 s para criar um banco do zero.
- Ruim: o PGlite tem uma conexão só. Código que consulta fora de uma transação que ele mesmo mantém aberta trava no teste e funciona em produção, e nenhuma corrida aparece nessas camadas: precisa de um teste na suíte de concorrência.
- Ruim: `npm run test:concurrency` exige Docker, na máquina e no CI.
- Ruim: um cluster do PGlite só pode ser aberto por um processo, então a cópia por arquivo é o diretório de dados inteiro carregado em memória (cerca de 48 MB por arquivo), e não um `CREATE DATABASE ... TEMPLATE`, que só o servidor em container usa.
- Ruim: o PGlite é uma versão anterior à 1.0, fixada em versão exata; uma diferença dele para o servidor real só seria notada na suíte de concorrência ou em produção.

## Referências

Consultado em 2026-12-01.

- [README do PGlite 0.6.0](https://github.com/electric-sql/pglite/blob/@electric-sql/pglite@0.6.0/README.md): `createPgConfig`, de `@electric-sql/pglite/node-postgres`, entrega uma conexão que o `Client` e o `Pool` do `pg` aceitam.
- [Global setup, documentação do Testcontainers para Node.js](https://github.com/testcontainers/testcontainers-node/blob/main/docs/quickstart/global-setup.md): um container por execução, iniciado no `globalSetup` do Vitest e parado no teardown.
- [Projects, documentação do Vitest](https://github.com/vitest-dev/vitest/blob/main/docs/guide/projects.md): um projeto por camada, com `globalSetup` próprio e seleção por `--project`.
