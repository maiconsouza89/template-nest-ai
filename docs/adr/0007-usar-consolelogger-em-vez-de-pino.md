---
status: superseded
date: 2026-12-04
title: 'Usar ConsoleLogger em vez de Pino'
description: 'Por que os logs estruturados usam o ConsoleLogger do Nest, com JSON e redact, em vez de uma biblioteca dedicada como o Pino.'
supersedes:
superseded-by: '0015'
---

# 0007. Usar ConsoleLogger em vez de Pino

## Contexto e problema

Em produção a plataforma coleta o stdout do processo, e cada linha precisa ser um objeto JSON com campos consultáveis (rota, status, `requestId`, `userId`) e sem segredos. O logger aparece em toda classe da aplicação, pela classe `Logger` do Nest, e define o formato que painéis e alertas passam a consultar. O `ConsoleLogger` do Nest 12 escreve JSON, aceita parâmetros estruturados e mascara chaves com `redact`.

## Opções consideradas

- **`ConsoleLogger` do Nest**: logger embutido, com `json`, `flattenParams` e `redact`, e uma linha por requisição escrita por um middleware próprio.
- **Pino (por uma integração da comunidade)**: biblioteca dedicada, com transports no processo, serializers e o menor custo por linha; perde porque acrescenta dependências e uma integração de terceiros para entregar o que o logger embutido já entrega, e o template não precisa de transports nem tem volume que justifique o ganho.

## Decisão

Escolhido o **`ConsoleLogger` do Nest**, porque cobre JSON em stdout, campos estruturados e mascaramento sem nenhuma dependência, e o código da aplicação só conhece a classe `Logger`. O JSON é ligado com `NODE_ENV=production`; nos outros ambientes a saída é o texto legível do Nest.

## Consequências

- Bom: `logger.log('mensagem', { campo })` vira campos no nível raiz da linha JSON, e as chaves sensíveis, como `password`, `authorization` e `token`, saem como `[REDACTED]` em qualquer profundidade do objeto.
- Bom: trocar para o Pino depois não toca o código das features, que só usa `Logger`: muda a função que cria o logger e o middleware da linha de requisição.
- Ruim: `redact` não alcança mensagens em string nem stack traces; um segredo interpolado na mensagem é escrito como está.
- Ruim: não há transports: o processo só escreve em stdout e stderr, e enviar logs a outro destino é trabalho da plataforma.
- Ruim: uma falha antes de o logger ser instalado, como um env inválido, sai em texto mesmo em produção.

## Referências

Consultado em 2026-12-01.

- [Logger, documentação do NestJS](https://docs.nestjs.com/application/logger): modo JSON, `redact`, parâmetros estruturados, `flattenParams`, `bufferLogs`, e a recomendação de uma biblioteca como Pino ou Winston quando são necessários transports no processo, serializers ou o menor custo por linha.
