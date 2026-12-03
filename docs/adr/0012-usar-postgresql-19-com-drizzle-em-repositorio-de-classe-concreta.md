---
status: accepted
date: 2026-12-02
title: 'Usar PostgreSQL 19 com Drizzle em repositório de classe concreta'
description: 'Por que as queries ficam numa classe de repositório injetada pela própria classe, em vez de atrás de uma interface com token.'
supersedes: '0006'
superseded-by:
---

# 0012. Usar PostgreSQL 19 com Drizzle em repositório de classe concreta

## Contexto e problema

O ADR 0006 escolheu PostgreSQL 19 com Drizzle 1.0 rc e pôs as queries atrás de uma interface de repositório injetada por token. Nenhum repositório ganhou segunda implementação: cada feature escrevia a interface, o `Symbol` e a classe `Drizzle*Repository` para uma implementação só, e quem copiava a feature de referência copiava as três peças. A skill oficial `nestjs-feature` reserva interface com token para onde há segunda implementação ou costura de teste (`references/structure.md`, item 23), e o Nest já permite trocar um provider de classe nos testes. A escolha do banco e do Drizzle, e os motivos dela, continuam os do ADR 0006.

## Opções consideradas

- **Repositório como classe concreta**: uma classe `@Injectable()` por feature (`TasksRepository`), registrada em `providers` e injetada pelo tipo.
- **Interface com token (ADR 0006)**: o service depende de uma abstração; perde porque são três declarações por feature sem segunda implementação, e o isolamento do driver já é garantido pela regra de arquitetura.
- **Drizzle direto nos services**: sem a camada; perde pelo mesmo motivo do ADR 0006: espalha a API de um pacote em release candidate pela regra de negócio e obriga a mockar o query builder nos testes unitários.

## Decisão

Escolhido o **repositório como classe concreta**, porque mantém `drizzle-orm` e `pg` confinados aos arquivos de dados, o que a regra `data-access-only-in-data-files` verifica, com uma declaração no lugar de três. PostgreSQL 19, Drizzle 1.0 rc e as migrations como SQL versionado em `drizzle/`, aplicado por comando próprio, seguem como estavam.

## Consequências

- Bom: o service injeta `constructor(private readonly tasks: TasksRepository)`, sem `@Inject` nem token, e o módulo lista a classe em `providers`.
- Bom: o teste unitário do service troca o repositório com `{ provide: TasksRepository, useValue }`.
- Ruim: uma segunda implementação de um repositório exige criar a interface e o token naquele momento, e mudar o service que o injeta.
- Ruim: o service importa a classe do arquivo `*.repository.ts`; só a regra de arquitetura impede que ele importe também `drizzle-orm`.
- Ruim: `drizzle-orm`, `drizzle-kit` e `@nestjs/drizzle` seguem com versão exata no `package.json`, e cada atualização é manual.
