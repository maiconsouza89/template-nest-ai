# Plano de 06-papeis

## Desenho

A mudança de papel fica na linha de cada membro, só para o `owner`. Na linha de outro membro, o formulário envia a Server Action direto. Na linha de quem vê, o formulário é um GET que abre a confirmação `?changeRole=<userId>&role=<papel>` (contrato de `04-remover`), e é o `ConfirmCard` que envia a ação. Depois da ação, a página recarrega por um redirecionamento com aviso, como a remoção: assim a lista mostra o estado de agora, também depois de uma recusa.

- `apps/web/src/features/organizations/change-role/change-role.api.ts` (novo): `changeRole(api, organizationId, userId, role)`, `PATCH /api/v1/organizations/{organizationId}/members/{userId}` com `{ role }`, 5 s, `ApiAnswer<Member>`. O modelo é `remove-member/remove-member.api.ts`.
- `apps/web/src/features/organizations/change-role/change-role-action.tsx` (novo, Server Component assíncrono): recebe `organization`, `member`, `searchParams`. Mostra nada sem `canChangeRoles(organization.role)`. Reconhece a linha de quem vê como `RemoveMemberAction` faz (`getSessionToken` e `fetchUser`, que tem `cache`; com `/users/me` fora do ar, mostra nada).
  - Linha de outro membro: `<form action={changeRoleAction}>` com os escondidos `organizationId`, `userId`, `email`, um `<select name="role">` nativo com os três papéis (`roleLabel`), o papel atual selecionado, e o botão "Mudar papel". O `select` tem nome acessível próprio da linha (`aria-label` "Papel de <email>"), com as classes do `select` de `invite/invite-form.tsx`.
  - Linha de quem vê, sem confirmação aberta: o mesmo `select` e o mesmo botão num formulário GET para a própria página, com `Form` de `next/form` (`node_modules/next/dist/docs/app/api-reference/components/form.md`), o escondido `changeRole=<userId>` e os cursores `membersCursor` e `invitationsCursor` da URL, quando houver, também escondidos.
  - Linha de quem vê, com `?changeRole=<o próprio userId>&role=<admin|member>`: o `ConfirmCard` "Deixar de ser proprietário da <organização>?", botão "Deixar de ser proprietário", com os escondidos `organizationId`, `userId`, `email`, `role`, e "Voltar" para a página com os dois cursores. O `role` da query só vale se for `admin` ou `member`; qualquer outro valor (inclusive `owner`, que não muda nada) mostra o formulário de novo.
- `apps/web/src/features/organizations/change-role/actions.ts` (novo): `changeRoleAction(formData)`: lê `organizationId`, `userId`, `email`, `role`; `getAuthenticatedApi()`; 401 → `endRefusedSession`; 200 → `redirect(roleChangedPath(organizationId, email))`; recusa → `redirect(actionRefusedPath(organizationId, problemCode(answer.problem), email))`. A ação não confere se a confirmação aconteceu: quem decide é a API.
- `apps/web/src/lib/navigation.ts`, grupo `/organizations/[organizationId]`: `ROLE_CHANGED_NOTICE = 'role-changed'` e `roleChangedPath(organizationId, email)`.
- `apps/web/src/features/organizations/detail/organization-notice.tsx`: em `noticeOf`, `role-changed` → sucesso "Papel de <email> alterado" (sem email, nenhum aviso). As recusas já saem: `last_owner`, `forbidden`, `member_not_found` e `email_unverified` estão em `ORGANIZATION_PROBLEMS`; esta task não acrescenta chave.
- `apps/web/src/app/organizations/[organizationId]/page.tsx`: `<ChangeRoleAction organization member searchParams />` em `memberActions`, no lugar do comentário `06-papeis`, depois do `RemoveMemberAction`.
- `apps/web/test/fake-api.ts`, bloco `// 06-papeis`: `PATCH /api/v1/organizations/:organizationId/members/:userId` com `{ role }`, na ordem da API (`docs/api/reference/organizacoes.md`): 401; 403 `email_unverified`; 400 de `userId` ou de `role` fora de `owner|admin|member`; 404 `organization_not_found`; 403 `forbidden` para quem não é `owner`; 404 `member_not_found`; 409 `last_owner` ao tirar o papel do único `owner`; 200 com o membro.

Arquivos que as outras tasks da onda também mudam (`06-papeis`, `07-sair` e `08-cancelar-convite` rodam em paralelo): acrescente só as suas linhas, no fim do bloco ou do objeto, sem reordenar nem reformatar o que já existe. No merge ficam as linhas de todas. São eles: `navigation.ts` e `organization-notice.tsx` (com `08-cancelar-convite`), `page.tsx` (com `07-sair` e `08-cancelar-convite`) e `fake-api.ts` (com as duas).

## Passos

1. `apps/web/test/e2e/organization-members.e2e-spec.ts` (já existe, de `04-remover`): acrescente, sem mudar os testes que estão lá:
   - `CA-13: changes the role of a member`: ana escolhe "administrador" na linha de bia e clica em "Mudar papel"; a linha de bia mostra "administrador" e aparece "Papel de bia@example.com alterado"; `membersOf` confirma. Falha: o botão não existe.
   - `CA-14: stops being an owner after confirming`: com caio como segundo proprietário (`addMember(ACME, 'caio@example.com', 'owner')`), ana escolhe "membro" na própria linha, clica em "Mudar papel", vê "Deixar de ser proprietário da Acme?" e confirma; a linha de ana mostra "membro", e a página não tem mais "Mudar papel" nem o botão "Convidar".
   - `CA-15: the last owner cannot step down`: só ana proprietária; escolhe "administrador" na própria linha, clica e confirma; aparece "A organização precisa de outro proprietário. Promova outro membro antes." e a linha de ana continua "proprietário".
   - "Voltar" na confirmação não muda o papel; o axe com a confirmação aberta, com o alerta de sucesso e com o de recusa.
2. `change-role.api.spec.ts`: 200, 403 `forbidden`, 403 `email_unverified`, 404 `member_not_found`, 409 `last_owner`, 401, sem resposta.
3. `organization-notice.spec.tsx`: `noticeOf` com `role-changed`, com e sem email.
4. A rota na API falsa, até 2 passar.
5. O resto do desenho, até 1 passar.

## Convenções

- A API só se chama do servidor, por um `*.api.ts` da feature que recebe o cliente e devolve `ApiAnswer`; quem cria o cliente é a Server Action (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, A divisão dentro de uma feature).
- Server Action fechada: `getAuthenticatedApi()` e, no 401, `endRefusedSession(<caminho da página>)` (`apps/web/AGENTS.md`, Regras do app; `docs/web/how-to/proteger-uma-pagina.md`, passo 3). O modelo é `apps/web/src/features/organizations/remove-member/actions.ts`.
- Feature com fluxos em subpastas, cada um com o seu `actions.ts`; um fluxo não importa outro; o que dois dividem fica na raiz da feature; uma feature não importa outra; sem barril (`docs/web/reference/arquitetura.md`, Fluxos de uma feature; ADR 0022). A página compõe os fluxos (Q-02-001).
- Visibilidade por papel só por `organization-abilities.ts`; o `detail` da API nunca vai para a tela; mensagens por `problemMessage` com `ORGANIZATION_PROBLEMS` (`breakdown.md`, Decisões transversais; `apps/web/src/lib/api/problems.ts`).
- Confirmação: `ConfirmCard` com o texto montado dos dados da API, nunca da query, e "Voltar" como link (contrato de `04-remover`).
- Caminho com aviso fica em `src/lib/navigation.ts`, no grupo da página de destino (`docs/web/reference/arquitetura.md`, Caminhos com aviso ou com token).
- Um componente que lê a API chama `await connection()` antes e fica dentro de `<Suspense>` (`apps/web/AGENTS.md`, Regras do app).
- Arquivos de dados testados no Vitest contra a API falsa, em cada resposta que quem usa distingue; views e helpers síncronos com o Testing Library ou em teste puro (`docs/web/reference/testes.md`, Unidade).
- e2e em série (`test.describe.configure({ mode: 'serial' })`), seletores visíveis, axe na página com e sem erro (`docs/web/reference/testes.md`, e2e e Acessibilidade). A API falsa só importa tipos do schema e responde com eles; cada task acrescenta as rotas num bloco `// <task>` no fim do handler e no cabeçalho de comentários (`docs/web/reference/testes.md`, API falsa; `breakdown.md`, Pontos de conflito).
- O e2e roda sob o lock, com as portas 3901 e 4901 livres: `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` (`breakdown.md`, Recursos isolados).
- Interface em pt-BR, código e comentários em inglês (`apps/web/AGENTS.md`).
- Antes de escrever código Next, a documentação empacotada em `apps/web/node_modules/next/dist/docs/` (`apps/web/AGENTS.md`, Fontes de consulta).
- O `select` é nativo, como o de `invite/invite-form.tsx`: funciona sem estado no cliente e não pede componente shadcn novo.

## Ações ⚠️ previstas

Nenhuma.
