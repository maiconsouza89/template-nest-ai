# Rodada 01 de integration

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido
- CA-06: atendido
- CA-07: atendido
- CA-08: atendido
- CA-09: atendido
- CA-10: atendido
- CA-11: atendido
- CA-12: atendido
- CA-13: atendido
- CA-14: atendido
- CA-15: atendido
- CA-16: atendido
- CA-17: atendido
- CA-18: atendido
- CA-19: atendido
- CA-20: atendido
- CA-21: atendido
- CA-22: atendido
- CA-23: atendido
- CA-24: atendido
- CA-25: atendido
- CA-26: atendido
- CA-27: atendido
- CA-28: atendido
- CA-29: atendido
- CA-30: atendido

## Achados

Nenhum. Avaliei o commit `8ab1a680f29283ff14a059d9a42b6ee6ac38b2ff`, que é o `HEAD` de `spec/001-organizations-web`, contra a base `083936555d662e60065b28ab7bc25ace800d27d5`.

### Como verifiquei

Cada cenário tem duas evidências com saída 0:

- **`CA-NN-01.md`**: o e2e do cenário, `pnpm --filter web exec playwright test -g 'CA-NN:'`. Os testes rodaram contra o build standalone do commit (`pnpm turbo run build --filter web --force`, por causa de Q-018) e a API falsa, nas portas 3901 e 4901, com o lock de máquina.
- **`CA-NN-02.md`**: o mesmo cenário fora do Playwright Test. Usei um script meu, escrito sem copiar os seletores dos testes, que abre um Chromium contra o mesmo servidor, prepara o "Dado" pelos controles `/__…` da API falsa, segue o "Quando" pela tela e confere o "Então" na tela e, quando o cenário afirma algo sobre o estado, também na API (`GET` dos membros, convites ou da organização). O script está em `evidence/exercise-scenarios.mjs`; o comando gravado aponta para a cópia no scratchpad, que tem o mesmo conteúdo.

Fora do teste, conferi também o que os e2e não afirmam ao pé da letra:

- CA-24 com a data do cenário, 15/12/2026 (o e2e usa 15/12/2099, explicado abaixo).
- CA-06 com o status e a meta `robots` de cada um dos três ids.
- CA-23 sem nenhum texto em inglês do `detail` na página.
- CA-14 com a URL da confirmação, `?changeRole=<userId>&role=member`.
- CA-17 e CA-28 com as URLs dos avisos, `?notice=member-removed&email=…` e `?notice=action-refused&problem=forbidden&email=…`.

### Por cenário (o teste exercita o Dado / Quando / Então?)

- **CA-01** (`organizations-list.e2e-spec.ts`): ana logada, `/`, o link "Organizações" do `banner` com `href=/organizations`. Fora do teste, também segui o clique.
- **CA-02**: Acme (ana proprietária, estado inicial) e Globex criada com ana como membro. O teste confere dois itens, "proprietário" e "membro" em cada um, o `href` de cada nome e o axe.
- **CA-03**: 20 organizações novas mais a Acme dão 21. O teste confere 20 itens, `href` = `?cursor=<id da 20ª>` (`ids[18]`, porque a Acme é a 1ª), depois 1 item e nenhum "Próxima página".
- **CA-04**: cadastro da carla, que na API falsa não cria organização, e o texto exato.
- **CA-05**: `h1` "Acme" e "Seu papel: proprietário".
- **CA-06**: Globex sem bia, um UUID inexistente e `abc`. O teste confere o `h1` "Organização não encontrada", a meta `robots` com `noindex` e o mesmo texto de `main` nos três (não diz se existe). Também roda o axe.
- **CA-07**: membros com `joinedAt` 01/12/2026. O teste confere "proprietário" e "01/12/2026" na linha de ana e "membro" na de bia, e roda o axe.
- **CA-08**: 21 membros, 20 linhas, `href` = `?membersCursor=<userId do 20º>`, depois só o 21º e nenhum "Mais membros".
- **CA-09**: o título vira "Acme Brasil" e aparece o alerta. Roda o axe antes e depois.
- **CA-10**: o erro do campo Nome e, depois de recarregar, o título continua "Acme".
- **CA-11** (`organization-roles.e2e-spec.ts`): bia membro, com um convite pendente na Acme. Mostra nome, membros e "Sair da organização". Não mostra Nome, Convidar, "Convites pendentes", `select` de papel nem "Remover".
- **CA-12**: um só "Remover", na linha de caio, nenhum `select` de papel e o papel do convite só "membro".
- **CA-13** (`organization-members.e2e-spec.ts`): o alerta `status` exato, "administrador" na linha de bia e o papel `admin` na API.
- **CA-14**: com caio também proprietário, a confirmação "Deixar de ser proprietário da Acme?". Depois a linha de ana mostra "membro", não há "Mudar papel" nem "Convidar", e a API diz `member`.
- **CA-15**: ana como única proprietária. Depois de confirmar, aparece o alerta do último proprietário, a linha continua "proprietário" e a API diz `owner`.
- **CA-16**: a pergunta, os controles "Remover" e "Voltar" na linha de bia, e bia ainda membro na API. O teste também confere que a própria linha de ana não tem "Remover".
- **CA-17**: o alerta exato, a linha de bia some, bia sai da API e o axe passa.
- **CA-18**: depois de "Voltar", a URL é a página sem parâmetros, não há pergunta nem `status`, e bia continua.
- **CA-19** (`organization-leave.e2e-spec.ts`): bia confirma em "Sair da Acme?" e cai em `/organizations` com o alerta "Você saiu da Acme". A lista não tem o link "Acme", e bia sai da API.
- **CA-20**: o alerta do último proprietário, o `pathname` continua o da Acme, "Seu papel: proprietário" e ana continua na API.
- **CA-21** (`organization-invitations.e2e-spec.ts`): o alerta "Convite enviado para carla@example.com" e a linha com "administrador".
- **CA-22**: o erro do campo Email, "Nenhum convite pendente." e a API sem convites.
- **CA-23**: `fail-next` faz a API falsa responder 503 `email_delivery_failed`. O teste confere o alerta, o email ainda preenchido e a API sem convite.
- **CA-24**: a linha com "membro" e "vence em 15/12/2099". O ano foi trocado de propósito: a API falsa, como a real, omite convites vencidos, e com 2026 o teste quebraria depois de 15/12/2026. O que se afirma (papel e "vence em dd/mm/aaaa") é o mesmo. Fora do teste, rodei com 15/12/2026 e passou (`CA-24-02.md`).
- **CA-25**: 21 convites, 20 linhas, `href` = `?invitationsCursor=<id do 20º>`, depois só o 21º.
- **CA-26**: a confirmação "Cancelar o convite para carla@example.com?", o alerta exato, a linha some e a API fica sem convites.
- **CA-27** (`organization-rename.e2e-spec.ts`): o alerta e o link "Ir para a conta" para `/account`. Depois de recarregar, o título continua "Acme".
- **CA-28** (`organization-roles.e2e-spec.ts`, 3 testes): remover, renomear e convidar depois de bia ser rebaixada por fora. Os três conferem o alerta, "Seu papel: membro" e a falta da ação: sem "Remover", sem Nome, sem a seção de convites. Caio continua membro, o título não mudou e nenhum convite foi criado.
- **CA-29**: bia sai por fora depois de a confirmação abrir. Aparecem o alerta "bia@example.com não está mais na organização." e a lista sem bia.
- **CA-30**: `javaScriptEnabled: false`, login pelo formulário e as duas páginas com o aviso.

### Itens da unidade

4. **Contrato**. Conferi os contratos de 01 a 05 e 07 contra o código e a API falsa.
   - Rotas, paginação por `id`/`userId` e `nextCursor`: conferidas.
   - Códigos de erro (404/400 no detalhe; 403 `forbidden`/`email_unverified`, 404, 409 `last_owner`, 409 `already_member`, 503 `email_delivery_failed`): conferidos.
   - Controles `/__organizations`, `/__organizations/:id/members` (POST, PATCH, DELETE), `/__invitations` com `organizationId`/`role`/`expiresAt` e `/__invitations/fail-next`: conferidos.
   - `ORGANIZATION_PROBLEMS` com todos os códigos, `roleLabel`, `organization-abilities.ts` igual à `OrganizationsPolicy` da API (`apps/api/src/organizations/organizations.policy.ts`), parâmetros de confirmação `?remove=`, `?changeRole=&role=`, `?leave=1` e `?cancelInvitation=`, e os caminhos de aviso em `src/lib/navigation.ts`: conferidos.
   - O texto das confirmações sai dos dados da API, não da query (`remove-member-action.tsx`, `change-role-action.tsx`).
   - `pnpm generate` não mudou nada: `git status` depois dele só mostra os arquivos de `.mass-spec/`.
5. **Limites**.
   - Nenhum arquivo de teste existente foi apagado. Os únicos arquivos de teste existentes que mudaram são `support.ts`, `fake-api.ts` e `problems.spec.ts`, este só com acréscimo. Não há `.skip`, `.only` nem `.fixme` novos.
   - API, `package.json`, lockfile, `components/ui/`, `/account`, cadastro e aceite de convite ficaram intocados. Fora as páginas novas, o único arquivo de fora da feature é `user-menu.tsx`, só com o link do cabeçalho, que o Limite permite.
   - `problems.ts` só passou a ignorar chaves herdadas como `constructor`. É um endurecimento de `lib`, não uma página nem um fluxo.
   - A API só é chamada do servidor: os dois componentes `'use client'` não importam `*.api.ts`, e o depcruise passa. O `detail` não é usado em nenhum lugar da feature.
   - As páginas usam `getAuthenticatedApi()`/`getCurrentUser()` com 401 → `endSessionPath`/`endRefusedSession`.
   - O axe roda em cada página nova: lista, lista com erro, detalhe, detalhe com erro e não encontrada.
   - Não há ação ⚠️.
6. **Convenções**. Não há violação de regra escrita.
   - `apps/web/AGENTS.md`: `await connection()` em todo componente que lê a API (`viewerIdOf()` resolve Q-021 (1)). Uma feature não importa outra. `src/app/` só compõe. Os componentes dinâmicos ficam em `<Suspense>`.
   - Os formulários dentro de `<Suspense>` são o caso que a própria regra prevê ("se ele não funciona sem esse valor … é o formulário inteiro que fica dentro"), com o aviso de JavaScript de Q-014.
7. **Checks**, rodados por mim no `HEAD`, sem cache do Turborepo (`TURBO_FORCE=true`) em lint, build e test:
   - `pnpm lint`: saída 0.
   - `pnpm build`: saída 0.
   - `pnpm test`: saída 0 (API 97, web 312).
   - `pnpm test:int`: saída 0 (59).
   - `pnpm turbo run build --filter web --force` e depois `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e`: saída 0 (API 164, web 166).

**Documentação**: há a entrada `### 2026-12-09 — Organizações no web` sob `## Não lançado` em `docs/CHANGELOG.md`. Também há o `docs/web/reference/organizacoes.md` novo e atualizações em arquitetura, componentes, testes, páginas de conta e glossário. `pnpm lint:docs` passa.

## Observações de convenção

- **CA-24**: o e2e usa 15/12/2099 no lugar de 15/12/2026. O motivo está comentado no teste (convite vencido some da lista) e o comportamento afirmado é o mesmo. Rodei a data do cenário fora do teste.
- **CA-30**: roda sem axe, porque o axe é injetado como script e a página está sem JavaScript. As mesmas páginas passam no axe com JavaScript em outros testes.
- **Q-021 (5)**: não há e2e de cancelar convite como administradora, nem do caminho de saída com 404 `organization_not_found` (Q-021 (4)). A API falsa também não revoga os convites de quem é rebaixado ou sai, e a real revoga (Q-021 (3)). Nenhum cenário depende disso; ficam como pendências conhecidas.
- **Cadastro na API falsa**: o cadastro simples não cria organização, mas o da API real cria (comportamento anterior a esta spec). CA-04 se apoia nisso para ter uma conta sem organização. Na API real, a conta chega a esse estado saindo da organização.
- **Verificação fora do teste**: exercitei tudo contra a API falsa, não contra a API real. A API não mudou nesta spec, e a real em execução local usa o banco de desenvolvimento, que não quis sujar.
- **`invite-answer.ts`**: ainda traduz `forbidden` para o formulário, mas esse caminho ficou inalcançável porque a ação redireciona antes. É inofensivo e já foi apontado na rodada da 09.
