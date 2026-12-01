# Limitar as requisições de uma rota

Como dar a uma rota um limite mais apertado que o padrão de 100 requisições por minuto, ou tirar o limite dela. Use um limite próprio em rotas caras ou abertas a abuso: as que fazem hash de senha, enviam email ou chamam um serviço pago.

## Dar um limite próprio

1. Declare o limite no controller, com o motivo, e marque a rota com `@RateLimited()`:

   ```ts
   import { type RateLimit, RateLimited } from '../http/rate-limit.js';

   // Each call renders a PDF.
   const EXPORT_RATE_LIMIT: RateLimit = { limit: 5, ttl: 60_000 };

   @Controller('reports')
   export class ReportsController {
     @Post('export')
     @Can.Anyone()
     @RateLimited(EXPORT_RATE_LIMIT)
     export() {
       return this.reports.export();
     }
   }
   ```

   `limit` é o número de requisições e `ttl` é a janela, em milissegundos. Quem passa do limite fica bloqueado pelo tempo de uma janela.

2. Saiba por quem o limite conta: por usuário numa rota autenticada, por endereço IP numa rota pública. A rota conta à parte do limite padrão.

3. Teste a rota em `test/rate-limit.e2e-spec.ts`, que roda com o limite ligado. Os outros testes e2e rodam com o limite desligado.

   ```ts
   const statuses = await times(6, () => post('/api/v1/reports/export', address, token));

   expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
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
  curl -s -o /dev/null -w '%{http_code}\n' -X POST http://localhost:3000/api/v1/auth/login \
    -H 'Content-Type: application/json' -d '{"email":"a@example.com","password":"x"}'
done
```

As dez primeiras respostas são 401 e a décima primeira é 429. Reiniciar a aplicação zera os contadores.

As regras do limite, a resposta 429 e o que ele não cobre estão em [Limite de requisições](../reference/limite-de-requisicoes.md).
