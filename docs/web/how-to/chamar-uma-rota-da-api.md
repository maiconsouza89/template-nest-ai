# Chamar uma rota da API

Como ler ou gravar dados da API numa página do web. O exemplo lista as organizações do usuário; troque a rota e os nomes pelos seus.

Antes de começar, a rota precisa existir na API e estar no `apps/api/openapi.json`.

## Passos

1. Se a rota é nova ou mudou, regenere o documento OpenAPI e os tipos do web, e commite os dois arquivos:

   ```bash
   pnpm generate
   ```

   O comando regrava `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`. Sem isso, a rota não existe para o TypeScript.

2. Crie o arquivo de dados na pasta da feature, em `apps/web/src/features/<feature>/`, com o sufixo `.api.ts`. Ele recebe o cliente, chama a rota e devolve só o que a página usa:

   ```ts
   // apps/web/src/features/organizations/get-organizations.api.ts
   import 'server-only';
   import { answerOf } from '@/lib/api/answer';
   import type { ApiClient } from '@/lib/api/client';

   const TIMEOUT_MS = 5_000;

   export type OrganizationsResult =
     | { status: 'ok'; organizations: { id: string; name: string }[] }
     | { status: 'unavailable' };

   export async function getOrganizations(
     api: ApiClient,
   ): Promise<OrganizationsResult> {
     const answer = await answerOf(
       api.GET('/api/v1/organizations', {
         signal: AbortSignal.timeout(TIMEOUT_MS),
       }),
     );
     if (!answer.ok) return { status: 'unavailable' };
     return {
       status: 'ok',
       organizations: answer.data.items.map(({ id, name }) => ({ id, name })),
     };
   }
   ```

   - O caminho, os parâmetros e o corpo são conferidos pelo TypeScript contra o documento OpenAPI.
   - O `answerOf()` não lança: uma resposta 4xx ou 5xx vem com o `status` e o `problem`, e a API fora do ar, sem `status`. Veja [Cliente da API](../reference/cliente-da-api.md#apianswer).
   - O arquivo não importa o React, o Next, a sessão nem `getRequestApi()`, e só importa o tipo do cliente: o `pnpm lint` reprova o contrário.
   - Devolva só o que a página usa, e não a resposta inteira da API.

3. Trate os erros que a página precisa distinguir pelo código do problema, que é estável:

   ```ts
   if (problemCode(answer.problem) === 'organization_not_found') {
     return { status: 'not-found' };
   }
   ```

   `problemCode()` é de `@/lib/api/problems`. Os tipos de problema de cada rota estão na referência do módulo, em `docs/api/reference/`; o formato, em [Pipeline HTTP](../../api/reference/pipeline-http.md#formato).

4. Crie o Server Component que cria o cliente e chama o arquivo de dados. Ele chama `await connection()` antes, para que o build não grave o resultado no HTML estático. Esta rota exige login, então o cliente vem de `getAuthenticatedApi()`, com o token da sessão; para uma rota pública, use `getRequestApi()`, de `@/lib/api/request-api`:

   ```tsx
   // apps/web/src/features/organizations/organization-list.tsx
   import { connection } from 'next/server';
   import { getAuthenticatedApi } from '@/lib/session/current-user';
   import { getOrganizations } from './get-organizations.api';

   export async function OrganizationList() {
     await connection();
     const api = await getAuthenticatedApi('/organizations');
     if (!api) return null;
     const result = await getOrganizations(api);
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

   - Peça o cliente dentro do componente, nunca no topo do módulo: ele lê os headers e o cookie da requisição.
   - `getAuthenticatedApi()` recebe o caminho da página: com o access token na hora de renovar, ele redireciona para `/session/refresh`, que volta para esse caminho. Para o 401 e para as Server Actions, veja [Proteger uma página](proteger-uma-pagina.md).
   - Os dois clientes repetem o `X-Forwarded-For` da requisição; veja [Sessão](../reference/sessao.md#x-forwarded-for).

5. Use o componente numa página, dentro de `<Suspense>`; veja [Criar uma página](criar-uma-pagina.md).

6. Acrescente a rota à API falsa, em `apps/web/test/fake-api.ts`, com o corpo do schema da API. Teste o arquivo de dados no Vitest, num `get-organizations.api.spec.ts` ao lado, com o `useFakeApi()`, em cada resposta que a página distingue, e cubra a página num e2e. Veja [Testes](../reference/testes.md#unidade).

   ```ts
   import { useFakeApi } from '../../../test/unit-api';
   import { getOrganizations } from './get-organizations.api';

   describe('getOrganizations', () => {
     const fake = useFakeApi();

     it('gives back the organizations of the account', async () => {
       const api = fake.client(await fake.signIn('ana@example.com'));

       expect(await getOrganizations(api)).toMatchObject({ status: 'ok' });
     });

     it('tells the API is unavailable when it does not answer', async () => {
       fake.setState('offline');

       expect(await getOrganizations(fake.client('a-token'))).toEqual({
         status: 'unavailable',
       });
     });
   });
   ```

Para exigir login na página, veja [Proteger uma página](proteger-uma-pagina.md).

## O que não fazer

- **Chamar a API de um Client Component.** O cliente é `server-only`, e o `next build` falha. Um dado que o navegador precisa chega como prop, de um Server Component.
- **Chamar o cliente de uma página ou de `src/components/`.** O `pnpm lint` reprova: a chamada fica numa feature.
- **Usar `client.use()`.** Veja [Cliente da API](../reference/cliente-da-api.md#sem-clientuse).
- **Deixar a exceção subir.** Uma API fora do ar derrubaria a página com o `error.tsx`. Use o `answerOf()` e devolva um estado.
- **Criar o cliente no arquivo de dados.** Quem o cria é o componente ou a ação, com os headers da requisição; o arquivo de dados o recebe.
