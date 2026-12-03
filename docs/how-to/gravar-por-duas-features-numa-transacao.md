# Gravar por duas features numa transação

Como fazer um método de service gravar por repositórios de features diferentes de modo que as escritas valham todas ou nenhuma. O exemplo é um cadastro que cria uma conta e a organização dela: `OrganizationsService.createWithOwner`, na feature `organizations`, que usa a feature `users`. O que a transação garante está em [Transações](../reference/banco-de-dados.md#transações).

Antes de começar, os repositórios envolvidos precisam consultar por `this.txHost.tx`, como os do template; veja [Injeção](../reference/banco-de-dados.md#injeção). Um repositório que guarda o client do Drizzle fica fora da transação, e o lint o reprova.

## Passos

1. Importe o módulo da outra feature, que exporta o service dela:

   ```ts
   // src/organizations/organizations.module.ts
   @Module({
     imports: [UsersModule],
     providers: [OrganizationsService, OrganizationsRepository],
   })
   export class OrganizationsModule {}
   ```

   Uma feature usa a outra pelo service, nunca pelo repositório: a regra `feature-public-files-only` reprova o import.

2. Marque o método com `@Transactional()` e chame as escritas dentro dele:

   ```ts
   // src/organizations/organizations.service.ts
   import { Injectable } from '@nestjs/common';
   import { Transactional } from '@nestjs-cls/transactional';
   import { UsersService } from '../users/users.service.js';
   import { OrganizationsRepository } from './organizations.repository.js';

   @Injectable()
   export class OrganizationsService {
     constructor(
       private readonly users: UsersService,
       private readonly organizations: OrganizationsRepository,
     ) {}

     @Transactional()
     async createWithOwner(owner: NewUser, name: string): Promise<Organization> {
       const user = await this.users.create(owner);
       return this.organizations.create({ name, ownerId: user.id });
     }
   }
   ```

   O service não recebe nem repassa a transação: `UsersRepository` e `OrganizationsRepository` a encontram em `txHost.tx`. Se `organizations.create` lançar, a conta criada um passo antes é desfeita.

3. Mantenha dentro do método só as escritas no banco:

   - Uma depois da outra, com `await`. Todas usam a mesma conexão: nada de `Promise.all`.
   - Email, chamada HTTP e fila vão depois que o método retorna. Dentro dele, seguram a conexão e os locks, e seriam enviados mesmo que a transação fosse desfeita.
   - Não capture um erro do banco para seguir adiante. A query que falhou encerra a transação, e o resto é desfeito mesmo que o método retorne. Deixe o erro de domínio (`EmailAlreadyRegisteredError`) subir até quem chamou.
   - Não chame as operações de token do `@nestjs/authentication` (`TokenService.refresh`, `revoke`, a redefinição de senha, a verificação de email): o que elas gravam antes de um erro seria desfeito junto.

4. Chame o método como qualquer outro, do controller ou de outro service. Um método transacional chamado dentro de outro entra na transação que já está aberta.

## Teste

A regra "tudo ou nada" é provada num teste de integração, com SQL real. Monte o service e o repositório da feature com `createTestDatabaseModule`, importando o módulo da outra; faça a segunda escrita falhar e confira que a primeira não ficou:

```ts
// src/organizations/organizations.service.int-spec.ts
beforeAll(async () => {
  module = await createTestDatabaseModule({
    imports: [UsersModule],
    providers: [OrganizationsService, OrganizationsRepository],
  });
  db = testDatabase(module);
  service = module.get(OrganizationsService);
});

afterAll(async () => {
  await module.close();
});

it('creates no account when the organization fails', async () => {
  await service.createWithOwner(ana, 'Acme');

  await expect(
    service.createWithOwner(bia, 'Acme'),
  ).rejects.toBeInstanceOf(OrganizationNameTakenError);

  await expect(db.select().from(users)).resolves.toHaveLength(1);
});
```

- O teste importa o `UsersModule`, e não o `UsersRepository`: a fronteira entre features vale também para os testes.
- O `src/database/transactions.int-spec.ts` é um exemplo completo, com dois repositórios do próprio arquivo.
- Num teste unitário, um método com `@Transactional()` lança `TransactionHost not initialized`: o decorator precisa do plugin registrado. Teste a regra do método na integração.

O banco dos testes está em [Testar código que usa o banco](testar-codigo-que-usa-o-banco.md).
