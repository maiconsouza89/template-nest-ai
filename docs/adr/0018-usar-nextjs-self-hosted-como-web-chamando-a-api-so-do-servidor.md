---
status: accepted
date: 2026-12-07
title: 'Usar Next.js self-hosted como web, chamando a API só do servidor'
description: 'Por que um app Next.js em imagem própria, que fala com a API só pelo servidor, em vez de deploy na Vercel, SPA estática ou chamadas do navegador com CORS.'
supersedes:
superseded-by:
---

# 0018. Usar Next.js self-hosted como web, chamando a API só do servidor

## Contexto e problema

O [ADR 0017](0017-organizar-o-repositorio-como-monorepo-com-turborepo.md) preparou `apps/web` e deixou para depois o framework, o deploy e como o front fala com a API. A [pesquisa do monorepo](../product/research/monorepo-template/relatorio.md) recomendava esperar dois projetos com o mesmo stack. O mantenedor decidiu pôr um esqueleto no template agora, pela [spec do web](../product/specs/web-nextjs/README.md). A escolha fixa como todo projeto derivado vai rodar, testar e implantar o web, e onde a sessão do usuário vai morar quando a autenticação entrar.

## Opções consideradas

- **Next.js self-hosted, só servidor falando com a API**: `output: 'standalone'` em imagem Docker própria, e a API chamada por um módulo `server-only` com `API_URL` lida em runtime.
- **Next.js pensado para a Vercel**: perdeu porque prende o template a um fornecedor e tira o web do modelo de imagem e smoke test que a API já tem.
- **SPA estática (`output: 'export'`)**: perdeu porque sem servidor não há Server Components dinâmicos, Server Actions nem cookie httpOnly gravado pelo web, e os tokens ficariam no navegador.
- **Next.js chamando a API também do navegador**: perdeu porque a URL entra no bundle no build (uma imagem por ambiente) e exige liberar a origem no CORS.

## Decisão

Escolhido o **Next.js 16.5 self-hosted, que fala com a API só pelo servidor**: a abordagem "APIs HTTP externas" do guia de segurança do Next, com as práticas que o guia descreve para a camada de acesso a dados, numa imagem com o mesmo modelo da API. Rodar na Vercel continua possível, mas não é o caminho testado.

## Consequências

- Bom: a `API_URL` não chega ao navegador, e a API não precisa liberar a origem do web no CORS; um import de `src/lib/api/` num arquivo `'use client'` quebra o `next build`.
- Bom: a mesma imagem serve qualquer ambiente, porque a URL da API é lida no boot e não no build.
- Ruim: ler o ambiente em runtime pede disciplina com Cache Components: nada no topo de um módulo lê o ambiente, e o componente chama `connection()` antes. Sem isso, o build quebra ou grava como estático o que deveria ser lido a cada requisição.
- Ruim: toda leitura da API passa por um salto a mais (navegador → servidor do Next → API), e atualização ao vivo no navegador exige um Route Handler como BFF.
- Ruim: o template passa a ter duas imagens, dois smoke tests e um servidor Node a mais para operar.

## Referências

Consultado em 2026-12-07.

- [Next.js 16.5](https://nextjs.org/blog/next-16-5): versão estável na data da decisão.
- [Data security](https://nextjs.org/docs/app/guides/data-security): as abordagens "APIs HTTP externas" e camada de acesso a dados, e o `server-only`.
- [Environment variables](https://nextjs.org/docs/app/guides/environment-variables): o ambiente lido em runtime, depois de `connection()`.
- [Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend): Route Handler com mapa fixo de rotas, o caminho para o navegador quando precisar.
- [output: standalone](https://nextjs.org/docs/app/api-reference/config/next-config-js/output): a saída para imagem própria e o `outputFileTracingRoot` em monorepo.
