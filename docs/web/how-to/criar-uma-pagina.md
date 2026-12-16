# Criar uma página

Como acrescentar uma rota ao web. O exemplo cria `/about`; troque o nome pelo seu.

## Passos

1. Crie o `page.tsx` na pasta da rota, em `apps/web/src/app/`, dentro do route group do layout que ela usa, quando há um. O nome das pastas fora dos parênteses é o caminho da URL. Uma página com sessão vai em `apps/web/src/app/(app)/`, e abre dentro do [shell](../reference/shell.md), com o menu lateral:

   ```tsx
   // apps/web/src/app/(app)/about/page.tsx
   import type { Metadata } from 'next';

   export const metadata: Metadata = { title: 'Sobre' };

   export default function AboutPage() {
     return <h1 className="text-2xl font-semibold">Sobre</h1>;
   }
   ```

   O texto da interface fica em pt-BR, e o código em inglês. O título segue o estilo de texto do Figma, `heading/lg` (`text-2xl font-semibold`); os outros estão em [Tema](../reference/tema.md#tokens-e-o-figma).

   | A página é | Onde fica | O que tem em volta |
   |---|---|---|
   | Do app, com sessão | `src/app/(app)/` | O shell. |
   | De conta: o login, o cadastro ou a que um link de email abre | `src/app/(auth)/` | O logo e a coluna estreita, do `layout.tsx` do grupo. A página usa o `AuthPage`; veja [Páginas de conta](../reference/paginas-de-conta.md#o-layout). |
   | Outra, fora do app, como `/health` | `src/app/` | Nada: a página envolve o conteúdo no `OutsideAppLayout`, de `features/shell/`, como `health/page.tsx`. |

   O grupo não entra na URL, e o tipo das props continua o da URL: `app/(auth)/login/page.tsx` é `/login`, com `PageProps<'/login'>`. O grupo também não muda o acesso: quem decide é o proxy, no passo seguinte.

2. A página nasce fechada: sem sessão, o proxy manda para o login. Para ela ser pública, ou para conferir a sessão com a API, veja [Proteger uma página](proteger-uma-pagina.md).

3. Se a página tem lógica, dados ou componentes próprios, ponha-os numa feature, em `apps/web/src/features/<feature>/`, e importe os arquivos direto, sem arquivo barril. Em `src/app/` ficam só os arquivos especiais do Next (`page.tsx`, `layout.tsx`, `error.tsx`, `not-found.tsx`).

4. Se um componente lê a API, o ambiente, cookies ou headers, ele é dinâmico: chame `await connection()` nele e envolva-o em `<Suspense>` na página, com um fallback. O resto da página continua pré-renderizado:

   ```tsx
   import { Suspense } from 'react';
   import { OrganizationList } from '@/features/organizations/organization-list';

   export default function OrganizationsPage() {
     return (
       <>
         <h1>Organizações</h1>
         <Suspense fallback={<p>Carregando…</p>}>
           <OrganizationList />
         </Suspense>
       </>
     );
   }
   ```

   Para o componente que chama a API, veja [Chamar uma rota da API](chamar-uma-rota-da-api.md).

   O que chega dentro de `<Suspense>` não aparece sem JavaScript. Se a página precisa mostrar dados da API sem ele, o caminho é outro, com custos: veja [Rota bloqueante](../reference/arquitetura.md#rota-bloqueante).

5. Ligue a página com `<Link>`, de `next/link`. O `href` é conferido contra as rotas que existem:

   ```tsx
   <Link href="/about">Sobre</Link>
   ```

   Para a página entrar na navegação principal do menu lateral, veja [Adicionar um item à navegação](adicionar-um-item-a-navegacao.md).

6. Rode as verificações:

   ```bash
   pnpm lint
   pnpm build
   pnpm test
   pnpm test:e2e
   ```

   Na saída do `pnpm build`, confira o símbolo da rota: `○` para uma página toda estática e `◐` para uma página com parte dinâmica. Uma página que lê a API e aparece com `○` gravou o resultado no build: falta o `connection()`.

7. Cubra o caminho principal da página num teste e2e, em `apps/web/test/e2e/`; veja [Testes](../reference/testes.md#e2e).

## Se algo der errado

| Sintoma | Causa |
|---|---|
| `check-types` falha com `is not assignable to type 'UrlObject \| RouteImpl<...>'` | O `href` de um `<Link>` aponta para uma rota que não existe. |
| O `next build` falha com `Uncached data was accessed outside of <Suspense>` | Um componente dinâmico está fora de `<Suspense>`. |
| O `next build` falha com `You're importing a module that depends on "server-only"` | Um arquivo `'use client'` importa, direto ou não, `lib/env` ou `lib/api`. |
| A página abre o login em vez do conteúdo | Ela é fechada por padrão; veja [Proteger uma página](proteger-uma-pagina.md#tornar-uma-página-pública). |
| `lint:arch` falha | Um import contra o sentido das pastas; veja [Arquitetura](../reference/arquitetura.md#regras-do-dependency-cruiser). |
