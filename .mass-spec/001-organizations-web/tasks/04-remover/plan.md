# Plano de 04-remover

## Desenho

- `apps/web/src/components/confirm/confirm-card.tsx` (novo, sem domínio, Server Component): o `Card` com a pergunta, um `<form action={action}>` com os `hidden` em `<input type="hidden">` e o botão `confirmLabel` (`variant="destructive"`), e o link "Voltar" para `backHref`. Props do contrato desta task. O `action` recebe só o `FormData` (sem `useActionState`): a ação confirmada redireciona.
- `apps/web/src/features/organizations/detail/organization-members.tsx` e `organization-members-view.tsx`: a prop opcional `memberActions` do contrato, passada a cada `MemberRow` como `children`. Teste da view com e sem a prop.
- `apps/web/src/features/organizations/remove-member/remove-member.api.ts` (novo): `removeMember(api, organizationId, userId)`, `DELETE /api/v1/organizations/{organizationId}/members/{userId}`, 5 s, `ApiAnswer`.
- `apps/web/src/features/organizations/remove-member/remove-member-action.tsx` (novo, Server Component assíncrono): recebe `organization`, `member`, `searchParams`. Mostra nada sem `canRemove(organization.role, member.role)` e na linha de quem vê, reconhecida pelo `id` da conta da sessão, de `fetchUser` (`src/lib/session/current-user.ts`, com `cache`: uma chamada por requisição); quem vê sai pela ação de `07-sair`. Com `?remove=<userId deste membro>`, o `ConfirmCard` "Remover <email> da <organização>?" com o botão "Remover" e "Voltar" para a página com o `membersCursor` atual; senão, o link "Remover" para `organizationPath(id, { remove: userId, membersCursor? })`.
- `apps/web/src/features/organizations/remove-member/actions.ts` (novo): `removeMemberAction(formData)`: lê `organizationId`, `userId`, `email` (escondidos); `getAuthenticatedApi()`; 401 → `endRefusedSession`; 204 → `redirect(memberRemovedPath(organizationId, email))`; recusa → `redirect` para a página com `?notice=action-refused&problem=<código>&email=<email>` (veja abaixo).
- `apps/web/src/lib/navigation.ts`: grupo `/organizations/[organizationId]` com `MEMBER_REMOVED_NOTICE`, `memberRemovedPath(organizationId, email)` e `actionRefusedPath(organizationId, problemCode, email?)`.
- `apps/web/src/features/organizations/detail/organization-notice.tsx` (novo, no fluxo `detail/`, para todas as ações confirmadas): lê `?notice=`; `member-removed` → `Alert role="status"` "<email> foi removido da organização"; `action-refused` → `Alert variant="destructive"` com `problemMessage` do código por `ORGANIZATION_PROBLEMS` (o texto de `member_not_found` usa o email: "<email> não está mais na organização."), e o link "Ir para a conta" com `email_unverified`. Só textos do mapa: um código desconhecido mostra o genérico. A página o põe logo depois do `OrganizationHeader`.
- `apps/web/src/features/organizations/organization-problems.ts` (de `03-renomear`, por contrato): acrescente `member_not_found` no fim do objeto. Até o merge de `03-renomear`, crie o arquivo com o formato exato do contrato dela (as quatro chaves comuns mais a sua); no merge, fica o de `03-renomear` com a sua chave.
- `apps/web/src/app/organizations/[organizationId]/page.tsx`: `memberActions` com `RemoveMemberAction` e o `OrganizationNotice`.
- `apps/web/test/fake-api.ts`: `DELETE /api/v1/organizations/:organizationId/members/:userId` (contrato desta task): 401; 400 de ids; 404 `organization_not_found`; 404 `member_not_found`; 403 `forbidden` pela regra de `canRemove`; 403 `email_unverified`; 409 `last_owner` ao remover o único `owner`; 204. Bloco `// 04-remover`.

## Passos

1. `apps/web/test/e2e/organization-members.e2e-spec.ts` (novo), em série, com bia como membro da Acme. A Acme já existe, então acrescente o controle `POST /__organizations/:id/members { email, role }` na API falsa, no bloco `// 04-remover`, e o helper `addMember(organizationId, email, role)` em `support.ts`; `05-convidar` usa o mesmo:
   - `CA-16: asks before removing`: ana clica em "Remover" na linha de bia; aparece "Remover bia@example.com da Acme?" com "Remover" e "Voltar"; bia continua em `membersOf`. Falha: o botão não existe.
   - `CA-17: removes a member`: na confirmação, ana clica em "Remover"; bia sai da lista e aparece "bia@example.com foi removido da organização".
   - `CA-18: going back changes nothing`: na confirmação, ana clica em "Voltar"; a URL é `/organizations/<id>` sem `?`, sem alerta, e bia continua na lista.
   - O axe com a confirmação aberta e com o alerta de sucesso.
2. `remove-member.api.spec.ts`: 204, 404 `member_not_found`, 403 `forbidden` (admin removendo admin), 409 `last_owner`, 401, sem resposta.
3. `confirm-card.spec.tsx` (jsdom): a pergunta, os escondidos, o botão e o `href` de "Voltar". `organization-notice` tem a lógica num helper puro (`noticeOf(searchParams)`) testado no Vitest: cada aviso e o código desconhecido.
4. A rota e o controle na API falsa, até 2 passar.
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
- O componente sem domínio vai para `src/components/` desde o primeiro uso (`docs/web/reference/arquitetura.md`, Pastas).
- Caminho com aviso fica em `src/lib/navigation.ts`, no grupo da página de destino (`docs/web/reference/arquitetura.md`, Caminhos com aviso ou com token).
- O texto da confirmação vem dos dados da API, nunca da query (contrato desta task).

## Ações ⚠️ previstas

Nenhuma.
