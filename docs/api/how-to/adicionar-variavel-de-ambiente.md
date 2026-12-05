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

6. Se a variável for obrigatória, dê a ela um valor de teste no campo `env` de `apps/api/vitest.config.ts` e no objeto `required` de `apps/api/src/config/env.schema.spec.ts`. Sem isso, todo teste que sobe o `AppConfigModule` falha na validação.

Não leia `process.env` fora de `apps/api/src/config/env.schema.ts`: o `pnpm lint` reprova. Leia o valor pelo namespace.

Uma variável obrigatória nova é uma mudança incompatível: o commit leva `!` e o rodapé `BREAKING CHANGE:`, como descreve o `CONTRIBUTING.md`.
