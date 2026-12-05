# Gravar por duas features numa transação

Como fazer um método de service gravar por repositórios de features diferentes de modo que as escritas valham todas ou nenhuma. O exemplo é um cadastro que cria uma conta e a organização dela: `OrganizationsService.createWithOwner`, na feature `organizations`, que usa a feature `users`. O que a transação garante está em [Transações](../reference/banco-de-dados.md#transações).

Antes de começar, os repositórios envolvidos precisam consultar por `this.txHost.tx`, como os do template; veja [Injeção](../reference/banco-de-dados.md#injeção). Um repositório que guarda o client do Drizzle fica fora da transação, e o lint o reprova.

## Passos

1. Importe o módulo da outra feature, que exporta o service dela:

   ```ts
   // apps/api/src/organizations/organizations.module.ts
   @Module({
     imports: [UsersModule],
     controllers: [OrganizationsController],
     providers: [OrganizationsService, OrganizationsPolicy, OrganizationsRepository],
     exports: [OrganizationsService],
   })
   export class OrganizationsModule {}
   ```

   Uma feature usa a outra pelo service, nunca pelo repositório: a regra `feature-public-files-only` reprova o import.

2. Marque o método com `@Transactional()` e chame as escritas dentro dele:

   ```ts
   // apps/api/src/organizations/organizations.service.ts
   import { Injectable } from '@nestjs/common';
   import { Transactional } from '@nestjs-cls/transactional';
   import { type NewUser, UsersService } from '../users/users.service.js';
   import { OrganizationsRepository } from './organizations.repository.js';

   @Injectable()
   export class OrganizationsService {
     constructor(
       private readonly users: UsersService,
       private readonly organizations: OrganizationsRepository,
     ) {}

     @Transactional()
     async createWithOwner(owner: NewUser, name: string) {
       const user = await this.users.create(owner);
       const organization = await this.organizations.create(name);
       await this.organizations.addMember(organization.id, user.id, 'owner');
       return { owner: user, organization: { ...organization, role: 'owner' } };
     }
   }
   ```

   O service não recebe nem repassa a transação: `UsersRepository` e `OrganizationsRepository` a encontram em `txHost.tx`. Se `addMember` lançar, a conta e a organização criadas antes são desfeitas.

   Um tipo que a outra feature declara no repositório, privado, chega pelo service dela: `users.service.ts` reexporta `NewUser`.

3. Mantenha dentro do método só as escritas no banco:

   - Uma depois da outra, com `await`. Todas usam a mesma conexão: nada de `Promise.all`.
   - Email, chamada HTTP e fila vão depois que o método retorna. Dentro dele, seguram a conexão e os locks, e seriam enviados mesmo que a transação fosse desfeita.
   - Não capture um erro do banco para seguir adiante. A query que falhou encerra a transação, e o resto é desfeito mesmo que o método retorne. Deixe o erro de domínio (`EmailAlreadyRegisteredError`) subir até quem chamou.
   - Não chame as operações de token do `@nestjs/authentication` (`TokenService.refresh`, `revoke`, a redefinição de senha, a verificação de email): o que elas gravam antes de um erro seria desfeito junto.

4. Chame o método como qualquer outro, do controller ou de outro service. Um método transacional chamado dentro de outro entra na transação que já está aberta. O cadastro, em `AuthService.register`, faz o hash da senha antes, chama `createWithOwner` e só depois que ele retorna envia o email de verificação.

## Teste

A regra "tudo ou nada" é provada num teste de integração, com SQL real. Monte o módulo da feature com `createTestDatabaseModule`; faça uma escrita falhar, trocando o método do repositório por um que lança, e confira que nenhuma ficou:

```ts
// apps/api/src/organizations/organizations.service.int-spec.ts
beforeAll(async () => {
  module = await createTestDatabaseModule({
    imports: [OrganizationsModule, AuthorizationModule.forRoot()],
  });
  db = testDatabase(module);
  service = module.get(OrganizationsService);
  repository = module.get(OrganizationsRepository);
});

afterAll(async () => {
  await module.close();
});

it('persists nothing when writing the membership fails', async () => {
  vi.spyOn(repository, 'addMember').mockRejectedValue(new Error('boom'));

  await expect(
    service.createWithOwner({ email: 'ana@example.com', passwordHash: 'hash' }, 'Acme'),
  ).rejects.toThrow('boom');

  await expect(db.select().from(users)).resolves.toEqual([]);
  await expect(db.select().from(organizations)).resolves.toEqual([]);
});
```

- O teste importa o `OrganizationsModule`, que traz o `UsersModule`, e não o `UsersRepository`: a fronteira entre features vale também para os testes.
- O `AuthorizationModule.forRoot()` entra porque o service injeta o `AuthorizationService`.
- O `apps/api/src/database/transactions.int-spec.ts` é um exemplo completo, com dois repositórios do próprio arquivo.
- Num teste unitário, um método com `@Transactional()` lança `TransactionHost not initialized`: o decorator precisa do plugin registrado. Teste a regra do método na integração.

O banco dos testes está em [Testar código que usa o banco](testar-codigo-que-usa-o-banco.md).
