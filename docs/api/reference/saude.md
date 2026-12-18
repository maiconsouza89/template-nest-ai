# Saúde e encerramento

Referência das rotas que o orquestrador consulta, do que acontece quando o processo recebe `SIGTERM` e do tempo de vida das conexões ociosas.

## Rotas

As duas rotas ficam na raiz, fora de `/api/v1`, e são públicas: o controller é marcado com `@Public()`, porque o orquestrador não tem credenciais. Veja [Autenticação](autenticacao.md#rotas-fechadas-por-padrão).

| Rota | Pergunta que responde | O que verifica | Sucesso | Falha |
|---|---|---|---|---|
| `GET /health` | O processo está vivo? | Nada além do próprio processo. Não toca no banco. | 200 | 503 durante o encerramento |
| `GET /ready` | A aplicação pode atender? | O banco responde a `SELECT 1` em até 2 segundos. | 200 | 503 com o banco fora do ar, e durante o encerramento |

As duas rotas não têm [limite de requisições](pipeline-http.md#limite-de-requisições): as verificações vêm sempre dos mesmos poucos endereços.

**O bucket das imagens fica fora da prontidão.** Com ele fora do ar, `/ready` continua respondendo 200: só o envio de uma foto ou de um logo falha, com 503 `storage_unavailable`, e o resto da API atende. Tirar a aplicação do balanceador por causa do bucket levaria todas as outras rotas junto. Veja [Armazenamento](armazenamento.md#falhas-do-bucket).

Use `/health` como verificação de vida (reiniciar o processo não conserta um banco fora do ar) e `/ready` como verificação de prontidão (enquanto ela falha, o balanceador não envia tráfego).

As respostas levam `Cache-Control: no-cache, no-store, must-revalidate`.

## Resposta de sucesso

`GET /ready`:

```json
{
  "status": "ok",
  "info": { "database": { "responseTime": 3, "status": "up" } },
  "error": {},
  "details": { "database": { "responseTime": 3, "status": "up" } }
}
```

`GET /health` responde o mesmo formato, com `info` e `details` vazios.

- O corpo é o `HealthCheckResult` do Terminus. Os formatos estão em `apps/api/src/health/health-check.schema.ts`, cada um com um `example`: `livenessResponseSchema` (componente `LivenessResponse` do OpenAPI), de `/health`, e `readinessResponseSchema` (componente `ReadinessResponse`), de `/ready`. As rotas os declaram com `@ApiOkResponse({ standardSchema })`; veja [O que entra no documento](pipeline-http.md#o-que-entra-no-documento).
- `status` é sempre `ok`, e cada verificação, `up`: uma que falha responde 503. `error` vem sempre vazio.
- A documentação do próprio Terminus fica desligada (`@HealthCheck({ swaggerDocumentation: false })`): ela descreveria o corpo 503 dele, e a falha responde um problema, como qualquer outro erro.

## Resposta de falha

Uma verificação que falha responde 503 como qualquer outro erro, em `application/problem+json`, com `type` `/problems/service_unavailable`; veja [Erros](pipeline-http.md#erros). O corpo não diz o que falhou: a causa vai para o log, numa linha de nível 50 (`error`) do Terminus, `Health Check has failed!`. O filtro de erros também escreve a linha `Request failed with 503` em nível 50; veja [Logs](pipeline-http.md#erros-5xx). As verificações de saúde não têm linha de requisição, nem quando falham. As respondidas durante o encerramento são esperadas, e a linha do filtro aparece como erro no log.

## Encerramento

`main.ts` liga os hooks de encerramento para `SIGTERM` e `SIGINT`, com `useProcessExit`. Ao receber `SIGTERM`:

1. `/health` e `/ready` passam a responder 503. As outras rotas continuam atendendo.
2. A aplicação espera 5 segundos em produção, para o balanceador notar a falha e parar de enviar tráfego.
3. O servidor HTTP deixa de aceitar conexões, e o pool do banco e o transporte de email são fechados.
4. O processo termina com código 0.

O padrão do Nest é terminar reenviando o sinal a si mesmo, o que o orquestrador lê como falha (código 143) e o processo de PID 1 de um container ignora. `useProcessExit` troca isso por `process.exit(0)` depois que os hooks terminam. Qualquer outro sinal (`SIGABRT`, `SIGSEGV`...) mata o processo sem os hooks, com o código do próprio sinal.

| Parâmetro | Valor |
|---|---|
| Espera | 5 segundos com `NODE_ENV=production`, nenhuma nos outros ambientes. É uma constante de `apps/api/src/health/health.module.ts`. |
| Sinal que aplica a espera | `SIGTERM`. Com `SIGINT` (Ctrl+C) a aplicação fecha sem esperar. |

O prazo que o orquestrador dá ao processo antes de matá-lo precisa ser maior que a espera. O `docker stop` dá 10 segundos por padrão; um processo morto antes de terminar sai com código 137. Veja [Entrega](../../reference/entrega.md#encerramento).

## Conexões ociosas

`configureApp` define quanto tempo o servidor mantém aberta uma conexão keep-alive sem uso.

| Parâmetro | Valor | Origem |
|---|---|---|
| `keepAliveTimeout` | 65 segundos | constante de `apps/api/src/configure-app.ts` |
| `headersTimeout` | `keepAliveTimeout` mais 1 segundo | calculado |

O valor precisa ser maior que o tempo de ociosidade do balanceador à frente da aplicação (60 segundos num ALB da AWS). Com um valor menor, o balanceador reutiliza uma conexão que a aplicação acabou de fechar e responde 502. Atrás de um balanceador com ociosidade maior, aumente a constante.

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/src/health/health.module.ts` | `HealthModule`: registra o `@nestjs/terminus` com a espera do encerramento. |
| `apps/api/src/health/health.controller.ts` | As duas rotas. |
| `apps/api/src/health/health-check.schema.ts` | `livenessResponseSchema` e `readinessResponseSchema`: o corpo do 200 de cada rota, com exemplo. |
| `apps/api/src/database/database.probe.ts` | `DatabaseProbe`: o `SELECT 1` da verificação de prontidão. |
| `apps/api/src/main.ts` | Liga os hooks de encerramento. |
| `apps/api/src/configure-app.ts` | Define `keepAliveTimeout` e `headersTimeout`. |
