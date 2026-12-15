# Contrato de 01-shell

## Expõe

### Grupo de rotas do shell, `apps/web/src/app/(app)/`

Toda página com sessão mora em `src/app/(app)/`, e o `layout.tsx` do grupo monta o shell. O grupo não entra na URL. As páginas movidas, sem mudança de conteúdo:

```
src/app/page.tsx                          → src/app/(app)/page.tsx            (/)
src/app/tasks/**                          → src/app/(app)/tasks/**            (/tasks, /tasks/new, /tasks/<id>)
src/app/organizations/**                  → src/app/(app)/organizations/**    (/organizations, /organizations/new, /organizations/<id>)
src/app/account/page.tsx                  → src/app/(app)/account/page.tsx    (/account)
```

Ficam fora do grupo, sem o shell: `src/app/(auth)/**`, `src/app/health/`, `src/app/session/`, `src/app/not-found.tsx` e `src/app/error.tsx`.

### Encaixes do sidebar

O layout do grupo compõe o que as features exportam, cada uma no seu `<Suspense>`, porque leem a sessão ou a API. Os nomes exportados não mudam, então `02` e `03` mudam só o conteúdo deles:

```tsx
// src/app/(app)/layout.tsx (forma)
<SidebarProvider>
  <Sidebar>
    <SidebarHeader>
      <Suspense fallback={<OrganizationSwitcherSkeleton />}>
        <ActiveOrganizationName />      {/* @/features/active-organization/active-organization-name; conteúdo da 02 */}
      </Suspense>
    </SidebarHeader>
    <SidebarContent>
      <MainNav />                       {/* @/features/shell/main-nav; da 01 */}
    </SidebarContent>
    <SidebarFooter>
      <Suspense fallback={<UserMenuSkeleton />}>
        <UserMenu />                    {/* @/features/auth/user-menu/user-menu; conteúdo da 03 */}
      </Suspense>
    </SidebarFooter>
  </Sidebar>
  <SidebarInset><main>{children}</main></SidebarInset>
</SidebarProvider>
<Suspense fallback={null}><ChooseOrganizationGate /></Suspense>
```

O `ActiveOrganizationName` e o `UserMenu` são renderizados dentro de `SidebarMenu` > `SidebarMenuItem`; cada um devolve um `SidebarMenuButton` (com o menu dele, se tiver), como no bloco `sidebar-07` do shadcn.

### Navegação principal

`<nav aria-label="Navegação principal">` com três links, nesta ordem. O item da seção atual tem `aria-current="page"`: Início só em `/`; Tarefas em `/tasks` e abaixo; Organização em `/organizations` e abaixo.

```html
<nav aria-label="Navegação principal">
  <a href="/">Início</a>
  <a href="/tasks" aria-current="page">Tarefas</a>
  <a href="/organizations/0198c0de-0000-7000-8000-000000000010">Organização</a>   <!-- com organização ativa -->
  <!-- sem organização ativa: <a href="/organizations">Organização</a> -->
</nav>
```

### Componentes shadcn adicionados

Pelo CLI, em `src/components/ui/`: `sidebar` (com as dependências que ele traz: `sheet`, `tooltip`, `skeleton`, `separator`, `input`, `button`, e o hook `use-mobile`) e `avatar`. A `02` e a `03` usam `@/components/ui/avatar` e `@/components/ui/sidebar` (`SidebarMenuButton`, `useSidebar`) sem instalá-los de novo.

```tsx
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { SidebarMenuButton } from '@/components/ui/sidebar';
```

### Helpers de e2e

Em `apps/web/test/e2e/support.ts`, o `header(page)` deixa de apontar para o `banner`, que some. Passa a apontar para o sidebar, onde ficam o seletor de organização e o menu da conta, e os e2e que já existem continuam a usá-lo. Novos helpers:

```ts
export const sidebar = (page: Page) => page.getByRole('complementary', { name: 'Menu lateral' }); // pelo papel: some enquanto o diálogo da organização ativa está aberto (Q-01-002)
export const header = sidebar;                               // compatibilidade com os e2e existentes
export const mainNav = (page: Page) => page.getByRole('navigation', { name: 'Navegação principal' });
```

## Consome

Nada de outra task. Usa `readActiveOrganization()` de `apps/web/src/lib/session/active-organization.ts`, como está (`docs/web/reference/organizacao-ativa.md`).
