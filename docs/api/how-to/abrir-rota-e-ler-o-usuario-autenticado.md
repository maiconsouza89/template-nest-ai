# Abrir uma rota e ler o usuário autenticado

Toda rota nasce fechada: sem um access token válido ela responde 401, e com um token ela responde 403 até declarar quem pode chamá-la. Este guia mostra como abrir uma rota para quem não tem token, como abri-la para qualquer usuário autenticado e como ler quem está chamando.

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

O Swagger não lê o guard. A rota fechada pede o token no documento OpenAPI com `@ApiBearerAuth()`, do `@nestjs/swagger`, no controller ou no método; a pública não leva o decorator. Sem ele, o Swagger UI não mostra o cadeado nem manda o token, e o `apps/api/test/openapi.e2e-spec.ts` falha. Veja [Autenticação no documento](../reference/pipeline-http.md#autenticação-no-documento).

## Abrir uma rota para qualquer usuário autenticado

Marque o método com `@Can.Anyone()`. A rota continua exigindo o token, mas não confere papel:

```ts
import { Can } from '@nestjs/authorization';
import { Controller, Get } from '@nestjs/common';

@Controller('orders')
export class OrdersController {
  @Get()
  @Can.Anyone()
  list() {
    return this.orders.listMine();
  }
}
```

Uma rota com `@Can.Anyone()` atende todo usuário: é o service que limita o que cada um vê, filtrando na query pelo dono ou pela organização de que quem chama é membro. Para deixar a rota só para um papel, veja [Restringir uma rota com uma policy](restringir-rota-com-policy.md).

## Ler o usuário num controller

Numa rota fechada, `@CurrentUser()` entrega a conta de quem chama:

```ts
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Controller, Get } from '@nestjs/common';
import type { UserAccount } from '../users/users.service.js';

@Controller('orders')
export class OrdersController {
  @Get()
  @Can.Anyone()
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

Escreva um teste e2e para cada rota: a pública responde sem token, e a fechada responde 401 sem token e 200 com um. Um 403 com um token válido quer dizer que a rota não declarou `@Can.Anyone()` nem `@Can()`.

```ts
// De `apps/api/test/create-test-app.ts`: cria a conta e emite os tokens, sem o login.
const { accessToken } = await signIn(app, 'ana@example.com');

await request(app.getHttpServer()).get('/api/v1/orders').expect(401);
await request(app.getHttpServer())
  .get('/api/v1/orders')
  .set('Authorization', `Bearer ${accessToken}`)
  .expect(200);
```

O formato das respostas 401 e os detalhes do token estão em [Autenticação](../reference/autenticacao.md); as declarações de acesso, em [Autorização](../reference/autorizacao.md).
