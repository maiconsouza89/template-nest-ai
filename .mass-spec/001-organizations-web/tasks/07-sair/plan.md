# Plano de 07-sair

## Desenho

- `apps/web/src/features/organizations/leave/leave-organization.api.ts` (novo): `leaveOrganization(api, organizationId)`, `DELETE /api/v1/organizations/{organizationId}/membership`, 5 s, `ApiAnswer`. O modelo é `remove-member/remove-member.api.ts`.
- `apps/web/src/features/organizations/leave/leave-organization.tsx` (novo, Server Component assíncrono): recebe `organization` e `searchParams`. Uma seção com o título "Sair da organização" (`<section aria-labelledby>`, como `invite/organization-invitations-view.tsx`), para qualquer papel. Sem `?leave=1`, o link "Sair da organização" para a página com `leave=1` e os cursores `membersCursor` e `invitationsCursor` da URL, quando houver (`scroll={false}`, como o link "Remover"). Com `?leave=1`, o `ConfirmCard` "Sair da <organização>?", botão "Sair", com os escondidos `organizationId` e `name`, e "Voltar" para a página com os dois cursores.
- `apps/web/src/features/organizations/leave/actions.ts` (novo): `leaveOrganizationAction(formData)`: lê `organizationId` e `name`; `getAuthenticatedApi()`; 401 → `endRefusedSession`; 204 → `redirect(leftOrganizationPath(name))`; recusa → `redirect(actionRefusedPath(organizationId, problemCode(answer.problem)))`, que a página de detalhe já mostra (`last_owner` está em `ORGANIZATION_PROBLEMS`). Sair não exige email verificado.
- `apps/web/src/lib/navigation.ts`: grupo novo `/organizations`, com `LEFT_ORGANIZATION_NOTICE = 'left-organization'` e `leftOrganizationPath(name)`, do contrato desta task.
- `apps/web/src/features/organizations/list/organization-list.tsx`: com `?notice=left-organization&name=<nome>`, um `Alert role="status"` "Você saiu da <nome>" acima da lista, também quando a lista está vazia. A lógica fica num helper puro (`leftNoticeOf(query)`: o texto, ou `null` sem nome), testado no Vitest. O nome vem da query e aparece só como texto (`breakdown.md`, Avisos depois de redirecionar).
- `apps/web/src/app/organizations/[organizationId]/page.tsx`: `<LeaveOrganization organization={organization} searchParams={searchParams} />` no lugar do comentário `07-sair`.
- `apps/web/test/fake-api.ts`, bloco `// 07-sair`: `DELETE /api/v1/organizations/:organizationId/membership` (contrato desta task): 401; 400 para um id que não é UUID e 404 `organization_not_found` para quem não é membro, como as outras rotas do arquivo; 409 `last_owner` para o único `owner`; 204, tirando o vínculo.

Arquivos que as outras tasks da onda também mudam (`06-papeis`, `07-sair` e `08-cancelar-convite` rodam em paralelo): acrescente só as suas linhas, no fim do bloco ou do objeto, sem reordenar nem reformatar o que já existe. No merge ficam as linhas de todas. São eles: `navigation.ts` (grupo diferente do das outras duas), `page.tsx` e `fake-api.ts`.

## Passos

1. `apps/web/test/e2e/organization-leave.e2e-spec.ts` (novo), em série, com bia como membro da Acme (`addMember`):
   - `CA-19: leaves the organization`: bia entra, clica em "Sair da organização", vê "Sair da Acme?" e confirma; a URL é `/organizations` com o alerta "Você saiu da Acme", e a Acme não está na lista. Falha: o link não existe.
   - `CA-20: the last owner cannot leave`: ana clica em "Sair da organização" e confirma; aparece "A organização precisa de outro proprietário. Promova outro membro antes.", a URL continua em `/organizations/<id da Acme>` e o cabeçalho mostra "proprietário".
   - "Voltar" na confirmação não muda nada; o axe com a confirmação aberta, com o alerta de sucesso na lista e com o de recusa no detalhe.
2. `leave-organization.api.spec.ts`: 204, 404 `organization_not_found`, 409 `last_owner`, 401, sem resposta.
3. O teste do helper do aviso da lista: com nome, sem nome, com outro `notice`.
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
