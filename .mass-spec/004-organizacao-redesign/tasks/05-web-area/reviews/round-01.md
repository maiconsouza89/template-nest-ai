# Rodada 01 de 05-web-area

## Veredito

- CA-12: atendido
- CA-13: atendido
- CA-14: atendido
- CA-32: atendido

## Achados

Nenhum que reprove. Commit avaliado: `a46774cd98274e3ecbd8bd08453a8a8fedbb87a6` (HEAD da worktree).

### Cenários

- **CA-12.** O teste `CA-12: the tabs by role` (`apps/web/test/e2e/organization-detail.e2e-spec.ts`) cria a "Acme" com Ana `owner` e Bia `member` (a API falsa só autentica ana e bia: Bia faz o papel de Duda). Ele confere os quatro links na navegação "Seções da organização", com "Geral" marcada; os três de Bia, sem "Convites"; e, em `/invitations`, "Organização não encontrada" sem "Acme" e sem abas dentro do `main`. Passa (evidence/CA-12.md, execução 1, junto com o clique entre abas e o CA-06 nas quatro abas). Também passa por fora do teste, no build standalone contra a API falsa (execução 2, e a captura).
- **CA-13.** O teste `CA-13: renames in the tab General` (`organization-rename.e2e-spec.ts`) confere o aviso "Organização salva", a URL com `?notice=organization-saved`, o `<h1>` da área e o nome acessível do seletor com "Acme Brasil". Os outros testes do arquivo cobrem o **Salvar** desabilitado até o nome mudar e o renomear sem JavaScript. Os unitários `rename/actions.spec.ts` (o `refresh()` e o redirecionamento) e `organization-notice.spec.tsx` passam. Por fora do teste, a execução 4 passa.
  - A execução 3 de evidence/CA-13.md saiu com código 1 por causa do meu script: ele conferia o **Salvar** desabilitado antes da hidratação, e o botão sai habilitado no HTML do servidor de propósito (plano, Aba Geral), para o formulário funcionar sem JavaScript. A execução 4 espera a hidratação e passa.
- **CA-14.** O teste `CA-14: the tab General for a member` confere o "Acme" duas vezes (título e texto), nenhum textbox nem botão "Salvar", "Criada em 01/12/2026", o badge "Membro" e nenhuma violação do axe. Os unitários `organization-general.spec.tsx` e `organization-header.spec.tsx` passam. Por fora do teste, o mesmo resultado (execução 3, com a captura, que bate com o frame `385:8467`).
- **CA-32.** O teste `CA-32: the area without JavaScript` roda com `javaScriptEnabled: false` e abre `/members` como Ana. Confere o título "Acme", as linhas de ana e de bia e o aviso "Para gerenciar a organização, ligue o JavaScript do navegador.". Passa, junto com "the tab General does not ask for JavaScript" e com o renomear sem JavaScript. Por fora do teste, sem JavaScript, o `main` traz o cabeçalho, as abas, o aviso e os membros (execução 2, com a captura).

### Unidade

- **4. Contrato.** O contrato é respeitado.
  - Rotas: o layout e as quatro páginas existem, todas com `instant = false`. A área não tem `<Suspense>` nem `loading.tsx`. `organizations/not-found.tsx` existe e `[organizationId]/` não tem `not-found.tsx`.
  - Peças: `OrganizationTab` mostra, nesta ordem, o aviso, o `OrganizationNoScript` (fora da aba Geral) e `children`. `readOrganization` usa o `cache()` do React, leva `server-only` e devolve os quatro `status`.
  - Funções: `organizationPath` e `organizationTabPath` saem de `organization.ts`, a segunda reexportada de `src/lib/navigation.ts`, o mesmo com `OrganizationTabName`. Também existem `canManageOwnership`, `roleBadgeLabel` e `?notice=organization-saved` → "Organização salva".
  - As abas são links com `aria-current="page"`, sem `tablist`.
  - `organization-avatar.tsx` e o trecho do `roleBadgeLabel` são iguais aos do `breakdown.md`, Pontos de conflito.
- **5. Limites.** Os testes que já existiam continuam e passam a abrir a aba certa, com as mesmas asserções. Saíram dois, como o plano previa:
  - o "CA-30: asks for JavaScript" de `organization-roles`, substituído pelo CA-32 (plano, passo 6);
  - o "Seu papel: proprietário", que virou o badge, por causa da mudança da spec.

  As ações ⚠️ (rota bloqueante e `not-found.tsx` fora da pasta) estão em **Ações ⚠️ previstas**. `/organizations` e `/organizations/new` não foram tocados. Nenhuma dependência nova.
- **6. Convenções.** As regras do `context.md` (`apps/web`) e as do plano são seguidas:
  - `connection()` no `OrganizationArea` e no `OrganizationTab`;
  - `server-only` só em `read-organization.ts`, e nada dele chega ao `OrganizationTabs` (`'use client'`, que recebe só o id e o papel);
  - a aba marcada vem de `useSelectedLayoutSegment()`;
  - o que dois fluxos dividem foi para a raiz da feature;
  - os avisos ficam em `src/lib/navigation.ts`, no grupo da área;
  - o commit é `feat(web/organizations): …`;
  - o `pnpm lint` (com o dependency-cruiser) passa.
- **7. Checks,** rodados da raiz da worktree, com `E2E_WEB_PORT=3915` e `E2E_FAKE_API_PORT=4915`, depois de apagar `apps/web/.next`, e cada código de saída gravado à parte:
  - `pnpm lint`: 0. Veio todo do cache do Turborepo, então rodei de novo sem cache, `pnpm exec turbo run lint check-types lint:arch --force`: 0. O Prettier passou.
  - `pnpm exec turbo run build --force`: 0.
  - `pnpm test`: 0 (web 685, api 135).
  - `pnpm test:int`: 0 (88).
  - `pnpm test:e2e`: 0 (api 222, web 306).

## Observações de convenção

- **`actionRefusedPath` com `forbidden`.** Ele sempre manda a recusa `forbidden` para a aba Geral, e o `redirectIfForbidden()` não recebe a aba de quem o chama. O plano (Seções que mudam de aba) dizia que ele a receberia. O desvio é razoável: depois de um `forbidden` o papel mudou, e a aba de origem (Convites) pode ter sumido para o papel novo. Os testes CA-28 de `organization-roles` cobrem isso. Vale registrar na `integrate`.
- **O axe nos estados de erro.** Os `violationsOf` dos testes "CA-09" e "CA-10" de `organization-rename` foram para os novos "the tab General is accessible at 1440px/390px". Eles cobrem a aba com o aviso e com um erro de campo, mas o erro vem do servidor (`'   '`), e não da validação do navegador (campo vazio). A cobertura do axe com erro de campo continua, por outro caminho.
- **A não encontrada responde HTTP 200.** A página "Organização não encontrada" de uma aba sai com 200, e não com 404, por ser rota bloqueante com streaming. Ela leva `noindex`, que o CA-06 confere. A spec não pede status, e a página sem JavaScript sai em branco, como prevê **Ações ⚠️ previstas**. Vale registrar na `integrate`.
- **A borda do botão outline.** O link **Ver suas organizações** usa `buttonVariants({ variant: 'outline' })` sem `cn()`, e `border-transparent` vence `border-border`: no tema claro o botão fica sem borda visível. O frame `385:8279`, no Dark, mostra borda. O mesmo padrão já existe no repositório (`features/tasks/detail/edit-task-link.tsx`), então não é regressão desta unidade.
- **O avatar do cabeçalho.** Ele usa `className="size-10"`, e não `size="lg"` como dizia o plano. O resultado é o do frame, quadrado com cantos arredondados (Q-011).
- **Detalhes de forma.** Em `rename-organization-form.tsx`, o import troca `NAME_LIMITS` e `NAME_LABELS` de ordem sem motivo. Em `rename/actions.ts`, uma linha do comentário passa da largura das outras. O Prettier aceita os dois.
