---
status: accepted
date: 2026-12-05
title: 'Organizar o repositório como monorepo com Turborepo'
description: 'Por que um template só, com a API em apps/api e o Turborepo rodando as tasks, em vez de Nx, de dois templates sincronizados, de um fork ou de esperar um front real.'
supersedes:
superseded-by:
---

# 0017. Organizar o repositório como monorepo com Turborepo

## Contexto e problema

O template só tem a API, na raiz, e os projetos criados a partir dele vão ganhar um front que muda junto com ela. Mover a API depois troca caminhos em `Dockerfile`, CI, Dependabot, configurações, skills e dezenas de documentos, em cada projeto já criado: quem nasce no layout novo não paga essa conta. Uma comparação de cinco caminhos, feita antes da decisão, recomendou esperar o primeiro front real; o mantenedor decidiu converter agora. Este ADR não decide o front (framework, cliente da API, deploy), que fica para outra decisão.

## Opções consideradas

- **Monorepo com Turborepo**: um template só, a API em `apps/api`, e o Turborepo como camada sobre os scripts que já existem (`nest build`, Vitest, oxlint).
- **Monorepo com Nx**: perdeu porque o gerador `@nx/nest` está preso ao webpack, há issues abertas de app Nest ESM que não sobe, e cada major semestral remove executors; o que ele tem a mais (fronteiras por tags) o dependency-cruiser já cobre dentro do app.
- **Dois templates, sincronizados por `git subtree` ou por fork**: perdeu porque o subtree sincroniza template com template, e não os projetos já criados, e traz `.github/`, `docs/` e `AGENTS.md` para dentro de `apps/api`; o fork de um repositório público é público e continua ligado ao original.
- **Esperar um front real**: a recomendação da comparação; perdeu porque todo projeto criado até lá teria de migrar os caminhos depois.

## Decisão

Escolhido o **monorepo com Turborepo**, num template só: a API em `apps/api`, a raiz com o que vale para o repositório inteiro, e `packages/` reservado para o primeiro pacote compartilhado. O Turborepo ganhou do Nx por rodar os scripts do Nest sem plugin, e o template único, por não criar nada para sincronizar.

## Consequências

- Bom: um front entra em `apps/web` sem outra reorganização, e um pull request muda a API e o front juntos.
- Bom: cada app tem o seu `package.json`, o seu `AGENTS.md` e as suas skills; uma sessão de agente no front não carrega as instruções do Nest.
- Ruim: um projeto só com API carrega `apps/api/` em todo caminho, e os scripts que não estão na raiz pedem `pnpm --filter api`.
- Ruim: a imagem Docker passa a ser construída a partir da raiz (`docker build -f apps/api/Dockerfile .`), e o `.env` da API mora em `apps/api/`, separado do `.env` opcional que o Docker Compose lê na raiz.
- Ruim: o Turborepo é mais uma ferramenta a manter, com ganho pequeno enquanto houver um app só: integração e e2e ficam fora do cache e o build leva segundos.

## Referências

Consultado em 2026-12-05.

- [Turborepo, Add to an existing repository](https://turborepo.dev/docs/getting-started/add-to-existing-repository): os passos da migração, com `devEngines.packageManager`.
- [Turborepo, TypeScript](https://turborepo.dev/docs/guides/tools/typescript): sem project references nem tsconfig na raiz, com `module: NodeNext`, como o template já fazia.
- [nx #36913](https://github.com/nrwl/nx/issues/36913): o gerador `@nx/nest` preso ao webpack, aberta.
- [nx #33993](https://github.com/nrwl/nx/issues/33993): app Nest ESM que não sobe, com `require is not defined`, aberta.
- [Nx 24](https://nx.dev/blog/nx-24-release) e [política de releases do Nx](https://nx.dev/docs/reference/releases): uma major a cada seis meses; a 24 removeu 35 executors.
- [Nx, enforce module boundaries](https://nx.dev/docs/features/enforce-module-boundaries): as fronteiras por tags, o que o Nx tem a mais.
- [git-subtree](https://raw.githubusercontent.com/git/git/master/contrib/subtree/git-subtree.adoc): o `split` depende de opções idênticas a cada execução.
- [GitHub, Creating a repository from a template](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template): o projeto criado começa com um commit só, sem vínculo com o template.
- [GitHub, About forks](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/about-forks): o fork continua ligado ao original e o de um repositório público é público.
