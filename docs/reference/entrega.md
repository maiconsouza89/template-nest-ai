# Entrega

Referência de como o código chega à produção: o workflow do GitHub Actions que verifica cada pull request e cada tag de versão, o lançamento de uma versão, a imagem Docker da API e o Dependabot, que propõe as atualizações de dependências.

## Quando o CI roda

O workflow `CI`, em `.github/workflows/ci.yml`, roda lint, regras de arquitetura, formatação, build, a checagem de links da documentação e as três camadas de teste; numa tag de versão, também a imagem Docker.

| Evento | Por quê |
|---|---|
| `pull_request`, para qualquer branch de destino | Verifica a mudança antes do merge. |
| `push` na `main` | Mostra o estado da `main` e grava o cache do pnpm que os pull requests reaproveitam. |
| `push` de uma tag `v*` (`v0.2.0`) | Verifica a versão que vai ser lançada, inclusive a imagem Docker. |

Um push novo num pull request cancela a execução anterior do mesmo pull request. Na `main`, cada push termina a sua execução.

O workflow só lê o repositório (`permissions: contents: read`) e não guarda a credencial do Git depois do checkout.

### Pull request só de documentação

Um pull request cujos arquivos estão todos em `docs/` ou terminam em `.md` (em qualquer pasta) não roda lint, build nem testes: esses jobs aparecem como pulados e `CI passed` passa. O job `Docs links` roda mesmo assim. Basta um arquivo fora dessa regra (código, `package.json`, o próprio workflow) para tudo rodar. Na dúvida, por exemplo num erro do Git ao comparar os arquivos, tudo roda.

O workflow roda mesmo assim, só para decidir isso: uma verificação obrigatória que nunca é reportada deixa o pull request esperando para sempre, que é o que aconteceria com um filtro de caminhos (`paths-ignore`) no workflow.

A regra vale só para pull requests. Um push na `main` ou de uma tag roda sempre lint, build e testes.

### Imagem Docker só na tag

O job `Docker image` roda só no push de uma tag `v*`. Num pull request e na `main` ele aparece como pulado, e `CI passed` passa sem ele. É o job mais lento, e a imagem só é usada num lançamento.

A consequência: um `apps/api/Dockerfile` quebrado, ou uma dependência que falta na imagem, só aparece na tag, depois do merge. Quem mexe no `apps/api/Dockerfile`, no `.dockerignore` ou nos comandos de release roda o [teste de fumaça](#teste-de-fumaça) na própria máquina antes do merge. Um pull request do Dependabot que troca a imagem base também não é testado pelo CI.

## Jobs

Cada job roda num runner `ubuntu-latest` próprio. `Lint and build` e as camadas de teste esperam `Detect changes` e rodam em paralelo; `Docs links` não espera. Os três rodam com o pnpm da versão de `devEngines.packageManager` do `package.json` da raiz (instalado pela action `pnpm/action-setup`), o Node.js da versão de `.nvmrc` e as dependências instaladas por `pnpm install --frozen-lockfile`, que falha se o `pnpm-lock.yaml` não bater com o `package.json`. `Docker image` não espera `Detect changes` nem instala o Node.js: o build acontece dentro do `docker build`.

| Job (nome da verificação) | Passos | Prazo |
|---|---|---|
| `Detect changes` | Decide se o pull request é [só de documentação](#pull-request-só-de-documentação); se for, os jobs de lint, build e teste são pulados | 5 min |
| `Lint and build` | `pnpm turbo run lint`, `check-types` e `lint:arch` do mesmo jeito, `pnpm run format:check` e `pnpm turbo run build`, um passo cada, nessa ordem, nos dois apps. Por último, o passo `OpenAPI document is up to date` | 15 min |
| `Docs links` | `pnpm run lint:docs`, em todo pull request, inclusive no que é só de documentação | 10 min |
| `Test (unit)` | `pnpm turbo run test`, nos dois apps | 20 min |
| `Test (int)` | `pnpm turbo run test:int`, com o Docker do runner | 20 min |
| `Test (e2e)` | Instala o Chromium do Playwright e roda `pnpm turbo run test:e2e`: os e2e da API, com o Docker do runner, e os do web, no navegador | 20 min |
| `Docker image` | Só [numa tag](#imagem-docker-só-na-tag): `docker build` da [imagem de produção](#imagem-de-produção), sem publicá-la, e o [teste de fumaça](#teste-de-fumaça) nela | 15 min |
| `CI passed` | Espera os jobs acima e falha se algum deles falhou, foi cancelado ou foi pulado quando devia rodar: lint e testes só podem ser pulados num pull request só de documentação, e a imagem, fora de uma tag | 5 min |

- No job `Lint and build`, o primeiro passo que falha interrompe os seguintes. O nome do passo mostra qual verificação falhou: `Lint`, `Type-check`, `Architecture rules`, `Format`, `Build` ou `OpenAPI document is up to date`.
- As camadas de teste não se interrompem: uma camada que falha não cancela as outras, e o resultado de cada uma aparece.
- `CI passed` é a verificação a exigir nas regras da branch. Um job acrescentado ao workflow entra no `needs` dela. Não exija os outros jobs: num pull request só de documentação eles são pulados, e o job de teste pulado aparece com o nome literal `Test (${{ matrix.layer }})`, sem a camada; uma regra que exigisse `Test (unit)` deixaria esse pull request esperando para sempre. Veja [Configurar o repositório no GitHub](../how-to/configurar-o-repositorio-no-github.md).

Os quatro passos de lint são o que `pnpm lint` roda: as três [tasks](monorepo.md#tasks) de lint de cada app e a formatação, que vale para o repositório inteiro. Uma task acrescentada ao `lint` precisa ganhar o seu passo no workflow; sem isso, ela roda na máquina do desenvolvedor e não no CI.

O passo `OpenAPI document is up to date` roda `pnpm turbo run generate`, que regrava o `apps/api/openapi.json` e os tipos do web em `apps/web/src/lib/api/schema.d.ts`, e depois `git diff --exit-code` nos dois arquivos. Se um deles diferir do commitado, o passo falha e mostra o diff: rode `pnpm generate` e commite os arquivos. Veja [Documento versionado](../api/reference/pipeline-http.md#documento-versionado) e [Cliente da API](../web/reference/cliente-da-api.md#gerar-os-tipos).

Na camada `e2e`, o passo `Install the browser of Playwright` roda `pnpm --filter web exec playwright install --with-deps --only-shell chromium`: só o shell headless do Chromium, com as bibliotecas do sistema. Os navegadores não ficam em cache: restaurá-los leva quase o mesmo tempo que baixá-los, e as bibliotecas do sistema não entram em cache.

O turbo roda sem telemetria (`TURBO_TELEMETRY_DISABLED`) e sem cache entre execuções do workflow: cada runner começa sem a pasta `.turbo/`, e toda task roda.

O `pnpm lint:docs` verifica, com o `remark-validate-links`, se todo link relativo e toda âncora de título resolvem em `docs/`, no `README.md`, no `REVIEW.md`, no `CONTRIBUTING.md` e nos dois `AGENTS.md`; links para a web não são verificados. Ele fica fora do `pnpm lint`, num job próprio, para rodar também no pull request só de documentação.

Os comandos de cada camada de teste estão em [Testes da API](../api/reference/testes.md) e em [Testes do web](../web/reference/testes.md); as tasks de lint, em [Arquitetura da API](../api/reference/arquitetura.md) e em [Arquitetura do web](../web/reference/arquitetura.md).

## Lançamento

Uma versão é uma tag `v*` na `main`, com o número dado pelo SemVer; veja [`CONTRIBUTING.md`](../../CONTRIBUTING.md#versões).

1. O push da tag roda o CI inteiro, inclusive o job `Docker image`. Se um job falhar na tag, corrija na `main` e crie uma tag nova: a tag que falhou não deve virar lançamento.
2. O CI constrói a imagem só para testá-la, e não a publica.
3. Na plataforma, o [passo de release](#comandos) aplica as migrations uma vez por versão, antes de subir as instâncias novas. A API não aplica migrations ao subir.

## Imagem de produção

A imagem Docker da API: como o `apps/api/Dockerfile` a constrói, o que ela contém, os comandos que roda e o teste que o CI faz nela. Para construir e rodar a imagem passo a passo, veja [Rodar a imagem de produção](../api/how-to/rodar-a-imagem-de-producao.md).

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
- Os scripts de instalação das dependências não rodam: o `allowBuilds` do `pnpm-workspace.yaml` nega os quatro que existem, e nenhum é necessário.
- Os pacotes opcionais das dependências são instalados: é por eles que uma dependência nativa entrega o binário de cada plataforma.
- O `.dockerignore` é uma lista de permissão: só entram no contexto do build os arquivos de que o `apps/api/Dockerfile` precisa. Um pacote novo em `packages/` de que a API dependa precisa entrar na lista; sem isso, o `turbo prune` não o encontra. Nenhum `.env` entra.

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

## Dependabot

Toda semana, o Dependabot procura versões novas, segundo `.github/dependabot.yml`, e abre um pull request por atualização ou por grupo. O CI roda nesses pull requests como em qualquer outro.

| Ecossistema | O que atualiza | Mensagem do commit e título do pull request |
|---|---|---|
| `npm`, que cobre o pnpm | `dependencies`, no `package.json` e no `pnpm-lock.yaml` | `build(deps): bump <pacote> from <versão> to <versão>` |
| `npm` | `devDependencies` | `build(deps-dev): bump ...` |
| `docker` | A imagem base (`FROM`) do `apps/api/Dockerfile` | `build(deps): bump node from <versão> to <versão>` |
| `github-actions` | As actions usadas em `.github/workflows/` | `ci(deps): bump ...` |

O Dependabot não propõe uma versão maior nova do Node.js para a imagem: ela muda junto com o `.nvmrc`, o `engines` e o `@types/node`, à mão.

### Grupos

Um pacote entra no primeiro grupo cujo padrão ele casa. Os pacotes fora de um grupo ganham um pull request cada.

| Grupo | Pacotes | Atualizações | Por quê |
|---|---|---|---|
| `nestjs` | `@nestjs/*` | Todas | Os pacotes do Nest dependem da mesma versão maior de `@nestjs/common` e `@nestjs/core`; numa versão maior nova, um pull request com só parte deles não instala. |
| `drizzle` | `drizzle-orm` e `drizzle-kit` | Todas | O gerador de migrations precisa da mesma versão do ORM. |
| `dev-dependencies` | As demais `devDependencies` | Menores e de correção | Juntam num pull request as atualizações que não mudam a versão maior. |
| `github-actions` | Todas as actions | Todas | Um pull request por semana para as actions. |

As versões travadas (sem `^`) também recebem pull requests: o Dependabot troca a versão exata.

### Prazo depois do lançamento

O Dependabot só propõe uma versão 3 dias depois de ela ser publicada, o padrão dele: uma versão comprometida costuma ser retirada antes disso. O prazo não vale para as atualizações de segurança do Dependabot, que se ligam nas configurações do repositório no GitHub (*Advanced Security*), e não neste arquivo.

## Arquivos

| Arquivo | Papel |
|---|---|
| `.github/workflows/ci.yml` | O workflow `CI`. |
| `.github/dependabot.yml` | As atualizações semanais de pacotes npm, da imagem base do `apps/api/Dockerfile` e de actions. |
| `package.json` (raiz) | A versão do pnpm (`devEngines.packageManager`), lida pelo CI e pelo `apps/api/Dockerfile`. |
| `pnpm-workspace.yaml` | A configuração do pnpm: os scripts de instalação negados (`allowBuilds`) e a skill do Drizzle (`permissions`). |
| `apps/api/Dockerfile` | Os estágios do build e a configuração da imagem. |
| `.dockerignore` | O contexto do build. |
| `apps/api/src/database/migrate.cli.ts` | O passo de release das migrations. |
| `apps/api/test/image/smoke.sh` | O teste de fumaça. |
