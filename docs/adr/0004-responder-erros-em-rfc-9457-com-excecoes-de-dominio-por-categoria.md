---
status: superseded
date: 2026-12-02
title: 'Responder erros em RFC 9457 com exceções de domínio por categoria'
description: 'Por que os erros saem como Problem Details por um filtro global e os services lançam erros de domínio, em vez do corpo padrão do Nest e de HttpException nos services.'
supersedes:
superseded-by: '0011'
---

# 0004. Responder erros em RFC 9457 com exceções de domínio por categoria

## Contexto e problema

O Nest responde erros como `{ statusCode, message, error }`, um formato próprio em que `message` ora é string, ora é lista, e que não identifica o problema de forma estável para o cliente. O caminho documentado para sinalizar um erro é lançar `NotFoundException` e afins de dentro do service, o que amarra a regra de negócio ao HTTP. O formato de erro é contrato público: depois que clientes dependem dele, mudar é quebra de compatibilidade. O template precisa fixá-lo antes da primeira feature.

## Opções consideradas

- **RFC 9457 + erros de domínio por categoria**: um filtro global responde `application/problem+json`; os services lançam subclasses de `NotFoundError`, `ConflictError`, `ForbiddenError` ou `BusinessRuleError`, e o filtro mapeia a categoria para o status.
- **Corpo padrão do Nest com `HttpException` nos services**: nenhuma linha de código; perde porque o formato não é um padrão, não tem identificador estável do problema e põe status HTTP dentro da regra de negócio.
- **RFC 9457 com `HttpException` nos services**: só o filtro; perde porque o `type` do problema viria do status, sem distinguir "task não encontrada" de "rota não encontrada", e os services continuariam presos ao HTTP.

## Decisão

Escolhido **RFC 9457 + erros de domínio por categoria**, porque dá ao cliente um formato padronizado com um `type` estável por problema e mantém os services sem conhecer HTTP. O corpo é `{ type, title, status, detail, instance }` mais as extensões `requestId` e `errors` (lista `{ path, message }` na validação).

## Consequências

- Bom: um erro de domínio novo estende uma categoria e já responde com o status certo, sem tocar no filtro.
- Bom: exceções do Nest (validação, guards, rota inexistente) passam pelo mesmo filtro, então toda resposta de erro tem o mesmo formato e o mesmo `Content-Type`.
- Bom: um erro inesperado responde 500 com `detail` genérico; a mensagem original vai só para o log, com o `requestId`.
- Ruim: lançar `NotFoundException` num service ainda funciona e responde como `/problems/not_found`, sem o código da feature; nada no build impede.
- Ruim: cada `code` novo tem que entrar à mão no catálogo de problemas da documentação; esquecer passa nos testes.

## Referências

Consultado em 2026-12-01.

- [RFC 9457: Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457): media type `application/problem+json`, membros `type`, `title`, `status`, `detail` e `instance`, e a permissão de membros de extensão (seção 3.2).
