# Exigir email verificado em uma rota

Como fechar uma rota para contas que ainda não confirmaram o email. O exemplo é um controller de pedidos; `apps/api/src/tasks/tasks.controller.ts` é a implementação de referência.

Por padrão, uma conta com o email não verificado usa a API normalmente; veja [Verificação de email](../reference/autenticacao.md#verificação-de-email).

1. Marque o controller, ou só o método, com `@Authenticate({ verifiedEmail: true })`:

   ```ts
   import { Authenticate } from '@nestjs/authentication';
   import { Can } from '@nestjs/authorization';
   import { Controller, Get } from '@nestjs/common';

   @Controller('orders')
   @Authenticate({ verifiedEmail: true })
   @Can.Anyone()
   export class OrdersController {
     @Get()
     list() { ... }
   }
   ```

   No controller, a exigência vale para todas as rotas dele. A rota continua precisando dizer quem pode chamá-la (`@Can.Anyone()` ou `@Can()`); veja [Autorização](../reference/autorizacao.md#negada-por-padrão).

2. Teste a rota num teste e2e, com uma conta verificada e uma não verificada:

   ```ts
   // De `apps/api/test/create-test-app.ts`: cria a conta e emite os tokens, sem o login.
   const unverified = await signIn(app, 'new@example.com', { verified: false });
   const verified = await signIn(app, 'ana@example.com');

   const res = await request(app.getHttpServer())
     .get('/api/v1/orders')
     .auth(unverified.accessToken, { type: 'bearer' })
     .expect(403);
   expect(res.body.type).toBe('/problems/email_unverified');

   await request(app.getHttpServer())
     .get('/api/v1/orders')
     .auth(verified.accessToken, { type: 'bearer' })
     .expect(200);
   ```

   Um token emitido antes da verificação passa a servir depois dela: a conta é lida do banco a cada requisição.

## O que a conta não verificada recebe

403 com o problema `email_unverified`, antes da validação da entrada e da policy. O cliente resolve pedindo o email de novo em `POST /auth/email/verification` e confirmando o link.

Para verificar uma conta à mão no ambiente local, veja [Testar os emails no ambiente local](testar-emails-no-ambiente-local.md#confirmar-um-email).
