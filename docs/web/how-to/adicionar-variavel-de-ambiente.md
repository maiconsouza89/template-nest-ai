# Adicionar uma variável de ambiente ao web

Como acrescentar uma variável que o servidor do web lê. O exemplo cria `SUPPORT_EMAIL`; troque o nome pelo seu.

O web só tem variáveis de servidor, lidas em runtime. Uma variável `NEXT_PUBLIC_*` é gravada no bundle do navegador durante o build, e a imagem deixaria de servir para qualquer ambiente: um valor que o navegador precisa chega como prop, de um Server Component.

## Passos

1. Declare a variável no schema, em `apps/web/src/lib/env.ts`:

   ```ts
   const envSchema = z.object({
     API_URL: z.url({ protocol: /^https?$/, hostname: /.+/ }),
     SUPPORT_EMAIL: z.email(),
   });
   ```

   Uma variável opcional leva `.optional()` ou `.default(...)`. Sem isso, o web não sobe sem ela.

2. Acrescente-a ao `apps/web/.env.example`, com um comentário de uma linha, e ao seu `apps/web/.env.local`.

3. Leia o valor com `loadEnv()`, dentro de uma função, num arquivo que só roda no servidor:

   ```ts
   import { loadEnv } from '@/lib/env';

   export function supportEmail(): string {
     return loadEnv().SUPPORT_EMAIL;
   }
   ```

   Nunca no topo do módulo: o `next build` carrega os módulos das páginas sem as variáveis, e o build quebraria.

4. O Server Component que usa o valor chama `await connection()` antes; veja [Arquitetura](../reference/arquitetura.md#cache-components).

5. Acrescente um caso ao `apps/web/src/lib/env.spec.ts` e documente a variável em [Configuração](../reference/configuracao.md#variáveis-de-ambiente).

6. Se o `apps/web/playwright.config.ts` sobe o web sem a variável, os e2e param no boot: acrescente-a ao `env` do `next start`, no `webServer`. Faça o mesmo no ambiente que `apps/web/test/journey/run.ts` passa ao web, para as [jornadas](../reference/testes.md#jornadas).

## Variável que o build lê

Uma variável lida durante o `next build` (no `next.config.ts`, por exemplo) muda o resultado do build. Declare-a no `env` da task `build`, em `apps/web/turbo.json`, para ela entrar no hash do cache e chegar ao script no modo estrito:

```json
"build": {
  "outputs": [".next/**", "!.next/cache/**", "!.next/dev/**"],
  "env": ["MINHA_VARIAVEL"]
}
```

A `API_URL` não está lá de propósito: ela é lida em runtime, e o build é o mesmo para qualquer valor. Veja [Monorepo](../../reference/monorepo.md#ambiente).
