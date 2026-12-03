# Integração contínua

Referência do workflow do GitHub Actions que verifica cada pull request e cada tag de versão, e da configuração do Dependabot, que propõe as atualizações de dependências.

| Arquivo | Papel |
|---|---|
| `.github/workflows/ci.yml` | O workflow `CI`: lint, regras de arquitetura, formatação, build e as três camadas de teste; numa tag de versão, também a imagem Docker. |
| `.github/dependabot.yml` | As atualizações semanais de pacotes npm, da imagem base do `Dockerfile` e de actions. |

## Quando o CI roda

| Evento | Por quê |
|---|---|
| `pull_request`, para qualquer branch de destino | Verifica a mudança antes do merge. |
| `push` na `main` | Mostra o estado da `main` e grava o cache do npm que os pull requests reaproveitam. |
| `push` de uma tag `v*` (`v0.2.0`) | Verifica a versão que vai ser lançada, inclusive a imagem Docker. |

Um push novo num pull request cancela a execução anterior do mesmo pull request. Na `main`, cada push termina a sua execução.

### Pull request só de documentação

Um pull request cujos arquivos estão todos em `docs/` ou terminam em `.md` (em qualquer pasta) não roda lint, build nem testes: esses jobs aparecem como pulados e `CI passed` passa. Basta um arquivo fora dessa regra (código, `package.json`, o próprio workflow) para tudo rodar.

O workflow roda mesmo assim, só para decidir isso: uma verificação obrigatória que nunca é reportada deixa o pull request esperando para sempre, que é o que aconteceria com um filtro de caminhos (`paths-ignore`) no workflow.

A regra vale só para pull requests. Um push na `main` ou de uma tag roda sempre lint, build e testes.

### Imagem Docker só na tag

O job `Docker image` roda só no push de uma tag `v*`. Num pull request e na `main` ele aparece como pulado, e `CI passed` passa sem ele. É o job mais lento, e a imagem só é usada num lançamento.

A consequência: um `Dockerfile` quebrado, ou uma dependência que falta na imagem, só aparece na tag, depois do merge. Quem mexe no `Dockerfile`, no `.dockerignore` ou nos comandos de release roda o teste de fumaça na própria máquina antes do merge; veja [Imagem de produção](imagem-docker.md#teste-de-fumaça). Um pull request do Dependabot que troca a imagem base também não é testado pelo CI.

Se o job falhar na tag, corrija na `main` e crie uma tag nova: a tag que falhou não deve virar lançamento.

O workflow só lê o repositório (`permissions: contents: read`) e não guarda a credencial do Git depois do checkout.

## Jobs

Depois de `Detect changes`, os jobs rodam em paralelo, cada um num runner `ubuntu-latest` próprio, com o Node.js da versão de `.nvmrc` e as dependências instaladas por `npm ci`.

| Job (nome da verificação) | Passos | Prazo |
|---|---|---|
| `Detect changes` | Decide se o pull request é [só de documentação](#pull-request-só-de-documentação); se for, os jobs de lint, build e teste são pulados | 5 min |
| `Lint and build` | `npm run lint:code`, `npm run lint:types`, `npm run lint:arch`, `npm run format:check` e `npm run build`, um passo cada, nessa ordem | 15 min |
| `Test (unit)` | `npm test` | 20 min |
| `Test (int)` | `npm run test:int`, com o Docker do runner | 20 min |
| `Test (e2e)` | `npm run test:e2e`, com o Docker do runner | 20 min |
| `Docker image` | Só [numa tag](#imagem-docker-só-na-tag): `docker build` da [imagem de produção](imagem-docker.md), sem publicá-la, e o [teste de fumaça](imagem-docker.md#teste-de-fumaça) nela | 15 min |
| `CI passed` | Espera os jobs acima e falha se algum deles falhou, foi cancelado ou foi pulado quando devia rodar: lint e testes só podem ser pulados num pull request só de documentação, e a imagem, fora de uma tag | 5 min |

- No job `Lint and build`, o primeiro passo que falha interrompe os seguintes. O nome do passo mostra qual verificação falhou: `Lint`, `Type-check`, `Architecture rules`, `Format` ou `Build`.
- As camadas de teste não se interrompem: uma camada que falha não cancela as outras, e o resultado de cada uma aparece.
- `CI passed` é a verificação a exigir nas regras da branch. Um job acrescentado ao workflow entra no `needs` dela. Não exija os outros jobs: num pull request só de documentação eles são pulados, e o job de teste pulado aparece com o nome literal `Test (${{ matrix.layer }})`, sem a camada; uma regra que exigisse `Test (unit)` deixaria esse pull request esperando para sempre. Veja [Exigir o CI antes do merge](../how-to/exigir-o-ci-antes-do-merge.md).

Os quatro passos de lint são os scripts que `npm run lint` encadeia. Um script acrescentado ao `lint` precisa ganhar o seu passo no workflow; sem isso, ele roda na máquina do desenvolvedor e não no CI.

Os comandos de cada camada de teste estão em [Testes](testes.md); os scripts de lint e build, em [Inicialização da aplicação](inicializacao.md#scripts).

## Dependabot

Toda semana, o Dependabot procura versões novas e abre um pull request por atualização ou por grupo. O CI roda nesses pull requests como em qualquer outro.

| Ecossistema | O que atualiza | Mensagem do commit e título do pull request |
|---|---|---|
| `npm` | `dependencies` | `build(deps): bump <pacote> from <versão> to <versão>` |
| `npm` | `devDependencies` | `build(deps-dev): bump ...` |
| `docker` | A imagem base (`FROM`) do `Dockerfile` | `build(deps): bump node from <versão> to <versão>` |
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
