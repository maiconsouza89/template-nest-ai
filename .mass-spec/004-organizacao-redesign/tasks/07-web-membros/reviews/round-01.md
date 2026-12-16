# Rodada 01 de 07-web-membros

## Veredito

- CA-15: atendido
- CA-16: atendido
- CA-17: atendido
- CA-18: atendido
- CA-21: atendido
- CA-22: atendido
- CA-34: atendido

## Achados

Nenhum. Para cada cenário:

- **CA-15** (`organization-members.e2e-spec.ts`, "CA-15: the table of the members"): a 1440px, confere os cabeçalhos "Membro", "Papel", "Desde" (e "Ações", só para leitor de tela), a linha de Ana com "ana@example.com(você)", "Proprietário" e "01/12/2026", e que o menu de Ana tem só **Mudar papel**. Roda o axe com a tabela e com o menu aberto.
- **CA-16** ("changes the role through the dialog"): menu, **Mudar papel**, "Administrador", **Salvar**. Confere o aviso "Papel de bia@example.com alterado", que o diálogo fechou, a linha com "Administrador" e a API falsa com `admin`. Também confere que nenhuma URL do `framenavigated` teve o parâmetro `changeRole`.
- **CA-17** ("removes through the dialog"): o `alertdialog` "Remover bia@example.com da Acme?". Confere o aviso "bia@example.com foi removido da organização", a linha que sumiu e a API falsa sem Bia. Também confere que nenhuma URL teve o parâmetro `remove`; o teste olha o parâmetro, não o texto, porque o aviso `member-removed` tem "remove" no nome.
- **CA-18** (`organization-roles.e2e-spec.ts`, "CA-18: what an admin may in the table"): Bia faz o papel do Caio como `admin`, como o plano prevê, porque só Ana e Bia têm conta na API falsa. O menu de Duda tem só **Remover da organização**, as linhas de Ana e da própria Bia não têm o botão, e há um menu só.
- **CA-21** ("searches the members of the tab"): mostra 3 linhas; "bia" + Enter dá a URL `?q=bia` e uma linha só, com bianca@example.com; "zz" mostra "Nenhum membro encontrado", sem tabela, e passa no axe; **Limpar busca** volta às 3 linhas e tira o `q`.
- **CA-22** ("Carregar mais" …): a organização tem 25 membros (Ana + 24). Abre com 20 linhas; depois do clique há 25 emails distintos, iguais aos da API falsa; o botão some e a URL continua sem cursor.
- **CA-34** ("the members on a phone"): a 390px, a tabela fica oculta. O item de Bia tem "Membro", "01/12/2026" e o botão "Ações de bia@example.com". Roda o axe com o menu fechado e aberto.

Rodei os sete cenários um a um pelo `mass_spec.py evidence`, com as portas 3917 e 4917, e todos saíram com 0. Fora dos testes, subi o servidor standalone contra a API falsa e capturei as telas de cada cenário, anexadas em `evidence/`. Elas batem com os frames do Figma: `385:8531` (tabela do owner), `385:10945` (busca sem resultado) e `387:12365` (390px); o tema das capturas é o claro, e o dos frames, o escuro.

Unidade:

- **Contrato.** O `Person` está em `src/components/identity/person.tsx`, recebe `{ id, email } | null` e o `empty`. As tarefas (`task-table`, `task-cards`, `task-summary`) importam o `Person` dali. O `MembersToolbar({ search, actions })` põe a busca à esquerda e as ações à direita, e o `OrganizationMembers` recebe `toolbarActions`. Os avisos `member-removed` e `role-changed` vão para `/organizations/<id>/members` pelo `organizationTabPath`, com os textos de hoje (o e2e confere os dois).
- **Limites.** `?remove=` e `?changeRole=` sumiram do código. Os testes que saíram são os que o plano lista: "the row of a removal asked…" e "the removal keeps the cursors…"; "lists the members" e "pages the members", de `organization-detail`; o `step-down.spec.ts` e os specs de `detail/`, que viraram specs em `members/`. A cobertura antiga continua nos diálogos: Cancelar, o último owner, email não verificado, o rebaixamento com outro owner, recusa por papel, alvo que saiu. Nenhum `.skip`, `.only` ou `fixme`. As ações ⚠️ do diff (Salvar desabilitado, os títulos novos dos alertas, as pastas `change-role/` e `remove-member/` removidas, o `FieldSelect` em `components/form` e o `append-page.ts`) estão em **Ações ⚠️ previstas**. As abas Convites e Zona de perigo não mudaram.
- **Convenções.** O `DropdownMenuContent` e o `SelectContent` recebem `container`. O `AlertDialog` tem a pergunta no título e o botão que confirma dentro do `<form>`. Os argumentos de `loadMoreMembersAction` são lidos como a URL. Sem `viewerId`, as linhas ficam sem ações. Os arquivos `*.api.ts` têm `server-only`, e o de remover espera 30 s. A rota continua com `instant = false`, sem `<Suspense>`, com `connection()`. A mudança do `FieldSelect` veio num commit próprio (`a4be63f`, `refactor(web): …`), e a feature num `feat(web/organizations): …`. O dependency-cruiser passou no `pnpm lint`.
- **Checks**, rodados da raiz da worktree no `HEAD` `e6aeaa1`, todos com saída 0:
  - `pnpm lint`;
  - `pnpm build`;
  - `pnpm test`: web 747 e API 135;
  - `pnpm test:int`: 88;
  - `pnpm test:e2e`, com `E2E_WEB_PORT=3917` e `E2E_FAKE_API_PORT=4917`: web 316 e API 222.

## Observações de convenção

- Três arquivos do fluxo não aparecem na tabela do plano: `member-person.tsx` (o `Person` com "(você)"), `dialog-error.tsx` (o `Alert` do erro dos dois diálogos) e `member-action-state.ts` (o tipo e o estado inicial). Todos ficam dentro de `members/` e não mudam o desenho.
- O teste "an admin invites only as a member" deixou de conferir que o admin não tem **Mudar papel**; o CA-18 confere isso agora, no menu.
- O antigo CA-14 conferia que o botão **Convidar** sumia depois de se rebaixar. O teste novo não confere, porque o botão só volta à aba Membros na `09-web-convites`.
