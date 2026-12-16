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
apps/web/src/app/(app)/organizations/not-found.tsx                            "Organização não encontrada"
```

- **A área é uma rota bloqueante.** O layout e as quatro páginas exportam `instant = false`, e nada do que mostram fica dentro de `<Suspense>`: o cabeçalho, as abas e o conteúdo da aba chegam no HTML e aparecem sem JavaScript (`.mass-spec/context.md`, Convenções, `apps/web`). Uma task seguinte que puser a lista da aba num `<Suspense>` quebra o CA-32.
- **A página "não encontrada" fica um nível acima,** em `organizations/not-found.tsx`, e a pasta `[organizationId]/` não tem `not-found.tsx`. Assim o `notFound()` de uma aba troca a área inteira, com o cabeçalho e as abas, pela página; com um `not-found.tsx` na pasta da área, ela apareceria embaixo do cabeçalho da organização.
- Cada `page.tsx` de aba só compõe o que a feature exporta, como pede `apps/web/AGENTS.md`. Depois desta task, a de Membros mostra a lista de membros de hoje; a de Convites, o formulário e a lista de convites de hoje; a de Zona de perigo, a seção de sair de hoje.

### A aba, para a página dela

```tsx
// apps/web/src/features/organizations/organization-tab.tsx
<OrganizationTab tab="members" params={params} searchParams={searchParams}>
  {(organization) => <…o conteúdo da aba… />}
</OrganizationTab>
```

Toda página de aba é isto, e mais nada. O `OrganizationTab` é um Server Component que:

- lê a organização do caminho pela leitura da área (abaixo);
- sem sessão, ou com a sessão recusada, vai para o login, com `next` de volta para a aba;
- chama `notFound()` quando a organização não existe, a conta não é membro dela ou o papel não vê a aba (a tabela de **Abas e quem as vê**);
- com a API fora do ar, mostra "Não foi possível carregar a organização. Tente de novo em instantes.";
- mostra, nesta ordem, o aviso da página (`?notice=`), o aviso sem JavaScript nas abas que têm diálogo e o que `children` devolve para a organização.

`tab` é `'general' | 'members' | 'invitations' | 'danger'` (`OrganizationTabName`, de `organization.ts`).

### A leitura da área

```ts
// apps/web/src/features/organizations/read-organization.ts
readOrganization(organizationId): Promise<OrganizationReading>
// { status: 'found', organization } | { status: 'not-found' } | { status: 'signed-out' } | { status: 'unavailable' }
```

- Memorizada por pedido, com o `cache()` do React: o layout e a página da aba a chamam no mesmo pedido, e a API recebe uma chamada só.
- Não redireciona nem chama `notFound()`: quem decide é o `OrganizationTab`. O layout mostra o cabeçalho e as abas quando a organização veio, e só o conteúdo nos outros casos.
- O layout não é renderizado de novo numa troca de aba. Uma ação que muda o nome ou o papel de quem vê chama `refresh()`, de `next/cache`, antes de redirecionar, para o cabeçalho e as abas saírem do estado novo.

### Caminhos das abas

```ts
// apps/web/src/features/organizations/organization.ts
organizationPath(id, params?)             // a aba Geral, como hoje
organizationTabPath(id, tab, params?)     // a aba `tab`; 'general' dá o mesmo que organizationPath
```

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

De `apps/web/src/features/organizations/organization-no-script.tsx`. Quem o põe na página é o `OrganizationTab`, acima do conteúdo, nas abas Membros, Convites e Zona de perigo. A aba Geral não o tem: o formulário do nome funciona sem JavaScript.

### Avatar da organização

```tsx
// apps/web/src/components/identity/organization-avatar.tsx
<OrganizationAvatar name="Acme" />   // o Avatar com "AC", quadrado com cantos arredondados, aria-hidden
```

O conteúdo do arquivo está no `breakdown.md`, Pontos de conflito; a `06-web-organizacoes` cria o mesmo arquivo, igual.

### Avisos da página

```
/organizations/<id>?notice=organization-saved   → "Organização salva"
```

- Quem lê o `?notice=` é a página da aba, pelo `OrganizationTab`, e não o layout: um layout do Next não recebe a query string. O aviso aparece entre as abas e o conteúdo, como no frame `organization-general / saved / 1440`.
- Os avisos de hoje continuam ([Avisos da página](../../../../docs/web/reference/organizacoes.md#avisos-da-página)), agora no caminho da aba onde a seção ficou: os de membros em `/members`, o do convite cancelado em `/invitations`, o da organização criada na aba Geral. O `action-refused` leva a aba de quem redireciona.
- Cada task seguinte acrescenta os seus em `src/lib/navigation.ts`, no grupo da área, com `organizationTabPath`.

## Consome

- `01-design`: os frames `organization-general / *` e `organization / not-found / 1440`, pelos node ids do `report.md` dela.
- `02-api-listas`: `OrganizationResponse` com `memberCount` e `ownerCount`.
