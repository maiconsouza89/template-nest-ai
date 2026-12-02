# Exigir email verificado em uma rota

Como fechar uma rota para contas que ainda não confirmaram o email. O exemplo é um controller de pedidos; `src/tasks/tasks.controller.ts` é a implementação de referência.

Por padrão, uma conta com o email não verificado usa a API normalmente; veja [Verificação de email](../reference/verificacao-de-email.md).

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
   const users = app.get(UsersService);
   const user = await users.create({ email: 'ana@example.com', passwordHash: 'hash' });
   const { accessToken } = await app.get(TokenService).issue(user.id);

   const res = await request(app.getHttpServer())
     .get('/api/v1/orders')
     .set('Authorization', `Bearer ${accessToken}`)
     .expect(403);
   expect(res.body.type).toBe('/problems/email_unverified');

   await users.markEmailVerified(user.id, user.email);
   await request(app.getHttpServer())
     .get('/api/v1/orders')
     .set('Authorization', `Bearer ${accessToken}`)
     .expect(200);
   ```

   O mesmo token serve antes e depois: a conta é lida do banco a cada requisição.

## O que a conta não verificada recebe

403 com o problema `email_unverified`, antes da validação da entrada e da policy. O cliente resolve pedindo o email de novo em `POST /auth/email/verification` e confirmando o link.

Para verificar uma conta à mão no ambiente local, veja [Verificar o email no ambiente local](verificar-email-no-ambiente-local.md).
