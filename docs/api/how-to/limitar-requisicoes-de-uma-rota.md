# Limitar as requisições de uma rota

Como dar a uma rota um limite mais apertado que o padrão de 100 requisições por minuto, ou tirar o limite dela. Use um limite próprio em rotas caras ou abertas a abuso: as que fazem hash de senha, enviam email ou chamam um serviço pago.

## Dar um limite próprio

1. Marque a rota com `@Throttle()`, do `@nestjs/throttler`, com o motivo num comentário:

   ```ts
   import { Throttle } from '@nestjs/throttler';

   @Controller('reports')
   export class ReportsController {
     // Each call renders a PDF.
     @Post('export')
     @Can.Anyone()
     @Throttle({ default: { limit: 5, ttl: 60_000 } })
     export() {
       return this.reports.export();
     }
   }
   ```

   `limit` é o número de requisições e `ttl` é a janela, em milissegundos. Quem passa do limite fica bloqueado pelo tempo de uma janela. A chave é `default`, o nome do limite padrão: com outro nome, a resposta 429 sai com `Retry-After-<nome>` no lugar de `Retry-After`.

2. Saiba por quem o limite conta: por usuário numa rota autenticada, por endereço IP numa rota pública. O limite da rota substitui o padrão nela.

3. Confira o limite em `apps/api/test/http-pipeline.e2e-spec.ts`, que roda com o limite ligado; os outros testes e2e rodam com ele desligado. Uma requisição basta: o header `X-RateLimit-Limit` diz o limite da rota, e o `X-RateLimit-Reset`, quantos segundos faltam para a janela fechar.

   ```ts
   const res = await http()
     .post('/api/v1/reports/export')
     .auth(accessToken, { type: 'bearer' })
     .expect(201);

   expect(res.headers['x-ratelimit-limit']).toBe('5');
   ```

## Tirar o limite de uma rota

Marque o método ou o controller com `@SkipThrottle()`, do `@nestjs/throttler`. É para rotas chamadas por máquinas a partir de poucos endereços, como as verificações de saúde:

```ts
import { SkipThrottle } from '@nestjs/throttler';

@Public()
@SkipThrottle()
@Controller({ version: VERSION_NEUTRAL })
export class HealthController {}
```

## Conferir no ambiente local

```bash
for i in $(seq 1 11); do
  curl -s -o /dev/null -w '%{http_code}\n' -X POST http://localhost:4000/api/v1/auth/login \
    -H 'Content-Type: application/json' -d '{"email":"a@example.com","password":"x"}'
done
```

As dez primeiras respostas são 401 e a décima primeira é 429. Reiniciar a aplicação zera os contadores.

As regras do limite, a resposta 429 e o que ele não cobre estão em [Limite de requisições](../reference/pipeline-http.md#limite-de-requisições).
