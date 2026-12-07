# Restringir uma rota com uma policy

Como deixar uma rota só para quem tem um papel. O exemplo é uma lista de relatórios que só administradores podem ler. A policy de referência do template é a `UsersPolicy`, de `apps/api/src/users/users.policy.ts`, que deixa `GET /users` só para `admin`; o teste dela está em `apps/api/src/users/users.policy.spec.ts` e o da rota, em `apps/api/test/users.e2e-spec.ts`.

Toda rota precisa dizer quem pode chamá-la; sem isso, ela responde 403 a todo usuário. Veja [Autorização](../reference/autorizacao.md#negada-por-padrão).

1. Crie a policy em `apps/api/src/<feature>/<feature>.policy.ts`. Cada método é uma habilidade: recebe o usuário e devolve `true` para permitir.

   ```ts
   // apps/api/src/reports/reports.policy.ts
   import { Policy } from '@nestjs/authorization';
   import type { UserAccount } from '../users/users.service.js';

   @Policy()
   export class ReportsPolicy {
     list(user: UserAccount | null): boolean {
       return user?.role === 'admin';
     }
   }
   ```

   O usuário pode ser `null`; trate esse caso como negado.

2. Registre a policy nos `providers` do módulo da feature:

   ```ts
   @Module({
     controllers: [ReportsController],
     providers: [ReportsService, ReportsPolicy],
   })
   export class ReportsModule {}
   ```

3. Marque a rota com `@Can()`:

   ```ts
   import { Can } from '@nestjs/authorization';

   @Controller('reports')
   export class ReportsController {
     @Get()
     @Can(ReportsPolicy, 'list')
     list() {
       return this.reports.list();
     }
   }
   ```

   Um nome de habilidade que não existe na policy não compila.

4. Teste a policy num teste unitário:

   ```ts
   const policy = new ReportsPolicy();

   expect(policy.list({ ...user, role: 'admin' })).toBe(true);
   expect(policy.list(user)).toBe(false);
   expect(policy.list(null)).toBe(false);
   ```

5. Teste a rota num teste e2e, com um caso permitido e um negado:

   ```ts
   await request(app.getHttpServer())
     .get('/api/v1/reports')
     .set('Authorization', `Bearer ${adminToken}`)
     .expect(200);
   await request(app.getHttpServer())
     .get('/api/v1/reports')
     .set('Authorization', `Bearer ${userToken}`)
     .expect(403);
   ```

   Para ter um administrador no teste, crie a conta e chame `app.get(UsersService).promoteToAdmin(email)`.

## Rota para qualquer usuário autenticado

Quando a rota não depende de papel, marque-a com `@Can.Anyone()` em vez de criar uma policy, como faz o `TasksController`: uma policy só existe onde há regra; veja [Abrir uma rota e ler o usuário autenticado](abrir-rota-e-ler-o-usuario-autenticado.md).
