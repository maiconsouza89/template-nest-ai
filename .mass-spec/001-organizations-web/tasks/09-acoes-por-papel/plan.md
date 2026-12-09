# Plano de 09-acoes-por-papel

## Desenho

A task fecha as duas páginas de organizações. Não cria ação nova: escreve os cenários que atravessam todas as ações, corrige o que as verificações das ondas 2 e 3 deixaram registrado (Q-019 e a decisão seguinte em `questions.md`) e põe o aviso de JavaScript.

Arquivos novos:

- `apps/web/test/e2e/organization-roles.e2e-spec.ts`: CA-11, CA-12, CA-28, CA-29 e CA-30.
- `apps/web/src/features/organizations/organization-cursors.ts`: `cursorsOf(searchParams)`, que devolve `{ membersCursor?, invitationsCursor? }` só com os cursores presentes na URL, ou `undefined` sem nenhum. É o único lugar que lê os dois nomes. Teste em `organization-cursors.spec.ts`.
- `apps/web/src/features/organizations/organization-viewer.ts`: `viewerIdOf()`, que chama `await connection()`, lê `getSessionToken()` e `fetchUser(token)` (já em `cache`, em `src/lib/session/current-user.ts`) e devolve o id de quem vê, ou `null` sem sessão ou com `/users/me` fora do ar. Teste em `organization-viewer.spec.ts`.

Arquivos mudados:

- `remove-member/remove-member-action.tsx`: usa `cursorsOf` no link "Remover" e no "Voltar" (hoje só leva `membersCursor`) e `viewerIdOf`.
- `change-role/change-role-action.tsx`: usa `cursorsOf` para os campos escondidos e o "Voltar", e `viewerIdOf`. Não mostra o `select` de papel na linha em que a confirmação de remoção está aberta (`?remove=<userId da linha>`): ali fica só o `ConfirmCard`.
- `leave/leave-organization.tsx` e `invite/cancel-invitation-action.tsx`: usam `cursorsOf` no lugar da leitura local.
- `rename/actions.ts` e `invite/actions.ts`: quando a API responde `forbidden`, a ação redireciona para `actionRefusedPath(organizationId, 'forbidden')`, de `src/lib/navigation.ts`, em vez de devolver o estado ao formulário. A página renderiza de novo com o papel de agora, e o alerta "Você não tem mais permissão para isso." fica no `OrganizationNotice`, que continua na tela quando o formulário some. Um `refresh()` só não serve: o formulário que mostraria o erro deixa de existir para o membro.
- `apps/web/src/app/organizations/page.tsx` e `apps/web/src/app/organizations/[organizationId]/page.tsx`: um `<noscript>` com `<p>Para ver e gerir as organizações, ligue o JavaScript do navegador.</p>`, fora do `<Suspense>`, como em `apps/web/src/app/(auth)/reset-password/page.tsx`.
- `apps/web/test/fake-api.ts`, bloco `// 09-acoes-por-papel` junto dos controles `/__`, e no cabeçalho de comentários:
  - `PATCH /__organizations/:id/members { email, role }`: muda o papel do membro por fora.
  - `DELETE /__organizations/:id/members { email }`: tira o membro por fora.
  - 400 para corpo inválido ou organização desconhecida, como o `POST` da `04-remover`.
- `apps/web/test/e2e/support.ts`: `setMemberRole(organizationId, email, role)` e `dropMember(organizationId, email)`, ao lado de `addMember`.
- `leave/leave-organization.api.spec.ts` ou o teste da ação: o caso sem teste que a verificação da 07 apontou, a saída que recebe 404 `organization_not_found` e leva à lista com "Você saiu da …".

Fora do plano, de propósito: a API falsa continua sem revogar os convites enviados por quem é rebaixado ou sai (a API real revoga; nenhum cenário depende disso). Vai para o relatório final.

## Passos

1. **Controles da API falsa.** `apps/web/test/fake-api.ts` e `apps/web/test/e2e/support.ts`: os dois controles e os dois helpers. Ao fim, um teste pode rebaixar e tirar um membro sem passar pela tela.
2. **e2e, falhando pelo motivo certo.** `apps/web/test/e2e/organization-roles.e2e-spec.ts`, em série, com `resetAuth` como os outros arquivos:
   - `CA-11`: bia entra como membro da Acme (`addMember`), com um convite pendente criado por `invite`. A página mostra o nome, a lista de membros e "Sair da organização"; não mostra o formulário de nome, o de convite, a seção "Convites pendentes", nenhum `select` de papel nem "Remover". Axe. Deve passar já: prova a combinação.
   - `CA-12`: Acme com ana proprietária, bia administradora e caio membro. bia vê "Remover" só na linha de caio, nenhum `select` "Papel de …", e o `select` de papel do convite só com "membro". Axe. Deve passar já.
   - `CA-28`: bia, administradora, abre a Acme e clica em "Remover" na linha de caio; com a confirmação aberta, `setMemberRole(acme, BIA, 'member')`; ela confirma. A página mostra o alerta "Você não tem mais permissão para isso.", o papel "membro" no cabeçalho e nenhum "Remover"; caio continua em `membersOf`. Axe. O rebaixamento vem depois de abrir a confirmação porque o clique em "Remover" já renderiza a página de novo.
   - `CA-28`, renomeação: bia, administradora, abre a Acme; `setMemberRole` para `member`; ela envia o formulário de nome. A página mostra o mesmo alerta, sem o formulário de nome, e o nome da Acme não mudou. Falha antes do passo 5.
   - `CA-28`, convite: o mesmo com o formulário de convite; nenhum convite criado (`invitationsOf`). Falha antes do passo 5.
   - `CA-29`: ana abre a confirmação "Remover bia@example.com da Acme?"; `dropMember(acme, BIA)`; ana clica em "Remover". O alerta é "bia@example.com não está mais na organização." e a lista não tem bia. Axe.
   - `CA-30`: `test.describe` com `test.use({ javaScriptEnabled: false })`; entra por `/login` com `fillLogin` (não `signIn`: sem JavaScript o que chega por streaming fica escondido, como em `apps/web/test/e2e/session.e2e-spec.ts`); abre `/organizations` e `/organizations/<id da Acme>`; cada uma mostra "Para ver e gerir as organizações, ligue o JavaScript do navegador.". Falha antes do passo 6.
   - Cursores: com 21 membros e `?membersCursor=…&invitationsCursor=…` na URL, o link "Remover" e o "Voltar" da confirmação mantêm os dois. Falha antes do passo 4.
3. **Unitários dos helpers.** `organization-cursors.spec.ts` (nenhum, um, os dois, valor repetido na query) e `organization-viewer.spec.ts` (sem token, `/users/me` fora do ar, id devolvido), falhando.
4. **Helpers e quem os usa.** `organization-cursors.ts`, `organization-viewer.ts`, e a troca nos quatro componentes. Ajuste os testes existentes que cobriam a leitura local dos cursores (`leave-organization.spec.tsx` e os demais) sem enfraquecer o que afirmam. Ao fim, nenhum arquivo de fluxo cita `'membersCursor'` ou `'invitationsCursor'` para montar um link de ação.
5. **`forbidden` nos formulários.** `rename/actions.ts` e `invite/actions.ts`; unitário do que muda, se o fluxo já tem teste da ação ou do estado. Os e2e de CA-28 passam.
6. **Aviso de JavaScript.** As duas `page.tsx`. CA-30 passa.
7. **Confirmação e `select`.** `change-role-action.tsx` e um teste em `organization-members.e2e-spec.ts` ou no arquivo novo: com `?remove=<id de bia>`, a linha de bia mostra a confirmação e não o `select`.
8. **O caso sem teste da 07**, no arquivo de teste do fluxo `leave/`.
9. Checks, `/simplify`, `/code-review`, commit.

## Convenções

- A API só se chama do servidor, por um `*.api.ts` da feature que recebe o cliente e devolve `ApiAnswer`; quem cria o cliente é a Server Action (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, A divisão dentro de uma feature).
- Server Action fechada: `getAuthenticatedApi()` e, no 401, `endRefusedSession(<caminho da página>)` (`apps/web/AGENTS.md`, Regras do app; `docs/web/how-to/proteger-uma-pagina.md`, passo 3).
- Feature com fluxos em subpastas; um fluxo não importa outro; o que dois dividem fica na raiz da feature; uma feature não importa outra; sem barril (`docs/web/reference/arquitetura.md`, Fluxos de uma feature; ADR 0022). A página compõe os fluxos (Q-02-001).
- Visibilidade por papel só por `organization-abilities.ts`; o `detail` da API nunca vai para a tela; mensagens por `problemMessage` com `ORGANIZATION_PROBLEMS` (`breakdown.md`, Decisões transversais).
- Depois de um erro de estado (`forbidden`, `member_not_found`, `invitation_not_found`), a página recarrega a organização e as listas da API antes de mostrar o alerta (`breakdown.md`, Decisões transversais).
- Confirmação: `ConfirmCard` com o texto montado dos dados da API, nunca da query, e "Voltar" como link, mantendo os cursores da página (contrato de `04-remover`).
- Caminho com aviso fica em `src/lib/navigation.ts`, no grupo da página de destino (`docs/web/reference/arquitetura.md`, Caminhos com aviso ou com token).
- Um componente que lê a API chama `await connection()` antes e fica dentro de `<Suspense>` (`apps/web/AGENTS.md`, Regras do app).
- Arquivos de dados testados no Vitest contra a API falsa; views e helpers síncronos com o Testing Library ou em teste puro (`docs/web/reference/testes.md`, Unidade).
- e2e em série, seletores visíveis, axe na página com e sem erro; sem JavaScript com `test.use({ javaScriptEnabled: false })` (`docs/web/reference/testes.md`, e2e e Acessibilidade). A API falsa só importa tipos do schema; cada task acrescenta as rotas num bloco `// <task>` e no cabeçalho de comentários (`docs/web/reference/testes.md`, API falsa; `breakdown.md`, Pontos de conflito).
- O e2e roda sob o lock, com as portas 3901 e 4901 livres: `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e`; antes dele, `pnpm turbo run build --filter web --force` (`breakdown.md`, Recursos isolados; Q-018).
- Interface em pt-BR, código e comentários em inglês (`apps/web/AGENTS.md`).
- Antes de escrever código Next, a documentação empacotada em `apps/web/node_modules/next/dist/docs/` (`apps/web/AGENTS.md`, Fontes de consulta).
- Nenhum teste existente é removido, pulado ou enfraquecido; documentação e changelog ficam para a fase `integrate` (`breakdown.md`, Plano de integração).

## Ações ⚠️ previstas

Nenhuma.
