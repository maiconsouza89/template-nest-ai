# Migração para monorepo com Turborepo e pnpm

Spec aprovada em 2026-12-05. Converte o template num monorepo com pnpm e Turborepo, com a API em `apps/api`, em três pull requests.

Base: o [relatório de pesquisa](../research/monorepo-template/relatorio.md), as [notas](../research/monorepo-template/notas/) e um teste numa cópia descartável do repositório, feito em 2026-12-05 com pnpm 12.26.0 e turbo 2.11.13. Nele, lint, build, unit (90 testes), int (51) e e2e (148) passaram com pnpm no layout atual e também no monorepo, pelo turbo. A imagem Docker com pnpm não chegou a ser construída: o Docker Desktop caiu no meio do teste.

O relatório recomendava adiar a conversão até existir um front real e manter o npm no primeiro passo. O mantenedor decidiu migrar agora, já com pnpm. O resto do relatório continua valendo: Turborepo em vez de Nx, um template só e os riscos.

## Objetivo

Deixar o template como um monorepo pnpm + Turborepo, com a API em `apps/api`, pronto para receber um front em `apps/web` sem outra reorganização. O comportamento da API não muda: contrato HTTP, variáveis de ambiente, banco e imagem de produção continuam os mesmos.

## Fora do escopo

- **Front:** `apps/web`, o cliente gerado do OpenAPI e pacotes em `packages/` ganham uma spec própria quando houver o primeiro uso real.
- **Itens de [Evolução prevista](#evolução-prevista):** cache remoto, `--affected`, catálogos do pnpm e o protocolo `workspace:`.
- **Versões:** trocar `^` por versões exatas no `package.json`. A exceção é o `turbo`, pelo motivo da decisão 26.
- **Código da aplicação:** muda só nos comentários e na mensagem de uso do `users.cli.ts` (decisão 27).

## Decisões

| # | Decisão | Por quê |
|---|---|---|
| 1 | Só `apps/api` e a infraestrutura; o front fica para outra spec | Decidir framework, cliente e deploy do front agora seria adivinhar |
| 2 | Três PRs: pnpm → `apps/api` + `docs/api` → Turborepo | Uma falha tem uma causa só, e cada PR pode ser revertido sozinho, na ordem inversa |
| 3 | Um template só, sem fork, subtree nem segunda variante | A sincronização entre templates nunca chega aos projetos já criados (relatório, seção "Dois templates") |
| 4 | Spec e pesquisa em `docs/product/`, explicado no `AGENTS.md` | Pesquisa e spec registram o momento da decisão e não são atualizadas depois da entrega |
| 5 | ADR 0016 (pnpm) no PR 1 e ADR 0017 (monorepo com Turborepo) no PR 2 | As duas decisões podem ser superadas uma independente da outra |
| 6 | O app se chama `api`; `@repo/*` fica para pacotes futuros de `packages/` | Nome igual em todo projeto, fora da tabela de identidade do template |
| 7 | Na raiz fica o que vale para o repositório inteiro; em `apps/api`, o que só a API usa | Veja [Layout final](#layout-final) |
| 8 | `AGENTS.md` dividido entre raiz e `apps/api`, `apps/api/CLAUDE.md` com `@AGENTS.md`, skills do Nest em `apps/api/.claude/skills/` | O Claude Code só lê um `AGENTS.md` de subpasta se houver um `CLAUDE.md` ao lado, e uma sessão de front não carrega as skills do Nest |
| 9 | Sem cache remoto | Com um app, o ganho é pequeno: int e e2e ficam fora do cache e o build leva segundos |
| 10 | CI com a mesma estrutura: um passo por verificação, matriz de testes, check único `CI passed`. `--affected` entra em Evolução prevista | Com um app, rodar o afetado é o mesmo que rodar tudo |
| 11 | Escopo de commit `monorepo`. PRs 1 e 2 com `!` e `BREAKING CHANGE:`, PR 3 sem quebra. A próxima versão sobe a menor | O pnpm vira requisito de plataforma e os caminhos mudam. No PR 3, os comandos da raiz continuam com os mesmos nomes |
| 12 | "Workspace" só como nome do pnpm (`pnpm-workspace.yaml`, `-w`, `workspace:`) | O glossário proíbe "workspace" como sinônimo de Organização |
| 13 | Glossário: Monorepo e App no PR 2, Task no PR 3 | "Tarefa" já é o registro da feature `tasks`, e "aplicação" é a API em execução |
| 14 | Do pnpm, só `node_modules` isolado, lockfile, `--frozen-lockfile` e `allowBuilds` | Catálogos e `workspace:` só servem com um segundo pacote |
| 15 | Telemetria do turbo desligada no CI e explicada no how-to para a máquina local | Na máquina de cada um, quem decide é a pessoa, não o template |
| 16 | `docs/` único, com a parte da API em `docs/api/`, no PR 2 | Espelha `apps/api`. O front ganha `docs/web/` do mesmo jeito |
| 17 | `docs/api/{tutorials,how-to,reference,explanation}/` | O `apps/api/AGENTS.md` aponta para uma pasta só |
| 18 | Critérios de pronto por PR | Veja cada PR |
| 19 | Checagem de links feita uma vez no PR 2, com `remark-validate-links` | Vira check permanente se um link quebrado chegar à `main` |
| 20 | `devEngines.packageManager` com versão exata e `onFail: "warn"` | Avisa quem roda outra versão, sem baixar outra nem falhar. O pnpm 12 grava a versão dele num documento extra no começo do lockfile com qualquer `onFail` menos `ignore`; o Dependabot lê os dois documentos desde 2026-11-03 (dependabot-core #15904), e com `ignore` o install do CI pode falhar, porque o `pnpm/action-setup` força o modo `download` |
| 21 | CI com `pnpm/action-setup` + `actions/setup-node` (`cache: pnpm`, `.nvmrc`) e o install como passo próprio | Muda pouco o `ci.yml` e deixa o install visível no log |
| 22 | `allowBuilds` com os quatro scripts negados e `scarfSettings` mantido | Nenhum dos quatro é necessário. O teste passou com todos negados |
| 23 | Skill do Drizzle (do `drizzle-kit`) aprovada por `permissions` do pnpm, na raiz | É oficial e segue a versão instalada (1.0 RC). O pnpm só cria o link na raiz: é a exceção à decisão 8 |
| 24 | Skill `turborepo` na raiz, instalada com `DO_NOT_TRACK=1`. `agentGuidance` desligado | Os dois apontam para os mesmos docs do turbo instalado. A skill custa menos contexto e não reescreve o `AGENTS.md` |
| 25 | Tasks com cache no modo estrito. `dev` com `--env-mode=loose`. `db:*`, `db:migrate:release` e `users:promote` direto por `pnpm --filter api` | No modo estrito, `turbo run db:migrate` ignorou o `DATABASE_URL` do shell e migrou o banco do `.env` |
| 26 | O Dockerfile lê do `package.json` da raiz as versões do pnpm e do turbo. O turbo tem versão exata | Uma fonte só, que o Dependabot atualiza. Com `^`, o `pnpm dlx` poderia rodar outro turbo que não o do lockfile |
| 27 | Na imagem, `node dist/...`; na máquina local, `pnpm <script>` | A imagem final não tem pnpm, e o `smoke.sh` e o `CMD` já chamam o `node` direto |
| 28 | `docker-compose.yml` na raiz, com um `.env` próprio e opcional só para as portas | O compose lê `POSTGRES_PORT` e as portas do Mailpit do `.env` da raiz. Mudar a porta é raro |

## Layout final

Ao fim do PR 3:

```
.
├── .claude/skills/          adr-writer, documentation-writer, mermaid-diagrams, turborepo
│                            e drizzle (link criado pelo pnpm, fora do git)
├── .github/                 ci.yml, dependabot.yml
├── apps/api/
│   ├── .claude/skills/      nestjs, nestjs-auth, nestjs-data, nestjs-feature,
│   │                        nestjs-production, nestjs-testing
│   ├── AGENTS.md, CLAUDE.md
│   ├── src/, test/, drizzle/
│   ├── Dockerfile           construído a partir da raiz
│   ├── package.json         "name": "api"
│   ├── .env.example, .env   (.env fora do git)
│   └── nest-cli.json, tsconfig*.json, vitest.config.ts,
│       drizzle.config.ts, .oxlintrc.json, .dependency-cruiser.cjs
├── docs/
│   ├── api/{tutorials,how-to,reference,explanation}/
│   ├── {how-to,reference,explanation}/    o que vale para o repositório inteiro
│   ├── adr/, product/, glossario.md, CHANGELOG.md
├── AGENTS.md, CLAUDE.md, README.md, CONTRIBUTING.md, REVIEW.md, LICENSE
├── docker-compose.yml       .env opcional na raiz só para as portas
├── package.json             "name": "template-nest-ai", private
├── pnpm-workspace.yaml, pnpm-lock.yaml, turbo.json, skills-lock.json
└── .nvmrc, .prettierrc, .prettierignore, .gitignore, .gitattributes, .dockerignore
```

## PR 1: pnpm no layout atual

Título: `build(monorepo)!: use pnpm instead of npm`, com `BREAKING CHANGE:` dizendo que quem contribui passa a precisar do pnpm 12.26.0 e como instalá-lo.

### Mudanças

**Lockfile e configuração**

- **`package.json`:**
  - acrescenta `"devEngines": { "packageManager": { "name": "pnpm", "version": "12.26.0", "onFail": "warn" } }`;
  - no `lint`, `npm run` vira `pnpm run`;
  - o `scarfSettings` continua.
- **Lockfile:** sai o `package-lock.json`. O `pnpm-lock.yaml` é gerado por `pnpm import`, que mantém as versões resolvidas hoje, seguido de `pnpm install`. O arquivo tem dois documentos YAML: o primeiro, com `packageManagerDependencies`, guarda a versão do pnpm, e o segundo, as dependências.
- **`pnpm-workspace.yaml` (novo):**
  - `allowBuilds` com `@scarf/scarf`, `cpu-features`, `protobufjs` e `ssh2` em `false`, e um comentário dizendo o que cada script faz;
  - `permissions: { drizzle-kit: { skills: true } }`.
- **`.claude/skills/.gitignore`:** é gerenciado pelo pnpm e vai para o git, para que o link `drizzle` não apareça como arquivo novo.
- **`.prettierignore`:** acrescenta `pnpm-lock.yaml`, e os comentários trocam npm por pnpm.

**Imagem e CI**

- **`Dockerfile`:**
  - o estágio base instala o pnpm na versão de `devEngines.packageManager.version`, lida por `node -p` sobre o `package.json` montado no build;
  - o build copia `package.json`, `pnpm-lock.yaml` e `pnpm-workspace.yaml`, roda `pnpm install --frozen-lockfile` com cache mount do store e depois `pnpm run build`;
  - o `prod-deps` roda `pnpm install --frozen-lockfile --prod`;
  - o estágio final não muda.
- **`.dockerignore`:** `!pnpm-lock.yaml` e `!pnpm-workspace.yaml` no lugar de `!package-lock.json`.
- **`.github/workflows/ci.yml`:**
  - `pnpm/action-setup@v6` sem `version`, que vem do `devEngines`;
  - `actions/setup-node` com `cache: pnpm` e `node-version-file: .nvmrc`;
  - o passo `pnpm install --frozen-lockfile`;
  - os passos com `pnpm run <script>`.
- **`.github/dependabot.yml`:** o ecossistema continua `npm`, que cobre o pnpm (versões 7 a 12). Só mudam os comentários.

**Código, docs e agentes**

- **Código:** comentários de `database.module.ts`, `migrations.ts` e `migrate.cli.ts` citam o script sem gerenciador. A mensagem de uso do `users.cli.ts` vira `users:promote <email> (in the image: node dist/users/users.cli.js <email>)`.
- **Docs:**
  - `npm run x` vira `pnpm x`, `npx` vira `pnpm dlx`, `npm ci` vira `pnpm install --frozen-lockfile` e `package-lock.json` vira `pnpm-lock.yaml`;
  - os comandos de produção passam a `node dist/database/migrate.cli.js` e `node dist/users/users.cli.js <email>`: glossário ("Passo de release"), `reference/banco-de-dados.md`, `how-to/promover-usuario-a-admin.md` e `how-to/rodar-a-imagem-de-producao.md`;
  - o `how-to/comecar-um-projeto-a-partir-do-template.md` explica como instalar o pnpm 12.26.0 sem Corepack, que o Node 26 não traz mais;
  - menções históricas no CHANGELOG e nos ADRs antigos não mudam.
- **`AGENTS.md`:**
  - os comandos passam a usar pnpm;
  - nas fontes de consulta, a skill `drizzle` entra como fonte oficial para o Drizzle;
  - o comando de instalação das skills do Nest vira `pnpm dlx @nestjs/skills add --agent claude`.
- **`CONTRIBUTING.md`:** comandos com pnpm e o escopo `monorepo` (`package.json` da raiz, `pnpm-workspace.yaml`, `turbo.json` e lockfile).
- **`README.md`:** início rápido com pnpm.
- **Registro:** ADR 0016, "usar pnpm em vez de npm", com a skill `adr-writer`, e entrada no CHANGELOG.

### Pronto quando

- `pnpm install --frozen-lockfile` passa sem aviso de script bloqueado fora do `allowBuilds`.
- Lint, build, unit, int e e2e passam com `pnpm`.
- `docker build` e `test/image/smoke.sh` passam, e o pnpm instalado na imagem tem a versão do `devEngines`.
- O CI fica verde.
- Não sobra `package-lock.json` nem `npm run` em scripts, docs e CI, fora as menções históricas.

## PR 2: API em `apps/api` e documentação em `docs/api`

Título: `build(monorepo)!: move the API to apps/api`, com `BREAKING CHANGE:` sobre os caminhos novos, o comando de build da imagem e o `.env` em `apps/api/`.

Os arquivos que mudam de lugar são movidos com `git mv` e editados o mínimo possível. O merge é por squash, então o git só reconhece o `package.json` e o `Dockerfile` como movidos, e não como apagados e recriados, se o conteúdo deles mudar pouco. Antes do merge, `git diff -B -M --stat main` tem de mostrar os dois como renomeados. O `-B` é necessário porque a raiz continua com um `package.json`: sem ele, o git compara o da raiz com o antigo e mostra o de `apps/api` como arquivo novo. O `git log --follow` e o `git blame -C` seguem o histórico do mesmo jeito.

### Mudanças

**Código e configuração**

- **Mover para `apps/api/`:** `src/`, `test/`, `drizzle/`, `drizzle.config.ts`, `nest-cli.json`, `tsconfig.json`, `tsconfig.build.json`, `vitest.config.ts`, `.oxlintrc.json`, `.dependency-cruiser.cjs`, `Dockerfile`, `.env.example` e o `package.json`.
- **`apps/api/package.json`:**
  - `"name": "api"`;
  - sem `prettier` nem os scripts de formatação;
  - o `arch:graph` grava em `../../docs/api/reference/arquitetura.mmd`.
- **`package.json` da raiz (novo):**
  - `name`, `version`, `license`, `private`, `devEngines`, `scarfSettings` e o `prettier` em devDependencies;
  - scripts que delegam com `pnpm --filter api run <script>`: `build`, `test`, `test:int`, `test:e2e`, `start:dev`, `db:generate`, `db:migrate`, `db:migrate:release` e `users:promote`;
  - `lint` = `pnpm --filter api run lint && prettier --check .`, mais `format` e `format:check`.
- **`pnpm-workspace.yaml`:** acrescenta `packages: [apps/*, packages/*]`.
- **`.gitignore`:** `/node_modules`, `/dist`, `/build` e `/coverage` perdem a barra inicial e passam a valer em qualquer pasta. O `.env` já vale em qualquer pasta.
- **`.prettierignore`:** `apps/api/src/mail/templates/`.

**Ambiente local**

- **`.env`:** cada pessoa move o seu para `apps/api/.env`. O CHANGELOG avisa desse passo manual.
- **Portas do compose:** um `.env` na raiz passa a existir só para `POSTGRES_PORT`, `MAILPIT_SMTP_PORT` e `MAILPIT_UI_PORT`, e é opcional. O comentário do `docker-compose.yml` e o how-to de começar um projeto explicam isso.

**Imagem e CI**

- **`apps/api/Dockerfile`:** construído a partir da raiz (`docker build -f apps/api/Dockerfile .`).
  - O build copia `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` e `apps/api/package.json`, roda `pnpm install --frozen-lockfile`, copia os fontes de `apps/api`, roda `pnpm --filter api run build` e depois `pnpm deploy --filter api --prod /prod/api`.
  - O estágio final copia `/prod/api/node_modules`, `apps/api/dist`, `apps/api/package.json` e `apps/api/drizzle`.
- **`.dockerignore`:** a lista de permitidos passa a ter os caminhos de `apps/api/`.
- **`ci.yml`:** `docker build --file apps/api/Dockerfile --tag template-nest-ai .` e `bash apps/api/test/image/smoke.sh template-nest-ai`.
- **`dependabot.yml`:** o ecossistema `docker` passa a `directory: /apps/api`.
- **`apps/api/test/image/smoke.sh`:** o comentário de uso muda.

**Agentes**

- **`AGENTS.md` da raiz:** fica com o projeto, os comandos da raiz, o fluxo de entrega, a documentação, os commits, as fontes de consulta e o mapa dos apps.
- **`apps/api/AGENTS.md` (novo):** a seção Arquitetura de hoje, os comandos do app e o ponteiro para `docs/api/`.
- **`apps/api/CLAUDE.md` (novo):** só `@AGENTS.md`.
- **Skills do Nest:** as seis vão com `git mv` para `apps/api/.claude/skills/`. O comando de instalação vira `pnpm dlx @nestjs/skills add --dir apps/api/.claude/skills`.

**Documentação**

- **Reorganização de `docs/`:**

  | Destino | Documentos |
  |---|---|
  | `docs/api/reference/` | arquitetura (e `arquitetura.mmd`), autenticacao, autorizacao, banco-de-dados, configuracao, email, organizacoes, pipeline-http, saude, tarefas, testes, usuarios |
  | `docs/api/how-to/` | os 16 how-tos que não estão na linha `docs/how-to/` abaixo |
  | `docs/api/explanation/` | arquitetura-modular, estrategia-de-testes |
  | `docs/api/tutorials/` | conhecer-o-template |
  | `docs/reference/` | entrega |
  | `docs/how-to/` | comecar-um-projeto-a-partir-do-template, configurar-o-repositorio-no-github |
  | `docs/explanation/` | desenvolvimento-com-ia |
  | ficam onde estão | `adr/`, `product/`, `glossario.md`, `CHANGELOG.md` |

- **Links:** são corrigidos em `docs/`, `README.md`, `REVIEW.md`, `AGENTS.md`, `CONTRIBUTING.md`, no comentário do `.dependency-cruiser.cjs` e nos comentários de código que citam `docs/`.
- **Caminhos citados:** onde os docs citam um caminho do repositório, `src/...` vira `apps/api/src/...`, inclusive na tabela de identidade do how-to de começar um projeto.
- **Glossário:** entram **Monorepo** e **App** (veja [Termos do glossário](#termos-do-glossário)), e as entradas que citam caminhos passam a usar `apps/api/`.
- **`CONTRIBUTING.md`:** o escopo de commit passa a ser "a pasta de `apps/api/src/`".
- **Registro:** ADR 0017, "organizar o repositório como monorepo com Turborepo". Ele registra as alternativas descartadas (Nx, subtree, fork, esperar) com as razões do relatório. Mais a entrada no CHANGELOG.

### Pronto quando

- Lint, build, unit, int e e2e passam, rodados da raiz.
- `docker build -f apps/api/Dockerfile .` e o `smoke.sh` passam.
- `docker compose up -d` e `pnpm start:dev` sobem a API lendo `apps/api/.env`.
- `remark --use <caminho do remark-validate-links> --quiet --frail docs README.md REVIEW.md AGENTS.md CONTRIBUTING.md apps/api/AGENTS.md` não acha link quebrado, com `remark-cli` e `remark-validate-links` instalados numa pasta fora do repositório. `pnpm dlx remark-cli` não serve: instala só o `remark-cli`, e o remark procura o plugin a partir da pasta do repositório.
- Uma sessão do Claude Code aberta na raiz carrega `apps/api/AGENTS.md` e as skills do Nest ao tocar um arquivo de `apps/api`.
- `git diff -B -M --stat main` mostra `package.json` e `Dockerfile` como renomeados.

## PR 3: Turborepo

Título: `build(monorepo): run tasks with Turborepo`. Não é uma quebra: os comandos da raiz continuam com os mesmos nomes.

### Mudanças

**Configuração do turbo**

- **`package.json` da raiz:**
  - `turbo` em devDependencies com versão exata (`2.11.13`);
  - `build`, `test`, `test:int` e `test:e2e` passam a `turbo run <task>`;
  - `lint` passa a `turbo run lint check-types lint:arch && prettier --check .`;
  - `dev` passa a `turbo run dev --env-mode=loose`;
  - `db:*`, `db:migrate:release`, `users:promote` e `start:dev` continuam com `pnpm --filter api`.
- **`turbo.json` (novo):** veja [Arquivos de referência](#arquivos-de-referência).
- **`apps/api/package.json`:**
  - `lint:code`, `lint:types` e `lint:arch` viram as tasks `lint` (oxlint), `check-types` (`tsc --noEmit`) e `lint:arch` (depcruise);
  - entra `dev`, igual ao `start:dev`.
- **`.gitignore`:** acrescenta `.turbo/`.

**Imagem e CI**

- **`apps/api/Dockerfile`:**
  - ganha um estágio `prune` que roda `pnpm dlx turbo@<versão> prune api --docker`, com a versão lida de `devDependencies.turbo`;
  - o build instala a partir de `out/json/`, copia `out/full/` e segue como no PR 2.
- **`ci.yml`:**
  - `TURBO_TELEMETRY_DISABLED: 1` no `env` do workflow;
  - os passos `pnpm turbo run lint`, `check-types`, `lint:arch` e `build`, mais `pnpm format:check`;
  - a matriz de testes com `pnpm turbo run test`, `test:int` e `test:e2e`;
  - o comentário "a script added to `lint` must be added here" passa a falar das tasks.

**Agentes**

- **Skill do Turborepo:** instalada com `DO_NOT_TRACK=1 pnpm dlx skills add vercel/turborepo --agent claude-code --skill turborepo -y`. Cria `.claude/skills/turborepo/` e o `skills-lock.json`, os dois no git.
- **`AGENTS.md`:** a skill `turborepo` entra nas fontes de consulta para a configuração do monorepo.
- **`agentGuidance`:** fica fora do `turbo.json`, desligado.

**Documentação**

- **`docs/reference/monorepo.md` (novo):**
  - layout, o que fica na raiz e o que fica no app;
  - tasks do `turbo.json`;
  - regras de ambiente: estrito com cache, `dev` frouxo e `db:*` pelo pnpm;
  - cache local;
  - onde ficam as skills, incluindo a exceção do Drizzle;
  - como adicionar uma dependência, incluindo o caso de uma que traga script de instalação (`allowBuilds`);
  - como desligar a telemetria do turbo na máquina local.
- **`docs/api/how-to/adicionar-variavel-de-ambiente.md`:**
  - uma variável que os testes leem vai no `test.env` do `vitest.config.ts`, como hoje;
  - uma variável de ferramenta que uma task com cache precisa ler vai no `passThroughEnv` do `turbo.json`.
- **Glossário:** entra **Task**.
- **CHANGELOG:** uma entrada para o PR.

### Pronto quando

- `pnpm lint`, `pnpm build`, `pnpm test`, `pnpm test:int` e `pnpm test:e2e` rodam pelo turbo.
- A segunda execução de `pnpm build` mostra `FULL TURBO`.
- int e e2e passam no WSL e no CI.
- A imagem com `turbo prune` passa no `smoke.sh`.
- Um PR só de docs continua pulando os jobs.
- O Ctrl-C em `pnpm dev` não deixa o `nest --watch` órfão, ou a saída de [Riscos](#riscos-e-verificações) está documentada.

## Arquivos de referência

Versões do teste. Os comentários finais saem no PR que cria cada arquivo.

**`turbo.json`** (PR 3)

```json
{
  "$schema": "https://turborepo.dev/schema.json",
  "tasks": {
    "build": { "dependsOn": ["^build"], "outputs": ["dist/**"] },
    "topo": { "dependsOn": ["^topo"] },
    "check-types": { "dependsOn": ["topo"] },
    "lint": { "dependsOn": ["^build"] },
    "lint:arch": {},
    "test": { "dependsOn": ["^build"] },
    "test:int": { "dependsOn": ["^build"], "cache": false, "passThroughEnv": ["TESTCONTAINERS_*"] },
    "test:e2e": { "dependsOn": ["^build"], "cache": false, "passThroughEnv": ["TESTCONTAINERS_*"] },
    "dev": { "cache": false, "persistent": true }
  }
}
```

Não há task para `db:*`, que roda direto pelo pnpm (decisão 25). `DOCKER_*` e `XDG_RUNTIME_DIR` já passam por padrão. O teste confirmou que o curinga `TESTCONTAINERS_*` funciona.

**`pnpm-workspace.yaml`** (PR 1 sem `packages`, PR 2 com)

```yaml
packages:
  - apps/*
  - packages/*

# Build scripts of dependencies, all denied: none is needed. ssh2 and
# cpu-features build optional native bindings (Testcontainers falls back to
# JavaScript), protobufjs only prints a version warning and @scarf/scarf
# sends install analytics.
allowBuilds:
  '@scarf/scarf': false
  cpu-features: false
  protobufjs: false
  ssh2: false

# The official Drizzle skill, linked into .claude/skills/drizzle.
permissions:
  drizzle-kit:
    skills: true
```

**`apps/api/Dockerfile`** (PR 3; o PR 2 é o mesmo sem o estágio `prune`)

```dockerfile
FROM node:26.14.0-slim AS node

# pnpm at the version of devEngines.packageManager in the root package.json.
FROM node AS base
WORKDIR /app
RUN --mount=type=bind,source=package.json,target=/tmp/package.json \
    npm install --global "pnpm@$(node -p "require('/tmp/package.json').devEngines.packageManager.version")"

FROM base AS prune
COPY . .
RUN pnpm dlx "turbo@$(node -p "require('./package.json').devDependencies.turbo")" prune api --docker

FROM base AS build
COPY --from=prune /app/out/json/ .
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --store-dir /var/cache/pnpm --frozen-lockfile
COPY --from=prune /app/out/full/ .
RUN pnpm --filter api run build
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm deploy --store-dir /var/cache/pnpm --filter api --prod /prod/api

FROM node
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /prod/api/node_modules ./node_modules
COPY --from=build /app/apps/api/dist ./dist
COPY apps/api/package.json ./
COPY apps/api/drizzle ./drizzle
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
```

## Riscos e verificações

| Risco | Como verificar | Se falhar |
|---|---|---|
| A imagem com pnpm nunca foi construída, porque o Docker caiu no teste | `docker build` e `smoke.sh` no PR 1 | Corrigir no PR 1. É critério de pronto |
| O `npm install --global pnpm@12` pode não instalar o binário nativo do pnpm 12 | `pnpm --version` dentro do estágio base | Estágio `FROM ghcr.io/pnpm/pnpm:<versão>` com `COPY --from`, aceitando a versão em dois lugares |
| O lockfile tem dois documentos, e uma ferramenta que leia só o primeiro não vê as dependências | O grafo de dependências do GitHub lista os pacotes depois do merge do PR 1 | `pmOnFail: ignore` no `pnpm-workspace.yaml`, com o lockfile regerado, conferindo que o install do CI passa |
| O Ctrl-C em `pnpm dev` pode deixar o `nest --watch` órfão (no teste, um SIGTERM deixou) | Ctrl-C num terminal real no PR 3 | Documentar `pnpm start:dev` como o comando da API sozinha |
| O `remark-validate-links` pode gerar âncoras com acento diferentes das do GitHub | Conferir uma âncora com acento conhecida (`#limite-de-requisições`) antes de confiar no resultado | Conferir as âncoras com acento à mão |
| O squash pode juntar mudanças demais e o git deixa de ver os arquivos como renomeados | `git diff -B -M --stat main` no PR 2 | Separar edições de conteúdo num PR seguinte |
| O Docker Desktop no WSL caiu com o swap quase cheio ao rodar testes e build juntos | — | Rodar a imagem e as suítes com containers em momentos separados |

## Evolução prevista

| O quê | Gatilho | Mudança |
|---|---|---|
| `--affected` no CI | O segundo app no repositório | Checkout com `fetch-depth: 0` e `filter: blob:none`. A base do PR passada ao turbo (`TURBO_SCM_BASE`). `--affected` em cada passo `turbo run`. O job `ci-passed` continua aceitando jobs pulados só nos casos de hoje |
| Cache remoto | O segundo app, ou o CI passar de 10 minutos | Comparar `actions/cache` da `.turbo` com o Vercel Remote Cache, num ADR |
| Catálogos do pnpm e protocolo `workspace:` | Um segundo pacote que compartilhe dependências com a API ou dependa dela | `catalog:` no `pnpm-workspace.yaml` e `workspace:*` nas dependências internas |
| Skill `add` do Turborepo | A spec do front | `pnpm dlx skills add vercel/turborepo --skill add` |
| `docs/web/` e escopos de commit do front | A spec do front | Mesma forma de `docs/api/`. A spec decide como diferenciar escopos iguais nos dois apps |
| Checagem de links permanente | Um link quebrado chegar à `main` | `remark-validate-links` como devDependency, script `lint:docs` e um job que rode também em PRs só de docs |

## Termos do glossário

Entram no PR indicado, no `docs/glossario.md`:

- **App** (PR 2): pacote de `apps/` que gera um artefato implantável. Hoje só `api`. _Não confundir_ com a aplicação, que é a API em execução.
- **Monorepo** (PR 2): este repositório, com seus apps e pacotes num só git e num só lockfile, e as tasks rodadas pelo Turborepo.
- **Task** (PR 3): script de um pacote que o Turborepo roda na ordem das dependências e guarda em cache, declarado em `turbo.json` (`build`, `lint`, `test`...). _Evitar_: tarefa, que é o registro da feature `tasks`.

Muda no PR 1: **Passo de release** passa a citar `node dist/database/migrate.cli.js`.
