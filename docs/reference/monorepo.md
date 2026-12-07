# Monorepo

Referência de como o repositório é organizado e de como os comandos rodam: o que fica na raiz e o que fica em cada app, as portas, as tasks do Turborepo, as regras de ambiente, o cache, as skills dos agentes e as dependências. O porquê está no [ADR 0016](../adr/0016-usar-pnpm-em-vez-de-npm.md) (pnpm) e no [ADR 0017](../adr/0017-organizar-o-repositorio-como-monorepo-com-turborepo.md) (monorepo com Turborepo).

## Layout

Os apps ficam em `apps/` e os pacotes compartilhados, quando existirem, em `packages/`; o `pnpm-workspace.yaml` declara as duas pastas. Hoje há um app, `api`.

| Onde | O que fica |
|---|---|
| Raiz | O que vale para o repositório inteiro: `package.json` (scripts, Prettier, turbo e a versão do pnpm), `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `turbo.json`, `.nvmrc`, `.prettierrc`, `.gitignore`, `.dockerignore`, `docker-compose.yml`, `.github/`, `docs/` e os arquivos dos agentes (`AGENTS.md`, `CLAUDE.md`, `.claude/skills/`). |
| `apps/api/` | O que só a API usa: `src/`, `test/`, `drizzle/`, o `package.json` com as dependências e os scripts dela, o `Dockerfile`, o `.env`, o `turbo.json` do app, o `openapi.json` gerado, as configurações (Nest CLI, TypeScript, Vitest, Drizzle Kit, oxlint, dependency-cruiser) e os arquivos dos agentes do app (`AGENTS.md`, `CLAUDE.md`, `.claude/skills/`). |

O `Dockerfile` fica no app, mas é construído a partir da raiz; veja [Entrega](entrega.md#imagem-de-produção). O `docker-compose.yml` lê um `.env` opcional na raiz, só para as portas; a API lê o `apps/api/.env`.

## Portas

Cada app escuta numa porta padrão própria, para que todos rodem juntos na mesma máquina.

| App | Porta padrão | Como mudar |
|---|---|---|
| `api` | `4000` | `PORT`, no `apps/api/.env`; veja [Configuração](../api/reference/configuracao.md) |

- Front na faixa 3xxx, back na faixa 4xxx.
- Um app novo pega a próxima porta livre da faixa dele.
- A regra vale também para as portas de teste: o [teste de fumaça](entrega.md#teste-de-fumaça) da imagem da API publica o container na `4900` do host.

## Comandos da raiz

| Comando | Como roda |
|---|---|
| `pnpm build`, `pnpm test`, `pnpm test:int`, `pnpm test:e2e` | `turbo run <task>`: a [task](#tasks) de mesmo nome, em todos os pacotes que a têm. |
| `pnpm lint` | `turbo run lint check-types lint:arch`, as três em paralelo, e depois `prettier --check .`, que vale para o repositório inteiro. |
| `pnpm dev` | `turbo run dev --env-mode=loose`: a task `dev` de todos os apps. Hoje é a API em watch. |
| `pnpm start:dev` | `pnpm --filter api run start:dev`: só a API em watch, sem o turbo. |
| `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:migrate:release`, `pnpm users:promote` | `pnpm --filter api run <script>`, sem o turbo; veja [Ambiente](#ambiente). |
| `pnpm openapi` | `turbo run openapi`: constrói a API e regrava o `apps/api/openapi.json`; veja [Documento versionado](../api/reference/pipeline-http.md#documento-versionado). |
| `pnpm format`, `pnpm format:check`, `pnpm lint:docs` | Direto na raiz: Prettier e a checagem de links da documentação. |

Nos comandos que rodam pelo turbo, o argumento do script vai depois de `--`: `pnpm test -- <arquivo>`. Sem o `--`, o turbo lê o argumento como o nome de outra task e falha. Pelo filtro o `--` não é necessário (`pnpm --filter api test <arquivo>`); veja [Testes](../api/reference/testes.md#outros-comandos).

Num terminal interativo, o turbo mostra as tasks na interface `tui` (`"ui": "tui"` no `turbo.json`): a lista de tasks de um lado e o log da selecionada do outro; `m` lista os atalhos. Sem terminal, como no CI, a saída é o log corrido. Para o log corrido num comando só: `pnpm turbo run <task> --ui=stream`.

O Ctrl-C em `pnpm dev` encerra o turbo, o watcher do Nest e a aplicação.

Um script que só existe num app roda com o filtro, de qualquer pasta: `pnpm --filter api <script>`. Uma task roda sozinha do mesmo jeito (`pnpm --filter api lint:arch`), sem cache, ou pelo turbo (`pnpm turbo run lint:arch`), com cache.

## Tasks

As tasks são declaradas no `turbo.json` da raiz, e a que só um app tem, no [`turbo.json` do app](#configuração-de-pacote). O turbo roda, em cada pacote, o script do `package.json` com o nome da task. O arquivo não tem comentários, porque é JSON puro e o editor os marca como erro: o porquê de cada task está nesta página.

| Task | Script no app `api` | Depende de | Cache |
|---|---|---|---|
| `build` | `nest build` | `build` dos pacotes de que o app depende | sim; guarda `dist/` |
| `lint` | `oxlint --type-aware src/ test/` | `build` dos pacotes de que o app depende | sim |
| `check-types` | `tsc --noEmit` | `topo` | sim |
| `lint:arch` | `depcruise src test` | nada | sim |
| `test` | `vitest run --project unit` | `build` dos pacotes de que o app depende | sim |
| `test:int` | `vitest run --project int` | `build` dos pacotes de que o app depende | não |
| `test:e2e` | `vitest run --project e2e` | `build` dos pacotes de que o app depende | não |
| `dev` | `nest start --watch \| pino-pretty` | nada | não; é persistente |
| `openapi` | `node dist/openapi.cli.js` | `build` do próprio app | sim; guarda `openapi.json` |

- `topo` não tem script: existe para que `check-types` refaça o trabalho quando o fonte de um pacote de que o app depende muda, sem construir esse pacote.
- Com um app só e nenhum pacote em `packages/`, as dependências entre pacotes ainda não têm efeito. Elas já estão declaradas para o segundo pacote.
- `test:int` e `test:e2e` sobem um PostgreSQL em container: o resultado depende de mais do que os arquivos, e por isso nunca vem do cache.
- O turbo não falha quando nenhum pacote tem o script de uma task: ele termina com sucesso sem rodar nada. Ao renomear um script que é uma task, confira que o nome no `package.json` do app, no `turbo.json`, no script da raiz e no CI é o mesmo.
- A `openapi` depende do `build` do próprio app, sem `^`, porque o script roda o `dist/`. O `apps/api/openapi.json` é rastreado pelo git e, por isso, também é entrada do `build` e da própria `openapi`: quando o comando regrava um arquivo desatualizado, o hash das duas muda, e o cache só volta na execução seguinte.
- Uma task nova entra no `turbo.json` e, se fizer parte do lint, no script `lint` da raiz e num passo do [CI](entrega.md#jobs).

### Configuração de pacote

Um app pode ter um `turbo.json` próprio, que estende o da raiz com `"extends": ["//"]`. O primeiro é o `apps/api/turbo.json`, que declara a task `openapi`.

- Vai para o `turbo.json` do app a task que só ele tem, e a configuração de uma task da raiz que só nele é diferente. Uma task declarada na raiz entra no grafo de todo pacote: com a `openapi` lá e `dependsOn: ["build"]`, `turbo run openapi` rodaria o `build` de todos os apps.
- Os campos de lista (`dependsOn`, `outputs`, `inputs`, `env`, `passThroughEnv`) substituem os da raiz, e não se somam a eles. Para somar, o primeiro item da lista é `"$TURBO_EXTENDS$"`.

### Arquivo gerado e versionado

O `apps/api/openapi.json` é gerado por uma task e, mesmo assim, fica no git. O exemplo de geração de código da documentação do Turborepo faz o contrário: gera sem versionar, numa task da qual o `build` depende. Aqui o arquivo é versionado por dois motivos:

- o diff dele mostra na revisão o que a mudança altera no contrato da API;
- quem consome o contrato não precisa construir a API para tê-lo, nem outro app do monorepo, nem um front em outro repositório.

O custo é o arquivo poder ficar para trás do código. O [CI](entrega.md#jobs) cobre isso: regenera o arquivo e falha se ele diferir do commitado.

## Ambiente

O turbo roda as tasks no modo estrito: a task só recebe as variáveis de ambiente declaradas para ela no `turbo.json` (`env`, `passThroughEnv`), mais as que o turbo deixa passar por padrão, como `PATH`, `HOME`, `CI` e `DOCKER_*`. O resto do ambiente do shell não chega ao script.

| Comando | Modo | Consequência |
|---|---|---|
| `build`, `lint`, `check-types`, `lint:arch`, `test`, `openapi` | Estrito, com cache | Nenhum lê variável do shell. Os testes recebem os valores do campo `env` de `apps/api/vitest.config.ts`. |
| `test:int`, `test:e2e` | Estrito, sem cache | Recebem `TESTCONTAINERS_*` do shell, pelo `passThroughEnv`: é como se configura o Testcontainers (host do Docker, Ryuk). |
| `pnpm dev` | Frouxo (`--env-mode=loose`) | A API recebe todo o ambiente do shell, além do `apps/api/.env`. |
| `db:*`, `db:migrate:release`, `users:promote`, `start:dev` | Sem turbo | Rodam por `pnpm --filter api` e recebem todo o ambiente do shell. |

Os comandos de banco não são tasks de propósito. No modo estrito, um `DATABASE_URL` definido no shell não chegaria ao Drizzle Kit, que leria o do `apps/api/.env` e migraria outro banco.

Uma variável de ferramenta que uma task precisa ler do shell entra no `passThroughEnv` dessa task; veja [Adicionar uma variável de ambiente](../api/how-to/adicionar-variavel-de-ambiente.md#variável-que-uma-task-lê-do-shell).

## Cache

O cache é local: fica em `.turbo/cache/`, na raiz, e os logs de cada task em `apps/api/.turbo/`. As duas pastas estão no `.gitignore`. Não há cache remoto.

- O hash de uma task leva em conta os arquivos do pacote que o git rastreia, o `package.json` e as dependências do pacote no `pnpm-lock.yaml`, o `turbo.json` e a configuração da task. Um arquivo ignorado pelo git, como o `apps/api/.env`, não entra no hash.
- Das variáveis de ambiente, só as declaradas em `env` entram no hash. As de `passThroughEnv` chegam ao script, mas mudar o valor delas não refaz a task. Hoje nenhuma task declara `env`.
- Quando nada disso mudou, o turbo repete a saída gravada e restaura os arquivos da task (`dist/`, no `build`) sem rodar o script. Se todas as tasks do comando vieram do cache, a última linha mostra `FULL TURBO`.
- Para rodar de novo ignorando o cache: `pnpm turbo run <task> --force`.
- Apagar `.turbo/` é seguro: a próxima execução roda tudo.

## Skills dos agentes

| Pasta | Skills | Como chegam |
|---|---|---|
| `.claude/skills/` | `adr-writer`, `documentation-writer`, `mermaid-diagrams` | No git. |
| `.claude/skills/` | `turborepo` | No git, instalada com `DO_NOT_TRACK=1 pnpm dlx skills add vercel/turborepo --agent claude-code --skill turborepo -y`; o `skills-lock.json` da raiz registra a origem. O mesmo comando a atualiza. |
| `.claude/skills/` | `drizzle` | Fora do git: link que o `pnpm install` cria para a skill que vem no `drizzle-kit` instalado, aprovada em `permissions` no `pnpm-workspace.yaml`. |
| `apps/api/.claude/skills/` | `nestjs`, `nestjs-auth`, `nestjs-data`, `nestjs-feature`, `nestjs-production`, `nestjs-testing` | No git. O comando que as instala e atualiza está no [`AGENTS.md`](../../AGENTS.md#fontes-de-consulta). |

A skill `turborepo` não traz a documentação: ela manda ler a que vem no pacote instalado, em `node_modules/turbo/docs/`, que é a da versão em uso.

A regra é a do layout: na raiz, as skills que servem ao repositório inteiro; no app, as que só ele usa, para que uma sessão em outro app não as carregue. A skill `drizzle` é a exceção: é da API, mas o pnpm só cria o link na raiz.

O `agentGuidance` do turbo, que escreveria instruções no `AGENTS.md`, não está ligado no `turbo.json`: a skill `turborepo` aponta para a mesma documentação.

## Dependências

Um lockfile só, o `pnpm-lock.yaml` da raiz, vale para todos os pacotes.

| Para | Comando |
|---|---|
| Adicionar uma dependência à API | `pnpm --filter api add <pacote>` (`-D` para `devDependencies`) |
| Adicionar uma ferramenta do repositório inteiro | `pnpm add -w -D <pacote>` |
| Instalar pelo lockfile, sem alterá-lo | `pnpm install --frozen-lockfile` |

- O `node_modules` é isolado: um pacote só importa o que o próprio `package.json` declara. Uma dependência da API entra no `apps/api/package.json`, não no da raiz.
- Os scripts de instalação das dependências não rodam sem aprovação. Quando uma dependência nova traz um, o `pnpm install` avisa: decida no `allowBuilds` do `pnpm-workspace.yaml`, com `true` se o pacote precisa do script para funcionar ou `false` se não precisa, e explique no comentário o que o script faz. Hoje os quatro que existem estão negados.
- O `turbo` tem versão exata no `package.json` da raiz, sem `^`: o `apps/api/Dockerfile` lê a versão de lá para instalar o turbo que roda o `turbo prune`, e ela precisa ser a do lockfile. O Dependabot a atualiza.
- Antes de adicionar uma biblioteca, siga as fontes de consulta do [`AGENTS.md`](../../AGENTS.md#fontes-de-consulta).

## Telemetria do turbo

O turbo envia dados anônimos de uso. No CI e no build da imagem ela está desligada, por `TURBO_TELEMETRY_DISABLED=1`. Na sua máquina a escolha é sua; para desligar:

```bash
pnpm turbo telemetry disable   # grava a escolha na configuração do seu usuário
pnpm turbo telemetry status
```

As variáveis `TURBO_TELEMETRY_DISABLED=1` e `DO_NOT_TRACK=1`, no ambiente do shell, têm o mesmo efeito.
