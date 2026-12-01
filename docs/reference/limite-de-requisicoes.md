# Limite de requisições

Referência de quantas requisições cada cliente pode fazer, de como o cliente é identificado e do que a API responde quando o limite é passado. O limite usa o pacote `@nestjs/throttler`.

## Limites

| Onde vale | Limite | Contado por |
|---|---|---|
| Todas as rotas, somadas | 100 requisições por minuto | usuário autenticado, ou endereço IP quando a requisição não tem usuário |
| `POST /auth/register` | 10 por minuto | endereço IP |
| `POST /auth/login` | 10 por minuto | endereço IP |
| `POST /auth/email/verification` | 3 a cada 10 minutos | usuário |
| `POST /auth/password/forgot` | 5 a cada 10 minutos | endereço IP |
| `GET /health` e `GET /ready` | sem limite | |

- O limite padrão é um contador só por cliente, para a API inteira: 60 chamadas a uma rota e 40 a outra esgotam os 100.
- Uma rota com limite próprio conta à parte. As chamadas a ela não gastam o limite padrão do cliente, e o limite padrão esgotado não a bloqueia.
- `/docs` e `/docs-json` não passam pelo limite.
- Os valores são constantes do código: o padrão é `DEFAULT_RATE_LIMIT`, em `src/http/rate-limit.ts`, e os das rotas de `auth` estão em `src/auth/auth.controller.ts`. Não há variável de ambiente.

O cadastro e o login têm limite próprio porque cada chamada custa um hash de senha, cerca de 0,3 s e 128 MiB. O reenvio do email de verificação e o pedido de redefinição de senha, porque cada chamada pode enviar um email.

## Quem é o cliente

| Requisição | Contador |
|---|---|
| Com usuário autenticado | O da conta (`user:<id>`), de qualquer endereço. Dois usuários atrás do mesmo endereço têm contadores separados. |
| Sem usuário | O do endereço (`ip:<endereço>`), `req.ip`. Endereços IPv6 da mesma sub-rede `/64` contam juntos. |

Numa rota pública (`@Public()`) a requisição nunca tem usuário, mesmo que traga um token válido: ela conta pelo endereço. Um usuário tem, portanto, dois contadores: o da conta, nas rotas fechadas, e o do endereço dele, nas públicas.

O guard do limite roda depois do guard de autenticação, e por isso já encontra o usuário na requisição. A ordem vem dos imports do `AppModule`: o `RateLimitModule` fica depois do `AuthenticationModule`.

Consequência da ordem: uma requisição recusada pela autenticação (401) não é contada. Conferir um token custa pouco; a proteção contra um volume grande dessas requisições fica com o proxy na frente da aplicação.

### Atrás de um proxy

`req.ip` depende de `TRUST_PROXY`. Com o padrão (`false`) atrás de um load balancer, todo cliente anônimo tem o endereço do proxy: o mundo inteiro divide 100 requisições por minuto e 10 logins por minuto. Configure `TRUST_PROXY` com o endereço ou a sub-rede do proxy antes de expor a aplicação; veja [Segurança HTTP](seguranca-http.md#proxies-confiáveis).

- Com `NODE_ENV=production` e `TRUST_PROXY=false`, a aplicação registra um aviso no log ao subir. Sem proxy na frente, o aviso não se aplica.
- Com `TRUST_PROXY=true`, o endereço é o que o cliente manda em `X-Forwarded-For`: quem troca o header a cada requisição nunca chega ao limite. Use o endereço ou a sub-rede do proxy.

## Resposta

Uma requisição dentro do limite traz três headers:

| Header | Conteúdo |
|---|---|
| `X-RateLimit-Limit` | O limite que vale para a rota. |
| `X-RateLimit-Remaining` | Quantas requisições restam na janela. |
| `X-RateLimit-Reset` | Em quantos segundos a janela termina. |

Um navegador em outra origem lê esses headers e o `Retry-After`: o [CORS](seguranca-http.md#cors) os expõe.

Passado o limite, a resposta é 429 em `application/problem+json`, com o header `Retry-After`: os segundos até o cliente poder chamar de novo.

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 42
Content-Type: application/problem+json
```

```json
{
  "type": "/problems/too_many_requests",
  "title": "Too Many Requests",
  "status": 429,
  "detail": "Too many requests.",
  "instance": "/api/v1/auth/login",
  "requestId": "0b0f6f0e-6a55-4a3b-9d4c-3a1f0e6f9c11"
}
```

O cliente que passa do limite fica bloqueado pelo tempo de uma janela, contado da requisição que passou do limite: um minuto no limite padrão, dez minutos no reenvio de email. As requisições feitas durante o bloqueio não o prolongam.

O guard roda antes da autorização e da validação: uma requisição que seria recusada com 403 ou 400 também conta.

## Contadores em memória

Os contadores ficam na memória do processo.

- Com mais de uma instância, cada uma conta sozinha: com N instâncias, cada limite vale N vezes mais.
- Reiniciar a aplicação zera os contadores.
- Uma entrada some cerca de um minuto depois de a janela dela terminar.

Para um limite que valha entre instâncias, passe um armazenamento compartilhado (Redis) na opção `storage` do `ThrottlerModule.forRoot`, em `src/http/rate-limit.module.ts`. O template não traz esse armazenamento.

## O que o limite não cobre

- Tentativas de senha contra uma mesma conta a partir de muitos endereços: o limite do login é por endereço. Não há bloqueio de conta por tentativas.
- `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/email/verify` e `POST /auth/password/reset` só têm o limite padrão.

## Peças

| Arquivo | Papel |
|---|---|
| `src/http/rate-limit.module.ts` | `RateLimitModule`: registra o `ThrottlerModule` e o guard global, e avisa no boot sobre `TRUST_PROXY`. |
| `src/http/rate-limit.ts` | `DEFAULT_RATE_LIMIT`, `rateLimitTracker` (quem é o cliente) e o decorator `@RateLimited()`. |
| `src/app.module.ts` | Importa o `RateLimitModule` depois do `AuthenticationModule`. |
| `src/auth/auth.controller.ts` | Os limites de `register`, `login`, `email/verification` e `password/forgot`. |
| `src/health/health.controller.ts` | `@SkipThrottle()` nas verificações de saúde. |

## Nos testes

- `createTestApp` desliga o limite: uma suíte faz, de um endereço só, mais requisições do que um cliente pode. Por isso uma rota nova com limite próprio só é exercitada se ganhar um caso em `test/rate-limit.e2e-spec.ts`.
- Para testar com o limite ligado, passe `withRateLimit` como terceiro argumento: `createTestApp({ imports: [AppModule] }, { trustProxy: true }, withRateLimit)`.
- Com `trustProxy: true`, o endereço do cliente é o do header `X-Forwarded-For`: cada teste chama de um endereço próprio e começa com os contadores zerados.

Para dar um limite próprio a uma rota, veja [Limitar as requisições de uma rota](../how-to/limitar-requisicoes-de-uma-rota.md).
