# Plano de 08-trocar-organizacao

## Desenho

- Componente, pelo CLI do shadcn, de `apps/web/`: `pnpm dlx shadcn@latest add dropdown-menu`, depois `pnpm format`. Entra em `apps/web/src/components/ui/`.
- `apps/web/src/features/active-organization/`:
  - `switch-destination.ts`: `switchDestination(pathname, search)`, função pura que diz para onde a troca leva. Em `/tasks`, para `/tasks` com o `status` da URL, quando há, e sem o resto (o `cursor` é o id de uma tarefa da organização anterior, e a lista começaria no meio); em qualquer caminho sob `/tasks/` (`/tasks/<id>`, `/tasks/new`), para `/tasks`; fora de `/tasks`, `undefined`: a página só renderiza de novo.
  - `organization-switcher.tsx` (`'use client'`): o botão de hoje (nome acessível "Organização ativa: <nome>", texto `<nome>`, do contrato de `01-organizacao-ativa`) como gatilho do menu; no menu, um grupo de rádio com uma organização por item, a ativa marcada. Escolher outra monta o `FormData` (`organizationId` e, quando `switchDestination()` dá um caminho, `redirectTo`) e chama `chooseOrganizationAction` numa transição; escolher a ativa só fecha o menu. Lê o caminho com `usePathname()` e a query com `useSearchParams()`.
  - `active-organization-name.tsx`: continua o Server Component que lê `readActiveOrganization()` e só mostra algo em `active`; passa a render o `OrganizationSwitcher` com `organization` e `organizations`. Com uma organização só, o menu abre com ela, marcada.
- `chooseOrganizationAction` e `apps/web/src/app/layout.tsx` não mudam: o `ActiveOrganizationName` já está dentro de um `<Suspense>`, que o `useSearchParams()` pede.

## Passos

1. `apps/web/test/e2e/active-organization-switch.e2e-spec.ts`, cada teste com o ID no nome, falhando pelo motivo certo (o botão não abre nada):
   - `CA-06`: ana na Acme e na Globex (`createOrganization`), uma tarefa em cada (`createTask` com `organizationId`); login, escolhe "Acme" no modal, abre `/tasks`; clica em "Organização ativa: Acme" no cabeçalho: um `menu` com o item "Acme" marcado (`aria-checked="true"`) e "Globex" não; escolhe "Globex": o cabeçalho mostra "Globex", a URL continua `/tasks` e a lista mostra a tarefa da Globex, e não a da Acme.
   - `CA-07`: com a Acme ativa, em `/tasks/<id>` de uma tarefa da Acme, troca para "Globex" pelo cabeçalho: o navegador está em `/tasks` e a lista mostra a tarefa da Globex.
   - Sem ID: em `/tasks/new`, a troca leva a `/tasks`; em `/tasks?status=doing&cursor=<id>`, a `/tasks?status=doing`; em `/organizations`, a URL não muda e o cabeçalho mostra a nova; escolher a ativa não chama nada e fecha o menu; o menu abre e escolhe pelo teclado (Enter no botão, seta e Enter no item).
   - O axe roda com o menu aberto.
2. `src/features/active-organization/switch-destination.spec.ts`: `/tasks` sem query, com `status`, com `status` e `cursor`, com um `status` repetido; `/tasks/<id>`; `/tasks/new`; `/organizations/<id>`; `/`. Depois `switch-destination.ts`.
3. O componente shadcn, o `organization-switcher.tsx` e a mudança no `active-organization-name.tsx`, até os e2e do passo 1 passarem. `active-organization.e2e-spec.ts` e `active-organization-changes.e2e-spec.ts` continuam passando sem mudança.
4. Checks e passos de qualidade do `.mass-spec/context.md`. Os e2e rodam com `E2E_WEB_PORT=3918 E2E_FAKE_API_PORT=4918` (`breakdown.md`, Recursos isolados).

## Convenções

- O menu é o componente shadcn (`dropdown-menu`, sobre o Base UI), sem menu feito à mão (`spec.md`, Limites; `docs/adr/0020`). Texto visível e `aria-label` em pt-BR.
- O nome da organização aparece só como texto, truncado como no botão de hoje (`spec.md`, Limites).
- A troca usa `chooseOrganizationAction` como está, com `redirectTo` (`tasks/01-organizacao-ativa/contract.md`): é ela que confere se a conta é membro e se o caminho é do próprio web. O menu não grava cookie nem chama a API.
- O menu lista o que `readActiveOrganization()` devolve: as 20 primeiras organizações da conta (`tasks/01-organizacao-ativa/contract.md`).
- A função pura é testada no Vitest; o componente com o menu, só no e2e (`docs/web/reference/testes.md`, Unidade).
- Antes do `pnpm build` que antecede os e2e, apague `apps/web/.next` e rode `pnpm build --force`: o e2e sobe o build que estiver na pasta, e o cache do Turborepo pode restaurar o de outra árvore.

## Ações ⚠️ previstas

- Adicionar o componente shadcn `dropdown-menu` pelo CLI. Componente shadcn não é a dependência que o Limite manda perguntar; fica listado porque muda `apps/web/src/components/ui/` e pode mudar `apps/web/package.json` e o `pnpm-lock.yaml`.
