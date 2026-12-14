# Contexto do repositório

<!-- Rígido: o bloco entre os marcadores (escrito pelos scripts) e os títulos "## Descoberta", "## Convenções", "## Checks" e "## Passos de qualidade". O resto é livre. -->

<!-- mass-spec:specs:start -->
**Spec ativa:** `002-redesign-saas`

| Spec | Fase |
|---|---|
| `001-tasks` | done |
| `002-redesign-saas` | done |
<!-- mass-spec:specs:end -->

## Descoberta

<!-- Só links para o que o repositório documenta e inferências do código, cada uma com o arquivo de onde saiu. Abra com o commit em que foi feita. Cada fase acrescenta aqui o que descobriu. -->

### `discover` · commit `a2231bf`

- Idioma: documentação e specs em pt-BR; código, commits e mensagens de log em inglês. A interface do web fica em pt-BR (`AGENTS.md`, `apps/web/AGENTS.md`, `CONTRIBUTING.md`).
- Documentação de agente: `AGENTS.md` na raiz (fluxo de entrega, documentação, commits); `apps/api/AGENTS.md` e `apps/web/AGENTS.md` por app; skills em `.claude/skills/` (`nestjs-*` para a API; `next-*` e `shadcn` para o web; `drizzle`, `turborepo`).
- Fluxo de spec próprio: não há outro fluxo de spec além desta skill, documentada em `docs/reference/mass-spec.md`. O repositório tem regras que se somam a ela: o Fluxo de entrega (`/simplify`, `/code-review`, `/documentation-writer` e os checks, em `AGENTS.md`, seção Fluxo de entrega) e a documentação em Diátaxis com `docs/CHANGELOG.md` e `docs/glossario.md` (`AGENTS.md`, seção Documentação). `docs/product/specs/` guarda specs de mudanças grandes feitas antes de implementar (`AGENTS.md`); as entregues são removidas (commits `b55f8c3`, `9652873`).
- Fato relevante ao brief: a API já tem a feature `tasks` completa, que é a feature de referência (`apps/api/src/tasks/`, `docs/api/reference/tarefas.md`, `docs/glossario.md`, termo **Tarefa**). O web não tem feature de tarefas (`apps/web/src/features/`: `account`, `auth`, `health`, `invitations`, `organizations`).
- Glossário: **Tarefa** é o registro da feature `tasks`; **Task** é um script do Turborepo (`docs/glossario.md`). Nesta spec, as tasks do breakdown seguem o vocabulário da skill.

### `specify` · commit `a2231bf`

- Contrato da feature de tarefas na API: `docs/api/reference/tarefas.md` (rotas, campos, quem pode chamar, erros `task_not_found` e `task_title_taken`).
- Padrões de produto do web para páginas de uma organização (listas, paginação por cursor, confirmação na URL, avisos na query string, mensagens dos erros, sem JavaScript): `docs/web/reference/organizacoes.md`.
- Sessão e ida ao login com `next`: `docs/web/reference/sessao.md`. Erros de formulário e confirmação: `docs/web/reference/componentes.md`.
- O cliente gerado do web já tem as rotas de tarefas: inferido de `apps/web/src/lib/api/schema.d.ts` (`/api/v1/organizations/{organizationId}/tasks`).
- ADRs que valem para o web: 0018 (API só do servidor), 0019 (cliente gerado), 0020 (shadcn com Base UI), 0021 e 0023 (sessão), 0022 (web por feature com fluxos isolados), em `docs/adr/`.
- Não há specs anteriores no formato atual em `.mass-spec/` nem lições registradas.

### `breakdown` · commit `a2231bf`

- Estrutura do web: `app` → `features` → `components` e `lib`; uma feature não importa outra, um fluxo não importa outro; só `features/` e `lib/session/` chamam a API (`docs/web/reference/arquitetura.md`, regras em `apps/web/.dependency-cruiser.cjs`).
- Testes do web: Vitest (`src/**/*.spec.ts(x)`) e Playwright (`test/e2e/*.e2e-spec.ts`) contra a API falsa `apps/web/test/fake-api.ts`, sem banco nem Docker (`docs/web/reference/testes.md`). A API falsa ainda não tem as rotas de tarefas (inferido de `apps/web/test/fake-api.ts`, comentário do topo).
- Os e2e usam as portas fixas 3901 e 4901 e reaproveitam um servidor que já esteja nelas fora do CI (`apps/web/playwright.config.ts`).
- O web tem um cookie só hoje, o da sessão (`apps/web/src/lib/session/cookie.ts`); cookie só se grava em Server Action ou Route Handler (mesmo arquivo, `session.ts`).
- Os componentes shadcn instalados não incluem diálogo nem menu (`apps/web/src/components/ui/`).
- Fluxo de git: a `main` só recebe pull request com squash, título em Conventional Commits (`CONTRIBUTING.md`, seção Pull requests).

### `discover` · commit `9baeba8` (spec `002-redesign-saas`)

- Desde `a2231bf`, a documentação de agente só mudou numa linha de `apps/web/AGENTS.md`; idioma, documentação de agente e fluxo de spec seguem os da descoberta acima (`git diff --stat a2231bf HEAD`). As skills de todos os apps ficam em `.claude/skills/`, na raiz (`AGENTS.md`, Fontes de consulta; commit `c74c082`).
- Fato relevante ao brief: parte do trabalho desta spec não é código, e sim o arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), editado pelo MCP do Figma (`plugin:figma`), com as skills `figma:figma-use`, `figma:figma-generate-library` e `figma:figma-generate-design`. Páginas atuais: Capa, Marca, Fundamentos, Componentes, Telas no computador, Telas no celular, E-mails (lidas pelo `get_metadata` nesta conversa).
- Fato relevante ao brief: a API já tem organizações, membros, convites e tarefas; as rotas atuais estão em `apps/api/openapi.json`. A lista de tarefas filtra só por `status` e pagina por cursor; não há busca, ordenação, contagem nem responsável; a conta só tem `GET /api/v1/users/me` (inferido de `apps/api/openapi.json`).
- Fato relevante ao brief: os e-mails que a API envia hoje são verificação, redefinição de senha, senha alterada e convite (inferido de `apps/api/src/auth/*.handler.ts`, `apps/api/src/auth/password-changed.notifier.ts`, `apps/api/src/organizations/organization-invitation.mailer.ts`).

## Convenções

<!-- As regras gerais de cada área do repositório, uma subseção "### <área>" por área (um app, um pacote, a raiz), cada regra com o arquivo onde está escrita. Escritas na fase plan da primeira spec que toca a área, aprovadas no gate da onda e reaproveitadas pelas specs seguintes. Implementador e verificador leem as áreas que a task toca. -->

### `apps/web` · commit `a2231bf`, revisto em `9baeba8` (spec `002-redesign-saas`)

- Antes de escrever código Next, consultar a documentação empacotada em `apps/web/node_modules/next/dist/docs/`; depois as skills do Next, a `shadcn` (componente de `src/components/ui/` ou formulário), o Context7 e a web, nessa ordem (`apps/web/AGENTS.md`, Fontes de consulta).
- Interface em pt-BR, código em inglês (`apps/web/AGENTS.md`, Projeto).
- A API só se chama do servidor, por um arquivo de dados `*.api.ts` de uma feature, que recebe o cliente e devolve um resultado simples (`ApiAnswer`), sem React nem Next, ou por `src/lib/session/`. Quem cria o cliente é a Server Action ou o Server Component (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, A divisão dentro de uma feature).
- Toda página nasce fechada: a página e cada Server Action fechada chamam `getCurrentUser()`, ou usam `getAuthenticatedApi()` e, num 401, `endRefusedSession()` (`apps/web/AGENTS.md`, Regras do app).
- Formulário fora de `<Suspense>`, com os erros do padrão de `docs/web/reference/componentes.md`, seção Erros de formulário (`apps/web/AGENTS.md`, Regras do app).
- Componente que lê a API chama `await connection()` antes; componente dinâmico dentro de `<Suspense>`; nada que dependa de cookie ou da API em `'use cache'`; nada no topo de um módulo lê o ambiente; o cliente não usa `client.use()` (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, Cache Components).
- `src/app/` só tem os arquivos especiais do Next, e a página compõe o que as features exportam. Imports num sentido só, `app` → `features` → `components` e `lib`; uma feature não importa outra; um fluxo não importa outro, e o que dois dividem fica na raiz da feature (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, Pastas e Fluxos de uma feature). O `pnpm lint` confere pelo dependency-cruiser.
- Todo caminho com aviso (`?notice=`) fica em `src/lib/navigation.ts`, no grupo da página de destino (`docs/web/reference/arquitetura.md`, Caminhos com aviso ou com token).
- Só `import 'server-only'` nos arquivos que leem cookie ou criam o cliente; nada disso chega a um `'use client'` (`docs/web/reference/arquitetura.md`, Código só de servidor).
- Testes: o arquivo de dados é testado no Vitest contra a API falsa (`useFakeApi()`), em cada resposta que quem o usa distingue; o componente síncrono (view) com o Testing Library; o assíncrono, a Server Action e o que lê cookie, só no e2e (`docs/web/reference/testes.md`, Unidade).
- Rota da API que o web passa a chamar ganha a resposta na API falsa, tipada pelo `schema.d.ts`, e uma linha no comentário do topo de `apps/web/test/fake-api.ts`; o arquivo só importa tipos do `schema.d.ts` (`docs/web/reference/testes.md`, API falsa).
- O e2e roda o `@axe-core/playwright` em cada página de formulário e nas páginas com alerta ou confirmação, e também com um modal ou um menu aberto, e falha com qualquer violação (`docs/web/reference/testes.md`, Acessibilidade).
- O e2e lê as portas de `E2E_WEB_PORT` e `E2E_FAKE_API_PORT`; duas worktrees ao mesmo tempo usam pares diferentes (`docs/web/reference/testes.md`, e2e, item Portas).
- `DropdownMenuContent` recebe a prop `container`, um elemento dentro de um landmark, para o menu não abrir fora de todo landmark; ao atualizar o componente com `--overwrite`, a prop volta (`docs/web/reference/componentes.md`, shadcn/ui).
- Componente shadcn entra pelo CLI (`pnpm dlx shadcn@latest add <nome>`, de `apps/web/`), seguido de `pnpm format`, e só quando uma tela o usa; texto visível e `aria-label` em pt-BR (`docs/web/reference/componentes.md`, Adicionar um componente).
- Commits em Conventional Commits, em inglês (`AGENTS.md`, Commits; `CONTRIBUTING.md`).

## Checks

<!-- Os comandos de verificação de uma entrega (lint, build, testes), um por linha, como o repositório os define. Preenchido ao iniciar a implementação. Implementador e verificador leem esta seção. -->

Rodam da raiz do repositório (na worktree da task, da raiz dela), todos, e a entrega só fecha com todos passando (`AGENTS.md`, Comandos e Fluxo de entrega):

```bash
pnpm lint        # oxlint, tsc, regras de arquitetura e formatação
pnpm build
pnpm test        # unitários
pnpm test:int    # integração da API (PostgreSQL em container; precisa de Docker)
pnpm test:e2e    # e2e (API: PostgreSQL em container, precisa de Docker; web: Playwright)
```

- Um check que não puder rodar no ambiente (por exemplo, sem Docker) não se pula: diga qual e por quê, e a entrega não é reportada como pronta (`AGENTS.md`, Fluxo de entrega).
- Depois de mudar uma rota da API, `pnpm generate` antes dos checks (`AGENTS.md`, Comandos).

## Passos de qualidade

<!-- As revisões por agente que o fluxo de entrega do repositório pede, por task (por exemplo /simplify e /code-review), e onde caem documentação e changelog. O implementador lê esta seção. -->

Por task, antes de devolver, nesta ordem (`AGENTS.md`, Fluxo de entrega):

1. `/simplify` sobre as mudanças da task.
2. `/code-review` sobre as mudanças da task.
3. Os checks da seção Checks, todos de novo depois de qualquer correção.

Documentação (`/documentation-writer`, `docs/`), `docs/CHANGELOG.md` e `docs/glossario.md` não são da task: caem uma vez na fase `integrate`, conforme o `breakdown.md` da spec.

## Lições

<!-- O que valeu de specs anteriores para este repositório. Entra aqui com a aprovação do usuário no gate final. -->

- **`pnpm lint --force` não força o Turborepo** (spec `001-tasks`). O script é `turbo run … && prettier --check .`, e o `--force` vai para o Prettier, com as tasks do Turborepo vindo do cache. Para rodar o lint sem cache: `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm exec prettier --check .`.
- **Exercitar os cenários também contra a pilha real** (spec `001-tasks`). Os e2e do web rodam contra a API falsa; o verificador de integração roda os cenários também contra a API NestJS com PostgreSQL e Mailpit e o web do build de produção, como em `.mass-spec/001-tasks/evidence/support/exercise.mjs`. O limite de 10 logins e 10 cadastros por minuto por IP da API real exige espaçar as execuções.
- **O comentário "a rota ainda não existe" sai no merge da task que cria a rota** (spec `001-tasks`). O cast `as Route` e o comentário que o explica ficam velhos quando a task seguinte cria a rota; tirá-los é passo do merge dela, e não do fim da spec.
- **Os e2e do web exigem o build do commit e as portas livres** (spec `002-redesign-saas`). Antes de rodar os e2e do web depois de um merge ou de trocar de branch, apague `apps/web/.next` e force o build (`pnpm exec turbo run build --force`): um `.next` restaurado do cache do Turborepo sobre o de outro build mistura arquivos e derruba os testes. Confira que nada escuta em 3901/4901, porque o Playwright reaproveita, fora do CI, um servidor que já esteja nas portas. Grave o código de saída de cada check à parte: um `| tail` no fim do comando esconde a falha.
- **Regra nova escrita na documentação vale para o código que já existe** (spec `002-redesign-saas`). Ao escrever, na fase `integrate`, uma regra num documento de `docs/`, confira o código que ela já cobre e corrija o que não a cumpre, ou ponha a regra nas Convenções deste arquivo, para valer a partir da spec seguinte.
