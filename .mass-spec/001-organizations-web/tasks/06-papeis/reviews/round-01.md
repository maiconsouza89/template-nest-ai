# Rodada 01 de 06-papeis

## Veredito

- CA-13: atendido
- CA-14: atendido
- CA-15: atendido

## Achados

Nenhum. Conferido no commit `b932135`:

- **Cenários.** `test/e2e/organization-members.e2e-spec.ts` tem `CA-13`, `CA-14` e `CA-15`, que seguem o Dado / Quando / Então: escolhem o papel no `select` da linha pelo nome acessível, clicam em "Mudar papel", confirmam em "Deixar de ser proprietário da Acme?" (CA-14, CA-15), e afirmam o texto da linha, o alerta e o papel na API falsa (`membersOf`). CA-14 afirma também que "Mudar papel" e "Convidar" somem de `main`; CA-15 afirma o alerta de `last_owner` e que ana continua `owner`. Há ainda o teste de "Voltar" sem mudar papel. Passam rodados por mim (evidências `CA-1x-01`), e na suíte inteira (151 testes do web).
- **Por fora do teste.** Subi o servidor standalone desta worktree (porta 3906) contra a API falsa (4906), fora do lock, e percorri os três cenários com um script Playwright próprio, independente dos helpers do e2e (`CA-1x-03`, saída 0), com capturas (`CA-13-04`, `CA-14-04`, `CA-14-05`, `CA-15-04`). As URLs mostram o fluxo do plano: `?changeRole=<id>&role=member` para a confirmação, `?notice=role-changed&email=…` no sucesso e `?notice=action-refused&problem=last_owner&email=…` na recusa. As evidências `CA-1x-02` têm saída 1 por erro do meu script (não achava o módulo `playwright`), não do código; foram refeitas como `-03`.
- **Unitários.** `change-role.api.spec.ts` (200, 403 `forbidden`, 403 `email_unverified`, 404 `member_not_found`, 409 `last_owner`, 401, sem resposta), `step-down.spec.ts` e `organization-notice.spec.tsx` passam (`CA-13-05`, `CA-15-05`).
- **Contrato (item 4).** Sem contrato próprio. A rota falsa `PATCH /organizations/:id/members/:userId` segue a ordem e os códigos do `OrganizationsService.changeMemberRole` da API (sessão, email verificado, validação, organização, `forbidden` para quem não é `owner`, `member_not_found`, `last_owner` só quando o alvo é o único `owner` e o papel novo não é `owner`). A confirmação usa `ConfirmCard` com o texto montado de `organization.name` e "Voltar" como link com os cursores (contrato de `04-remover`).
- **Limites (item 5).** Os testes existentes ficaram como estavam (o diff só acrescenta). Nenhuma ação ⚠️: a API não muda (`pnpm generate` não deixa diferença), nenhuma dependência nem componente shadcn novo (`select` nativo), e `page.tsx`, `navigation.ts` e `organization-notice.tsx` são da própria spec e estão no plano (Q-019). A ação aparece só para `owner`, por `canChangeRoles`; a API decide (409/403 chegam à tela pelo `ORGANIZATION_PROBLEMS`, sem o `detail`). Nenhuma chamada da API no navegador.
- **Convenções (item 6).** `change-role.api.ts` recebe o cliente e devolve `ApiAnswer`; `actions.ts` segue o modelo de `remove-member/actions.ts` (`getAuthenticatedApi()`, `endRefusedSession(page)` no 401); o fluxo fica em `change-role/` e não importa outro fluxo; `roleChangedPath` está no grupo `/organizations/[organizationId]` de `navigation.ts`; a API falsa ganhou o bloco `// 06-papeis` no fim do handler e a linha no cabeçalho; e2e em série, seletores visíveis, axe com a confirmação aberta (CA-14), com o alerta de sucesso (CA-13) e com o de recusa (CA-15).
- **Checks (item 7).** `pnpm lint`, `pnpm build`, `pnpm test`, `pnpm test:int` e `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` passam. Como a primeira rodada saiu toda do cache do Turborepo, rodei de novo `lint`, `check-types`, `lint:arch`, `build` e `test` com `--force` (0 em cache, todos passam: web 274 unitários, API 97), e o e2e depois desse build (API 164, web 151).

## Observações de convenção

- `ChangeRoleAction` lê a API (`fetchUser`) sem chamar `await connection()` antes, regra de `apps/web/AGENTS.md`. Não reprovo: o componente só é renderizado dentro de `OrganizationMembers`, que já chamou `connection()` e está em `<Suspense>`, e lê `cookies()` antes de tudo, então não vai para o HTML estático; é o mesmo padrão de `RemoveMemberAction`, que o plano manda seguir. Vale a `09-acoes-por-papel` decidir se as ações de linha chamam `connection()` por coerência com a regra escrita.
- Na linha de outro membro com `?remove=<id>` aberto, aparecem juntos a confirmação de remoção e o `select` de papel. Funciona, mas a linha fica carregada; assunto de layout para a `09`.
- A API falsa não revoga os convites enviados pelo membro rebaixado, o que a API real faz (`revokeInvitationsSentBy`). Nenhum cenário desta task depende disso.
- `changeRoleAction` passa o `role` do formulário com `as OrganizationRole`, sem validar no web; correto, porque a API valida (400), mas um papel forjado cai na mensagem genérica.
