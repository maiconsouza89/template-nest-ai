---
status: accepted
date: 2026-12-04
title: 'Usar Pino com nestjs-pino para ter o request ID em toda linha'
description: 'Por que o Pino, pelo nestjs-pino, em vez do ConsoleLogger com nestjs-cls, para que toda linha escrita durante uma requisição leve o request ID.'
supersedes: '0007'
superseded-by:
---

# 0015. Usar Pino com nestjs-pino para ter o request ID em toda linha

## Contexto e problema

A ADR 0007 escolheu o `ConsoleLogger` do Nest, e o request ID só saía na linha de requisição: uma linha escrita por um service durante a requisição não tinha como ser ligada a ela sem receber o id como parâmetro. Ter o request ID em toda linha é o que muda desde a 0007. O `ConsoleLogger` continua sendo o que a doc do Nest e a skill `nestjs-production` recomendam, então a troca diverge da fonte nº 1 do `AGENTS.md` e foi decidida com o usuário. O formato da linha define o que painéis e alertas consultam, por isso a escolha é cara de reverter.

## Opções consideradas

- **Pino pelo `nestjs-pino`**: o `pino-http` guarda um logger filho por requisição em `AsyncLocalStorage`, e o `Logger` do Nest escreve por ele, com o id em toda linha.
- **`ConsoleLogger` com `nestjs-cls`**: o CLS já instalado guarda o id, e uma subclasse do `ConsoleLogger` o acrescenta a cada linha; perdeu porque mantém código próprio de log (a subclasse e o middleware da linha de requisição) para o que o `nestjs-pino` entrega por configuração.
- **Manter a 0007**: sem dependência nova; perdeu porque não entrega o id em toda linha.

## Decisão

Escolhido o **Pino pelo `nestjs-pino`**, na configuração mais próxima do padrão: campos do Pino e linha `request completed` do `pino-http`, mudando só o que tem motivo de segurança ou operação (serializers de `req` e `res` restritos, `redact`, `level` em texto, o id com o nome `requestId` do contrato público). JSON em stdout em todos os ambientes, e o código das features continua usando só o `Logger` de `@nestjs/common`.

## Consequências

- Bom: toda linha escrita durante uma requisição, por qualquer `Logger`, sai com `requestId`, o mesmo valor do header `X-Request-Id` e do corpo de erro.
- Ruim: os campos do log mudam (`msg`, `time`, `req`, `res`, `responseTime`): consultas que usavam `message`, `route` ou `durationMs` quebram.
- Ruim: o `redact` do Pino é por caminho, diferencia maiúsculas e o `*` cobre um nível; uma chave sensível com outra caixa ou mais funda sai como está.
- Ruim: o `Logger` do `nestjs-pino` pede o estilo do Pino, `logger.log({ campos }, 'msg')`; um objeto depois da mensagem vira o `context`, e os campos se perdem sem erro.
- Ruim: entram três dependências de produção (`nestjs-pino`, `pino`, `pino-http`), de uma integração da comunidade que só documenta Express e Fastify; o `NodeAdapter` fica coberto pelos testes e2e.

## Referências

Consultado em 2026-12-04.

- [nestjs-pino, README](https://github.com/iamolegga/nestjs-pino): contexto da requisição em toda linha pelo `Logger`, `bufferLogs` com `app.useLogger(app.get(Logger))`, e opções do `pino-http` repassadas em `pinoHttp`.
- [pino-http, opções](https://github.com/pinojs/pino-http#pinohttpopts-stream): `quietReqLogger`, `customAttributeKeys.reqId`, `genReqId`, `autoLogging.ignore` e `customLogLevel`, usados na configuração.
- [Pino, redaction](https://github.com/pinojs/pino/blob/main/docs/redaction.md): `redact` por caminho, com `*` de um nível.
- [Logger, documentação do NestJS](https://docs.nestjs.com/techniques/logger): recomendação do `ConsoleLogger` e de uma biblioteca dedicada só quando há necessidade além dele.
- [nestjs-pino 5.3.2, npm](https://www.npmjs.com/package/nestjs-pino/v/5.3.2): as peer dependencies aceitam `@nestjs/core` `^12.0.2`, `pino` `^10` e `pino-http` `^11`.
