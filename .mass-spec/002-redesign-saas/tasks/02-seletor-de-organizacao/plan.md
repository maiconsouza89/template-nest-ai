# Plano de 02-seletor-de-organizacao

Os caminhos são relativos a `apps/web/`.

## Desenho

### Design de referência

Frames aprovados no Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), página **Telas no computador** (`22:5`). Leia com o MCP do Figma, só para leitura (`get_screenshot` ou `get_design_context` com o node id). Não edite o arquivo.

| Frame | Node | Para quê |
|---|---|---|
| `home / 1440` | `170:56` | O botão do seletor fechado: avatar, nome e as setas |
| `home / organization-menu / 1440` | `342:2914` | O menu aberto: rótulo "Organizações", a lista com a ativa marcada, o separador e os dois atalhos com ícone |
| `home / no-organization / 1440` | `342:3028` | Sem organização: avatar "—", "Sem organização" e só os dois atalhos |
| `home / collapsed / 1440` | `342:2601` | O botão com o sidebar recolhido: só o avatar (o recolher é da `04`; aqui o botão só precisa caber nele) |

### Arquivos

- `src/features/active-organization/active-organization-name.tsx`: passa a renderizar o `OrganizationSwitcher` também com `status: 'none'`, sem organização e com a lista vazia. Com `choose`, `unavailable` e `signed-out`, continua devolvendo `null` (contrato, tabela de estados).
- `src/features/active-organization/organization-switcher.tsx` (`'use client'`): `organization` passa a ser opcional.
  - Botão: o `DropdownMenuTrigger` renderiza um `SidebarMenuButton size="lg"` pela prop `render`, como no bloco `sidebar-07` do shadcn (contrato da `01-shell`, Encaixes do sidebar). Dentro dele: o `Avatar` com o `AvatarFallback`, quadrado de cantos arredondados como no frame; o nome, truncado; e o ícone `ChevronsUpDown` à direita. O avatar é decorativo (`aria-hidden`): o nome acessível vem do `aria-label` do contrato.
  - Menu, com organização: `DropdownMenuGroup` com o `DropdownMenuLabel` "Organizações" e o `DropdownMenuRadioGroup` de hoje; `DropdownMenuSeparator`; **Criar organização** (ícone `Plus`) e **Gerenciar organizações** (ícone `Settings`), cada um um `DropdownMenuItem` que renderiza um `Link` pela prop `render`.
  - Menu, sem organização: só os dois atalhos, sem rótulo, sem lista e sem separador.
  - O menu abre abaixo do botão, alinhado a ele, com a largura do botão e um mínimo (`min-w-56`), para servir também com o sidebar recolhido e no painel do celular.
  - A prop `container` do `DropdownMenuContent` continua apontando para o elemento de dentro do sidebar, como hoje.
  - A troca (`choose`, `switchDestination`, `chooseOrganizationAction`) não muda.
- `src/features/active-organization/organization-initials.ts` (novo): função pura com as letras do avatar. As duas primeiras letras do nome sem espaços nas pontas, em maiúsculas: "Acme" → "AC", "beta" → "BE", "X" → "X" (Q-021). Sem organização, o componente mostra "—" sem chamar a função.

## Passos

Portas dos e2e desta task: `E2E_WEB_PORT=3912` e `E2E_FAKE_API_PORT=4912` (`breakdown.md`, Recursos isolados).

1. `test/e2e/organization-switcher.e2e-spec.ts` (novo). Os três falham porque o menu não tem os atalhos e a conta sem organização não tem seletor:
   - `CA-04 the switcher lists the organizations and the shortcuts`: ana, membro de Acme e de uma "Beta" criada com `createOrganization()`, com Acme ativa. Abre o seletor: os `menuitemradio` são Acme (`aria-checked="true"`) e Beta (`"false"`); os `menuitem` **Criar organização** e **Gerenciar organizações** têm `href` `/organizations/new` e `/organizations`. Com o menu aberto, o axe não aponta violação.
   - `CA-05 switches the organization by the switcher`: mesma conta, uma tarefa em cada organização (`createTask()` com `organizationId`), em `/tasks`. Escolhe Beta: o botão passa a "Organização ativa: Beta", a URL continua `/tasks` e a lista mostra só a tarefa de Beta.
   - `CA-06 account without an organization`: conta nova do `signUp()`, que na API falsa não é membro de nenhuma organização. O botão "Organização ativa: nenhuma" mostra "Sem organização"; o menu tem exatamente dois `menuitem`, os atalhos, e nenhum `menuitemradio`. Com o menu aberto, o axe não aponta violação.
2. `src/features/active-organization/organization-initials.spec.ts`: os casos do Desenho, mais um nome com espaços nas pontas.
3. A implementação, até os passos 1 e 2 passarem. Compare o botão e o menu com os frames, com e sem organização.
4. Os e2e que já existem na área (`active-organization-switch`, `active-organization`, `active-organization-changes`): o texto do botão passa a incluir as letras do avatar, então uma checagem `toHaveText('<nome>')` sobre o botão vira a checagem equivalente (o nome dentro do botão, ou o `aria-label`). Nenhuma checagem é apagada sem uma troca equivalente; os nomes de teste que dizem "header" podem ficar.
5. Os passos de qualidade e os checks do `context.md`.

## Convenções

- O `Avatar` e o `SidebarMenuButton` são os que a `01-shell` instalou: esta task não roda o CLI do shadcn para eles. Se precisar de outro componente, ele entra pelo CLI (`breakdown.md`, Pontos de conflito, `src/components/ui/`).
- A feature não importa `shell` nem `auth`: o lugar do seletor no layout é da `01-shell` (`docs/web/reference/arquitetura.md`, Pastas).

## Ações ⚠️ previstas

Nenhuma.
