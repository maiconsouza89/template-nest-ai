# Adicionar um item à navegação

Como acrescentar um link à navegação principal do menu lateral, com a seção marcada nas páginas dela. O exemplo acrescenta **Relatórios**, para `/reports`; troque o nome pelo seu. O que é cada parte do shell está em [Shell](../reference/shell.md).

## Antes de começar

A página precisa existir, dentro do shell: `apps/web/src/app/(app)/reports/page.tsx`. Veja [Criar uma página](criar-uma-pagina.md). Sem ela, o `pnpm lint` falha no `href` do link, que é conferido contra as rotas que existem.

## Passos

1. Declare a seção em `apps/web/src/features/shell/sections.ts`: o nome no tipo `Section`, o texto em `SECTION_TITLES`, em pt-BR, e o caminho em `sectionOf()`:

   ```ts
   export type Section = 'home' | 'tasks' | 'organization' | 'reports' | 'account';

   export const SECTION_TITLES: Record<Section, string> = {
     home: 'Início',
     tasks: 'Tarefas',
     organization: 'Organização',
     reports: 'Relatórios',
     account: 'Conta',
   };

   export function sectionOf(pathname: string): Section | undefined {
     if (pathname === '/') return 'home';
     if (isUnder(pathname, '/tasks')) return 'tasks';
     if (isUnder(pathname, '/organizations')) return 'organization';
     if (isUnder(pathname, '/reports')) return 'reports';
     if (isUnder(pathname, '/account')) return 'account';
     return undefined;
   }
   ```

   Com isso, `/reports` e as páginas abaixo dele já mostram "Relatórios" na barra do topo, no computador.

2. Acrescente o link à lista `items` do `MainNavList`, em `apps/web/src/features/shell/main-nav-links.tsx`, na posição em que ele deve aparecer, com um ícone do `lucide-react`:

   ```tsx
   import { Building2, ChartColumn, House, ListTodo, type LucideIcon } from 'lucide-react';

   const items: NavItem[] = [
     { section: 'home', href: '/', icon: House },
     { section: 'tasks', href: '/tasks', icon: ListTodo },
     { section: 'organization', href: organizationHref, icon: Building2 },
     { section: 'reports', href: '/reports', icon: ChartColumn },
   ];
   ```

   O ícone é obrigatório: com o menu recolhido, ele é tudo o que o item mostra, e o nome vai para o tooltip. O texto do link, o tooltip, a marca da seção atual e o fechamento do painel no celular vêm do `MainNavList`, sem código a mais.

3. Atualize os testes de unidade:
   - em `apps/web/src/features/shell/sections.spec.ts`, os caminhos da seção nova no `it.each` de `sectionOf`, um caminho parecido que não é dela (como `/reportsx`) no de nenhuma seção, e o objeto esperado de `SECTION_TITLES`;
   - em `apps/web/src/features/shell/main-nav-links.spec.tsx`, a lista dos textos e dos `href` na ordem nova, e um caso em que a seção nova é a marcada.

4. Atualize o e2e do shell: o CA-01 de `apps/web/test/e2e/shell.e2e-spec.ts` confere a lista exata dos links da navegação.

5. Rode as verificações:

   ```bash
   pnpm lint
   pnpm test
   pnpm build
   pnpm test:e2e
   ```

## Uma seção sem link

Uma seção que só dá o nome à barra do topo, como Conta, que abre pelo menu da conta, entra só no passo 1. O link fica fora do `items`.

## Se algo der errado

| Sintoma | Causa |
|---|---|
| `check-types` falha em `SECTION_TITLES` | A seção entrou no tipo `Section` e ficou fora do objeto, ou o contrário. |
| `check-types` falha no `href` do item | A página do destino não existe, ou o caminho tem outra grafia: o `href` é do tipo `Route`. |
| O link aparece, e nenhum item fica marcado nas páginas dele | Falta o caminho em `sectionOf()`. |
| `/reportsx` também marca o item | O caminho foi conferido com `startsWith()`. Use `isUnder()`, que aceita o caminho e o que fica abaixo dele, com a barra. |
| Uma página dentro de outra seção, como `/organizations/<id>/reports`, marca a outra | É o esperado: `sectionOf()` devolve a primeira seção cujo caminho contém a página. |
| O axe acusa o tooltip fora de landmark | O item foi feito fora do `MainNavList`, sem o `container` do tooltip. |
