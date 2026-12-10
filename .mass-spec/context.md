# Contexto do repositório

<!-- Rígido: o bloco entre os marcadores (escrito pelos scripts) e os títulos "## Descoberta", "## Checks" e "## Passos de qualidade". O resto é livre. -->

<!-- mass-spec:specs:start -->
**Spec ativa:** `002-criar-organizacao`

| Spec | Fase |
|---|---|
| `001-organizations-web` | done |
| `002-criar-organizacao` | done |
<!-- mass-spec:specs:end -->

## Descoberta

<!-- Só links para o que o repositório documenta e inferências do código, cada uma com o arquivo de onde saiu. Abra com o commit em que foi feita. Cada fase acrescenta aqui o que descobriu. -->

### discover · commit `0839365`

- Idioma: português (pt-BR) na documentação, na interface do web e nas instruções; código e commits em inglês (`AGENTS.md`, `apps/web/AGENTS.md`, `CONTRIBUTING.md`).
- Documentação de agente: `AGENTS.md` (raiz; `CLAUDE.md` só o importa), `apps/api/AGENTS.md`, `apps/web/AGENTS.md`; skills em `.claude/skills/` (`nestjs-*`, `next-*`, `shadcn`, `drizzle`, `turborepo`).
- Fluxo de spec próprio: sim, parcial. Pesquisas e specs de mudança grande ficam em `docs/product/{research,specs}/`, registram a decisão do momento e não são atualizadas depois da entrega; ao implementar uma spec, segue-se a spec e leva-se ao usuário o que precisar mudar (`AGENTS.md`, seção Documentação). Exemplo: `docs/product/specs/mass-spec-ai/README.md`.
- Fluxo de entrega próprio: `/simplify`, `/code-review`, `/documentation-writer` (Diátaxis em `docs/`, entrada em `docs/CHANGELOG.md`) e os checks `pnpm lint`, `pnpm build`, `pnpm test`, `pnpm test:int`, `pnpm test:e2e` (`AGENTS.md`, seções Fluxo de entrega e Comandos).
- Inferido: a API de organizações já está completa (rotas, papéis, convites): `docs/api/reference/organizacoes.md`, `apps/api/src/organizations/`.
- Inferido: no web, de organizações só existem o cadastro com `organizationName`, o cadastro a partir de convite e o aceite de convite (`apps/web/src/features/invitations/`, `apps/web/src/features/auth/register/`, `apps/web/src/app/(auth)/accept-invitation/`); não há páginas para listar, ver, renomear, membros, papéis, sair nem convidar/cancelar convites.

### specify · commit `0839365`

- Domínio de organizações (rotas, papéis, erros, último owner, convites): `docs/api/reference/organizacoes.md`.
- Termos: `docs/glossario.md` (Organização, Membro, Papel na organização, Convite, Convite pendente, Vínculo).
- Páginas e padrões do web: `docs/web/reference/paginas-de-conta.md`, `docs/web/reference/componentes.md` (erros de formulário), `docs/web/reference/arquitetura.md`, `docs/web/reference/sessao.md`, `docs/web/reference/testes.md` (API falsa do e2e).
- ADRs que valem: 0018 (web chama a API só do servidor), 0019 (cliente gerado), 0020 (shadcn com Base UI), 0022 (web por feature) em `docs/adr/`.
- Inferido: rótulos dos papéis "administrador" e "membro" em `apps/web/src/features/invitations/invitation.ts`; `owner` ainda sem rótulo no web.

### breakdown · commit `0839365`

- Estrutura do web e regras de import: `docs/web/reference/arquitetura.md` (feature com fluxos, `navigation.ts`, dependency-cruiser em `pnpm lint`).
- Testes do web: Vitest para `*.api.ts` e views; Playwright contra a API falsa `apps/web/test/fake-api.ts`, com controles em `/__*` e helpers em `apps/web/test/e2e/support.ts` (`docs/web/reference/testes.md`).
- Inferido: o e2e do web usa portas fixas 3901/4901 com `reuseExistingServer` fora do CI (`apps/web/playwright.config.ts`); worktrees paralelas colidem.
- Inferido: a API falsa só conhece a Acme, com `memberships` (`apps/web/test/fake-api.ts`).
- Fluxo de git: merge por squash, Conventional Commits com escopo `web/<feature>` (`CONTRIBUTING.md`).

### discover (002-criar-organizacao) · commit `c4b8747`

- Sem mudança desde `0839365` em `AGENTS.md`, `apps/api/AGENTS.md`, `apps/web/AGENTS.md`, `CONTRIBUTING.md` e `docs/product/` (`git diff --stat 0839365 HEAD`): idioma, documentação de agente e fluxo de spec próprio seguem os da descoberta acima.
- Esta spec continua a `001-organizations-web`, que deixou fora do escopo "criar organização depois do cadastro" por não existir na API (`.mass-spec/001-organizations-web/spec.md`, Fora do escopo; Q-005 dela). Diferente da 001, toca a API: valem também `apps/api/AGENTS.md` e as skills `nestjs-*` e `drizzle`.

### specify (002-criar-organizacao) · commit `c4b8747`

- Rotas, formatos, limites e transações de organizações: `docs/api/reference/organizacoes.md`, `docs/api/reference/pipeline-http.md#limites`.
- Inferido: criação de organização já existe no repositório e no cadastro (`OrganizationsRepository.create`, `OrganizationsService.createWithOwner`), sem rota própria (`apps/api/src/organizations/`).
- Inferido: mensagens do nome e erros das ações de organização no web em `apps/web/src/features/organizations/rename/rename-form-state.ts` e `organization-problems.ts`; lista em `apps/web/src/app/organizations/page.tsx` e `features/organizations/list/`.

### plan (002-criar-organizacao, onda 1) · commit `c4b8747`

- API: receitas em `docs/api/how-to/` (exigir email verificado, limitar requisições, gravar numa transação, testar com banco); `@Throttle` por rota e o teste de limite com o guard ligado em `apps/api/test/http-pipeline.e2e-spec.ts` (`describe('rate limit')`); os outros e2e desligam o `ThrottlerGuard` (`apps/api/test/create-test-app.ts`).
- Inferido: e2e de organizações em `apps/api/test/organizations.e2e-spec.ts`, com helpers `account({ verified })`, `join`, `http`; integração do service em `organizations.service.int-spec.ts`.

## Convenções

<!-- As regras gerais de cada área do repositório, uma subseção "### <área>" por área (um app, um pacote, a raiz), cada regra com o arquivo onde está escrita. Escritas na fase plan da primeira spec que toca a área, aprovadas no gate da onda e reaproveitadas pelas specs seguintes. Implementador e verificador leem as áreas que a task toca. -->

## Checks

<!-- Os comandos de verificação de uma entrega (lint, build, testes), um por linha, como o repositório os define. Preenchido ao iniciar a implementação. Vai inteiro para os briefings. -->

Da raiz do repositório (`AGENTS.md`, Comandos; `CONTRIBUTING.md`). O e2e roda sob o lock de máquina do `breakdown.md` (Recursos isolados), porque as portas 3901 e 4901 são fixas:

```bash
pnpm lint
pnpm build
pnpm test
pnpm test:int
flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e
```

`pnpm test:int` e o e2e da API precisam de Docker. Antes do primeiro e2e do web numa máquina: `pnpm --filter web exec playwright install --only-shell chromium`. Numa worktree nova: `pnpm install` antes de tudo.

## Passos de qualidade

<!-- As revisões por agente que o fluxo de entrega do repositório pede, por task (por exemplo /simplify e /code-review), e onde caem documentação e changelog. Vai inteiro para o briefing do implementador. -->

Do `AGENTS.md`, Fluxo de entrega:

- Por task, depois de implementar e antes dos checks: a skill `/simplify` sobre as mudanças da task, depois a skill `/code-review` sobre as mesmas mudanças; corrija o que elas apontarem.
- Documentação (`/documentation-writer`, pelo Diátaxis: `docs/api/` para o que é da API, `docs/web/` para o que é do web) e a entrada do `docs/CHANGELOG.md` (sob `## Não lançado`, `### <data> — <título>`): uma vez, na fase `integrate`, não nas tasks.
- Commits em Conventional Commits, em inglês, com o escopo do que a task toca (`CONTRIBUTING.md`, Escopos): `organizations` na API (`feat(organizations): ...`), `web/organizations` no web (`feat(web/organizations): ...`).

## Lições

<!-- O que valeu de specs anteriores para este repositório. Entra aqui com a aprovação do usuário no gate final. -->

- **Cache do Turborepo entre worktrees** (001-organizations-web, Q-018): o build do web que vem do cache de outra worktree quebra o e2e com "Failed to find Server Action". Antes do e2e do web, rode `pnpm turbo run build --filter web --force`, até o repositório corrigir a causa.
- **Checks sem cache na verificação** (001-organizations-web): um verificador roda `pnpm lint`, `pnpm build` e `pnpm test` com `TURBO_FORCE=true`, ou confere `cache bypass` no log, para afirmar que rodaram no commit avaliado.
- **Datas de cenário** (001-organizations-web, CA-24): uma data futura num cenário vem relativa a hoje ou num ano distante; uma data fixa próxima vence e o teste passa a usar outra.
- **Pendências de verificação** (001-organizations-web, Q-019 e Q-021): uma pendência levada de uma onda para a task seguinte vira item do plano com teste, ou é recusada de forma explícita.
- **Parar os servidores iniciados** (instrução do usuário, 002-criar-organizacao, Q-017): quem sobe um servidor (`pnpm dev`, a API compilada, o web de produção, um container próprio) para-o ao concluir o trabalho, e confere com `ss -ltnp` que a porta fechou. Vale para o orquestrador, o implementador e o verificador.
- **Limite de login em scripts de evidência** (002-criar-organizacao): o limite de login da API (10 por minuto por IP) derruba scripts que fazem vários logins seguidos contra a API real. Espace os cenários ou reaproveite a sessão entre eles.
- **Compartilhado entre fluxos do web** (002-criar-organizacao): a regra `flow-not-to-flow` proíbe um fluxo importar outro. Ao planejar no web, o que dois fluxos usam já nasce num arquivo na raiz da feature.
- **Subir a API compilada** (002-criar-organizacao): fora do `pnpm`, use `node --env-file=.env dist/main`; carregar o `apps/api/.env` com `source` quebra, porque o `MAIL_FROM` tem `<...>` sem aspas.
