# Plano de 08-web-zona-de-perigo

## Desenho

A aba Zona de perigo passa a ter três cartões, cada um de um fluxo: `leave/`, que já existe, `transfer/` e `delete/`, novos. Cada cartão traz o próprio diálogo e a própria Server Action, e a página só os põe em ordem. Os caminhos são relativos a `apps/web/`.

Antes de escrever, leia:

- em `docs/web/reference/`: `organizacoes.md` (Sair da organização, Mensagens dos erros da API e Quando o estado mudou), `organizacao-ativa.md` (Quando a organização ativa muda), `componentes.md` (Diálogo de alerta e Acessibilidade), `tarefas.md` (Responsável, o seletor que a transferência imita) e `testes.md`;
- na documentação empacotada do Next (`node_modules/next/dist/docs/app/api-reference/functions/`): `redirect.md` e `refresh.md`;
- os frames, pelo MCP do Figma (`get_design_context` ou `get_screenshot`, fileKey `8SjHWJkycDnfMhSkUfLpI2`): `385:8595`, `386:7477`, `386:7515`, `386:10087`, `386:10116`, `386:10154`, `386:10192`, `386:10230`, `385:5321`, `387:12795`, `387:14086` e `387:14130`. Os títulos, as explicações dos cartões e os textos dos diálogos são os deles.

### Peça fora da feature

`src/components/form/field-select.tsx`: a peça comum da onda 3 (`breakdown.md`, Pontos de conflito), só a mudança de lugar, igual à de lá, num commit próprio. Esta task não muda mais nada no arquivo.

### Rota

`src/app/(app)/organizations/[organizationId]/danger/page.tsx` compõe, dentro do `OrganizationTab`, nesta ordem: `<LeaveOrganization>`, `<TransferOwnership>` e `<DeleteOrganization>`, cada um com a `organization`. O `instant = false` continua, e nada entra em `<Suspense>`.

### Raiz da feature, `src/features/organizations/`

| Arquivo | O que muda |
|---|---|
| `danger-card.tsx` | Novo. `DangerCard({ id?, title, description, children })`: o cartão dos frames, com o título num `<h2>`, a explicação e o que vai embaixo. Exporta `TRANSFER_CARD_ID`, o `id` do cartão de transferir, que o diálogo de sair usa no link. |
| `organization-problems.ts` | Uma linha em `ORGANIZATION_PROBLEMS`: `already_owner`, "Este membro já é proprietário da organização." |
| `organization-notice.tsx` | O aviso `ownership-transferred`: "A propriedade foi transferida para `<email>`". |

Em `src/lib/navigation.ts`, no grupo da área, em linhas próprias: `OWNERSHIP_TRANSFERRED_NOTICE` e `ownershipTransferredPath(organizationId, email)`, do contrato.

### Sair, em `leave/`

| Arquivo | O que tem |
|---|---|
| `leave-organization.tsx` | Client Component. O cartão, com o botão **Sair da organização**, que abre o diálogo. O `ConfirmCard`, o `?leave=1` e o `cursorsOf` saem. |
| `only-owner.ts` | `isOnlyOwner(organization)`: `role` é `owner` e `ownerCount` é 1. |
| `actions.ts` | `leaveOrganizationAction` passa a ter a forma `(estado, formData) => estado`. |

- **Quem não é o único `owner`** vê o `AlertDialog` do frame `386:10087`: "Sair da `<organização>`?", **Cancelar** e **Sair**.
- **O único `owner`** vê o `Dialog` do frame `386:10116`: a explicação do CA-26, o link **Transferir a propriedade** e **Fechar**, sem o formulário. O link é `#<TRANSFER_CARD_ID>`: fecha o diálogo e leva ao cartão.
- Com 204 ou 404 `organization_not_found`, a ação faz o de hoje: `syncActiveOrganization()` e `/organizations` com o aviso.
- Outra recusa, como o `last_owner` de quem virou o único `owner` depois de abrir a página, fica dentro do diálogo.

### Transferir, em `transfer/`

| Arquivo | O que tem |
|---|---|
| `list-transfer-candidates.api.ts` | Uma página de 100 membros, só os que não são `owner`, como `{ id, email }`, na ordem dos emails; ou a recusa da API. O modelo é `features/tasks/form/list-assignable-members.api.ts`. |
| `transfer-ownership.api.ts` | `POST /organizations/{organizationId}/transfer`, com `{ userId }`. Espera 30 s, como o `invite/invite.api.ts`: a API só responde depois de tentar enviar o e-mail ao novo `owner` (`.mass-spec/context.md`, Descoberta, `plan`, onda 3). |
| `transfer-ownership.tsx` | Server Component assíncrono. Nada para quem não tem `canManageOwnership`. Chama `connection()`, lê os candidatos e entrega o cartão. Com 401, vai para o login pela `endSessionPath`, de volta para a aba. |
| `transfer-ownership-card.tsx` | A view síncrona, com o `id` `TRANSFER_CARD_ID`. Com candidatos, o botão que abre o diálogo. Sem nenhum, "Convide alguém ou promova um membro antes de transferir.", sem botão. Se a leitura falhou, "Não foi possível carregar os membros.", sem botão. |
| `transfer-ownership-dialog.tsx` | Client Component. O `Dialog` do frame `386:10154`: o `FieldSelect` **Novo proprietário**, com os emails, **Cancelar** e **Transferir**. O campo abre com o primeiro candidato, como no frame. |
| `actions.ts` | `transferOwnershipAction`. |

| Resposta da API | O que a ação faz |
|---|---|
| 200 | `redirectToArea(ownershipTransferredPath(id, email))`: a aba lida de novo, como `admin`, sem os cartões de transferir e de excluir. |
| `forbidden` | `redirectIfForbidden()`: a aba Geral, com o aviso. |
| `member_not_found` ou `already_owner` | `redirectToArea(actionRefusedPath(id, 'danger', <código>, email))`: a aba lida de novo, com os candidatos de agora e o aviso. |
| Outra recusa, ou sem resposta | `refusedState()`: o diálogo continua aberto, com a mensagem do código. |

O email do aviso vem do formulário, num campo escondido que acompanha a escolha, e aparece só como texto, como nos outros avisos.

### Excluir, em `delete/`

| Arquivo | O que tem |
|---|---|
| `delete-organization.api.ts` | `DELETE /organizations/{organizationId}`: um 204. |
| `delete-organization.tsx` | Client Component. Nada para quem não tem `canManageOwnership`. O cartão, com o botão destrutivo, e o `Dialog` dos frames `386:10192` e `386:10230`: a explicação, o campo "Digite `<nome>` para confirmar", **Cancelar** e **Excluir**. |
| `actions.ts` | `deleteOrganizationAction`. |

- **Excluir** fica desabilitado até o texto do campo ser igual ao nome, letra por letra, sem tirar espaços nem igualar maiúsculas.
- A confirmação é do navegador: a ação recebe o `organizationId` e o nome, que serve só para o aviso, e a API não recebe o nome (`spec.md`, Excluir a organização (API)).
- Com 204 ou 404 `organization_not_found`, a ação chama `syncActiveOrganization()` e vai para `organizationDeletedPath(nome)`. No 404, outra pessoa a excluiu antes, ou a conta já saiu.
- `forbidden` vai pelo `redirectIfForbidden()`. Outra recusa fica dentro do diálogo.

### Os diálogos

- O erro aparece dentro do diálogo, num `Alert` destrutivo, pelo `OrganizationActionError`, com o título "Não foi possível sair da organização", "Não foi possível transferir a propriedade" ou "Não foi possível excluir a organização".
- Enquanto a ação é enviada, o botão que confirma fica desabilitado, com o `Spinner`.
- Cada abertura monta o conteúdo do diálogo de novo, para o erro de uma tentativa e o nome digitado não aparecerem na seguinte.
- Depois da transferência, o cartão some com o papel novo, e o diálogo vai junto. Depois de sair ou de excluir, a página é outra.
- A lista do `Select` abre dentro do próprio campo, que fica dentro do diálogo.

Sem JavaScript, os cartões aparecem e os botões não fazem nada; o aviso do `OrganizationTab` diz por quê.

## Passos

Os testes novos levam no nome o ID do cenário desta spec. Em `organization-leave`, os testes antigos que continuam perdem o ID da spec que os criou: `CA-19` e `CA-20` são outros cenários aqui.

Só `ana@example.com` e `bia@example.com` têm conta na API falsa. Num cenário em que outra pessoa entra, a Bia faz o papel dela; os outros membros entram só pelo email.

1. **CA-25, em `test/e2e/organization-leave.e2e-spec.ts`.** A "Acme" com Ana `owner` e Bia `member`, no papel da Duda. Bia clica em **Sair da organização** e confirma no `alertdialog` "Sair da Acme?".
   - O navegador vai para `/organizations`, com "Você saiu da Acme".
   - A API falsa não tem mais Bia na "Acme".
   - Nenhuma URL por onde a página passou teve o parâmetro `leave`.

   Ao fim: o teste falha, porque o botão é um link para `?leave=1`.
2. **CA-26, no mesmo arquivo.** Ana, a única `owner`, com Bia `member`, clica em **Sair da organização**.
   - O diálogo mostra "Você é o único proprietário. Transfira a propriedade ou exclua a organização antes de sair." e o link **Transferir a propriedade**.
   - O diálogo não tem o botão **Sair**.
   - O link fecha o diálogo e deixa o cartão "Transferir a propriedade" na tela.

   Ao fim: falha, porque a página mostra a confirmação com o botão **Sair**.
3. **CA-27, em `test/e2e/organization-transfer.e2e-spec.ts`,** novo. A "Acme" com Ana `owner` e `caio@example.com` como `admin`. Ana clica em **Transferir a propriedade**, escolhe "caio@example.com" e clica em **Transferir**.
   - A página mostra "A propriedade foi transferida para caio@example.com".
   - O cabeçalho mostra "Administrador", e a aba não tem os cartões "Transferir a propriedade" nem "Excluir a organização".
   - Na API falsa, Caio é `owner` e Ana é `admin`.

   Para a escolha valer alguma coisa, a organização tem outro candidato antes do Caio na ordem dos emails, como `bia@example.com`: sem a escolha, o campo ficaria nele.

   Ao fim: falha, porque a aba não tem o cartão.
4. **CA-28, no mesmo arquivo.** A "Acme" só com Ana e Bia, as duas `owner`. Ana abre a aba.
   - O cartão "Transferir a propriedade" mostra "Convide alguém ou promova um membro antes de transferir."
   - O cartão não tem botão.

   Ao fim: falha pelo mesmo motivo.
5. **CA-29, em `test/e2e/organization-delete.e2e-spec.ts`,** novo. Ana é `owner` da "Acme", a organização ativa, e membro da "Beta". Ela clica em **Excluir a organização**.
   - Com "Acm" no campo, **Excluir** está desabilitado.
   - Com "Acme", ela clica em **Excluir**: o navegador vai para `/organizations`, com "Acme foi excluída".
   - O seletor de organização mostra "Beta", e a lista não tem a "Acme".

   Ao fim: falha, porque a aba não tem o cartão.
6. **O resto da aba, nos três arquivos:**
   - **Cancelar** e **Fechar**, em cada diálogo, não mudam nada;
   - um `member` e um `admin` veem só o cartão de sair (frame `386:7477`);
   - a Ana com outra `owner` na organização vê o diálogo de sair com o botão **Sair**;
   - quem virou a única `owner` depois de abrir a página vê a mensagem do `last_owner` dentro do diálogo de sair, que continua aberto;
   - "acme", em minúsculas, não habilita **Excluir**;
   - a transferência para quem saiu por outra página volta à aba com "`<email>` não está mais na organização.", e para quem virou `owner`, com a mensagem do `already_owner`;
   - transferir e excluir recusados porque o papel de quem vê mudou vão para a aba Geral, com "Você não tem mais permissão para isso.";
   - com o email não verificado, os diálogos de transferir e de excluir mostram a mensagem e o link **Ir para a conta**;
   - com a API fora do ar, cada diálogo mostra o erro e continua aberto;
   - excluir a única organização da conta deixa o seletor sem organização;
   - o axe na aba, a 1440px e a 390px, como `owner` e como `member`, com cada diálogo aberto, com a lista do `Select` aberta e com o erro no diálogo.

   Sai "going back changes nothing", da confirmação na URL.
7. **O e2e de fora da lista da task** (`breakdown.md`, Pontos de conflito, `apps/web/test/e2e/`): em `active-organization-changes`, a saída passa a ser pelo botão do cartão e pelo `alertdialog`.
8. **Unitários:**
   - `organization-notice.spec.tsx`: `ownership-transferred`, com e sem o email;
   - `organization-problems.spec.ts`: `already_owner`;
   - `leave/only-owner.spec.ts`;
   - `leave/leave-organization.spec.tsx`: o cartão e os dois diálogos;
   - `leave/actions.spec.ts`: a forma nova, o 204, o 404 e a recusa que fica no diálogo;
   - `transfer/list-transfer-candidates.api.spec.ts`: sem os `owner`, na ordem dos emails, e a recusa;
   - `transfer/transfer-ownership.api.spec.ts` e `delete/delete-organization.api.spec.ts`: cada resposta que a ação distingue;
   - `transfer/transfer-ownership-card.spec.tsx`: com candidatos, sem nenhum e com a leitura falha;
   - `transfer/actions.spec.ts` e `delete/actions.spec.ts`: cada linha das tabelas do Desenho, com a organização ativa sincronizada na exclusão;
   - `delete/delete-organization.spec.tsx`: **Excluir** desabilitado até o nome ser igual.

   O `TransferOwnership` lê a API: só o e2e o cobre (`docs/web/reference/testes.md`, O que o Vitest não cobre).
9. **Implementação,** de dentro para fora: o `FieldSelect`; o `danger-card.tsx`, o aviso e a mensagem novos e o caminho em `navigation.ts`; os arquivos de dados; as ações; os cartões e os diálogos; a página. Ao fim: os passos 1 a 8 passam.
10. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com as portas 3918 e 4918 (`breakdown.md`, Recursos isolados).

## Convenções

- Um fluxo não importa outro, e um arquivo da raiz da feature não importa de um fluxo (`docs/web/reference/arquitetura.md`, Fluxos de uma feature): o `danger-card.tsx` e o `TRANSFER_CARD_ID` ficam na raiz porque os três fluxos os usam.
- A lista de um `Select` abre dentro de um landmark, pela prop `container`; o `Dialog` e o `AlertDialog` abrem no `<body>` (`docs/web/reference/componentes.md`, Acessibilidade).
- O `AlertDialog` é composto pela feature: a pergunta no título, com dados da API, a consequência na descrição, e o botão que confirma dentro do `<form>` da ação (`docs/web/reference/componentes.md`, Diálogo de alerta). Quando o diálogo fecha e onde o erro aparece são os do `breakdown.md`, Decisões transversais, O padrão dos diálogos.
- Depois de uma mudança nas organizações da conta, a ação chama `syncActiveOrganization()` antes de redirecionar, e só uma Server Action grava o cookie (`docs/web/reference/organizacao-ativa.md`, Quando a organização ativa muda).
- Uma Server Action com decisões tem o `actions.spec.ts` ao lado, com a API falsa no lugar de um mock (`docs/web/reference/testes.md`, Server Actions).
- O commit é `feat(web/organizations): …`; a mudança de lugar do `FieldSelect` vai num commit próprio, `refactor(web): …` (`CONTRIBUTING.md`, Escopos).

## Ações ⚠️ previstas

- **Textos novos, sem frame nem fonte no repositório:**
  - a mensagem do `already_owner`, "Este membro já é proprietário da organização.";
  - os títulos dos três alertas de erro dos diálogos, no padrão de "Não foi possível salvar o nome";
  - "Não foi possível carregar os membros.", que já existe, no cartão de transferir quando a leitura dos candidatos falha.
- **O campo Novo proprietário abre com o primeiro candidato,** na ordem dos emails, como no frame `386:10154`, e não vazio.
- **Arquivos fora da área da task no `breakdown.md`:**
  - `src/components/form/field-select.tsx` e os dois imports de `features/tasks/form/`, pela peça comum da onda 3;
  - o e2e `active-organization-changes`, no passo 7.
