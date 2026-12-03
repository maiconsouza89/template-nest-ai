---
status: accepted
date: 2026-12-02
title: 'Responder erros em RFC 9457 com exceções do Nest e errorCode'
description: 'Por que os erros de uma feature estendem as exceções HTTP do Nest com um errorCode, em vez de categorias de domínio próprias mapeadas para status pelo filtro.'
supersedes: '0004'
superseded-by:
---

# 0011. Responder erros em RFC 9457 com exceções do Nest e errorCode

## Contexto e problema

O ADR 0004 fixou o formato RFC 9457 e criou quatro categorias de erro de domínio (`NotFoundError`, `ConflictError`, `ForbiddenError`, `BusinessRuleError`), que o filtro global mapeava para o status. O motivo era dar a cada problema um `type` estável sem pôr HTTP nos services. Desde então, a `HttpException` do Nest instalado aceita um `errorCode` nas opções (`HttpExceptionOptions`, em `@nestjs/common`), que o filtro já lia para as exceções dos guards. As categorias viraram um conceito próprio do template, que quem copia a feature de referência precisa aprender e que a documentação do Nest não explica.

## Opções consideradas

- **Exceções do Nest com `errorCode`**: o erro da feature estende `NotFoundException`, `ConflictException` ou `UnprocessableEntityException` e passa o código; o filtro lê o `errorCode` de qualquer `HttpException`.
- **Manter as categorias de domínio (ADR 0004)**: os services não importam nada de HTTP; perde porque mantém uma hierarquia e uma tabela de status paralelas às do framework, para um isolamento que nenhum código do template usa.
- **Exceções do Nest sem `errorCode`**: nenhuma classe por erro; perde porque o `type` viria do status e não distinguiria "tarefa não encontrada" de "rota não encontrada".

## Decisão

Escolhidas as **exceções do Nest com `errorCode`**, porque é a forma que a skill oficial `nestjs-feature` indica para os services (`references/structure.md`, item 8) e o `errorCode` mantém o `type` estável por problema. O formato da resposta e os códigos existentes não mudam.

## Consequências

- Bom: o filtro trata um caso só, `HttpException`; um erro novo de feature não toca nele e não depende de uma categoria existir.
- Bom: a classe do erro diz o status na própria declaração (`extends NotFoundException`), sem tabela para consultar.
- Ruim: os arquivos `*.errors.ts` importam `@nestjs/common`, então os services passam a conhecer o status HTTP dos erros que lançam.
- Ruim: lançar `NotFoundException` sem `errorCode` num service continua respondendo `/problems/not_found`, sem o código da feature; nada no build impede.
- Ruim: cada `errorCode` novo ainda entra à mão no catálogo de problemas da documentação.
