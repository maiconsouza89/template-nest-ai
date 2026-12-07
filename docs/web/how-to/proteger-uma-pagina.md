# Proteger uma página

Como exigir login numa página e numa Server Action do web. O exemplo protege `/tasks`; troque o nome pelo seu.

Uma página nova já nasce fechada: o proxy manda quem não tem cookie de sessão para o login. Isso é só a checagem otimista. Este guia acrescenta a checagem real, que confere a sessão com a API; veja [Sessão](../reference/sessao.md#proxy).

## Passos

1. No Server Component que mostra os dados, chame `getCurrentUser()` com o caminho da página. Ele devolve a conta, ou redireciona para o login, que volta para esse caminho depois:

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

2. Para chamar uma rota fechada da API, use `getAuthenticatedApi()`, que manda o access token da sessão:

   ```ts
   // apps/web/src/features/organizations/get-organizations.ts
   import { getAuthenticatedApi } from '@/lib/session/current-user';

   export async function getOrganizations() {
     const api = await getAuthenticatedApi();
     if (!api) return { status: 'signed-out' } as const;
     const { data } = await api.GET('/api/v1/organizations', {
       signal: AbortSignal.timeout(5_000),
     });
     return data
       ? ({ status: 'ok', organizations: data.items } as const)
       : ({ status: 'unavailable' } as const);
   }
   ```

   Trate os erros como em [Chamar uma rota da API](chamar-uma-rota-da-api.md).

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

4. Cubra no e2e o caminho sem sessão: abrir a página leva a `/login?next=...`. Veja `apps/web/test/e2e/auth.e2e-spec.ts`.

## Tornar uma página pública

Acrescente o caminho exato a `PUBLIC_ROUTES`, em `apps/web/src/lib/session/route-access.ts`, e um caso ao `route-access.spec.ts`. Uma página só para quem não tem sessão, como o login, vai em `GUEST_ROUTES`.

## Mostrar algo diferente a quem está logado

Numa página pública, use `findCurrentUser()`: ele devolve a conta ou `null`, sem redirecionar. O menu do cabeçalho, `apps/web/src/features/auth/user-menu.tsx`, é o exemplo.

## Se algo der errado

| Sintoma | Causa |
|---|---|
| A página pública redireciona para o login | O caminho não está em `PUBLIC_ROUTES`, ou está com outra grafia: a lista compara o caminho exato. |
| Uma imagem de `public/` não carrega para quem não tem sessão | Arquivos de `public/` passam pelo proxy. Liste o caminho em `PUBLIC_ROUTES` ou exclua-o no `matcher` de `apps/web/src/proxy.ts`. |
| O login funciona e a página volta ao login, sem erro | O navegador descartou o cookie: o web está em HTTP fora do `localhost`. Veja [Sessão](../reference/sessao.md#cookie). |
| O `next build` falha com `Uncached data was accessed outside of <Suspense>` | O componente que chama `getCurrentUser()` está fora de `<Suspense>`. |
