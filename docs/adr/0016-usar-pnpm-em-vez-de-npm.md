---
status: accepted
date: 2026-12-05
title: 'Usar pnpm em vez de npm'
description: 'Por que o pnpm, com node_modules isolado e scripts de instalação negados por padrão, em vez de continuar no npm, antes de o repositório virar monorepo.'
supersedes:
superseded-by:
---

# 0016. Usar pnpm em vez de npm

## Contexto e problema

O template vai virar um monorepo, com a API em `apps/api` e espaço para um front. O gerenciador de pacotes define o lockfile, o `Dockerfile`, o CI e o que o Dependabot lê, e todo projeto criado a partir do template herda a escolha: trocar depois custa uma migração em cada um. A comparação feita antes da migração recomendava ficar no npm no primeiro passo e trocar quando uma dependência fantasma aparecesse; o mantenedor decidiu trocar agora, antes de mover as pastas.

## Opções consideradas

- **pnpm agora**, num pull request próprio, ainda no layout de um pacote só.
- **npm com workspaces**: nenhum arquivo de infraestrutura muda; perdeu porque o `node_modules` com hoisting deixa um pacote importar a dependência de outro sem declará-la, e a troca ficaria para depois, com mais pacotes no caminho.
- **pnpm junto com a mudança para `apps/api`**: uma migração só; perdeu porque uma falha teria duas causas possíveis, o gerenciador ou os caminhos.

## Decisão

Escolhido o **pnpm agora**, na versão exata de `devEngines.packageManager` do `package.json`, porque o `node_modules` isolado só resolve o que cada pacote declara e porque trocar com um pacote só, antes do monorepo, deixa cada pull request da migração com uma causa de falha. Dos recursos de workspace do pnpm (`workspace:`, catálogos), nada é usado enquanto houver um pacote só.

## Consequências

- Bom: um import de pacote que não está no `package.json` falha na resolução, em vez de funcionar por hoisting; os testes e o build passaram sem nenhum caso desses na troca.
- Bom: script de instalação de dependência só roda se estiver em `allowBuilds` no `pnpm-workspace.yaml`; os quatro que existem hoje estão negados, e uma dependência nova que traga um falha o install até alguém decidir.
- Ruim: quem contribui precisa instalar o pnpm, que não vem com o Node.js, e o Node.js 26 não traz mais o Corepack.
- Ruim: a imagem de produção não tem gerenciador de pacotes; os comandos de operação nela são `node dist/...`, e não os scripts do `package.json`.
- Ruim: o `pnpm-lock.yaml` passa a ter dois documentos YAML, o primeiro com a versão do pnpm; uma ferramenta que leia só o primeiro não vê dependência nenhuma. O Dependabot e o grafo de dependências do GitHub leem os dois desde 2026-11-03.

## Referências

Consultado em 2026-12-05.

- [pnpm, package.json](https://github.com/pnpm/pnpm.io/blob/main/docs/package_json.md): `devEngines.packageManager` declara a versão do pnpm, e a versão resolvida é gravada no `pnpm-lock.yaml`.
- [pnpm, lockfile](https://pnpm.io/lockfile): o `pnpm-lock.yaml` ganha um documento inicial com a versão do pnpm quando o projeto a fixa, e só `pmOnFail: ignore` o evita.
- [dependabot-core #15904](https://github.com/dependabot/dependabot-core/issues/15904): o lockfile de dois documentos era lido como um grafo vazio; fechada como concluída em 2026-11-03, com confirmação de usuário num repositório com pnpm 12.
- [Workspaces and monorepos in package managers](https://nesbitt.io/2026/01/18/workspaces-and-monorepos-in-package-managers): o `node_modules` isolado do pnpm, o protocolo `workspace:` e os catálogos.
- [pnpm, benchmarks](https://pnpm.io/benchmarks): install limpo de 44,9 s no npm 12 contra 4,49 s no pnpm 12, dado do próprio pnpm.
- [Mergify, npm to pnpm](https://mergify.com/blog/npm-to-pnpm-phantom-dependencies/): a troca costuma revelar dependências fantasmas.
