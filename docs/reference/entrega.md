# Entrega

Referência de como o código chega à produção: o workflow do GitHub Actions que verifica cada pull request e cada tag de versão, o lançamento de uma versão, as imagens Docker da API e do web e o Dependabot, que propõe as atualizações de dependências.

## Quando o CI roda

O workflow `CI`, em `.github/workflows/ci.yml`, roda lint, regras de arquitetura, formatação, build, a checagem de links da documentação, as três camadas de teste e as [jornadas](#jornadas); numa tag de versão, também as imagens Docker dos dois apps.

| Evento | Por quê |
|---|---|
| `pull_request`, para qualquer branch de destino | Verifica a mudança antes do merge. |
| `push` na `main` | Mostra o estado da `main` e grava o cache do pnpm que os pull requests reaproveitam. |
| `push` de uma tag `v*` (`v0.2.0`) | Verifica a versão que vai ser lançada, inclusive as imagens Docker. |

Um push novo num pull request cancela a execução anterior do mesmo pull request. Na `main`, cada push termina a sua execução.

O workflow só lê o repositório (`permissions: contents: read`) e não guarda a credencial do Git depois do checkout.

### Pull request só de documentação

Um pull request cujos arquivos estão todos em `docs/` ou terminam em `.md` (em qualquer pasta) não roda lint, build nem testes: esses jobs aparecem como pulados e `CI passed` passa. O job `Docs links` roda mesmo assim. Basta um arquivo fora dessa regra (código, `package.json`, o próprio workflow) para tudo rodar. Na dúvida, por exemplo num erro do Git ao comparar os arquivos, tudo roda.

O workflow roda mesmo assim, só para decidir isso: uma verificação obrigatória que nunca é reportada deixa o pull request esperando para sempre, que é o que aconteceria com um filtro de caminhos (`paths-ignore`) no workflow.

A regra vale só para pull requests. Um push na `main` ou de uma tag roda sempre lint, build e testes.

### Só o que foi afetado

Num pull request que só muda arquivos de `apps/`, de `packages/` e da documentação, os jobs de lint, build e teste rodam as tasks só dos pacotes afetados, com o `--affected` do turbo: um pull request que só muda `apps/api/` não roda as tasks do web, e o contrário. O job de um app não afetado começa mesmo assim, não roda teste nenhum e passa: com só a API mudada, as partes do e2e do web; com só o web mudado, `Test (e2e api)`. A exceção é `Test (journey)`, que roda sempre: as [jornadas](#jornadas) usam os dois apps.

Quem decide é a saída `affected` do job `Detect changes`:

| `affected` | Quando | O que roda |
|---|---|---|
| `true` | Pull request em que todo arquivo mudado está em `apps/`, em `packages/`, em `docs/` ou termina em `.md` | As tasks dos pacotes que o turbo marca como afetados |
| `false` | Pull request que muda qualquer outro arquivo: o `package.json` da raiz, o `pnpm-workspace.yaml`, o workflow, outro arquivo da raiz | Tudo |
| `false` | Todo push, na `main` ou de uma tag | Tudo |

- O turbo marca um pacote como afetado quando um arquivo dele mudou, quando uma dependência dele mudou no `pnpm-lock.yaml`, ou quando mudou o `turbo.json` da raiz ou o `.nvmrc`, que é [dependência global](monorepo.md#cache). Uma dependência acrescentada só a um app afeta só esse app.
- O turbo não vê como mudança de pacote o workflow, nem os outros arquivos da raiz. Por isso a regra é a mais simples: fora de `apps/`, `packages/` e da documentação, tudo roda.
- Com `affected=true`, o checkout traz o histórico inteiro, sem o conteúdo dos arquivos (`fetch-depth: 0` e `filter: blob:none`), e a variável `TURBO_SCM_BASE` leva o commit da base do pull request. Sem ela, o turbo procura a ref `main`, que o checkout não cria, e trata todos os pacotes como afetados.
- O `format:check` e o passo `OpenAPI document is up to date` valem sempre para o repositório inteiro.
- Na dúvida, por exemplo num erro do Git ao comparar os arquivos, tudo roda.

### Imagem Docker só na tag

O job `Docker image` roda só no push de uma tag `v*`, uma vez para cada app (`Docker image (api)` e `Docker image (web)`). Num pull request e na `main` ele aparece como pulado, e `CI passed` passa sem ele. É o job mais lento, e as imagens só são usadas num lançamento.

A consequência: um `Dockerfile` quebrado, ou uma dependência que falta na imagem, só aparece na tag, depois do merge. Quem mexe num `Dockerfile`, no `Dockerfile.dockerignore` ao lado dele ou nos comandos de release roda o teste de fumaça do app ([API](#teste-de-fumaça), [web](#teste-de-fumaça-do-web)) na própria máquina antes do merge. Um pull request do Dependabot que troca a imagem base também não é testado pelo CI.

## Jobs

Cada job roda num runner `ubuntu-latest` próprio. Num pull request com [`affected=true`](#só-o-que-foi-afetado), cada `pnpm turbo run` da tabela leva `--affected`, menos o das jornadas. `Lint and build` e as camadas de teste esperam `Detect changes` e rodam em paralelo; `Docs links` não espera. Os três rodam com o pnpm da versão de `devEngines.packageManager` do `package.json` da raiz (instalado pela action `pnpm/action-setup`), o Node.js da versão de `.nvmrc` e as dependências instaladas por `pnpm install --frozen-lockfile`, que falha se o `pnpm-lock.yaml` não bater com o `package.json`. `Docker image` não espera `Detect changes` nem instala o Node.js: o build acontece dentro do `docker build`.

| Job (nome da verificação) | Passos | Prazo |
|---|---|---|
| `Detect changes` | Decide se o pull request é [só de documentação](#pull-request-só-de-documentação); se for, os jobs de lint, build e teste são pulados. Decide também se eles rodam [só o que foi afetado](#só-o-que-foi-afetado) | 5 min |
| `Lint and build` | `pnpm turbo run lint`, `check-types` e `lint:arch` do mesmo jeito, `pnpm run format:check` e `pnpm turbo run build`, um passo cada, nessa ordem, nos dois apps. Por último, o passo `OpenAPI document is up to date` | 15 min |
| `Docs links` | `pnpm run lint:docs`, em todo pull request, inclusive no que é só de documentação | 10 min |
| `Test (unit)` | `pnpm turbo run test`, nos dois apps | 20 min |
| `Test (int)` | `pnpm turbo run test:int`, com o Docker do runner | 20 min |
| `Test (e2e api)` | `pnpm turbo run test:e2e --filter=api`, com o Docker do runner e sem navegador | 20 min |
| `Test (e2e web 1/4)` a `Test (e2e web 4/4)` | Instala o Chromium do Playwright e roda uma das [quatro partes](#partes-do-e2e-do-web) dos e2e do web, no navegador: `pnpm turbo run test:e2e --filter=web -- --shard=1/4`, e assim até `4/4` | 20 min cada |
| `Test (journey)` | Instala o Chromium do Playwright e roda as [jornadas](#jornadas), com o Docker do runner: `pnpm turbo run test:journey` | 20 min |
| `Docker image (api)`, `Docker image (web)` | Só [numa tag](#imagem-docker-só-na-tag), um por app e um sem interromper o outro: `docker build` da imagem de produção, sem publicá-la, e o teste de fumaça nela | 15 min |
| `CI passed` | Espera os jobs acima e falha se algum deles falhou, foi cancelado ou foi pulado quando devia rodar: lint e testes só podem ser pulados num pull request só de documentação, e a imagem, fora de uma tag | 5 min |

- No job `Lint and build`, o primeiro passo que falha interrompe os seguintes. O nome do passo mostra qual verificação falhou: `Lint`, `Type-check`, `Architecture rules`, `Format`, `Build` ou `OpenAPI document is up to date`.
- Os jobs de teste não se interrompem: uma camada ou uma parte do e2e que falha não cancela as outras, e o resultado de cada uma aparece.
- `CI passed` é a verificação a exigir nas regras da branch. Um job acrescentado ao workflow entra no `needs` dela. Não exija os outros jobs: num pull request só de documentação eles são pulados, e os jobs de matriz pulados aparecem com o nome literal, `Test (${{ matrix.layer }})` e `Docker image (${{ matrix.app }})`, sem a camada nem o app; uma regra que exigisse `Test (unit)` deixaria esse pull request esperando para sempre. Veja [Configurar o repositório no GitHub](../how-to/configurar-o-repositorio-no-github.md).

Os quatro passos de lint são o que `pnpm lint` roda: as três [tasks](monorepo.md#tasks) de lint de cada app e a formatação, que vale para o repositório inteiro. Uma task acrescentada ao `lint` precisa ganhar o seu passo no workflow; sem isso, ela roda na máquina do desenvolvedor e não no CI.

O passo `OpenAPI document is up to date` roda `pnpm turbo run generate`, que regrava o `apps/api/openapi.json` e os tipos do web em `apps/web/src/lib/api/schema.d.ts`, e depois `git diff --exit-code` nos dois arquivos. Se um deles diferir do commitado, o passo falha e mostra o diff: rode `pnpm generate` e commite os arquivos. Veja [Documento versionado](../api/reference/pipeline-http.md#documento-versionado) e [Cliente da API](../web/reference/cliente-da-api.md#gerar-os-tipos).

Nas partes do e2e do web e nas jornadas, e só nelas, o passo `Install the browser of Playwright` roda `pnpm --filter web exec playwright install --with-deps --only-shell chromium`: só o shell headless do Chromium, com as bibliotecas do sistema. Os navegadores não ficam em cache: restaurá-los leva quase o mesmo tempo que baixá-los, e as bibliotecas do sistema não entram em cache.

O turbo roda sem telemetria (`TURBO_TELEMETRY_DISABLED`) e sem cache entre execuções do workflow: cada runner começa sem a pasta `.turbo/`, e toda task roda.

O `pnpm lint:docs` verifica, com o `remark-validate-links`, se todo link relativo e toda âncora de título resolvem em `docs/`, no `README.md`, no `REVIEW.md`, no `CONTRIBUTING.md` e nos dois `AGENTS.md`; links para a web não são verificados. Ele fica fora do `pnpm lint`, num job próprio, para rodar também no pull request só de documentação.

Os comandos de cada camada de teste estão em [Testes da API](../api/reference/testes.md) e em [Testes do web](../web/reference/testes.md); as tasks de lint, em [Arquitetura da API](../api/reference/arquitetura.md) e em [Arquitetura do web](../web/reference/arquitetura.md).

### Partes do e2e do web

Os e2e do web são quase todo o tempo do CI e rodam um de cada vez. O CI os divide em quatro partes, os [shards](../glossario.md) do Playwright, cada uma num job. O `--shard=N/4` separa os testes por arquivo: um arquivo roda inteiro numa parte só, e as quatro somam a suíte.

Para rodar na própria máquina a parte que falhou, com o navegador [já instalado](../web/reference/testes.md#e2e):

```bash
pnpm build
pnpm --filter web test:e2e --shard=2/4
```

Não use na própria máquina o comando do CI, `pnpm turbo run test:e2e --filter=web -- --shard=2/4`: o argumento muda o hash do `web#build`, e cada parte ganha um build próprio no cache. O `.next/` fica com arquivos de builds diferentes, e os e2e seguintes falham sem motivo no código, com `failed-to-find-server-action` no log; veja [Build de outra branch](../web/reference/testes.md#e2e). No CI isso não acontece, porque cada runner começa sem `.next/` e sem cache.

O número de partes vem da matriz do job `test`, em `.github/workflows/ci.yml`, com uma entrada por parte. Para mudá-lo, acrescente ou tire entradas e troque o total em todas, no `layer` e no `args`: com um total diferente numa delas, um teste pode ficar fora de todas as partes, e o CI passa sem ele. Troque também os nomes na tabela acima e em [Testes do web](../web/reference/testes.md#no-ci).

### Jornadas

O job `Test (journey)` constrói os dois apps e roda as três [jornadas](../web/reference/testes.md#jornadas) com o build deles, um PostgreSQL, um servidor de email e um bucket em containers do Docker do runner. É uma entrada da matriz do job `test`: `CI passed` já depende dela.

Ele nunca leva `--affected`. A task é do pacote `web`, e num pull request que só muda `apps/api/` o turbo não a escolheria: as jornadas ficariam sem rodar justo quando a API muda. Quem tira o argumento é a variável `AFFECTED` do job.

## Lançamento

Uma versão é uma tag `v*` na `main`, com o número dado pelo SemVer; veja [`CONTRIBUTING.md`](../../CONTRIBUTING.md#versões).

1. O push da tag roda o CI inteiro, inclusive o job `Docker image` dos dois apps. Se um job falhar na tag, corrija na `main` e crie uma tag nova: a tag que falhou não deve virar lançamento.
2. O CI constrói as imagens só para testá-las, e não as publica.
3. Na plataforma, o [passo de release](#comandos) aplica as migrations uma vez por versão, antes de subir as instâncias novas. A API não aplica migrations ao subir.

## Imagem de produção

Cada app tem a sua imagem Docker, construída pelo `apps/<app>/Dockerfile`. Esta seção descreve primeiro a da API: como o `apps/api/Dockerfile` a constrói, o que ela contém, os comandos que roda e o teste que o CI faz nela. A do web está em [Imagem do web](#imagem-do-web). Para construir e rodar a imagem passo a passo, veja [Rodar a imagem de produção](../api/how-to/rodar-a-imagem-de-producao.md).

### Build

```bash
docker build -f apps/api/Dockerfile -t template-nest-ai .
```

O `apps/api/Dockerfile` tem cinco estágios e é construído a partir da raiz do repositório, que é o contexto do build. Só o último estágio vira a imagem.

| Estágio | O que faz |
|---|---|
| `node` | `node:26.14.0-slim`. Os outros estágios partem dele. |
| `base` | Instala o pnpm, na versão de `devEngines.packageManager` do `package.json` da raiz. `prune` e `build` partem dele. |
| `prune` | Instala o turbo, na versão de `devDependencies` do `package.json` da raiz, antes de copiar os fontes, e roda `turbo prune api --docker`: separa o que o app `api` precisa do monorepo em `out/json/` (os `package.json` e o lockfile reduzido) e `out/full/` (os fontes). |
| `build` | Copia `out/json/`, instala todas as dependências (`pnpm install --frozen-lockfile`), copia `out/full/`, compila com `pnpm --filter api run build` e separa o app com as dependências de produção em `/prod/api`, com `pnpm deploy --filter api --prod`. |
| final | Parte de `node`, sem o pnpm. Copia de `build` o `node_modules` de `/prod/api` e o `dist/`, mais `apps/api/package.json` e `apps/api/drizzle/`. |

- A versão exata do Node.js na linha `FROM` é a que o [Dependabot](#dependabot) atualiza. A versão maior acompanha a do `.nvmrc`.
- A camada da instalação só é refeita quando um `package.json` ou o lockfile muda: uma mudança só de código reaproveita as dependências já instaladas.
- As versões do pnpm e do turbo têm uma fonte só, o `package.json` da raiz: o `apps/api/Dockerfile` e o CI as leem de lá. A do turbo é exata; veja [Monorepo](monorepo.md#dependências). O `onFail` do campo é `warn`: o pnpm avisa quem roda outra versão, sem trocá-la nem falhar.
- O `pnpm-lock.yaml` tem dois documentos YAML: o primeiro guarda a versão do pnpm (`packageManagerDependencies`) e o segundo, as dependências do projeto. É o formato do pnpm 12 quando o projeto fixa a versão dele. Uma ferramenta que leia só o primeiro documento não vê dependência nenhuma; o Dependabot lê os dois.
- Os scripts de instalação das dependências não rodam: o `allowBuilds` do `pnpm-workspace.yaml` nega os seis que existem, e nenhum é necessário.
- Os pacotes opcionais das dependências são instalados: é por eles que uma dependência nativa entrega o binário de cada plataforma.
- O contexto do build é definido pelo `apps/api/Dockerfile.dockerignore`, que o BuildKit lê por estar ao lado do Dockerfile; não há `.dockerignore` na raiz, e cada imagem tem o seu. Ele é uma lista de permissão: só entram no contexto os arquivos de que o `apps/api/Dockerfile` precisa. Um pacote novo em `packages/` de que a API dependa precisa entrar na lista; sem isso, o `turbo prune` não o encontra. Nenhum `.env` entra.

### Conteúdo

| Caminho na imagem | Conteúdo |
|---|---|
| `/app/dist/` | O código compilado e os templates de email. |
| `/app/node_modules/` | As `dependencies` do `apps/api/package.json`, sem `devDependencies`. |
| `/app/package.json` | O `apps/api/package.json`. Marca o código como ESM (`"type": "module"`). |
| `/app/drizzle/` | As migrations, que o passo de release aplica. |

A imagem não tem o código-fonte, os testes, a documentação, o pnpm, o Drizzle Kit nem o Nest CLI. As [regras de arquitetura](../api/reference/arquitetura.md) reprovam o código de `apps/api/src/` que importa uma dependência de desenvolvimento, que faltaria aqui.

### Execução

| Item | Valor |
|---|---|
| Usuário | `node`, sem privilégios |
| `NODE_ENV` | `production`, definida na imagem |
| Porta | `4000` (`EXPOSE`), ou o valor de `PORT` |
| Comando padrão | `node dist/main.js` |

As outras variáveis vêm da plataforma que roda o container; a lista está em [Configuração](../api/reference/configuracao.md). Com uma variável inválida ou faltando, o processo termina com código 1 antes de escutar.

Com `NODE_ENV=production`, os logs saem em [JSON](../api/reference/pipeline-http.md#formato-do-log), a [documentação OpenAPI](../api/reference/pipeline-http.md#ligar-e-desligar) fica desligada e o [encerramento](../api/reference/saude.md#encerramento) espera 5 segundos.

### Comandos

A mesma imagem roda a API e os comandos de operação. Como ela não tem o pnpm, cada comando chama o `node` direto, e não um script do `package.json`. O comando vai depois do nome da imagem, com as mesmas variáveis de ambiente da API:

| Comando | O que faz |
|---|---|
| `node dist/main.js` | Sobe a API. É o comando padrão. |
| `node dist/database/migrate.cli.js` | Passo de release: aplica as migrations pendentes. Veja [Banco de dados](../api/reference/banco-de-dados.md#comandos). |
| `node dist/users/users.cli.js <email>` | Promove uma conta a `admin`. Veja [Usuários](../api/reference/usuarios.md#comando-userspromote). |

### Encerramento

O comando padrão está na forma exec e sem `pnpm` no meio: o processo `node` é o que recebe o `SIGTERM` da plataforma. Ele segue a sequência de [Saúde e encerramento](../api/reference/saude.md#encerramento) e termina com código 0.

Os comandos de operação, e a API antes de terminar de subir, não tratam sinais, e o PID 1 de um container ignora um sinal sem tratamento: Ctrl+C e `docker stop` só os param com `docker run --init`, que põe um processo init à frente do `node`.

### Teste de fumaça

```bash
bash apps/api/test/image/smoke.sh template-nest-ai
```

`apps/api/test/image/smoke.sh` roda a imagem contra um `postgres:19` num container e verifica o que só a imagem construída mostra:

| Verificação | Falha quando |
|---|---|
| Dois passos de release ao mesmo tempo | As migrations não aplicam só com as dependências de produção, ou as duas execuções aplicam a mesma migration. |
| O passo de release de novo, no banco já migrado | A execução sem migration pendente não é inócua. |
| O container sem variáveis de ambiente | A API sobe com ambiente inválido, ou termina sem citar as variáveis. |
| `GET /ready` e `GET /docs-json` respondem 200 | A API não sobe, não alcança o banco ou falta um pacote na imagem. O script liga `OPENAPI_ENABLED` para carregar também os pacotes do OpenAPI. |
| O processo roda como `node` | A imagem perde o `USER node`. |
| `docker stop` | O processo termina com código diferente de 0. |

O script precisa de Docker e de `curl`, usa a porta `4900` do host (ou a de `SMOKE_PORT`) e remove os containers e a rede que cria. O CI o roda no job [`Docker image`](#jobs), depois do build da imagem.

### Imagem do web

O web tem a própria imagem, no mesmo modelo: construída da raiz, com `turbo prune`, sem gerenciador de pacotes na imagem final e com o usuário `node`. Para construir e rodar passo a passo, veja [Rodar a imagem de produção do web](../web/how-to/rodar-a-imagem-de-producao.md).

```bash
docker build -f apps/web/Dockerfile -t template-nest-ai-web .
```

| Estágio | O que faz |
|---|---|
| `node`, `base` | Os mesmos da API: a mesma imagem `node:<versão>-slim` e o pnpm. |
| `prune` | `turbo prune web --docker`. A API não entra. |
| `build` | Instala as dependências e roda `pnpm --filter web run build`, que gera o servidor standalone em `apps/web/.next/standalone/`. A task `generate` não roda: os tipos da API são versionados. |
| final | Copia a saída standalone e, ao lado dela, `apps/web/.next/static` e `apps/web/public`, que o build não põe lá. Tudo com dono `node`: o servidor grava o cache de pré-renderização em `apps/web/.next`. |

| Item | Valor |
|---|---|
| Usuário | `node`, sem privilégios |
| Ambiente da imagem | `NODE_ENV=production`, `PORT=3000` e `HOSTNAME=0.0.0.0`, para o servidor ser alcançável de fora do container |
| Porta | `3000` (`EXPOSE`), ou o valor de `PORT` |
| Comando padrão | `node apps/web/server.js` |
| Variável obrigatória | `API_URL`, lida quando o servidor sobe. A mesma imagem serve qualquer ambiente; veja [Configuração do web](../web/reference/configuracao.md#variáveis-de-ambiente) |

- A imagem não tem o pnpm, o código-fonte, os testes nem a API. O `node_modules` dela é só o que o servidor importa, separado pelo `output: 'standalone'` do `next.config.ts`.
- Sem ela, ou com um valor inválido, o processo escreve o erro e termina com código 1.
- No `SIGTERM`, o servidor termina as requisições em andamento e sai com código **143** (128 + 15), o padrão do servidor standalone do Next. Orquestradores tratam esse código como parada normal. A API sai com 0; veja [Encerramento](#encerramento).
- O `apps/web/Dockerfile.dockerignore` é a lista de permissão do contexto: os `package.json`, o lockfile, o `pnpm-workspace.yaml` e, de `apps/web/`, o `next.config.ts`, o `tsconfig.json`, `src/` e `public/`. Os `*.spec.ts(x)` ficam de fora: eles importam `test/`, que não entra, e o `next build` falharia ao conferir os tipos deles. Nenhum `.env` entra, e o Dockerfile ainda apaga da saída standalone os dois que o `next build` copiaria (`.env` e `.env.production`).
- A linha `FROM` tem a mesma versão do Node.js da API. O [Dependabot](#dependabot) atualiza as duas no mesmo pull request.

### Teste de fumaça do web

```bash
bash apps/web/test/image/smoke.sh template-nest-ai-web
```

`apps/web/test/image/smoke.sh` roda a imagem contra a [API falsa](../web/reference/testes.md#api-falsa) dos testes, num segundo container da mesma imagem, e verifica:

| Verificação | Falha quando |
|---|---|
| O container sem `API_URL` | O web sobe com ambiente inválido, ou termina sem citar `API_URL`. |
| O container com uma `API_URL` `ftp://` | O web sobe com a URL inválida, ou termina sem citar `API_URL`. |
| `GET /` e `GET /health` respondem 200, e `/health` mostra a API e o banco no ar | O servidor standalone não sobe, faltam arquivos na imagem ou o web não alcança a API. |
| O processo roda como `node` | A imagem perde o `USER node`. |
| `docker stop` | O processo não termina em 30 s, ou termina com código diferente de 143. |

O script precisa de Docker e de `curl`, usa a porta `3900` do host (ou a de `SMOKE_PORT`) e remove os containers e a rede que cria. O CI o roda no job [`Docker image (web)`](#jobs).

## Dependabot

Toda semana, o Dependabot procura versões novas, segundo `.github/dependabot.yml`, e abre um pull request por atualização ou por grupo. O CI roda nesses pull requests como em qualquer outro.

| Ecossistema | O que atualiza | Mensagem do commit e título do pull request |
|---|---|---|
| `npm`, que cobre o pnpm | `dependencies`, no `package.json` e no `pnpm-lock.yaml` | `build(deps): bump <pacote> from <versão> to <versão>` |
| `npm` | `devDependencies` | `build(deps-dev): bump ...` |
| `docker` | A imagem base (`FROM`) do `apps/api/Dockerfile` e do `apps/web/Dockerfile`, num pull request só | `build(deps): bump node from <versão> to <versão>` |
| `github-actions` | As actions usadas em `.github/workflows/` | `ci(deps): bump ...` |

O Dependabot não propõe uma versão maior nova do Node.js para a imagem: ela muda junto com o `.nvmrc`, o `engines` e o `@types/node`, à mão.

Ele também não propõe uma versão maior nova do `typescript`. O TypeScript 7 é o compilador nativo e não traz a API do compilador de que o `typescript-eslint` precisa: o `eslint .` do web, que o usa pelo `eslint-config-next`, termina com `typescript-eslint does not support TS 7.0`. O suporte está previsto para o TypeScript 7.1 ou mais novo ([issue 10940](https://github.com/typescript-eslint/typescript-eslint/issues/10940)). Quando ele chegar, a regra `ignore` sai do `.github/dependabot.yml` e a atualização é feita à mão, conferindo também o `nest build`, o `next build` e o `depcruise`, que usam o pacote `typescript`. As versões menores e de correção do TypeScript 6 continuam chegando.

### Grupos

Um pacote entra no primeiro grupo cujo padrão ele casa. Por isso `nextjs` e `openapi` vêm antes de `dev-dependencies`: `@types/react` e `openapi-typescript` são `devDependencies`. Os pacotes fora de um grupo ganham um pull request cada.

| Grupo | Pacotes | Atualizações | Por quê |
|---|---|---|---|
| `nestjs` | `@nestjs/*` | Todas | Os pacotes do Nest dependem da mesma versão maior de `@nestjs/common` e `@nestjs/core`; numa versão maior nova, um pull request com só parte deles não instala. |
| `drizzle` | `drizzle-orm` e `drizzle-kit` | Todas | O gerador de migrations precisa da mesma versão do ORM. |
| `nextjs` | `next`, `eslint-config-next`, `react`, `react-dom` e `@types/react*` | Todas | O framework, a configuração de lint dele e o React sobem juntos. |
| `openapi` | `openapi-typescript` e `openapi-fetch` | Todas | Têm versão exata, e uma versão nova muda os tipos gerados. Os dois estão em modo de manutenção: um pull request desse grupo só aparece se voltarem a ter versões. |
| `dev-dependencies` | As demais `devDependencies` | Menores e de correção | Juntam num pull request as atualizações que não mudam a versão maior. |
| `node` | A imagem `node` dos dois Dockerfiles | Menores e de correção | As duas imagens rodam o mesmo Node.js. O `group-by: dependency-name` junta num pull request a mesma atualização nas duas pastas. |
| `github-actions` | Todas as actions | Todas | Um pull request por semana para as actions. |

As versões travadas (sem `^`) também recebem pull requests: o Dependabot troca a versão exata.

### Prazo depois do lançamento

O Dependabot só propõe uma versão 3 dias depois de ela ser publicada, o padrão dele: uma versão comprometida costuma ser retirada antes disso. O prazo não vale para as atualizações de segurança do Dependabot, que se ligam nas configurações do repositório no GitHub (*Advanced Security*), e não neste arquivo.

## Arquivos

| Arquivo | Papel |
|---|---|
| `.github/workflows/ci.yml` | O workflow `CI`. |
| `.github/dependabot.yml` | As atualizações semanais de pacotes npm, da imagem base dos dois Dockerfiles e de actions. |
| `package.json` (raiz) | A versão do pnpm (`devEngines.packageManager`), lida pelo CI e pelos Dockerfiles. |
| `pnpm-workspace.yaml` | A configuração do pnpm: os scripts de instalação negados (`allowBuilds`) e a skill do Drizzle (`permissions`). |
| `apps/api/Dockerfile`, `apps/web/Dockerfile` | Os estágios do build e a configuração de cada imagem. |
| `apps/api/Dockerfile.dockerignore`, `apps/web/Dockerfile.dockerignore` | O contexto do build de cada imagem. |
| `apps/api/src/database/migrate.cli.ts` | O passo de release das migrations. |
| `apps/api/test/image/smoke.sh`, `apps/web/test/image/smoke.sh` | O teste de fumaça de cada imagem. |
| `apps/web/scripts/prepare-standalone.mjs` | Copia os arquivos estáticos para a saída standalone, fora da imagem, para os e2e e as jornadas. |
| `apps/web/test/journey/run.ts`, `apps/web/test/journey/compose.yml` | Sobem os containers, a API e o web das jornadas, e os removem no fim. |
