---
status: superseded
date: 2026-12-03
title: 'Validar tudo com Zod'
description: 'Por que o env, as requisições e (depois) o OpenAPI usam schemas Zod em vez de classes com class-validator.'
supersedes:
superseded-by: '0013'
---

# 0003. Validar tudo com Zod

## Contexto e problema

O Nest 12 traz dois pipes de validação: o `ValidationPipe`, para classes decoradas com class-validator, e o `StandardSchemaValidationPipe`, para schemas de bibliotecas Standard Schema. O `@nestjs/config` valida o env no boot com um schema ou com uma função própria. Os dois estilos convivem na mesma aplicação, e um template desenvolvido por agentes acaba com os dois se nada fixar um. A escolha aparece em toda rota e em toda variável de ambiente, então trocar depois é reescrever todos os contratos de entrada.

## Opções consideradas

- **Zod 4 em tudo**: um schema por entrada, com o tipo TypeScript inferido dele, no env (hook `validate` do `ConfigModule`) e nas rotas (`@Body({ schema })`).
- **class-validator + class-transformer**: DTOs em classes decoradas; perde porque `@IsOptional()` deixa `null` passar por todas as regras, objetos aninhados só validam com `@ValidateNested()` e `@Type()` juntos, e o env teria um terceiro estilo, com `plainToInstance` e `validateSync`.
- **Outra biblioteca Standard Schema (Valibot, ArkType)**: funciona com os mesmos pipes; perde porque os exemplos da documentação do Nest e as skills oficiais usam Zod, que é o que o agente vai encontrar ao consultar.

## Decisão

Escolhido o **Zod 4 em tudo**, porque um único schema valida em tempo de execução, dá o tipo ao handler e serve ao env e às rotas, sem classes nem metadados de decorator. `class-validator` e `class-transformer` não são instalados, e uma regra de arquitetura reprova o import.

## Consequências

- Bom: env inválido derruba o boot com uma linha `<VARIÁVEL>: <motivo>` por erro, e todas as variáveis com erro saem na mesma mensagem.
- Bom: `.optional()` e `.partial()` aceitam campo ausente e recusam `null`, então `{"title": null}` responde 400 em vez de chegar ao banco.
- Ruim: `PartialType`, `PickType` e os demais mapped types do Nest não se aplicam; a derivação é feita com `.partial()`, `.pick()` e `.omit()` do Zod.
- Ruim: os namespaces de configuração fazem um segundo `parse` do env para ter valores tipados, porque o `process.env` só guarda strings.
- Ruim: `z.coerce.boolean()` transforma `"false"` em `true`; booleano vindo de env ou query string tem que usar `z.stringbool()`.

## Referências

Consultado em 2026-12-01.

- [Validation, documentação do NestJS](https://docs.nestjs.com/application/validation): os dois pipes, o `StandardSchemaValidationPipe` com `@Body({ schema })` e o tipo inferido do schema.
- [Configuration, documentação do NestJS](https://docs.nestjs.com/application/configuration): validação do env no boot por schema ou por função `validate`, e namespaces com `registerAs`.
