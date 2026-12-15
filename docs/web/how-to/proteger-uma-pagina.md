# Proteger uma página

Como exigir login numa página e numa Server Action do web. O exemplo protege `/tasks`; troque o nome pelo seu.

Uma página nova já nasce fechada: o proxy manda quem não tem cookie de sessão para o login. Isso é só a checagem otimista. Este guia acrescenta a checagem real, que confere a sessão com a API; veja [Sessão](../reference/sessao.md#proxy).

## Passos

1. No Server Component que mostra os dados, chame `getCurrentUser()` com o caminho da página, e a query se ela importa. Ele devolve a conta, ou redireciona: para o login, sem sessão, ou para `/session/end`, que apaga o cookie de uma sessão que a API recusou e vai ao login. Os dois voltam para esse caminho depois:

   ```tsx
   // apps/web/src/features/tasks/task-list.tsx
   import { connection } from 'next/server';
   import { getCurrentUser } from '@/lib/session/current-user';

   export async function TaskList() {
     await connection();
     const user = await getCurrentUser('/tasks');
     return <p>Tarefas de {user.email}</p>;
   }
   ```

   O componente lê o cookie, então é dinâmico: fica dentro de `<Suspense>` na página, como em [Criar uma página](criar-uma-pagina.md).

2. Para chamar uma rota fechada da API, o componente cria o cliente com `getAuthenticatedApi()` e o passa ao [arquivo de dados](chamar-uma-rota-da-api.md). O cliente manda a sessão em cada chamada; sem sessão, ele é `null`. Se a API responder 401, a sessão acabou lá: redirecione para `endSessionPath()` com o caminho da página, como faz `getCurrentUser()`:

   ```ts
   // apps/web/src/features/organizations/list-organizations.api.ts
   import 'server-only';
   import { answerOf } from '@/lib/api/answer';
   import type { ApiClient } from '@/lib/api/client';

   export const listOrganizations = (api: ApiClient) =>
     answerOf(
       api.GET('/api/v1/organizations', { signal: AbortSignal.timeout(5_000) }),
     );
   ```

   ```tsx
   // apps/web/src/features/organizations/organization-list.tsx
   import { redirect } from 'next/navigation';
   import { connection } from 'next/server';
   import { getAuthenticatedApi } from '@/lib/session/current-user';
   import { endSessionPath } from '@/lib/session/safe-next';
   import { listOrganizations } from './list-organizations.api';

   export async function OrganizationList() {
     await connection();
     const api = await getAuthenticatedApi();
     if (!api) return null;
     const answer = await listOrganizations(api);
     if (answer.status === 401) redirect(endSessionPath('/organizations'));
     if (!answer.ok) return <p>Tente de novo em instantes.</p>;
     return <p>{answer.data.items.length} organizações</p>;
   }
   ```

   Trate os outros erros como em [Chamar uma rota da API](chamar-uma-rota-da-api.md).

3. Numa Server Action fechada, chame `getCurrentUser()` no começo. O proxy não basta: uma ação é um `POST` para a rota onde é usada, e pode ser chamada sem a página.

   ```ts
   // apps/web/src/features/tasks/actions.ts
   'use server';

   import { getCurrentUser } from '@/lib/session/current-user';

   export async function createTask(formData: FormData) {
     await getCurrentUser('/tasks');
     // ...
   }
   ```

   Uma ação que só faz uma chamada à API pode trocar o `getCurrentUser()` por `getAuthenticatedApi()` e tratar o 401 da chamada com `endRefusedSession()`: a chamada é a checagem. Numa ação, que pode gravar o cookie, ele o apaga ali mesmo e vai ao login, sem passar por `/session/end`. É o que faz `resendEmailVerification`, em `apps/web/src/features/auth/email-verification/actions.ts`:

   ```ts
   const api = await getAuthenticatedApi();
   if (!api) redirect(loginPath(DEFAULT_NEXT));
   const answer = await requestEmailVerification(api);
   if (answer.status === 401) await endRefusedSession(DEFAULT_NEXT);
   ```

   Veja [Sessão recusada](../reference/sessao.md#sessão-recusada).

4. Cubra no e2e o caminho sem sessão: abrir a página leva a `/login?next=...`. Veja `apps/web/test/e2e/auth.e2e-spec.ts`.

## Tornar uma página pública

Acrescente o caminho exato a `PUBLIC_ROUTES`, em `apps/web/src/lib/session/route-access.ts`, e um caso ao `route-access.spec.ts`. Uma página só para quem não tem sessão, como o login, vai em `GUEST_ROUTES`.

Pôr a página em `src/app/(auth)/` não a torna pública: o proxy vê a URL, e o route group não entra nela. O grupo só dá o invólucro das páginas de conta. Do mesmo jeito, `src/app/(app)/` só dá o [shell](../reference/shell.md): uma página dele é fechada porque não está na lista.

## Mostrar algo diferente a quem está logado

Numa página pública, leia o token com `getSessionToken()` e, com ele, a conta com `fetchUser(token)`: ela devolve a conta, ou `null` quando a API recusa a sessão, sem redirecionar. Ela lança quando a API não responde. O menu da conta, `apps/web/src/features/auth/user-menu/user-menu.tsx`, lê a conta assim: com `null`, não mostra nada, e quando a API não responde, mostra o menu sem o email, em vez de deixar o erro subir.

## Se algo der errado

| Sintoma | Causa |
|---|---|
| A página pública redireciona para o login | O caminho não está em `PUBLIC_ROUTES`, ou está com outra grafia: a lista compara o caminho exato. Estar em `(auth)/` não conta. |
| Uma imagem de `public/` não carrega para quem não tem sessão | Arquivos de `public/` passam pelo proxy. Liste o caminho em `PUBLIC_ROUTES` ou exclua-o no `matcher` de `apps/web/src/proxy.ts`. |
| O login funciona e a página volta ao login, sem erro | O navegador descartou o cookie: o web está em HTTP fora do `localhost`. Veja [Sessão](../reference/sessao.md#cookie). |
| A página volta ao login logo depois do login | A API recusa a sessão que o web lhe manda. Veja se a chamada sai do `getRequestApi()`, que manda o cookie `__Host-sid`, e se nada repassa à API o `Origin` do navegador: a API recusa a escrita com 403. Veja [Sessão](../reference/sessao.md#para-a-api). |
| O `next build` falha com `Uncached data was accessed outside of <Suspense>` | O componente que chama `getCurrentUser()` está fora de `<Suspense>`. |
