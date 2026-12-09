# Rodada 01 de 04-remover

## Veredito

- CA-16: atendido
- CA-17: atendido
- CA-18: atendido

## Achados

Nenhum que reprove. Commit avaliado: `f031bcda077bac62064d696f5036799c4c233229` (HEAD da worktree).

Para cada cenário:

- **CA-16**: `test/e2e/organization-members.e2e-spec.ts`, `CA-16: asks before removing`, exercita o cenário: ana clica no link "Remover" da linha de bia, vê "Remover bia@example.com da Acme?", o botão "Remover" e o link "Voltar" na linha, e bia continua membro na API falsa. Também confere que a linha de ana não tem o link, e roda o axe com a confirmação aberta. Passou (`evidence/CA-16-01.md`). Por fora do teste, num navegador dirigido por script contra a API falsa e o servidor standalone em portas próprias, o comportamento é o mesmo. Um `&email=evil@...` forjado na query não muda a pergunta, que vem dos dados da API (`evidence/CA-16-02.md`). O link aparece só onde a `OrganizationsPolicy` deixa: owner em qualquer outro membro; admin só em `member`; member em nenhum; nunca na própria linha (`evidence/CA-16-03.md`).
- **CA-17**: o e2e `CA-17: removes a member` confirma e verifica três coisas: o `status` "bia@example.com foi removido da organização", a linha de bia some e a API falsa não a tem mais. Roda também o axe com o alerta. Passou (`evidence/CA-17-01.md`). Por fora, a URL final é `/organizations/<id>?notice=member-removed&email=bia%40example.com`, igual ao exemplo de `memberRemovedPath` no contrato (`evidence/CA-17-02.md`). O Vitest de `removeMember` cobre contra a API falsa 204, 404 `member_not_found`, 403 `forbidden`, 409 `last_owner`, 403 `email_unverified`, 401 e a API sem resposta (`evidence/CA-17-03.md`).
- **CA-18**: o e2e `CA-18: going back changes nothing` verifica cinco coisas: a URL exata `/organizations/<id>`, a pergunta sumida, nenhum `status`, bia na lista e bia membro na API falsa. Passou (`evidence/CA-18-01.md`). Por fora, também não há nenhum `role=alert` nem `role=status` no `main` (`evidence/CA-18-02.md`).

Para a unidade:

- **Contrato**:
  - A prop `memberActions` está em `OrganizationMembers` e `OrganizationMembersView`, e a página a monta como no exemplo.
  - `ConfirmCard` fica em `src/components/confirm/confirm-card.tsx`, com as props do contrato e sem domínio.
  - `?remove=<userId>` mantém `membersCursor`, e "Voltar" é um link.
  - `memberRemovedPath` e `actionRefusedPath` estão em `src/lib/navigation.ts`, num grupo novo `/organizations/[organizationId]`.
  - A API falsa responde `DELETE .../members/:userId` com 204, 403 `forbidden` e `email_unverified`, 404 `organization_not_found` e `member_not_found`, e 409 `last_owner`.
  - `ORGANIZATION_PROBLEMS` tem o formato do contrato de `03-renomear`, mais `member_not_found`, como o plano pede até o merge da 03.
  - A API não muda: `pnpm generate` não deixa diferença no git.
- **Limites**:
  - Nenhum teste que já existia foi removido, pulado ou enfraquecido. O diff só acrescenta testes, e `problems.spec.ts` ganha casos.
  - Nenhuma ação ⚠️: nenhuma rota, schema ou resposta da API mudou, nenhuma dependência ou componente shadcn entrou, e nenhuma página ou fluxo existente mudou além da página de detalhe, que esta task compõe.
  - A API é chamada só do servidor, o `detail` não vai para a tela e a permissão é decidida também pela API falsa, como a `OrganizationsPolicy`.
- **Convenções**: o `*.api.ts` recebe o cliente e devolve `ApiAnswer`. A Server Action usa `getAuthenticatedApi()` e `endRefusedSession()` no 401, como `email-verification/actions.ts`. O fluxo `remove-member/` tem `actions.ts` próprio e não importa outro fluxo. O e2e roda em série, com seletores visíveis e axe. `lint:arch` passou.
- **Checks**, rodados por mim sem cache do Turborepo (`--force`), todos com saída 0:
  - `pnpm lint`
  - `pnpm build`
  - `pnpm test`: web 215 testes, api 97.
  - `pnpm test:int`: api 59.
  - `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e`: api 164, web 135.

## Observações de convenção

- O contrato diz que o `ConfirmCard` aparece "no lugar do item". A implementação o põe na área de ações da `MemberRow`, ao lado do email e do papel, que continuam visíveis; com `w-full`, ele quebra para a linha de baixo. O cenário é atendido e o texto vem da API. Fica a nota para quem reusar o card (`06`, `07`, `08`).
- O link "Remover" e o "Voltar" mantêm só `membersCursor`. Quando `05-convidar` trouxer `?invitationsCursor=`, esse cursor se perde ao abrir ou fechar a confirmação. O contrato pede "mantendo os cursores da página", mas hoje só existe um. Vale revisar no merge da 05.
- O e2e de CA-18 confere a ausência de `status`, mas não a de um alerta de erro (`role=alert`) no `main`. A verificação por fora cobriu isso (`evidence/CA-18-02.md`).
- `RemoveMemberAction` chama `fetchUser` (com `cache` do React) para reconhecer a linha de quem vê. Se `/users/me` falha, só o link some. É uma escolha razoável, registrada no `last_return`.
- O implementador mudou duas coisas compartilhadas fora do escopo estrito. Nenhuma reprova, e as duas têm teste:
  - `problemMessage`, em `src/lib/api/problems.ts`, passa a ler só as chaves próprias do mapa (`Object.hasOwn`).
  - A API falsa passa a recusar o cross-site em todo método que não seja GET ou HEAD.
- Q-04-001 continua aberta para o gate final: o email do aviso vem da query sem validação. As Decisões transversais aceitam isso, e o React escapa o texto.
- A documentação em `docs/` ficou para a fase `integrate`, como diz o `breakdown.md`.
- O script da verificação por fora está em `reviews/exercise-round-01.mjs`.
