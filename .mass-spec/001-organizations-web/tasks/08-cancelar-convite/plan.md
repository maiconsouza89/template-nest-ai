# Plano de 08-cancelar-convite

## Desenho

O cancelamento fica no fluxo `invite/`, que o `breakdown.md` define como "convidar e cancelar".

- `apps/web/src/features/organizations/invite/cancel-invitation.api.ts` (novo): `cancelInvitation(api, organizationId, invitationId)`, `DELETE /api/v1/organizations/{organizationId}/invitations/{invitationId}`, 5 s, `ApiAnswer`. O modelo é `remove-member/remove-member.api.ts`.
- `apps/web/src/features/organizations/invite/cancel-invitation-action.tsx` (novo, Server Component assíncrono): recebe `organization`, `invitation`, `searchParams`. Mostra nada sem `canManageInvitations(organization.role)`. Sem `?cancelInvitation=<id deste convite>`, o link "Cancelar" para a página com `cancelInvitation=<id>` e os cursores `membersCursor` e `invitationsCursor` da URL, quando houver (`scroll={false}`, como o link "Remover"). Com o parâmetro, o `ConfirmCard` "Cancelar o convite para <email>?", botão "Cancelar convite", com os escondidos `organizationId`, `invitationId`, `email`, e "Voltar" para a página com os dois cursores.
- `apps/web/src/features/organizations/invite/actions.ts` (já existe): acrescente `cancelInvitationAction(formData)`: `getAuthenticatedApi()`; 401 → `endRefusedSession`; 204 → `redirect(invitationCancelledPath(organizationId, email))`; recusa → `redirect(actionRefusedPath(organizationId, problemCode(answer.problem), email))`. O modelo é `remove-member/actions.ts`.
- `apps/web/src/lib/navigation.ts`, grupo `/organizations/[organizationId]`: `INVITATION_CANCELLED_NOTICE = 'invitation-cancelled'` e `invitationCancelledPath(organizationId, email)`.
- `apps/web/src/features/organizations/detail/organization-notice.tsx`: em `noticeOf`, `invitation-cancelled` → sucesso "Convite para <email> cancelado" (sem email, nenhum aviso).
- `apps/web/src/features/organizations/organization-problems.ts`: a chave `invitation_not_found: 'O convite não existe mais.'`, no fim do objeto.
- `apps/web/src/app/organizations/[organizationId]/page.tsx`: `invitationActions={(invitation) => <CancelInvitationAction organization invitation searchParams />}` em `OrganizationInvitations`, no lugar do comentário `08-cancelar-convite`.
- `apps/web/test/fake-api.ts`, bloco `// 08-cancelar-convite`: `DELETE /api/v1/organizations/:organizationId/invitations/:invitationId`, na ordem da API (`docs/api/reference/organizacoes.md`): 401; 403 `email_unverified`; 400 de id; 404 `organization_not_found`; 403 `forbidden` para `member`; 404 `invitation_not_found` para um id que não é de um convite da organização; 204, apagando o convite.
- `apps/web/test/e2e/organization-invitations.e2e-spec.ts`: o seletor `invitationRows` conta todo `listitem` da seção, inclusive os links do alerta de erro de campo. Limite-o à lista dos convites (por exemplo, um `aria-label` "Convites" no `<ul>` de `organization-invitations-view.tsx` e `getByRole('list', { name: 'Convites' })`), para o teste desta task contar só convites. Os testes de `05-convidar` continuam passando sem mudar o que afirmam.

Arquivos que as outras tasks da onda também mudam (`06-papeis`, `07-sair` e `08-cancelar-convite` rodam em paralelo): acrescente só as suas linhas, no fim do bloco ou do objeto, sem reordenar nem reformatar o que já existe. No merge ficam as linhas de todas. São eles: `navigation.ts` e `organization-notice.tsx` (com `06-papeis`), `page.tsx` (com `06-papeis` e `07-sair`) e `fake-api.ts` (com as duas).

## Passos

1. `apps/web/test/e2e/organization-invitations.e2e-spec.ts` (já existe, de `05-convidar`): acrescente, sem mudar o que os testes de lá afirmam:
   - `CA-26: cancels an invitation`: com um convite pendente para carla (`invite`, de `support.ts`), ana clica em "Cancelar" na linha dele, vê "Cancelar o convite para carla@example.com?" e confirma; carla não está mais em "Convites pendentes", aparece "Convite para carla@example.com cancelado" e `invitationsOf` confirma. Falha: o link não existe.
   - "Voltar" na confirmação mantém o convite; um convite já cancelado por fora (`cancelInvitations`, de `support.ts`) antes de confirmar mostra "O convite não existe mais." e a lista de agora; o axe com a confirmação aberta, com o alerta de sucesso e com o de recusa.
2. `cancel-invitation.api.spec.ts`: 204, 404 `invitation_not_found`, 403 `forbidden`, 403 `email_unverified`, 401, sem resposta.
3. `organization-notice.spec.tsx`: `noticeOf` com `invitation-cancelled`, com e sem email, e com a recusa `invitation_not_found`.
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

## Ações ⚠️ previstas

Nenhuma.
