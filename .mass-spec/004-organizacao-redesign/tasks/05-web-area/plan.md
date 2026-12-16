# Plano de 05-web-area

## Desenho

A página única `/organizations/<id>` vira um layout com quatro páginas. Tudo o que a área mostra sai no HTML, sem `<Suspense>`, para aparecer sem JavaScript (`.mass-spec/context.md`, Convenções, `apps/web`, a regra da rota bloqueante). Os caminhos são relativos a `apps/web/`.

Antes de escrever, leia na documentação empacotada do Next (`node_modules/next/dist/docs/app/`): `api-reference/file-conventions/route-segment-config/instant.md`, `api-reference/file-conventions/layout.md`, `api-reference/file-conventions/not-found.md` e `api-reference/functions/use-selected-layout-segment.md`. E os frames, pelo MCP do Figma (`get_design_context` ou `get_screenshot`, fileKey `8SjHWJkycDnfMhSkUfLpI2`): `385:8255`, `385:8435`, `385:8467`, `385:8279`, `387:12150` e, para a posição do aviso sem JavaScript, `396:11526`.

### Rotas, em `src/app/(app)/organizations/`

| Arquivo | O que faz |
|---|---|
| `[organizationId]/layout.tsx` | Novo. `export const instant = false`. Só compõe o `OrganizationArea` em volta de `children`. |
| `[organizationId]/page.tsx` | A aba Geral: `OrganizationTab` com `tab="general"` e o `OrganizationGeneral`. |
| `[organizationId]/members/page.tsx` | Novo. `tab="members"`, com o `OrganizationMembers` de hoje e as ações de `remove-member/` e `change-role/` em cada linha. |
| `[organizationId]/invitations/page.tsx` | Novo. `tab="invitations"`, com o `OrganizationInvitations` de hoje e o `CancelInvitationAction`. |
| `[organizationId]/danger/page.tsx` | Novo. `tab="danger"`, com o `LeaveOrganization` de hoje. |
| `not-found.tsx` | Sai de `[organizationId]/` e vem para cá, no visual do frame `385:8279`: o `Empty` com o ícone `Building2`, o título, a descrição e o link **Ver suas organizações** com cara de botão `outline`. |

- Cada página exporta `instant = false` e `metadata` com o título "Organização", e passa `params` e `searchParams` ao `OrganizationTab`. O contrato mostra a forma.
- O `<Suspense>` e o `<noscript>` da página de hoje deixam de existir.

### Raiz da feature, `src/features/organizations/`

| Arquivo | O que tem |
|---|---|
| `find-organization.api.ts` | Vem de `detail/`, com o spec: o layout e todas as abas o usam. |
| `read-organization.ts` | `readOrganization`, do contrato: `getAuthenticatedApi()` e `findOrganization`, dentro do `cache()` do React. Sem cliente ou com 401, `signed-out`; com 404 ou 400, `not-found`; outra falha, `unavailable`. Leva `import 'server-only'`. |
| `organization-area.tsx` | `OrganizationArea`: chama `connection()`, lê a organização do `params` e mostra o cabeçalho e as abas em volta de `children`. Se a leitura não deu `found`, devolve só `children`: quem mostra o erro, redireciona ou chama `notFound()` é a página. |
| `organization-header.tsx` | Vem de `detail/`. O `OrganizationAvatar` de `size="lg"`, o nome num `<h1>` e o `Badge` `outline` com `roleBadgeLabel(role)`. O nome longo é cortado com reticências. |
| `organization-tabs.tsx` | Client Component. Uma `<nav aria-label="Seções da organização">` com um `<Link>` por aba, no visual do `TabsList` (`tabsListVariants` e as classes do gatilho de `src/components/ui/tabs.tsx`). A aba da página leva `aria-current="page"`, lida com `useSelectedLayoutSegment()`. Recebe o `id` e o papel, e esconde **Convites** de quem não a vê. No celular, rola na horizontal. |
| `organization-tab.tsx` | `OrganizationTab`, do contrato. O caminho de volta do login é `organizationTabPath(id, tab)`. |
| `organization-no-script.tsx` | `OrganizationNoScript`: um `<noscript>` com um parágrafo, como no frame `396:11526`. |
| `organization-notice.tsx` | Vem de `detail/`, com o spec, e ganha `organization-saved`. |
| `organization.ts` | `OrganizationTabName`, `organizationTabPath` e o `roleBadgeLabel` do `breakdown.md`, Pontos de conflito, igual ao de lá. |
| `organization-abilities.ts` | `canManageOwnership` e `canSeeTab(role, tab)`: só a aba Convites depende do papel, por `canManageInvitations`. |

`detail/organization-detail.tsx` sai: o `OrganizationTab` o substitui.

### Aba Geral, em `detail/` e `rename/`

- `detail/organization-general.tsx`: para `owner` e `admin`, o formulário de `rename/`; para `member`, "Nome" e o nome como texto. Abaixo, "Criada em `<formatDate(createdAt)>`" para todos.
- `rename/rename-organization-form.tsx`: o rótulo "Nome", o botão **Salvar** e nenhum alerta de sucesso próprio.
  - **Salvar** fica desabilitado enquanto o campo tem o nome salvo, e só depois da hidratação: no HTML do servidor ele sai habilitado, para o formulário funcionar sem JavaScript. Use `useSyncExternalStore` para saber se já hidratou, sem `useEffect` com `setState`.
- `rename/actions.ts`: com 200, `refresh()` e `redirect(organizationSavedPath(id))`. As recusas continuam no formulário, com os textos de hoje.
- `rename/rename-organization.tsx` e o `success` do `rename-form-state.ts` saem.

### Seções que mudam de aba

Membros, convites e sair mantêm o comportamento e os textos de hoje, inclusive as confirmações por `?remove=`, `?changeRole=`, `?cancelInvitation=` e `?leave=1`. Mudam só os caminhos: os links e os `backHref` passam de `organizationPath(id, …)` a `organizationTabPath(id, <aba>, …)`, e o `page` de cada ação, usado na volta do login, também.

Em `src/lib/navigation.ts`, no grupo da área:

- `organizationNoticePath` recebe a aba;
- `memberRemovedPath` e `roleChangedPath` vão para `/members`; `invitationCancelledPath`, para `/invitations`; `organizationCreatedPath` continua na aba Geral;
- `actionRefusedPath(organizationId, tab, problemCode, email?)`, e o `redirectIfForbidden()` de `organization-problems.ts` recebe a aba de quem o chama;
- `ORGANIZATION_SAVED_NOTICE` e `organizationSavedPath(id)`.

### Avatar da organização

- `src/components/identity/organization-avatar.tsx`, com o conteúdo do `breakdown.md`, Pontos de conflito, sem mudar nada.
- `src/components/identity/organization-avatar.spec.tsx`: o teste de `organizationInitials` vem de `features/active-organization/organization-initials.spec.ts`, mais um da peça.
- `features/active-organization/organization-switcher.tsx` passa a usar a peça; `organization-initials.ts` e o spec dele saem de lá.

## Passos

1. **CA-12, em `test/e2e/organization-detail.e2e-spec.ts`.** Ana, `owner` da "Acme", e Duda, `member`, abrem `/organizations/<id>`.
   - Ana vê os links "Geral", "Membros", "Convites" e "Zona de perigo" na navegação "Seções da organização", com "Geral" em `aria-current="page"`.
   - Duda vê só três, sem "Convites".
   - Em `/organizations/<id>/invitations`, Duda vê "Organização não encontrada" e não vê o título "Acme" nem a navegação das abas, dentro do `main`.

   Ao fim: o teste falha, porque as abas não existem.
2. **CA-13, em `test/e2e/organization-rename.e2e-spec.ts`.** Ana troca o nome para "Acme Brasil" e clica em **Salvar**. A página mostra "Organização salva", e o título da área e o seletor de organização mostram "Acme Brasil". Ao fim: falha, porque o botão se chama "Salvar nome".
3. **CA-14, em `organization-detail.e2e-spec.ts`.** Duda vê "Acme" como texto, sem campo "Nome" nem botão "Salvar", e "Criada em 01/12/2026", a data fixa da API falsa (`CREATED_AT`, em `test/fake-api.ts`). Ao fim: falha, porque a página não mostra a data.
4. **CA-32, em `organization-detail.e2e-spec.ts`,** num `describe` com `test.use({ javaScriptEnabled: false })`. Ana abre `/organizations/<id>/members`: os emails dos membros e "Para gerenciar a organização, ligue o JavaScript do navegador." estão visíveis. O axe não roda neste teste. Ao fim: falha, porque sem JavaScript a página só mostra o aviso antigo.
5. **O resto da área, nos mesmos dois arquivos:**
   - clicar numa aba troca a página e a aba marcada;
   - renomear sem JavaScript salva e mostra o aviso;
   - **Salvar** começa desabilitado, habilita ao mudar o nome e desabilita ao voltar ao nome salvo;
   - uma organização que não existe mostra "Organização não encontrada", em qualquer aba;
   - a API fora do ar mostra o texto de hoje;
   - a sessão recusada numa aba vai para o login e volta para a mesma aba;
   - o axe na aba Geral, com o aviso e com um erro de campo, a 1440px e a 390px.
6. **Os e2e que mudam de endereço.** `organization-members`, `organization-roles`, `organization-invitations` e `organization-leave` passam a abrir a aba da seção e a esperar os avisos nela; as asserções continuam as mesmas. O teste "CA-30: asks for JavaScript", de `organization-roles`, sai: o CA-32 do passo 4 o substitui. Ao fim: esses testes falham só pelo endereço.
7. **Unitários:**
   - `organization.spec.ts`: `organizationTabPath` e `roleBadgeLabel`;
   - `organization-abilities.spec.ts`: `canManageOwnership` e `canSeeTab`;
   - `organization-notice.spec.tsx`: `organization-saved`;
   - `organization-avatar.spec.tsx`;
   - `rename/actions.spec.ts`: o `refresh()` e o redirecionamento com o aviso;
   - `detail/organization-general.spec.tsx`: o que `member` e `admin` veem;
   - `organization-header.spec.tsx`: o badge de cada papel.

   O `OrganizationTabs`, o `OrganizationArea` e o `OrganizationTab` leem o roteador ou a API: só o e2e os cobre (`docs/web/reference/testes.md`, Unidade).
8. **Implementação,** de dentro para fora: a peça do avatar e o `organization.ts`; a leitura e as habilidades; o cabeçalho, as abas e o `OrganizationTab`; as rotas e o `not-found.tsx`; a aba Geral; os caminhos das seções que mudam de aba. Ao fim: os passos 1 a 7 passam.
9. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com as portas 3915 e 4915 (`breakdown.md`, Recursos isolados).

## Convenções

- A aba marcada sai de `useSelectedLayoutSegment()`, num Client Component, porque o layout não é renderizado de novo numa troca de aba (`node_modules/next/dist/docs/app/api-reference/file-conventions/layout.md`, Query params e Pathname).
- O que dois fluxos dividem fica na raiz da feature, e a raiz não importa um fluxo (`docs/web/reference/arquitetura.md`, Fluxos de uma feature): por isso `find-organization.api.ts`, o cabeçalho e o aviso saem de `detail/`.
- Um arquivo que cria o cliente ou lê cookie leva `import 'server-only'`, e não chega a um `'use client'` (`docs/web/reference/arquitetura.md`, Código só de servidor): o `OrganizationTabs` recebe só o `id` e o papel.
- O commit é `feat(web/organizations): …` (`CONTRIBUTING.md`, Escopos).

## Ações ⚠️ previstas

- **A área como rota bloqueante,** fora da regra "um componente dinâmico fica dentro de `<Suspense>`" (`apps/web/AGENTS.md`, Regras do app). É a regra nova das Convenções do `context.md`, aprovada no gate da onda 2.
- **`src/app/(app)/organizations/not-found.tsx`** fica fora da pasta da área, que é a área da task no `breakdown.md`. O contrato explica por quê.
- **Sem JavaScript, a página "Organização não encontrada" sai em branco:** o Next só a mostra pelo navegador quando o `notFound()` acontece depois do começo da resposta. Fica como limite conhecido, a documentar na `integrate`.
