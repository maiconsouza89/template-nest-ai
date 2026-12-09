# Plano de 03-renomear

## Desenho

- `apps/web/src/features/organizations/organization-problems.ts` (novo, raiz da feature): `ORGANIZATION_PROBLEMS` com as chaves do contrato desta task (`email_unverified`, `forbidden`, `organization_not_found`, `last_owner`), e `organizationActionState`: o tipo `OrganizationActionState<Field, Values>` do contrato e `refusedState(problem, values, fieldMessages, fields)`, que devolve o estado de uma recusa: `fieldErrors` de um `validation_error`, senão `formError` por `problemMessage(problem, ORGANIZATION_PROBLEMS)` e `unverified: true` quando o código é `email_unverified`. As tasks 04 e 05 usam este helper.
- `apps/web/src/features/organizations/rename/rename-organization.api.ts` (novo): `renameOrganization(api, organizationId, name)`, `PATCH /api/v1/organizations/{organizationId}`, 5 s, `ApiAnswer`.
- `apps/web/src/features/organizations/rename/rename-form-state.ts` (novo): campo `name`, rótulo "Nome", limite `maxLength: 100`, mensagens `missing: "Informe o nome da organização"`, `invalid: "Use um nome de 1 a 100 caracteres"` (as do cadastro, repetidas: um fluxo de outra feature não se importa), estado inicial.
- `apps/web/src/features/organizations/rename/actions.ts` (novo): `renameOrganizationAction(previous, formData)`: lê `organizationId` (escondido) e `name`; nome vazio depois do trim → erro do campo, sem chamar a API; `getAuthenticatedApi()`; 401 → `endRefusedSession(organizationPath(id))`; 200 → `refresh()` e `{ values: { name }, success: "Nome da organização alterado" }`; recusa → `refusedState`.
- `apps/web/src/features/organizations/rename/rename-organization-form.tsx` (novo, `'use client'`): `useActionState` + `useFieldChecks`, `FormField` "Nome" com o nome atual, botão "Salvar nome", `Alert role="status"` com o `success`, `FormAlert` com o `formError` e, com `unverified`, o link "Ir para a conta" para `/account`.
- `apps/web/src/features/organizations/rename/rename-organization.tsx` (novo): seção com `<h2>Nome</h2>` (ou rótulo acessível equivalente) que entrega o formulário; só renderiza com `canRename(organization.role)`.
- `apps/web/src/app/organizations/[organizationId]/page.tsx`: a linha de `03-renomear` no lugar marcado.
- `apps/web/test/fake-api.ts`: `PATCH /api/v1/organizations/:organizationId` (contrato desta task), com 401, 400 de id e de nome (trim, 1 a 100), 404 por `readOrganization`, 403 `email_unverified` para conta não verificada, 403 `forbidden` para `member`; 200 com a organização renomeada e `updatedAt` novo. Bloco com o comentário `// 03-renomear` e linha no cabeçalho de comentários.

## Passos

1. `apps/web/test/e2e/organization-rename.e2e-spec.ts` (novo), em série:
   - `CA-09: renames the organization`: ana troca o nome para "Acme Brasil" e clica em "Salvar nome"; o `h1` é "Acme Brasil" e aparece "Nome da organização alterado". Falha: o formulário não existe.
   - `CA-10: refuses an empty name`: ana apaga o nome e envia; o campo Nome mostra "Informe o nome da organização" (`fieldError`); ao recarregar, o `h1` continua "Acme".
   - `CA-27: asks for a verified email`: `unverifyEmail(ANA)`; ana troca o nome e envia; o alerta mostra "Confirme seu email para mudar a organização." com o link "Ir para a conta" para `/account`; ao recarregar, o `h1` continua "Acme".
   - O axe na página com o formulário, com erro de campo e com o erro do formulário.
2. `rename-organization.api.spec.ts` (novo), com `useFakeApi()`: 200, 400 de nome, 403 `email_unverified`, 403 `forbidden` (bia como `member` de uma organização criada), 404, 401, sem resposta.
3. `organization-problems.spec.ts` (novo): `refusedState` para `validation_error`, `email_unverified` (com `unverified`), `last_owner`, código sem texto (genérico) e sem problema.
4. A rota na API falsa, até 2 passar.
5. `organization-problems.ts`, o arquivo de dados, o estado, a ação, o formulário, a seção e a linha na página, até 1 passar.

## Convenções

- A API só se chama do servidor, por um `*.api.ts` da feature que recebe o cliente e devolve `ApiAnswer`; quem cria o cliente é a Server Action (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, A divisão dentro de uma feature).
- Server Action fechada: `getAuthenticatedApi()` e, no 401, `endRefusedSession(<caminho da página>)` (`apps/web/AGENTS.md`; `docs/web/how-to/proteger-uma-pagina.md`, passo 3; `apps/web/src/features/auth/email-verification/actions.ts`).
- Feature com fluxos em subpastas, cada um com o seu `actions.ts`; um fluxo não importa outro; o que dois dividem fica na raiz da feature; uma feature não importa outra; sem barril (`docs/web/reference/arquitetura.md`, Fluxos de uma feature; ADR 0022). A página compõe os fluxos (Q-02-001).
- Erros de formulário: `useFieldChecks`, `FormField`, `FormAlert`, estado em `*-form-state.ts`, `noValidate`, foco no alerta; o `detail` da API nunca vai para a tela; mensagens por `problemMessage`/`problemFieldErrors` (`docs/web/reference/componentes.md`, Erros de formulário; `apps/web/src/lib/api/problems.ts`).
- Ação que fica na página chama `refresh()` de `next/cache` depois do sucesso (`node_modules/next/dist/docs/app/api-reference/functions/refresh.md`).
- Arquivos de dados testados no Vitest contra a API falsa, em cada resposta que quem usa distingue; views síncronas com o Testing Library (`docs/web/reference/testes.md`, Unidade).
- e2e em série, seletores visíveis, `test.describe.configure({ mode: "serial" })`, axe na página com e sem erro (`docs/web/reference/testes.md`, e2e e Acessibilidade). A API falsa só importa tipos do schema e responde com eles (`docs/web/reference/testes.md`, API falsa).
- Interface em pt-BR, código em inglês (`apps/web/AGENTS.md`).
- Decisões transversais do `breakdown.md` e os contratos citados.
- O web confere só a forma (o nome vazio); as regras do nome são da API, cujo 400 vira o erro do campo (`docs/web/reference/componentes.md`, De onde vêm as regras).

## Ações ⚠️ previstas

Nenhuma.
