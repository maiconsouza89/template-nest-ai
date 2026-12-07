# Chamar uma rota da API

Como ler ou gravar dados da API numa página do web. O exemplo lista as organizações do usuário; troque a rota e os nomes pelos seus.

Antes de começar, a rota precisa existir na API e estar no `apps/api/openapi.json`.

## Passos

1. Se a rota é nova ou mudou, regenere o documento OpenAPI e os tipos do web, e commite os dois arquivos:

   ```bash
   pnpm generate
   ```

   O comando regrava `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`. Sem isso, a rota não existe para o TypeScript.

2. Crie a função que chama a rota na pasta da feature, em `apps/web/src/features/<feature>/`. Só uma feature importa o cliente da API. Esta rota exige login, então o cliente vem de `getAuthenticatedApi()`, com o token da sessão; para uma rota pública, use `getRequestApi()`, de `@/lib/api/request-api`:

   ```ts
   // apps/web/src/features/organizations/get-organizations.ts
   import { getAuthenticatedApi } from '@/lib/session/current-user';

   export type OrganizationsResult =
     | { status: 'ok'; organizations: { id: string; name: string }[] }
     | { status: 'signed-out' }
     | { status: 'unavailable' };

   export async function getOrganizations(): Promise<OrganizationsResult> {
     const api = await getAuthenticatedApi('/organizations');
     if (!api) return { status: 'signed-out' };
     try {
       const { data, error } = await api.GET('/api/v1/organizations', {
         signal: AbortSignal.timeout(5_000),
       });
       // Uma resposta 4xx ou 5xx vem em `error`, como um problema RFC 9457.
       if (error) return { status: 'unavailable' };
       return {
         status: 'ok',
         organizations: data.items.map(({ id, name }) => ({ id, name })),
       };
     } catch {
       // Conexão recusada ou timeout: o openapi-fetch lança.
       return { status: 'unavailable' };
     }
   }
   ```

   - O caminho, os parâmetros e o corpo são conferidos pelo TypeScript contra o documento OpenAPI.
   - Peça o cliente dentro da função, nunca no topo do módulo: ele lê os headers e o cookie da requisição.
   - `getAuthenticatedApi()` recebe o caminho da página: com o access token na hora de renovar, ele redireciona para `/session/refresh`, que volta para esse caminho. Para o 401 e para as Server Actions, veja [Proteger uma página](proteger-uma-pagina.md).
   - Os dois clientes repetem o `X-Forwarded-For` da requisição; veja [Sessão](../reference/sessao.md#x-forwarded-for).
   - Devolva só o que a página usa, e não a resposta inteira da API.

3. Trate os erros que a página precisa distinguir pelo `type` do problema, que é estável. O `error` é tipado como `ProblemDetails`:

   ```ts
   if (error?.type === '/problems/organization_not_found') {
     return { status: 'not-found' };
   }
   ```

   Os tipos de problema de cada rota estão na referência do módulo, em `docs/api/reference/`; o formato, em [Pipeline HTTP](../../api/reference/pipeline-http.md#formato).

4. Crie o Server Component que chama a função. Ele chama `await connection()` antes, para que o build não grave o resultado no HTML estático:

   ```tsx
   // apps/web/src/features/organizations/organization-list.tsx
   import { connection } from 'next/server';
   import { getOrganizations } from './get-organizations';

   export async function OrganizationList() {
     await connection();
     const result = await getOrganizations();
     if (result.status !== 'ok') return <p>Tente de novo em instantes.</p>;
     return (
       <ul>
         {result.organizations.map(({ id, name }) => (
           <li key={id}>{name}</li>
         ))}
       </ul>
     );
   }
   ```

5. Use o componente numa página, dentro de `<Suspense>`; veja [Criar uma página](criar-uma-pagina.md).

6. Acrescente a rota à API falsa, em `apps/web/test/fake-api.ts`, com o corpo do schema da API, e cubra a página num e2e. Uma função que recebe o cliente como parâmetro, como `getHealth(client)` em `apps/web/src/features/health/`, também tem teste de unidade contra a API falsa; a que lê a sessão só roda dentro do Next. Veja [Testes](../reference/testes.md).

Para exigir login na página, veja [Proteger uma página](proteger-uma-pagina.md).

## O que não fazer

- **Chamar a API de um Client Component.** O cliente é `server-only`, e o `next build` falha. Um dado que o navegador precisa chega como prop, de um Server Component.
- **Chamar o cliente de uma página ou de `src/components/`.** O `pnpm lint` reprova: a chamada fica numa feature.
- **Usar `client.use()`.** Veja [Cliente da API](../reference/cliente-da-api.md#sem-clientuse).
- **Deixar a exceção subir.** Uma API fora do ar derrubaria a página com o `error.tsx`. Trate no `try/catch` e devolva um estado.
