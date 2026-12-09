# Plano de 05-convidar

## Desenho

- `apps/web/src/features/organizations/invite/list-invitations.api.ts` (novo): `listInvitations(api, organizationId, cursor?)`, `GET /api/v1/organizations/{organizationId}/invitations?limit=20&cursor=`, 5 s.
- `apps/web/src/features/organizations/invite/invite.api.ts` (novo): `inviteMember(api, organizationId, email, role)`, `POST /api/v1/organizations/{organizationId}/invitations`, **30 s** (a API só responde depois de tentar o email, como o cadastro: `docs/web/reference/paginas-de-conta.md`, Cadastro).
- `apps/web/src/features/organizations/invite/invite-form-state.ts` (novo): campos `email` (até 254, mensagens de email: "Informe o email", "Informe um email válido") e `role`; mensagens de `already_member` no campo Email ("Este email já é de um membro da organização"); estado inicial.
- `apps/web/src/features/organizations/invite/actions.ts` (novo): `inviteAction(previous, formData)`: confere forma (email presente e com `@`, `role` em `admin`/`member`); `getAuthenticatedApi()`; 401 → `endRefusedSession`; 201 → `refresh()` e `{ values: { email: "", role }, success: "Convite enviado para <email>" }`; 409 `already_member` → erro no campo Email; outras recusas → `refusedState` de `03-renomear` (`email_delivery_failed`: "Não foi possível enviar o convite. Tente de novo.", com o email preservado).
- `apps/web/src/features/organizations/invite/invite-form.tsx` (novo, `'use client'`): Email, Papel (`<select>` nativo ou o componente de `src/components/ui/` que existir, só com `invitableRoles(role)`, rótulos por `roleLabel`), botão "Convidar", alerta de sucesso e `FormAlert`.
- `apps/web/src/features/organizations/invite/organization-invitations.tsx` (novo, assíncrono) e `organization-invitations-view.tsx` (síncrono): seção `<h2>Convites pendentes</h2>` com o formulário, a lista (`InvitationRow`: email, `roleLabel`, "vence em dd/mm/aaaa" com `formatDate`, `children` de `invitationActions`), "Nenhum convite pendente." quando vazia, e o link "Mais convites" para `organizationPath(id, { invitationsCursor })`. Só com `canManageInvitations`.
- `apps/web/src/features/organizations/organization-problems.ts`: `already_member` e `email_delivery_failed` no fim do objeto (contrato de `03-renomear`; mesma regra de stub e merge de `04-remover`).
- `apps/web/src/app/organizations/[organizationId]/page.tsx`: a linha de `05-convidar` no lugar marcado, dentro de um `<Suspense>` próprio, como os membros.
- `apps/web/test/fake-api.ts`: os convites passam a ter organização, papel, quem convidou, id e vencimento (`Invitation` hoje é só `{ email, role }` por token); o preview e o aceite continuam iguais para a Acme. Rotas do contrato desta task: `POST` e `GET .../invitations`, com 401, 400, 404, 403 `forbidden` pela regra de `invitableRoles`/`canManageInvitations`, 403 `email_unverified`, 409 `already_member`, 503 depois de `POST /__invitations/fail-next` (o convite não fica), a substituição por email, a lista paginada sem os vencidos. `POST /__invitations` aceita `organizationId`, `role`, `expiresAt` opcionais (contrato). Bloco `// 05-convidar`; `support.ts`: `failNextInvitation()` e `invite()` com as opções novas.

## Passos

1. `apps/web/test/e2e/organization-invitations.e2e-spec.ts` (novo), em série:
   - `CA-21: invites`: ana preenche "carla@example.com", escolhe "administrador" e clica em "Convidar"; aparece "Convite enviado para carla@example.com"; "Convites pendentes" tem carla com "administrador". Falha: o formulário não existe.
   - `CA-22: refuses a member`: bia membro (o controle `POST /__organizations/:id/members`; se `04-remover` ainda não o integrou, crie o mesmo, no formato dela, e no merge fica um); ana convida bia; o campo Email mostra "Este email já é de um membro da organização"; nenhum convite novo na lista.
   - `CA-23: tells the email failed`: `failNextInvitation()`; ana convida carla; "Não foi possível enviar o convite. Tente de novo."; o campo Email continua "carla@example.com".
   - `CA-24: lists the pending invitations`: `invite` de carla, como membro, com `expiresAt` `2026-12-15T12:00:00.000Z`; a linha tem carla, "membro" e "vence em 15/12/2026".
   - `CA-25: pages the invitations`: 21 convites; 20 linhas e "Mais convites" com `?invitationsCursor=<id do 20º>`; ao seguir, 1 linha.
   - O axe na seção com convites, com erro de campo e com erro do formulário.
2. `list-invitations.api.spec.ts` e `invite.api.spec.ts`: sucesso, 409, 503, 403 `forbidden` (admin convidando como admin), 401, sem resposta; a lista com cursor.
3. `organization-invitations-view.spec.tsx` e um teste da ação pura de montagem do estado, se a ação tiver lógica além da chamada (extraia para uma função testável).
4. A API falsa e o `support.ts`, até 2 passar, sem quebrar os e2e de convite que existem (`invitations`, `sign-up-from-invitation`).
5. O resto do desenho, até 1 passar.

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
- Um email é guardado em minúsculas pela API; o web não normaliza (`docs/api/reference/organizacoes.md`, Campos).
- Timeout maior para a chamada que envia email (`docs/web/reference/paginas-de-conta.md`, Cadastro).

## Ações ⚠️ previstas

Nenhuma.
