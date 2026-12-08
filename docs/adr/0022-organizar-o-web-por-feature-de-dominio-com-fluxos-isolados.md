---
status: accepted
date: 2026-12-08
title: 'Organizar o web por feature de domínio, com fluxos isolados'
description: 'Por que o web divide uma feature grande em subpastas de fluxo isoladas, em vez de uma feature por fluxo (FSD), de colocar o código nas rotas ou de organizar por tipo de arquivo.'
supersedes:
superseded-by:
---

# 0022. Organizar o web por feature de domínio, com fluxos isolados

## Contexto e problema

Depois das seis fatias da autenticação, `apps/web/src/features/auth/` tem 27 arquivos de sete fluxos, a infraestrutura de formulário que nenhum deles possui sozinho e um `actions.ts` de 595 linhas que lê o `FormData`, valida, chama a API e redireciona em cada ação. Os caminhos com aviso (`?notice=`) estão divididos entre `features/auth/notices.ts` e `lib/invitation-paths.ts`. O Next não impõe organização e pede só uma estratégia consistente, então a escolha é nossa e vale para todo projeto derivado do template. Mudar de estrutura depois move dezenas de arquivos e reescreve as regras do dependency-cruiser.

## Opções consideradas

- **Feature por domínio, com subpastas por fluxo**: `features/auth/{login,register,email-verification,password-reset,user-menu}/`, um fluxo não importa outro, e o que eles dividem fica na raiz da feature.
- **Uma feature por fluxo**, como as features e entities do Feature-Sliced Design: perdeu porque o vocabulário da conta que os fluxos dividem (mensagens de email e senha, problemas da API) desceria para `lib/` ou pediria uma camada `entities/` a mais.
- **Código junto da rota** (`app/(auth)/login/_components/`), a terceira estratégia da doc do Next: perdeu porque o que duas rotas dividem, como o cadastro a convite, que usa convite e cadastro, voltaria a se acumular num `_lib` ou `server/` comum.
- **Por tipo de arquivo** (`components/features/`, `lib/actions/`, `hooks/`, `types/`, com barrels): perdeu porque espalha um fluxo por quatro pastas e devolve o arquivo grande em `lib/actions/auth.ts`.

## Decisão

Escolhida a **feature por domínio, com subpastas por fluxo**, porque divide o arquivo grande sem mudar a fronteira entre features, mantém `features/auth` espelhando `apps/api/src/auth` e aplica um nível abaixo a mesma regra de composição que já vale entre features. Uma feature ganha subpastas quando tem dois ou mais fluxos com Server Actions próprias. Junto vêm três convenções:
- o que não conhece o domínio vai para `components/` ou `lib/` desde o primeiro uso;
- a Server Action fica fina e delega a chamada à API a um arquivo sem React nem Next;
- os caminhos com aviso ficam em `lib/navigation.ts`.

## Consequências

- Bom: um fluxo que importa outro da mesma feature reprova no `pnpm lint`, como já reprova uma feature que importa outra.
- Bom: cada chamada à API de uma mutação vira uma função testável no Vitest contra a API falsa, fora do Next.
- Ruim: a raiz de uma feature com fluxos não tem regra que impeça que ela vire de novo uma gaveta, e só a revisão segura isso.
- Ruim: há features de duas formas, planas e com fluxos, e o critério dos dois fluxos com Server Actions não é verificado pelo lint.

## Referências

Consultado em 2026-12-08.

- [Project structure, Next.js](https://nextjs.org/docs/app/getting-started/project-structure): o Next não impõe organização, pede uma estratégia consistente e mostra as três (fora de `app`, no topo de `app`, por rota), os route groups e as pastas privadas.
- [Data security, Next.js](https://nextjs.org/docs/app/guides/data-security), lida na cópia empacotada com o `next` 16.5.1: recomenda a Data Access Layer, só de servidor, e Server Actions finas que delegam a ela.
- [Project structure, bulletproof-react](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md): features por domínio, sem import entre elas, composição na camada da aplicação e imports diretos, sem barrels.
- [Layers, Feature-Sliced Design](https://feature-sliced.design/docs/reference/layers): slices da mesma camada não se importam, e `shared` não tem domínio de negócio. É a base da opção de uma feature por fluxo.
- [Next.js project structure for full-stack apps, Groovy Web](https://www.groovyweb.co/blog/nextjs-project-structure-full-stack): o layout por tipo de arquivo, com `lib/actions`, `hooks/`, `types/` e barrels.
