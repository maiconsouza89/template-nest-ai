# Plano de 02-acompanhar-mudancas

## Desenho

- `apps/web/src/lib/session/active-organization.ts`: acrescenta `resetActiveOrganization()`, do contrato de `01-organizacao-ativa` (seção `resetActiveOrganization()`): como `syncActiveOrganization()`, mas sem `preferredId` e sem ler o cookie (`organizationToKeep(organizations, undefined, undefined)`). O resto do arquivo fica como está. Se a decisão pura precisar mudar, muda em `active-organization-choice.ts`, com o caso novo no `active-organization-choice.spec.ts`.
- `apps/web/src/features/auth/login/actions.ts`: depois do `signIn()` aceito e antes do `redirect`, `await resetActiveOrganization()`. O resultado não muda o destino do login.
- `apps/web/src/features/organizations/create/actions.ts`: depois da criação aceita e antes do `redirect`, `await syncActiveOrganization(answer.data.id)`.
- `apps/web/src/features/invitations/actions.ts`, `acceptInvitation`: depois do aceite e antes do `redirect`, `await syncActiveOrganization(answer.data.id)`. `signOutAndContinue` fica como está.
- `apps/web/src/features/organizations/leave/actions.ts`: quando a saída foi aceita ou a API respondeu `organization_not_found` (os dois casos que levam à lista), `await syncActiveOrganization()` antes do `redirect`.
- Nenhuma dessas chamadas muda o que a ação devolve ou para onde ela vai: quando a API não responde ao `GET /api/v1/organizations`, o cookie fica como estava e a ação segue.
- O CA-11 não tem ação desta conta: quem o atende é a leitura (`readActiveOrganization()`), que já responde `choose`. Esta task só o prova no e2e.
- Os outros fins de sessão (`signOut()` do convite, do cadastro e da redefinição de senha, `endRefusedSession()`) não apagam o cookie da organização e ficam como estão: o login seguinte refaz a escolha, e a leitura ignora um cookie de organização que não é da conta.

## Passos

1. `apps/web/test/e2e/active-organization-changes.e2e-spec.ts`, cada teste com o ID no nome. Onde o cenário depende do modal, o login é feito com `fillLogin` e o envio, sem o `signIn()` do `support.ts`, que escolhe a primeira organização sozinho.
   - `CA-04`: ana em Acme e Globex (`createOrganization`, `addMember`); login, escolhe "Globex" no modal, o cabeçalho mostra "Globex"; logout; login de novo: o `dialog` "Escolha a organização" abre.
   - Sem ID, o caso que o CA-04 não cobre e que falha antes da implementação: depois de escolher "Globex", a sessão acaba por fora (`endSessions()`); a conta abre uma página, cai no login e entra de novo: o `dialog` abre, e não a "Globex" direto.
   - `CA-08`: ana com a Acme ativa cria "Initech" em `/organizations/new`: o cabeçalho mostra "Organização ativa: Initech" e nenhum `dialog` aparece. Falha antes: o modal abre.
   - `CA-09`: ana com a Acme ativa e um convite para a Globex (`createOrganization`, `invite`); abre o link e aceita: o cabeçalho mostra "Globex", sem `dialog`. Falha antes: o modal abre.
   - `CA-10`: ana em Acme e Globex, com a Acme ativa; sai da Acme pela página dela: o cabeçalho mostra "Globex", nenhum `dialog`, e o cookie `__Host-Http-organization` traz o id da Globex. Falha antes pelo cookie.
   - `CA-11`: ana em Acme, Globex e Initech, com a Acme ativa; `dropMember` tira a ana da Acme; em `/tasks`, o `dialog` abre com os botões "Globex" e "Initech" e sem "Acme".
   - O axe roda na página de confirmação do CA-08 e na de `/tasks` do CA-11, com o modal aberto.
2. `src/lib/session/active-organization-choice.spec.ts`: o caso de `resetActiveOrganization()` na decisão pura (sem id preferido nem atual: uma organização → ela; várias ou nenhuma → `undefined`), se ainda não estiver coberto.
3. `resetActiveOrganization()` e as quatro Server Actions, até os e2e do passo 1 passarem. Os e2e que já existem do login, da criação, do aceite e da saída continuam passando sem mudança.
4. Checks e passos de qualidade do `.mass-spec/context.md`. Os e2e rodam com `E2E_WEB_PORT=3912 E2E_FAKE_API_PORT=4912` (`breakdown.md`, Recursos isolados).

## Convenções

- O cookie só se grava numa Server Action ou num Route Handler: as chamadas ficam nas ações, antes do `redirect()`, que lança (`apps/web/src/lib/session/session.ts`; `docs/web/reference/sessao.md`, seção Cookie).
- Ninguém lê nem grava o cookie da organização fora de `apps/web/src/lib/session/active-organization.ts` (`breakdown.md`, Decisões transversais).
- Se um `.next` de outra branch estiver na pasta, apague `apps/web/.next` antes do `pnpm build`: o e2e sobe o build que estiver lá.

## Ações ⚠️ previstas

Nenhuma.
