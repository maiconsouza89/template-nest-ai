# Abrir uma rota e ler o usuário autenticado

Toda rota nasce fechada: sem um access token válido ela responde 401. Este guia mostra como abrir uma rota para quem não tem token e como ler, numa rota fechada, quem está chamando.

## Abrir uma rota

Marque o método com `@Public()`:

```ts
import { Public } from '@nestjs/authentication';
import { Controller, Get } from '@nestjs/common';

@Controller('plans')
export class PlansController {
  @Public()
  @Get()
  list() {
    return this.plans.list();
  }
}
```

Marque o controller só quando todas as rotas dele forem públicas. Num controller com rotas dos dois tipos, marque método por método: uma rota nova nesse controller continua nascendo fechada.

## Ler o usuário num controller

Numa rota fechada, `@CurrentUser()` entrega a conta de quem chama:

```ts
import { CurrentUser } from '@nestjs/authentication';
import { Controller, Get } from '@nestjs/common';
import type { UserAccount } from '../users/users.service.js';

@Controller('orders')
export class OrdersController {
  @Get()
  list(@CurrentUser() user: UserAccount) {
    return this.orders.listByOwner(user.id);
  }
}
```

Para um campo só: `@CurrentUser('id') userId: string`.

## Ler o usuário num service

Injete o `AuthenticationContext`, que vale para a requisição em andamento sem passar o usuário de método em método:

```ts
import { AuthenticationContext } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OrdersService {
  constructor(private readonly auth: AuthenticationContext) {}

  listMine() {
    const user = this.auth.requireUser();
    return this.orders.listByOwner(user.id);
  }
}
```

`requireUser()` responde 401 quando não há usuário.

## Conferir

Escreva um teste e2e para cada rota: a pública responde sem token, e a fechada responde 401 sem token e 200 com um.

```ts
const { accessToken } = await app.get(TokenService).issue(user.id);

await request(app.getHttpServer()).get('/api/v1/orders').expect(401);
await request(app.getHttpServer())
  .get('/api/v1/orders')
  .set('Authorization', `Bearer ${accessToken}`)
  .expect(200);
```

O formato das respostas 401 e os detalhes do token estão em [Autenticação](../reference/autenticacao.md).
