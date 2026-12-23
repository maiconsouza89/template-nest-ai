# Relatório de `05-limpar-organizacoes`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `f9624494309b522d4acfcc2618f81bc3275d7420`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-16 | Limpar os e2e das organizações | Não há teste com o ID: a prova é a tabela abaixo, com cada quebra reaplicada por `evidence/support/replay-breaks.py`, e os 132 e2e que ficam | atendido | `evidence/CA-16.md` |
| CA-17 | Provar no Vitest as ações de convite aceito e de organização ativa | `apps/web/src/features/invitations/actions.spec.ts` e `apps/web/src/features/active-organization/actions.spec.ts` | atendido | `evidence/CA-17.md` |

## Testes retirados

A área foi de 174 para 132 testes: 42 retirados. Cópia da tabela de `evidence/removed.md`.

| Teste retirado | Regra | Prova que fica | Quebra que a fez falhar |
|---|---|---|---|
| `active-organization-changes`: "CA-04: a new login asks for the organization again" | Um login novo pede a organização de novo | e2e `active-organization-changes`: "CA-04: a login after a session that ended elsewhere asks for the organization again" | `resetActiveOrganization()` ler o cookie da sessão anterior ([`01-e2e`](evidence/breaks/01-e2e.txt)) |
| `active-organization-changes`: "CA-09: accepting an invitation makes its organization the active one" | Aceitar um convite torna a organização dele a ativa | `invitations/actions.spec.ts`: "CA-09 (001-tasks): joins the organization, makes it the active one and goes to the account, telling it" | Tirar o `syncActiveOrganization()` do aceite ([`02`](evidence/breaks/02.txt)) |
| `active-organization-changes`: "CA-10: leaving the active organization makes the one left the active one" | Sair da ativa torna a que resta a ativa | `organizations/leave/actions.spec.ts`: "CA-25: leaves, and goes to the list telling it left"; `lib/session/active-organization-choice.spec.ts`: "keeps the only one, with no current one or one that is gone" | Tirar o `syncActiveOrganization()` da saída; e não escolher a única que resta ([`03`](evidence/breaks/03.txt), [`04`](evidence/breaks/04.txt)) |
| `active-organization-switch`: "CA-07: switching in the page of a task goes to the list" | Trocar na página de uma tarefa leva à lista | `lib/session/switch-destination.spec.ts`: "goes from the page of a task to the list" | Tirar de `switchDestination()` as páginas sob `/tasks/` ([`07`](evidence/breaks/07.txt)) |
| `active-organization-switch`: "switching in the page of a new task goes to the list" | Trocar na página de uma tarefa nova leva à lista | `lib/session/switch-destination.spec.ts`: "goes from the page of a new task to the list" | A mesma ([`07`](evidence/breaks/07.txt)) |
| `active-organization-switch`: "switching outside the tasks stays in the page" | Trocar fora das tarefas fica na página | `lib/session/switch-destination.spec.ts`: "stays in a page outside the tasks" | `switchDestination()` devolver `/tasks` para qualquer página ([`08`](evidence/breaks/08.txt)) |
| `active-organization`: "CA-05: with no organization, the header shows none and no dialog opens" | Sem organização, o seletor diz "Sem organização" e nenhum diálogo abre | e2e `organization-switcher`: "CA-06 account without an organization" | `ActiveOrganizationName` não mostrar o seletor sem organização ([`06-e2e`](evidence/breaks/06-e2e.txt)) |
| `active-organization`: "the organization of the cookie the account is no longer a member of is not the active one" | A organização do cookie de que a conta não é membro não é a ativa | e2e `active-organization-changes`: "CA-11: removed from the active organization, with several left, has to choose one"; `lib/session/active-organization-choice.spec.ts`: "has to be chosen among several, with the cookie …" | `activeOrganizationOf()` escolher a primeira quando a do cookie não serve, no lugar de pedir a escolha ([`05-e2e`](evidence/breaks/05-e2e.txt), [`05`](evidence/breaks/05.txt)) |
| `invitations`: "a cancelled invitation is no longer valid" | Um convite cancelado não vale mais | `invitations/preview-invitation.api.spec.ts`: "tells the token "not-a-token" is not valid" | Tirar o 422 das respostas de um convite que não vale mais ([`10`](evidence/breaks/10.txt)) |
| `invitations`: "an invitation is accepted once" | Um convite já aceito não vale mais | `invitations/preview-invitation.api.spec.ts`: "tells the token "not-a-token" is not valid" | A mesma: a API responde o mesmo 422 ([`10`](evidence/breaks/10.txt)) |
| `invitations`: "asks to wait when the API limits the previews" | O limite de previews pede para esperar | `invitations/preview-invitation.api.spec.ts`: "asks to wait at the limit of the API" | Tirar o tratamento do 429 ([`12`](evidence/breaks/12.txt)) |
| `organization-account-layout`: "a member sees the logo with no button, and the name as text in the card, with no footer" | Um membro vê o logo sem botão e o nome como texto | `organizations/logo/organization-logo.spec.tsx`: "CA-42: shows a member the logo, without a button nor the note"; `organizations/detail/organization-general.spec.tsx`: "CA-14: shows a member the name as text, in the card Nome with no footer, and when it was created" | Dar o botão e o formulário a qualquer papel ([`32`](evidence/breaks/32.txt)) |
| `organization-create`: "CA-06: links to the creation from the empty list" | A lista vazia leva à criação | `organizations/list/organization-list-view.spec.tsx`: "invites to create an organization when the account has none, without the link of the title"; também a exercita, sem quebra própria: e2e `organizations-list`: "CA-31: without any organization, invites to create one" | Tirar o link da lista vazia ([`13`](evidence/breaks/13.txt)) |
| `organization-create`: "CA-10: tells the limit of creations" | O limite de criações tem a sua mensagem | `organizations/create/actions.spec.ts`: "tells the limit with the text every form shares" | Tirar a mensagem de `too_many_requests` ([`14`](evidence/breaks/14.txt)) |
| `organization-delete`: "the name in lower case does not enable "Excluir"" | O nome em minúsculas não habilita "Excluir" | `organizations/delete/delete-organization.spec.tsx`: "does not ignore the case nor the spaces" | Comparar os nomes sem a diferença de maiúsculas ([`15`](evidence/breaks/15.txt)) |
| `organization-delete`: "deleting the only organization leaves no active one" | Excluir a única organização não deixa nenhuma ativa | `organizations/delete/actions.spec.ts`: "CA-29: deletes, syncs the active one and goes to the list with the notice"; `lib/session/active-organization-choice.spec.ts`: "is none without an organization, whatever the cookie" | Tirar o `syncActiveOrganization()` da exclusão; e tirar o estado sem organização ([`16`](evidence/breaks/16.txt), [`17`](evidence/breaks/17.txt)) |
| `organization-delete`: "when the role changed, goes to the tab General telling it" | Excluir sem o papel volta à aba Geral com o aviso | `organizations/delete/actions.spec.ts`: "goes to the tab General when the role changed" | Tirar o `redirectIfForbidden()` ([`18`](evidence/breaks/18.txt)) |
| `organization-delete`: "with the API down, the dialog shows the error and stays open" | Excluir com a API fora do ar mostra o erro no diálogo | `organizations/delete/actions.spec.ts`: "keeps the error in the dialog when the API does not answer" | Não devolver a recusa ao diálogo ([`19`](evidence/breaks/19.txt)) |
| `organization-detail`: "shows the organization and the role" | O cabeçalho mostra a organização e o papel | `organizations/organization-header.spec.tsx`: "shows the role owner in a badge, Proprietário"; também a exercita, sem quebra própria: e2e `organization-detail`: "CA-14: the tab General for a member" | Tirar o badge do papel ([`30`](evidence/breaks/30.txt)) |
| `organization-detail`: "without a session, goes to the login" | Sem sessão, a área leva ao login, com a volta | `lib/session/route-access.spec.ts`: "sends a closed route to the login, which comes back to it"; também a exercita, sem quebra própria: e2e `organization-create`: "without a session, goes to the login and back" | `decideRouteAccess()` deixar passar uma rota fechada ([`31`](evidence/breaks/31.txt)) |
| `organization-invitations`: "keeps the dialog open when the email fails" | O email que falhou mantém o diálogo aberto, com o erro | `organizations/invite/invite-answer.spec.ts`: "tells the email failed, keeping what was typed"; também a exercita, sem quebra própria: e2e `organization-invitations`: "at 1440px, with the menu and each dialog open" | Tirar a mensagem de `email_delivery_failed` ([`38`](evidence/breaks/38.txt)) |
| `organization-invitations`: "asks, in the dialog, for a verified email" | Convidar sem o email verificado pede a confirmação, com o link | `organizations/invite/invite-answer.spec.ts`: "asks for a verified email" | Não marcar a recusa como `unverified` ([`39`](evidence/breaks/39.txt)) |
| `organization-invitations`: "offers an admin to invite and send again as a member only" | Um administrador convida e reenvia só como membro | `organizations/invite/organization-invitations-view.spec.tsx`: "offers, in the menu of an invitation, what the role of the account allows: an admin only cancels one as admin" (novo); e2e `organization-roles`: "an admin invites only as a member" | Dar ao administrador o menu do proprietário; e deixá-lo convidar como administrador ([`40`](evidence/breaks/40.txt), [`41-e2e`](evidence/breaks/41-e2e.txt), [`41`](evidence/breaks/41.txt)) |
| `organization-invitations`: "tells, in the notice, the invitation sent again whose email failed" | Reenviar com o email que falhou volta à aba com o aviso | `organizations/invite/actions.spec.ts`: "shows the tab again with the refusal: a failed email" | Voltar à aba sem o código da recusa ([`42`](evidence/breaks/42.txt)) |
| `organization-invitations`: ""Carregar mais" tells the next invitations could not be read" | "Carregar mais" dos convites avisa a falha e mantém a lista | `organizations/invite/organization-invitations-view.spec.tsx`: "keeps the invitations in sight, with the alert, when the next page could not be read" (novo) | Não marcar a falha ([`43`](evidence/breaks/43.txt)) |
| `organization-invitations`: "an owner who steps down to member no longer sees "Convidar"" | Depois de mudar o próprio papel, a área mostra o que o papel de agora permite | `organizations/members/actions.spec.ts`: "changes the role and shows the tab again, with the notice"; e2e `organization-roles`: "a member only sees and leaves"; também a exercita, sem quebra própria: e2e `organization-members`: "stops being an owner, with another owner" | Não ler a área de novo depois da ação; e mostrar "Convidar" a qualquer papel ([`44`](evidence/breaks/44.txt), [`45-e2e`](evidence/breaks/45-e2e.txt)) |
| `organization-invitations`: "shows no invitation to a member" | Um membro não vê "Convidar" nem a aba Convites | e2e `organization-roles`: "a member only sees and leaves" | Mostrar "Convidar" a qualquer papel ([`45-e2e`](evidence/breaks/45-e2e.txt)) |
| `organization-leave`: "an owner of several leaves from the dialog with "Sair"" | Um proprietário entre vários pode sair | `organizations/leave/leave-organization.spec.tsx`: "asks an owner of several before leaving" | `isOnlyOwner()` ignorar quantos proprietários há ([`21`](evidence/breaks/21.txt)) |
| `organization-leave`: "with the API down, the dialog shows the error and stays open" | Sair com a API fora do ar mostra o erro no diálogo | `organizations/leave/actions.spec.ts`: "keeps the error in the dialog when the API does not answer" | Não devolver a recusa ao diálogo ([`20`](evidence/breaks/20.txt)) |
| `organization-leave`: "a admin sees only the card of leaving" | Um administrador só vê a linha de sair | `organizations/organization-abilities.spec.ts`: "denies an admin and a member"; também a exercita, sem quebra própria: e2e `organization-leave`: "a member sees only the card of leaving" | Deixar o administrador transferir e excluir ([`22`](evidence/breaks/22.txt)) |
| `organization-members`: "the menu "⋯" of another member has both actions" | O menu de outro membro tem as duas ações | `organizations/members/member-actions.spec.ts`: "gives an owner, on the row of a member, …" | Tirar a remoção do menu ([`33`](evidence/breaks/33.txt)) |
| `organization-members`: "tells, in the dialog, when the API does not answer the removal" | Remover com a API fora do ar mostra o erro no diálogo | `organizations/members/actions.spec.ts`: "removeMemberAction > tells, in the dialog, when the API does not answer" | Não devolver a recusa ao diálogo ([`34`](evidence/breaks/34.txt)) |
| `organization-members`: ""Carregar mais" tells when the API does not answer, and stays" | "Carregar mais" dos membros avisa a falha e mantém a lista | `organizations/members/organization-members-view.spec.tsx`: "keeps the members in sight, with the alert, when the next page could not be read" (novo) | Não marcar a falha ([`35`](evidence/breaks/35.txt)) |
| `organization-rename`: "a name of spaces is refused by the server" | O servidor recusa um nome só de espaços ao renomear | `organizations/rename/actions.spec.ts`: "asks for the name, without calling the API, for a name of spaces" (novo) | Comparar o nome sem tirar os espaços ([`23`](evidence/breaks/23.txt)) |
| `organization-roles`: "a removal refused by a role that changed" | Remover sem o papel volta à aba Geral com o aviso | `organizations/members/actions.spec.ts`: "removeMemberAction > shows the tab General with the refusal, when the role no longer may" | Tirar o `redirectIfForbidden()` ([`24`](evidence/breaks/24.txt)) |
| `organization-roles`: "an invitation refused by a role that changed" | Convidar sem o papel volta à aba Geral com o aviso | `organizations/invite/actions.spec.ts`: "inviteAction > shows the tab General with the refusal, when the role no longer may" | Tirar o `redirectIfForbidden()` ([`25`](evidence/breaks/25.txt)) |
| `organization-switcher`: "CA-05 switches the organization by the switcher" | Escolher outra organização no seletor a torna a ativa | e2e `active-organization-switch`: "CA-06: switches the active organization from the header"; `active-organization/actions.spec.ts`: "switches the active organization and renders the page again" | Não gravar o cookie na escolha ([`09-e2e`](evidence/breaks/09-e2e.txt), [`09`](evidence/breaks/09.txt)) |
| `organization-transfer`: "to one who left by another page, goes back to the tab telling it" | Transferir para quem saiu volta à aba com o aviso | `organizations/transfer/actions.spec.ts`: "goes back to the tab when the member left" | Tirar o `member_not_found` das recusas que voltam à aba ([`26`](evidence/breaks/26.txt)) |
| `organization-transfer`: "when the role changed, goes to the tab General telling it" | Transferir sem o papel volta à aba Geral com o aviso | `organizations/transfer/actions.spec.ts`: "goes to the tab General when the role changed" | Tirar o `redirectIfForbidden()` ([`28`](evidence/breaks/28.txt)) |
| `organization-transfer`: "with the API down, the dialog shows the error and stays open" | Transferir com a API fora do ar mostra o erro no diálogo | `organizations/transfer/actions.spec.ts`: "keeps the error in the dialog when the API does not answer" | Não devolver a recusa ao diálogo ([`29`](evidence/breaks/29.txt)) |
| `organizations-list`: "tells the organization left, above the list" | A lista avisa a organização de que a conta saiu | `organizations/list/organization-list-notice.spec.ts`: "tells the organization left, by its name"; também a exercita, sem quebra própria: e2e `organization-leave`: "CA-25: leaves the organization, from the dialog" | Tirar o texto desse aviso ([`46`](evidence/breaks/46.txt)) |
| `organizations-list`: "without a session, goes to the login" | Sem sessão, a lista leva ao login, com a volta | `lib/session/route-access.spec.ts`: "sends a closed route to the login, which comes back to it"; também a exercita, sem quebra própria: e2e `organization-create`: "without a session, goes to the login and back" | A mesma de `organization-detail` ([`31`](evidence/breaks/31.txt)) |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador no commit da rodada, sem o cache do Turborepo (no `test:e2e`, só o build veio do cache), com `E2E_WORKERS=1 E2E_WEB_PORT=3950 E2E_FAKE_API_PORT=4950`.

| Check | Resultado |
|---|---|
| `pnpm lint` | passa |
| `pnpm lint:docs` | passa |
| `pnpm build` | passa |
| `pnpm test` | passa: API 223, web 1233 |
| `pnpm test:int` | passa: 108 |
| `pnpm test:e2e` | passa: API 309, web 566 |

## Desvios do contrato ou do plano

- A task não tem contrato a cumprir.
- O implementador declarou ter usado as portas 3951 e 4951, porque havia servidores órfãos em 3950 e 4950. Na verificação, 3950 e 4950 estavam livres.

## Observações de convenção

Nenhuma reprova. Estão em `reviews/round-01.md`: os IDs de cenários antigos que a prova que fica não ganhou, o cliente montado no teste do 400 do aceite e duas constantes trocadas de lugar em `organization-transfer.e2e-spec.ts`.

## Pendências

- Decidir quando saem `limitInvitationPreviews()` e `limitNextOrganizationCreation()`, de `apps/web/test/e2e/support.ts`, que ficaram sem uso. O `task.md` manda tirar; o `plan.md` manda não mudar o arquivo. A citação delas em `docs/web/reference/testes.md`, linha 112, sai junto.
- Passo 9 do plano, do orquestrador: a tabela no corpo do pull request e as 3 medidas do CI.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma, sem correção.
