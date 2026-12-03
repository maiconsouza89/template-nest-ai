---
status: accepted
date: 2026-12-03
title: 'Validar tudo com Zod, imposto pela revisão'
description: 'Por que o Zod continua sendo o único validador, mas a escolha passa a ser imposta pela revisão em vez de uma regra do dependency-cruiser.'
supersedes: '0003'
superseded-by:
---

# 0013. Validar tudo com Zod, imposto pela revisão

## Contexto e problema

O ADR 0003 escolheu o Zod para o env e as rotas e dizia que uma regra de arquitetura reprova o import de `class-validator` e `class-transformer`. A simplificação do template deixou no `.dependency-cruiser.cjs` só as regras que protegem a estrutura das features e a higiene dos imports, e a regra `no-class-validator` saiu. Sem ela, nada automático barra instalar os dois pacotes: `no-non-package-json` só recusa o import enquanto eles não estiverem no `package.json`. O env também mudou desde o 0003: é lido uma vez por processo, por `loadEnv()`, sem o hook `validate` do `ConfigModule`.

## Opções consideradas

- **Zod em tudo, imposto pela revisão**: o checklist de revisão pergunta se uma dependência nova repete o que o stack já faz, e a doc de arquitetura diz que a validação é com Zod.
- **Manter a regra `no-class-validator`**: perde porque instalar uma biblioteca de validação é uma mudança deliberada no `package.json`, visível no diff, e não um import acidental que só uma regra pegaria.
- **`no-restricted-imports` do oxlint para os dois pacotes**: perde pelo mesmo motivo, e espalharia uma regra de arquitetura por um segundo arquivo de configuração.

## Decisão

Escolhido o **Zod em tudo, imposto pela revisão**, porque a escolha do 0003 continua valendo e o único caso que a regra pegava é uma dependência nova, que a revisão já olha. `class-validator` e `class-transformer` seguem fora do `package.json`.

## Consequências

- Bom: as regras de arquitetura são só as que protegem a estrutura e os imports, e cada uma tem motivo em `docs/reference/arquitetura.md`.
- Ruim: um pull request que instala `class-validator` passa no `npm run lint`; só o revisor, com o item de dependência nova do `REVIEW.md`, o recusa.
- Ruim: um import de `class-validator` sem o pacote instalado continua falhando, mas no `lint:types` e em `no-non-package-json`, com uma mensagem que não diz que a validação é com Zod.
