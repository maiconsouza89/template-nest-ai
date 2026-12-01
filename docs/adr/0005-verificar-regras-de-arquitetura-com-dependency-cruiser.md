---
status: accepted
date: 2026-12-01
title: 'Verificar regras de arquitetura com dependency-cruiser'
description: 'Por que as fronteiras entre features, as camadas e a higiene de imports são verificadas pelo dependency-cruiser no lint, em vez de ficarem só como convenção escrita.'
supersedes:
superseded-by:
---

# 0005. Verificar regras de arquitetura com dependency-cruiser

## Contexto e problema

A arquitetura do template (um módulo por feature, controller só HTTP, service sem driver de banco, repositório atrás de token) está descrita no `AGENTS.md`, mas nada a verifica. Um import que fura uma fronteira compila, passa nos testes e só aparece em revisão, se aparecer. Com agentes como desenvolvedores principais, uma convenção sem verificação vira sugestão. Regras ligadas num projeto vazio custam nada; ligá-las depois exige corrigir ou tolerar as violações acumuladas.

## Opções consideradas

- **dependency-cruiser**: analisa o grafo de imports e reprova dependências proibidas por regras de caminho, com ciclos, órfãos e tipos de dependência do `package.json`.
- **Só a convenção escrita no `AGENTS.md`**: o estado anterior; perde porque depende de quem escreve e de quem revisa lembrarem da regra.
- **`no-restricted-imports` do oxlint**: o linter já instalado; perde porque restringe nomes de módulo por arquivo e não expressa regras sobre o grafo, como ciclos, órfãos, "a feature A só importa os arquivos públicos da feature B" ou import de `devDependencies`.

## Decisão

Escolhido o **dependency-cruiser**, porque expressa as três famílias de regra (fronteira entre features por arquivos públicos, camadas e higiene) num arquivo só e roda em segundos. Todas as regras são `error`, não há baseline de violações conhecidas, e `npm run lint` chama `npm run lint:arch`.

## Consequências

- Bom: um controller que importa `drizzle-orm` ou o repositório de outra feature faz `npm run lint` falhar com o nome da regra e o motivo.
- Bom: `tsPreCompilationDeps` conta também `import type`, então nem um tipo atravessa uma fronteira proibida.
- Bom: o mesmo grafo gera o diagrama Mermaid da arquitetura (`npm run arch:graph`), sem Graphviz.
- Ruim: as regras reconhecem as camadas pelo nome do arquivo (`*.controller.ts`, `*.repository.ts`); um arquivo com outro sufixo escapa das regras de camada.
- Ruim: uma pasta nova de infraestrutura em `src/` é tratada como feature até entrar na lista do `.dependency-cruiser.cjs`.

## Referências

Consultado em 2026-12-01.

- [Rules reference, dependency-cruiser 18.9](https://github.com/sverweij/dependency-cruiser/blob/v18.9.0/doc/rules-reference.md): regras `forbidden` por caminho com grupos (`$1`), `circular`, `orphan`, `couldNotResolve` e `dependencyTypes`.
- [CLI, dependency-cruiser 18.9](https://github.com/sverweij/dependency-cruiser/blob/v18.9.0/doc/cli.md): reporter `mermaid` para gerar o diagrama.
- [no-restricted-imports, Oxlint](https://oxc.rs/docs/guide/usage/linter/rules/eslint/no-restricted-imports.html): a regra restringe módulos importados por nome ou padrão.
