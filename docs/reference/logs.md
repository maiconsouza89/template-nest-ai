# Logs

Referência dos logs da aplicação: o formato, o mascaramento de segredos, a linha por requisição e como o código escreve um log.

## Formato

| `NODE_ENV` | Saída |
|---|---|
| `production` | Um objeto JSON por linha. |
| `development` ou `test` | Texto legível do Nest, com cores. |

O nível `error` vai para stderr; os outros, para stdout. O processo não grava arquivos nem envia logs a outro destino: a plataforma coleta a saída.

Linha em JSON:

```json
{"level":"log","pid":4012,"timestamp":1796140371928,"message":"GET /api/v1/tasks/:id 200 3ms","context":"HTTP","method":"GET","route":"/api/v1/tasks/:id","status":200,"durationMs":3,"requestId":"09e498fa-4c07-4ca0-8b42-ae9a63042a5b"}
```

| Campo | Conteúdo |
|---|---|
| `level` | `log`, `warn`, `error`, `fatal`, `debug` ou `verbose`. |
| `pid` | ID do processo. |
| `timestamp` | Milissegundos desde 1970 (UTC). |
| `message` | A mensagem. |
| `context` | Nome passado a `new Logger(...)`, em geral a classe. |
| `error` | O erro logado, com `name`, `message`, `stack` e a cadeia de `cause`. |
| demais campos | Os campos do objeto passado depois da mensagem. |

Um campo com o nome de um campo da própria linha (`message`, `level`, `context`) é descartado.

O logger é criado por `createAppLogger`, em `src/http/app-logger.ts`, e instalado em `src/main.ts`. As linhas do boot ficam retidas até ele ser instalado. Uma falha anterior a isso, como uma variável de ambiente inválida, sai em texto mesmo em produção.

Os testes não passam por `main.ts` e usam o logger padrão do Nest.

## Mascaramento

Estas chaves têm o valor trocado por `[REDACTED]`, em qualquer profundidade do objeto logado e sem diferenciar maiúsculas de minúsculas:

| Chave |
|---|
| `password` |
| `passwordHash` |
| `authorization` |
| `cookie` |
| `set-cookie` |
| `secret` |
| `accessToken` |
| `refreshToken` |
| `token` |

- A chave inteira tem que coincidir: `token` não cobre `resetToken`.
- O mascaramento vale para o objeto de campos e para objetos e erros logados. Não vale para a mensagem em string nem para o stack trace.

## Linha por requisição

O `requestLogMiddleware`, em `src/http/request-log.middleware.ts`, escreve uma linha quando a resposta termina, com o contexto `HTTP`. Ele é registrado em `configureApp`, depois do request ID.

| Campo | Conteúdo |
|---|---|
| `method` | Método HTTP. |
| `route` | Padrão da rota (`/api/v1/tasks/:id`), ou `unmatched` quando a requisição não chegou a um handler (URL desconhecida, método errado, body ilegível). |
| `status` | Status da resposta. Ausente quando nenhuma resposta chegou a ser enviada. |
| `durationMs` | Milissegundos entre a chegada da requisição e o fim da resposta. |
| `requestId` | O mesmo valor do header `X-Request-Id`. |
| `userId` | ID do usuário autenticado (`req.user.id`). Ausente em requisição anônima. |
| `incomplete` | `true` quando a resposta foi cortada: o cliente desconectou ou o servidor a destruiu depois de uma falha no meio do envio. Ausente nos outros casos. |

A mensagem repete os principais: `GET /api/v1/tasks/:id 200 3ms`. Sem resposta enviada, `no response` ocupa o lugar do status.

- O nível é `error` para status 500 ou maior, `warn` para uma falha respondida de propósito (veja abaixo) e para uma resposta cortada (`incomplete`), e `log` para os demais.
- O caminho da URL e a query string nunca são logados: só o padrão da rota.
- Respostas recusadas por guards, pela validação ou por rota inexistente também geram a linha.
- Uma URL malformada, que o servidor recusa com 400 antes de qualquer middleware, não gera a linha.

## Erros 5xx

Uma resposta 5xx gera duas linhas de nível `error` com o mesmo `requestId`:

| Contexto | Conteúdo |
|---|---|
| `HTTP` | A linha da requisição. |
| `ProblemDetailsFilter` | `Request failed with <status>`, com `requestId`, `status` e o erro em `error`. Um valor lançado que não é um `Error` vai no campo `thrown`. |

Uma `ExpectedUnavailableException`, de `src/http/expected-unavailable.exception.ts`, gera só a linha `HTTP`, com nível `warn`: é um 503 respondido de propósito (uma verificação de saúde que falha, o encerramento em curso), e quem a lança já registrou a causa. Qualquer outro 503 é registrado como os demais 5xx.

Uma falha depois de a resposta começar a ser enviada é outra exceção: o status já saiu, então a linha `HTTP` mantém esse status, com `incomplete` e nível `warn`.

## Escrever um log

```ts
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class ExampleService {
  private readonly logger = new Logger(ExampleService.name);

  capture(orderId: string, amount: number) {
    this.logger.log('Payment captured', { orderId, amount });
  }
}
```

- Os dados vão no objeto depois da mensagem, nunca interpolados nela: viram campos consultáveis e passam pelo mascaramento.
- Um erro vai inteiro: `this.logger.error('Charge failed', error, { orderId })`.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/http/app-logger.ts` | `createAppLogger`: formato e chaves mascaradas. |
| `src/http/request-log.middleware.ts` | `requestLogMiddleware`: a linha por requisição. |
| `src/main.ts` | Instala o logger. |

O motivo de usar o logger do Nest está no [ADR 0007](../adr/0007-usar-consolelogger-em-vez-de-pino.md).
