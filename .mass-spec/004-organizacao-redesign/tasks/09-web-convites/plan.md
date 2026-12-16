# Plano de 09-web-convites

## Desenho

A aba Convites passa a ser uma lista com **Carregar mais**, o menu "⋯" e o diálogo de cancelar, e o convite sai do formulário da página para um diálogo, aberto pelo botão **Convidar** nas abas Membros e Convites. O fluxo continua sendo o `invite/`, que já junta o convite, a lista e o cancelamento. Os caminhos são relativos a `apps/web/`.

Antes de escrever, leia:

- em `docs/web/reference/`: `organizacoes.md` (Convidar, Convites pendentes, Avisos da página, Mensagens dos erros da API e Quando o estado mudou), `componentes.md` (Erros de formulário, Diálogo de alerta, Acessibilidade e O que o template mudou), `tarefas.md` (Tabela e lista do celular, Pessoas e Carregar mais) e `testes.md` (Server Actions, Acessibilidade e API falsa);
- na documentação empacotada do Next (`node_modules/next/dist/docs/app/api-reference/`): `functions/redirect.md` e `functions/refresh.md`;
- o fluxo `src/features/organizations/members/`, da `07-web-membros`: a lista, o menu e os diálogos desta task seguem a forma dele;
- os frames, pelo MCP do Figma (`get_design_context` ou `get_screenshot`, fileKey `8SjHWJkycDnfMhSkUfLpI2`): `385:8563`, `386:7553`, `386:8040`, `386:8420`, `386:9940`, `387:12580` e, para o botão na aba Membros, `385:8531`. Os textos dos diálogos e do estado vazio são os deles.

### Rotas

| Arquivo | O que muda |
|---|---|
| `src/app/(app)/organizations/[organizationId]/invitations/page.tsx` | Passa a compor só `<OrganizationInvitations organization={organization} />` dentro do `OrganizationTab`. Sai o `CancelInvitationAction`. |
| `src/app/(app)/organizations/[organizationId]/members/page.tsx` | Passa `toolbarActions` ao `OrganizationMembers`: o `InviteDialogButton`, com `tab="members"`, quando `canManageInvitations(organization.role)`; para um `member`, nada. |

O `instant = false` continua nas duas, e nada entra em `<Suspense>`.

### O fluxo, em `src/features/organizations/invite/`

| Arquivo | O que tem |
|---|---|
| `invite.api.ts`, `cancel-invitation.api.ts`, `list-invitations.api.ts` | Não mudam. |
| `organization-invitations.tsx` | Server Component assíncrono. Chama `connection()` e lê a primeira página, sem cursor da URL. Sem sessão ou com 401, vai para o login pela `endSessionPath`, de volta para a aba, como o `OrganizationMembers`. Outra falha mostra "Não foi possível carregar os convites.", como hoje. Entrega a página à view com um `key` novo a cada leitura. Não recebe mais `searchParams` nem `invitationActions`. |
| `organization-invitations-view.tsx` | A view síncrona. Com convites: o `InviteDialogButton` à direita, acima da lista (frame `385:8563`), e o `InvitationListItems`. Sem nenhum: o `Empty` do frame `386:7553`, com "Nenhum convite pendente", "Os convites aparecem aqui até serem aceitos ou vencerem." e o `InviteDialogButton`, sem o botão do topo. Sai o título "Convites pendentes": a aba já diz onde a pessoa está. |
| `invitation-list-items.tsx` | Client Component: os convites na tela, o cursor, **Carregar mais**, qual convite tem o diálogo de cancelar aberto e o reenvio em curso. A tabela a partir de `md`, a lista do celular abaixo, como o `MemberListItems`. |
| `invitation-table.tsx`, `invitation-cards.tsx` | As duas formas. Na tabela, as colunas Email, Papel (badge, pelo `roleBadgeLabel`), Convidado por (o `Person` de `components/identity/`, com o `invitedBy`) e Vence em (`<time>`, pelo `formatDate`), e a do menu, com o cabeçalho "Ações" só para leitor de tela. O email que não cabe é cortado com reticências. No celular, como no frame `387:12580`: o email e o menu na primeira linha; o badge e "Vence em `<data>`" na segunda; "Convidado por" e a pessoa na terceira. |
| `invitation-actions.ts` | `invitationActionsOf(viewerRole, invitation)`: `{ resend, cancel }`. `resend` quando `invitableRoles(viewerRole)` tem o papel do convite; `cancel` pelo `canManageInvitations`. |
| `invitation-menu.tsx` | O botão "⋯", com o nome "Ações do convite para `<email>`", e os itens **Reenviar** e **Cancelar convite**, este com `variant="destructive"`. Sem item, não renderiza nada. |
| `cancel-invitation-dialog.tsx` | O `AlertDialog` do frame `386:9940`: "Cancelar o convite para `<email>`?", "O link do convite deixa de funcionar.", **Voltar** e **Cancelar convite**. |
| `invite-dialog.tsx` | `InviteDialogButton({ organization, tab })`, Client Component: o botão **Convidar**, com o ícone de mais, e o `Dialog` dos frames `386:8040` e `386:8420`. Título "Convidar para a `<organização>`", descrição "A pessoa recebe um e-mail com o link do convite, que vence em 7 dias.", o campo **Email**, o `FieldSelect` **Papel**, **Cancelar** e **Convidar**. `tab` é a aba de onde o diálogo abre, `'members'` ou `'invitations'`, e vai num campo escondido. |
| `invite-form-state.ts`, `invite-answer.ts` | O estado deixa de ter o sucesso, que vira redirecionamento; o resto continua. |
| `actions.ts` | `inviteAction`, `resendInvitationAction`, `cancelInvitationAction` e `loadMoreInvitationsAction`. |

Saem `invite-form.tsx`, `invitation-row.tsx` e `cancel-invitation-action.tsx`.

### Fora do fluxo

| Arquivo | O que muda |
|---|---|
| `src/lib/navigation.ts` | No grupo da área, em linhas próprias: `INVITATION_SENT_NOTICE` (`invitation-sent`) com `invitationSentPath(organizationId, tab, email)`, para a aba Membros ou Convites, e `INVITATION_RESENT_NOTICE` (`invitation-resent`) com `invitationResentPath(organizationId, email)`, para a aba Convites. |
| `src/features/organizations/organization-notice.tsx` | Os dois avisos: "Convite enviado para `<email>`" e "Convite reenviado para `<email>`". Sem o email, nada, como os outros. |
| `src/features/organizations/organization-dialog-error.tsx` | O `DialogError` de `members/dialog-error.tsx` vem para a raiz da feature, com o estado de qualquer ação (`OrganizationActionState<string, unknown>`): dois fluxos passam a usá-lo. `members/` importa daqui, e o arquivo de lá sai. |
| `src/features/organizations/organization-cursors.ts` | Sai, com o spec: ninguém mais lê `membersCursor` nem `invitationsCursor`. |
| `src/components/confirm/` | Sai, com o spec: o `ConfirmCard` só era usado pelo cancelamento de convite. |
| `src/components/ui/alert-dialog.tsx` | A mesma centralização do `dialog.tsx` (commit `16af8e0`): `fixed inset-0 m-auto h-fit` no lugar de `top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2`, com o comentário que diz o porquê. Os dois diálogos ficam iguais, e um `Select` num `AlertDialog` não abre deslocado. |

### As ações

- **`inviteAction`** continua com a forma `(estado, formData) => estado` e com o `inviteSchema`. Lê também `tab`, que vale `'invitations'` quando não é uma das duas abas.

  | Resposta da API | O que a ação faz |
  |---|---|
  | 201 | `redirectToArea(invitationSentPath(organizationId, tab, email))`: o diálogo fecha, e o aviso aparece na aba de onde ele abriu. |
  | `forbidden` | `redirectIfForbidden()`: a aba Geral, com o aviso, como hoje. |
  | `already_member` | O erro no campo Email, e o diálogo continua aberto, como hoje. |
  | Outra recusa, ou sem resposta | `refusedState()`: o diálogo continua aberto, com a mensagem do código no alerta "Não foi possível convidar". |

  No `email_delivery_failed` a ação deixa de chamar o `refresh()` de hoje: ele leria a aba de novo, o que fecha o diálogo e apaga o erro (veja Os diálogos). A linha do convite que a API apagou continua na lista até a leitura seguinte; cancelar ou reenviar por ela dá o aviso de hoje, "O convite não existe mais.", ou um convite novo.
- **`resendInvitationAction(organizationId, email, role)`** é chamada pelo item **Reenviar**, sem diálogo, e sempre redireciona. Os argumentos vêm do navegador: um email que não é texto ou um papel fora de `admin` e `member` não chama a API e devolve o controle sem redirecionar. Chama o `inviteMember` de hoje.

  | Resposta da API | O que a ação faz |
  |---|---|
  | 201 | `redirectToArea(invitationResentPath(organizationId, email))`. |
  | `forbidden` | `redirectIfForbidden()`. |
  | Outra recusa, ou sem resposta | `redirectToArea(actionRefusedPath(organizationId, 'invitations', código, email))`: a aba lida de novo, com a mensagem do código no aviso. Não há diálogo para segurar o erro. |
- **`cancelInvitationAction`** passa à forma `(estado, formData) => estado`, com o `OrganizationActionState` de `organization-problems.ts`.

  | Resposta da API | O que a ação faz |
  |---|---|
  | 204 | `redirectToArea(invitationCancelledPath(organizationId, email))`, como hoje. |
  | `forbidden` | `redirectIfForbidden()`. |
  | `invitation_not_found` | `redirectToArea(actionRefusedPath(organizationId, 'invitations', 'invitation_not_found'))`: a aba lida de novo, sem o convite, com o aviso de hoje. |
  | Outra recusa, ou sem resposta | `refusedState()`: o diálogo continua aberto, com a mensagem do código no alerta "Não foi possível cancelar o convite". |
- **`loadMoreInvitationsAction(organizationId, cursor)`** devolve `{ ok: true, items, nextCursor }` ou `{ ok: false }`, como o `loadMoreMembersAction`: os argumentos lidos como a URL; sem sessão ou com 401, o login, de volta para a aba; com 403 ou 404, redireciona para a aba, que mostra a página não encontrada; outra falha, `{ ok: false }`, e a lista mostra "Não foi possível carregar os convites." acima do botão, que continua lá.

Em todas, sem sessão ou com 401, a ação vai para o login de volta para a aba, como hoje.

### Os diálogos

- O diálogo de convidar usa o `useFieldChecks` e o `FormAlert` de hoje, com "Corrija os campos para convidar" e "Não foi possível convidar", e o link **Ir para a conta** com o email não verificado. O `FieldSelect` **Papel** traz os papéis de `invitableRoles()`, pelo `roleBadgeLabel`, e abre no último, "Membro"; depois de um erro, continua no papel enviado.
- O erro do diálogo de cancelar aparece no `DialogError`.
- Enquanto a ação é enviada, o botão que confirma fica desabilitado, com o `Spinner`. Enquanto um reenvio é enviado, os menus da lista ficam desabilitados, e o botão do menu da linha mostra o `Spinner`.
- O diálogo fecha quando a ação redireciona: a view de cada aba ganha um `key` novo a cada leitura da primeira página, e o diálogo é estado de um componente dentro dela. Na aba Membros, o `OrganizationMembersView` já faz isso, e o `toolbarActions` fica dentro dele.
- Cada abertura monta o diálogo de novo, para o erro de uma tentativa não aparecer na seguinte.
- O menu abre num elemento dentro do `<main>`, pela prop `container`, e não numa célula da tabela.
- Se a chamada do reenvio não chegar ao servidor, como sem rede, a lista mostra um alerta com o `GENERIC_ERROR` de `src/lib/api/problems.ts`, e os menus voltam.

Sem JavaScript, a primeira página da lista, o botão **Convidar** e os menus aparecem e não fazem nada; o aviso do `OrganizationTab` diz por quê (`questions.md` da `01-design`, Q-01-001).

## Passos

Os testes novos levam no nome o ID do cenário desta spec. No `organization-invitations`, os testes antigos que continuam perdem o ID da spec que os criou: `CA-21` a `CA-26` são outros cenários aqui.

Só `ana@example.com` e `bia@example.com` têm conta na API falsa, e é sempre a Ana quem convida pelo `POST /__invitations`.

1. **CA-19, em `test/e2e/organization-invitations.e2e-spec.ts`.** Ana abre a aba Membros da "Acme", clica em **Convidar**, informa "eva@example.com", escolhe "Membro" e envia.
   - O diálogo fecha, e a página mostra "Convite enviado para eva@example.com", ainda na aba Membros.
   - A API falsa tem o convite de eva como `member` (`invitationsOf()`) e enviou o e-mail (`emailsTo()`).
   - A lista do **Papel** abre junto do campo, dentro do diálogo (`expectListByField`, de `support.ts`).

   Ao fim: o teste falha, porque a aba Membros não tem o botão.
2. **CA-20, no mesmo arquivo.** A "Acme" com a Bia como `member`. Ana abre a aba Convites, clica em **Convidar** e convida "bia@example.com".
   - O diálogo continua aberto, com "Este email já é de um membro da organização" no campo Email (`fieldError()`).
   - A API falsa continua sem convite.

   Ao fim: falha, porque a aba tem o formulário, e não o diálogo.
3. **CA-23.** Um convite para "eva@example.com", como `member`, com `expiresAt` daqui a 2 dias. A data do cenário, 22/12/2026, fica no teste de view do passo 7: a API falsa usa o relógio real, e um convite com data fixa vence sozinho (`.mass-spec/context.md`, Lições).
   - A 1440px, a tabela tem os cabeçalhos "Email", "Papel", "Convidado por" e "Vence em", e a linha mostra "eva@example.com", "Membro", "ana@example.com" e a data de daqui a 2 dias, em `dd/mm/aaaa`.
   - Ana escolhe **Reenviar** no menu "Ações do convite para eva@example.com": a página mostra "Convite reenviado para eva@example.com".
   - A linha passa a mostrar a data do `expiresAt` do convite novo da API falsa, que fica a 7 dias de agora, com um minuto de folga, e é outra data que a de antes. O convite tem outro id, e eva recebeu dois e-mails.

   Ao fim: falha, porque a aba não tem tabela.
4. **CA-24.** Um convite para "eva@example.com". Ana escolhe **Cancelar convite** no menu e confirma no `alertdialog` "Cancelar o convite para eva@example.com?".
   - A página mostra "Convite para eva@example.com cancelado", "Nenhum convite pendente" e o botão **Convidar**.
   - A API falsa não tem mais o convite.
   - Nenhuma URL por onde a página passou teve o parâmetro `cancelInvitation`: o teste guarda as URLs do `framenavigated` e confere o `searchParams` de cada uma.

   Ao fim: falha, porque a linha não tem menu.
5. **CA-35, em `test/e2e/organization-a11y.e2e-spec.ts`,** novo, na forma do `tasks-a11y.e2e-spec.ts`: um teste por tema, Claro e Escuro, com o `storeTheme()`. A "Acme" com Ana `owner`, a Bia `member`, mais dois membros e dois convites, um deles com um email longo.
   - A 1440px e a 390px, o `violationsOf()` não acha nada em `/organizations` e nas quatro abas.
   - Nos dois tamanhos, o mesmo com cada diálogo aberto: **Convidar**, na aba Membros; **Mudar papel**, pelo `openMemberDialog()`; **Transferir a propriedade** e **Excluir a organização**, pelo `openDangerDialog()`.
   - A 390px, também com a lista do **Papel** aberta no diálogo **Convidar**.

   Ao fim: falha no diálogo **Convidar**, que não existe. Uma violação numa página ou num diálogo de outra task não se corrige aqui: pare e registre a pergunta (`task.md`, Limites da task).
6. **O resto da aba, no `organization-invitations`:**
   - **Convidar** pelo botão do topo da aba Convites e pelo do estado vazio: o aviso aparece na aba Convites, com a linha do convite;
   - **Cancelar**, no diálogo de convidar, e **Voltar**, no de cancelar, não mudam nada; depois de um erro, abrir o diálogo de novo não mostra o erro;
   - o email que o navegador recusa aparece no alerta do diálogo, com o link para o campo;
   - com o envio do e-mail falhando (`failNextInvitation()`), o diálogo continua aberto, com "Não foi possível enviar o convite. Tente de novo." e o email ainda no campo;
   - com o email da conta não verificado, o diálogo mostra a mensagem e o link **Ir para a conta**;
   - um `admin` só tem "Membro" no **Papel**; na linha de um convite como `admin`, o menu dele só tem **Cancelar convite**, e na de um convite como `member`, os dois itens;
   - o reenvio com o envio do e-mail falhando mostra o aviso "Não foi possível enviar o convite. Tente de novo.", e a linha some;
   - o convite cancelado por outra página dá "O convite não existe mais.", e a aba sem ele;
   - com 25 convites, a aba abre com 20 linhas e **Carregar mais**; depois do clique, os 25 emails, cada um uma vez, o botão some, e a URL não tem cursor; com a API fora do ar, "Não foi possível carregar os convites." e o botão ainda lá;
   - um link antigo com `?invitationsCursor=` ou com `?cancelInvitation=` abre a primeira página, sem diálogo;
   - a 390px, nenhuma tabela visível, e um item de lista com o email, o badge, "Vence em", "Convidado por" e o botão do menu;
   - um `owner` que se rebaixa a `member` pelo diálogo **Mudar papel**, com outro `owner` na organização, deixa de ver **Convidar** na aba Membros;
   - o axe na aba, a 1440px e a 390px, com o menu aberto, com cada diálogo aberto, com o erro de campo e o erro do formulário no diálogo de convidar, e no estado vazio.

   Saem "pages the invitations" e "going back keeps the invitation": não há mais cursor nem confirmação na URL. "shows no invitation to a member" continua.
7. **Os e2e de fora da lista da task,** só o que a tela nova quebra, em `test/e2e/organization-roles.e2e-spec.ts`:
   - "a member only sees and leaves" deixa de procurar a seção "Convites pendentes" e confere que o `member` não tem a aba Convites nem o botão **Convidar**;
   - "an admin invites only as a member" e "an invitation refused by a role that changed" passam a convidar pelo diálogo.
8. **Unitários:**
   - `invite/invitation-actions.spec.ts`: cada papel de quem vê com cada papel do convite;
   - `invite/invitation-table.spec.tsx` e `invitation-cards.spec.tsx`, com os dados literais do CA-23: "eva@example.com", "Membro", "ana@example.com" e "22/12/2026"; e a linha sem menu quando não há ação;
   - `invite/organization-invitations-view.spec.tsx`, reescrito: o botão acima da lista, a lista e o estado vazio com o botão;
   - `invite/invite-answer.spec.ts`: sem o estado de sucesso;
   - `invite/actions.spec.ts`: cada linha das tabelas de **As ações** e o **Carregar mais**, como `members/actions.spec.ts`;
   - `organization-notice.spec.tsx`: os dois avisos novos, com e sem o email;
   - `src/lib/navigation.spec.ts`: os dois caminhos novos, com a aba Membros e a aba Convites no `invitationSentPath`.

   O `OrganizationInvitations` lê a API: só o e2e o cobre (`docs/web/reference/testes.md`, O que o Vitest não cobre). Os specs dos três arquivos de dados continuam como estão.
9. **Implementação,** de dentro para fora: os caminhos e os avisos; o `organization-dialog-error.tsx`; o `invitation-actions.ts` e as ações; a tabela, a lista do celular, o menu e os dois diálogos; a view, o `OrganizationInvitations` e as duas páginas; o `alert-dialog.tsx`; por fim, tirar o que sai. Ao fim: os passos 1 a 8 passam, e os e2e das outras tasks continuam passando sem outra mudança.
10. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com as portas 3919 e 4919 (`breakdown.md`, Recursos isolados).

## Convenções

- Um fluxo não importa outro, e o que dois fluxos dividem fica na raiz da feature (`docs/web/reference/arquitetura.md`, Fluxos de uma feature): por isso o `organization-dialog-error.tsx` vai para a raiz, e é a página, em `src/app/`, quem põe o `InviteDialogButton`, de `invite/`, no `toolbarActions` de `members/`.
- O tooltip e a lista de um `Select` também abrem dentro de um landmark, pela prop `container`; o `Dialog` e o `AlertDialog` abrem no `<body>` (`docs/web/reference/componentes.md`, Acessibilidade).
- O `AlertDialog` é composto pela feature: a pergunta no título, com dados da API, a consequência na descrição, e o botão que confirma dentro do `<form>` da ação (`docs/web/reference/componentes.md`, Diálogo de alerta). Quando o diálogo fecha e onde o erro aparece são os do `breakdown.md`, Decisões transversais, O padrão dos diálogos.
- Os argumentos de uma Server Action chamada pelo navegador são lidos como a URL (`docs/web/reference/tarefas.md`, Carregar mais).
- A mudança feita à mão num arquivo de `src/components/ui/` leva um comentário que diz o porquê (`docs/web/reference/componentes.md`, O que o template mudou).
- Os helpers novos de `test/e2e/support.ts` entram só no fim do arquivo (`breakdown.md`, Pontos de conflito, `apps/web/test/e2e/`).
- O commit é `feat(web/organizations): …`; a mudança do `alert-dialog.tsx` e a saída do `ConfirmCard` vão em commits próprios, `fix(web): …` e `refactor(web): …` (`CONTRIBUTING.md`, Escopos).

## Ações ⚠️ previstas

- **Comportamento além das Premissas do `spec.md`** (Limites, "mudar o comportamento das páginas de organização"):
  - no `email_delivery_failed`, o convite deixa de ler a lista de novo, para o erro ficar no diálogo (As ações, `inviteAction`);
  - as recusas do **Reenviar** aparecem no aviso da aba, e não num diálogo, que ele não tem;
  - o título do alerta de erro do diálogo de cancelar, "Não foi possível cancelar o convite", e o nome do botão do menu, "Ações do convite para `<email>`", são textos novos, no padrão de "Não foi possível remover o membro" e de "Ações de `<email>`";
  - o **Papel** do diálogo mostra "Administrador" e "Membro", pelo `roleBadgeLabel`, e não mais em minúsculas;
  - sai o título "Convites pendentes" da aba.
- **Arquivos fora da área da task no `breakdown.md`:**
  - `src/app/(app)/organizations/[organizationId]/members/page.tsx`, pelo botão **Convidar** da aba Membros;
  - `src/features/organizations/members/dialog-error.tsx`, que vai para a raiz da feature, e os dois diálogos de `members/` que o importam;
  - `src/components/confirm/`, que sai;
  - `src/components/ui/alert-dialog.tsx`, pela centralização;
  - o e2e `organization-roles`, no passo 7.
