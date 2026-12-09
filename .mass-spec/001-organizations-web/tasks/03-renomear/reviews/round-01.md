# Rodada 01 de 03-renomear

## Veredito

- CA-09: atendido
- CA-10: atendido
- CA-27: atendido

## Achados

Nenhum que reprove. O que foi conferido, no commit `a842cb6`:

- **Cenários pelos testes.** `apps/web/test/e2e/organization-rename.e2e-spec.ts` exercita cada Dado / Quando / Então sem atalho: CA-09 confere o `h1` "Acme Brasil", o alerta "Nome da organização alterado" e o campo com o nome novo; CA-10 confere o erro "Informe o nome da organização" no campo Nome e, depois de recarregar, o `h1` "Acme"; CA-27 desverifica a ana pela API falsa, confere o alerta "Confirme seu email para mudar a organização." com o link "Ir para a conta" para `/account` e, depois de recarregar, o `h1` "Acme". Há ainda o teste do nome só de espaços, que a Server Action recusa. O axe roda com a página sem erro, depois do sucesso e com cada erro, sem violação. Os quatro passam (evidências `CA-09-02`, `CA-10-02`, `CA-27-02`).
- **Por fora do teste.** Um script próprio do Playwright (cópia em `evidence/probe/run.sh` e `probe.mjs`), contra o servidor standalone e a API falsa em portas próprias (3977 e 4977), refez os três cenários (evidências `CA-09-01`, `CA-10-01`, `CA-27-01`): o sucesso aparece num `role="status"`; o nome vazio não chega à API (0 `PATCH` registrados) e o campo fica com `aria-invalid="true"`; no email não verificado o foco vai para o alerta e a organização continua "Acme" depois de recarregar.
- **Unidade.** `rename-organization.api.spec.ts` cobre 200, 400 de nome (vazio depois do trim e mais de 100), 403 `email_unverified`, 403 `forbidden`, 404, 401 e a API fora do ar; `organization-problems.spec.ts` cobre `refusedState` (validação, `email_unverified` com `unverified: true`, `last_owner`, código sem texto, ação sem campo e sem resposta). Passam (evidência `CA-27-03`).
- **Contrato.** `OrganizationActionState` = `FormState & { success?, unverified? }`; o sucesso devolve `{ values: { name }, success: 'Nome da organização alterado' }` e chama `refresh()` de `next/cache`; o email não verificado devolve `{ values, formError: 'Confirme seu email para mudar a organização.', unverified: true }`; `ORGANIZATION_PROBLEMS` tem os quatro textos do contrato, iguais; a seção entra como `{canRename(organization.role) && <RenameOrganization organization={organization} />}` logo depois do `OrganizationHeader`; o formulário é de navegador com `useActionState` e `useFieldChecks`. A API falsa responde o `PATCH` com 200, 400 `validation_error` em `name`, 403 `forbidden`, 403 `email_unverified` e 404, como o contrato pede, e o `PATCH` real da API (`organizations.controller.ts`, `@Authenticate({ verifiedEmail: true })`) confere o email antes do corpo, na mesma ordem.
- **Limites.** Nenhum teste existente removido, pulado ou enfraquecido: em `support.ts` só `field` passou a ser exportado; em `fake-api.ts` a checagem do nome da organização do cadastro virou `isOrganizationName`, com a mesma regra. Nenhuma rota, schema ou resposta da API mudou (`pnpm generate` não deixa diff), nenhuma dependência nem componente shadcn novo, nenhuma página existente além da de detalhe, no lugar marcado. O `detail` em inglês não vai para a tela.
- **Checks**, rodados da worktree: `pnpm lint` (0), `pnpm build` (0), `pnpm test` (0; web 204 testes, API 97), `pnpm test:int` (0), `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` (0; API 164, web 135).

## Observações de convenção

- **Erro de estado sem recarregar.** O `breakdown.md` (Decisões transversais, "Depois de um erro de estado") pede que, depois de `forbidden`, a página recarregue a organização antes de mostrar o alerta. `renameOrganizationAction` só chama `refresh()` no sucesso: um admin rebaixado que envie o nome vê "Você não tem mais permissão para isso." com o formulário ainda na tela. Não é cenário desta task (CA-28 é de `09-acoes-por-papel`, que depende desta e "acompanha o estado de agora"), por isso não reprova; fica para a 09 cobrir também a renomeação, ou para esta acrescentar `refresh()` no `forbidden`.
- **Checagem da Server Action sem Zod.** `docs/web/reference/componentes.md` (De onde vêm as regras) descreve a Server Action "com Zod"; aqui a ação confere `name.trim() === ''` à mão. O plano da task previa isso e o efeito é o mesmo (só a forma; as regras ficam na API), então não reprova.
- **Componente síncrono sem teste de unidade.** `OrganizationActionError` (raiz da feature) é síncrono e não tem `*.spec.tsx`; o comportamento dele (link "Ir para a conta") está coberto pelo e2e de CA-27.
- **Documentação.** Nenhum arquivo de `docs/` mudou, conforme o `breakdown.md` (a documentação, inclusive a rota `PATCH` na tabela da API falsa de `docs/web/reference/testes.md`, fica para a fase `integrate`).
