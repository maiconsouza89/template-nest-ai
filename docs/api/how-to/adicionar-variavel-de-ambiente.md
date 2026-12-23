# Adicionar uma variável de ambiente

Como fazer a aplicação ler uma variável nova, validada no boot e tipada no código. O exemplo acrescenta `REQUEST_TIMEOUT_MS`.

1. Declare a variável no `envSchema`, em `apps/api/src/config/env.schema.ts`. Sem `.default()`, ela é obrigatória e a aplicação não sobe sem ela.

   ```ts
   export const envSchema = z.object({
     // ...
     REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
   });
   ```

   O valor chega como string: use `z.coerce.number()` para números e `z.stringbool()` para booleanos (`z.coerce.boolean()` transforma `"false"` em `true`).

2. Exponha o valor num namespace. Use um existente, como `apps/api/src/config/app.config.ts`, quando o assunto for o mesmo:

   ```ts
   export const appConfig = registerAs('app', () => {
     const env = loadEnv();
     return {
       nodeEnv: env.NODE_ENV,
       port: env.PORT,
       requestTimeoutMs: env.REQUEST_TIMEOUT_MS,
     };
   });
   ```

   Para um assunto novo, crie `apps/api/src/config/<assunto>.config.ts` com outro `registerAs` e acrescente-o à lista `load` de `apps/api/src/config/config.module.ts`.

3. Acrescente a variável ao `apps/api/.env.example`, com um comentário de uma linha.

4. Injete o namespace onde o valor é usado:

   ```ts
   constructor(
     @Inject(appConfig.KEY)
     private readonly config: ConfigType<typeof appConfig>,
   ) {}
   ```

5. Acrescente a variável à tabela de [Configuração](../reference/configuracao.md) e cubra a regra nova em `apps/api/src/config/env.schema.spec.ts`.

6. Se a variável for obrigatória, dê a ela um valor de teste no campo `env` de `apps/api/vitest.config.ts` e no objeto `required` de `apps/api/src/config/env.schema.spec.ts`. Sem isso, todo teste que sobe o `AppConfigModule` falha na validação. Os testes leem a variável dali, e não do shell: o Turborepo roda as tasks de teste sem o ambiente do shell. Dê também um valor a ela no `apiEnv` de `apps/web/test/journey/run.ts`: sem isso, as [jornadas](../../web/reference/testes.md#jornadas) param nas migrations, com `Config validation error`.

Não leia `process.env` fora de `apps/api/src/config/env.schema.ts`: o `pnpm lint` reprova. Leia o valor pelo namespace.

Uma variável obrigatória nova é uma mudança incompatível: o commit leva `!` e o rodapé `BREAKING CHANGE:`, como descreve o `CONTRIBUTING.md`.

## Variável que uma task lê do shell

O caso acima é o de uma variável da aplicação. Uma variável de ferramenta, que um script lê do ambiente do shell durante uma [task](../../glossario.md) do Turborepo (por exemplo, uma opção do Testcontainers), é outro caso: o turbo roda as tasks no modo estrito e não repassa o ambiente do shell.

Acrescente o nome ao `passThroughEnv` da task, no `turbo.json` da raiz. O `*` vale como curinga:

```json
"test:int": {
  "dependsOn": ["^build"],
  "cache": false,
  "passThroughEnv": ["TESTCONTAINERS_*", "MINHA_FERRAMENTA_*"]
}
```

Numa task com cache, o valor de uma variável do `passThroughEnv` não entra no hash: mudar o valor não refaz a task. Se o resultado da task depende do valor, declare a variável em `env`, e não em `passThroughEnv`. As regras estão em [Monorepo](../../reference/monorepo.md#ambiente) e, as do hash, em [Cache](../../reference/monorepo.md#cache).
