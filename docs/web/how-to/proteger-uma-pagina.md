# Proteger uma página

Como exigir login numa página e numa Server Action do web. O exemplo protege `/tasks`; troque o nome pelo seu.

Uma página nova já nasce fechada: o proxy manda quem não tem cookie de sessão para o login. Isso é só a checagem otimista. Este guia acrescenta a checagem real, que confere a sessão com a API; veja [Sessão](../reference/sessao.md#proxy).

## Passos

1. No Server Component que mostra os dados, chame `getCurrentUser()` com o caminho da página, e a query se ela importa. Ele devolve a conta, ou redireciona: para o login, sem sessão, ou para `/session/refresh`, que renova o access token. Os dois voltam para esse caminho depois:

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

2. Para chamar uma rota fechada da API, o componente cria o cliente com `getAuthenticatedApi()`, com o mesmo caminho, e o passa ao [arquivo de dados](chamar-uma-rota-da-api.md). Ele manda o access token da sessão e, como `getCurrentUser()`, redireciona para `/session/refresh` quando o token está na hora de renovar. Se a API responder 401 mesmo assim, chame `redirectRefusedSession()`:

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
   import { connection } from 'next/server';
   import {
     getAuthenticatedApi,
     redirectRefusedSession,
   } from '@/lib/session/current-user';
   import { listOrganizations } from './list-organizations.api';

   export async function OrganizationList() {
     await connection();
     const api = await getAuthenticatedApi('/organizations');
     if (!api) return null;
     const answer = await listOrganizations(api);
     if (answer.status === 401) await redirectRefusedSession('/organizations');
     if (!answer.ok) return <p>Tente de novo em instantes.</p>;
     return <p>{answer.data.items.length} organizações</p>;
   }
   ```

   Trate os outros erros como em [Chamar uma rota da API](chamar-uma-rota-da-api.md).

3. Numa Server Action fechada, chame `renewSession()` e depois `getCurrentUser()`, no começo. O proxy não basta: uma ação é um `POST` para a rota onde é usada, e pode ser chamada sem a página.

   ```ts
   // apps/web/src/features/tasks/actions.ts
   'use server';

   import { getCurrentUser } from '@/lib/session/current-user';
   import { renewSession } from '@/lib/session/renew-session';

   export async function createTask(formData: FormData) {
     await renewSession();
     await getCurrentUser('/tasks');
     // ...
   }
   ```

   Uma ação que só faz uma chamada à API pode trocar o `getCurrentUser()` por `getAuthenticatedApi()` e tratar o 401 da chamada com `redirectRefusedSession()`, como no passo 2: a chamada é a checagem. É o que faz `resendEmailVerification`, em `apps/web/src/features/auth/email-verification/actions.ts`.

   O `renewSession()` renova o access token na própria ação, que pode gravar o cookie. Sem ele, `getCurrentUser()` redirecionaria para `/session/refresh` quando o token estivesse na hora de renovar, e o formulário enviado se perderia. Veja [Sessão](../reference/sessao.md#onde-a-renovação-roda).

4. Cubra no e2e o caminho sem sessão: abrir a página leva a `/login?next=...`. Veja `apps/web/test/e2e/auth.e2e-spec.ts`.

## Tornar uma página pública

Acrescente o caminho exato a `PUBLIC_ROUTES`, em `apps/web/src/lib/session/route-access.ts`, e um caso ao `route-access.spec.ts`. Uma página só para quem não tem sessão, como o login, vai em `GUEST_ROUTES`.

Pôr a página em `src/app/(auth)/` não a torna pública: o proxy vê a URL, e o route group não entra nela. O grupo só dá o invólucro das páginas de conta.

## Mostrar algo diferente a quem está logado

Numa página pública, use `findCurrentUser()`: ele devolve a conta ou `null`, sem redirecionar. O menu do cabeçalho, `apps/web/src/features/auth/user-menu/user-menu.tsx`, é o exemplo.

`findCurrentUser()` não renova: com o access token na hora de renovar, devolve `null`. O cabeçalho pede a renovação pelo navegador, e a página é rendida de novo, com a conta, logo depois.

## Se algo der errado

| Sintoma | Causa |
|---|---|
| A página pública redireciona para o login | O caminho não está em `PUBLIC_ROUTES`, ou está com outra grafia: a lista compara o caminho exato. Estar em `(auth)/` não conta. |
| Uma imagem de `public/` não carrega para quem não tem sessão | Arquivos de `public/` passam pelo proxy. Liste o caminho em `PUBLIC_ROUTES` ou exclua-o no `matcher` de `apps/web/src/proxy.ts`. |
| O login funciona e a página volta ao login, sem erro | O navegador descartou o cookie: o web está em HTTP fora do `localhost`. Veja [Sessão](../reference/sessao.md#cookie). |
| Um formulário enviado some de vez em quando, e a página volta sem a mudança | A Server Action não chama `renewSession()` antes de `getCurrentUser()`: com o access token na hora de renovar, ela redireciona em vez de continuar. |
| O `next build` falha com `Uncached data was accessed outside of <Suspense>` | O componente que chama `getCurrentUser()` está fora de `<Suspense>`. |
