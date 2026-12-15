# Contrato de 05-web-area

O que a task expõe às tasks do web das ondas 3 e 4: as rotas das abas, o layout que as envolve e a regra de quem vê cada aba. Os nomes de arquivo abaixo são os que as tasks seguintes abrem; o plano pode escolher outros nomes internos, mas não estes.

## Expõe

### Rotas das abas

```
apps/web/src/app/(app)/organizations/[organizationId]/layout.tsx              o cabeçalho e as abas, em volta de toda aba
apps/web/src/app/(app)/organizations/[organizationId]/page.tsx                Geral
apps/web/src/app/(app)/organizations/[organizationId]/members/page.tsx        Membros (dono do conteúdo: `07-web-membros`)
apps/web/src/app/(app)/organizations/[organizationId]/invitations/page.tsx    Convites (dono do conteúdo: `09-web-convites`)
apps/web/src/app/(app)/organizations/[organizationId]/danger/page.tsx         Zona de perigo (dona do conteúdo: `08-web-zona-de-perigo`)
apps/web/src/app/(app)/organizations/[organizationId]/not-found.tsx           "Organização não encontrada", de hoje
```

- Cada `page.tsx` de aba só compõe o que a feature exporta, como pede `apps/web/AGENTS.md`. Depois desta task, a de Membros mostra a lista de membros de hoje; a de Convites, o formulário e a lista de convites de hoje, e para quem não é `owner` nem `admin` chama `notFound()`; a de Zona de perigo, a seção de sair de hoje.
- O layout lê a organização uma vez por pedido; a aba que precisa dela de novo a lê pela mesma função de dados, memorizada por pedido, sem uma segunda chamada à API.

### Abas e quem as vê

```ts
// apps/web/src/features/organizations/organization-abilities.ts
canManageInvitations(role)                            // já existe: owner e admin; decide a aba Convites
canManageOwnership(role: OrganizationRole): boolean   // novo: owner; transferir e excluir
```

```
Geral           /organizations/<id>              todos
Membros         /organizations/<id>/members      todos
Convites        /organizations/<id>/invitations  canManageInvitations
Zona de perigo  /organizations/<id>/danger       todos
```

### Papel no badge

```ts
roleBadgeLabel('owner')  // "Proprietário"; "Administrador", "Membro"
```

De `apps/web/src/features/organizations/organization.ts`: o papel com a inicial maiúscula, como os badges e o Select de papel o mostram (`spec.md`, Aba Membros). O `roleLabel` de hoje, em minúsculas, continua nas frases ("como administrador").

- A aba da página aparece marcada pelo caminho (`aria-current="page"`), e as abas são links, não um `role="tablist"`: cada uma é uma página.

### Aviso sem JavaScript

```tsx
<OrganizationNoScript />
// <noscript> com "Para gerenciar a organização, ligue o JavaScript do navegador."
```

Exportado de `apps/web/src/features/organizations/`; cada aba que tem diálogo o põe acima do conteúdo dela. A aba Geral não o usa: o formulário do nome funciona sem JavaScript.

### Avatar da organização

```tsx
// apps/web/src/components/identity/organization-avatar.tsx
<OrganizationAvatar name="Acme" />   // o Avatar com "AC", quadrado com cantos arredondados, aria-hidden
```

O conteúdo do arquivo está no `breakdown.md`, Pontos de conflito; a `06-web-organizacoes` cria o mesmo arquivo, igual.

### Aviso da aba Geral

```
/organizations/<id>?notice=organization-saved   → "Organização salva"
```

Os outros avisos da área continuam os de hoje ([Avisos da página](../../../../docs/web/reference/organizacoes.md#avisos-da-página)), lidos pelo layout em qualquer aba; cada task acrescenta os seus em `src/lib/navigation.ts`.

## Consome

- `01-design`: os frames `organization-general / *` e `organization / not-found / 1440`, pelos node ids do `report.md` dela.
- `02-api-listas`: `OrganizationResponse` com `memberCount` e `ownerCount`.
