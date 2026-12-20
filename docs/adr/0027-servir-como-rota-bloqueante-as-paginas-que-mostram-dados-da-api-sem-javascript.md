---
status: accepted
date: 2026-12-20
title: 'Servir como rota bloqueante as páginas que mostram dados da API sem JavaScript'
description: 'Por que a área da organização, a área da conta e /getting-started leem a API fora de `<Suspense>`, com `instant = false`, em vez de chegar por streaming como as outras páginas: para o conteúdo aparecer sem JavaScript.'
supersedes: '0024'
superseded-by:
---

# 0027. Servir como rota bloqueante as páginas que mostram dados da API sem JavaScript

## Contexto e problema

O ADR 0024 abriu a exceção da rota bloqueante só para a área da organização. Depois dele, duas páginas passaram a pedir dados da API no HTML sem JavaScript: a área da conta, `/account` e as abas dela, com o cabeçalho, os formulários do nome e da senha e a lista de sessões (`.mass-spec/005-conta-redesign/questions.md`, Q-004), e `/getting-started`, cujas três etapas funcionam sem JavaScript e a primeira traz o nome da organização no campo (`.mass-spec/007-layout-moderno/spec.md`, CA-65). O que chega por streaming, dentro de `<Suspense>`, não aparece sem JavaScript, e a regra de `apps/web/AGENTS.md` continua sendo o `<Suspense>`. Na spec `007-layout-moderno`, as duas áreas perderam o `layout.tsx`, e cada página de aba monta a moldura.

## Opções consideradas

- **Rota bloqueante por critério**: `instant = false` em cada `page.tsx` e a leitura da API fora de `<Suspense>` em toda página que precisa mostrar dados da API sem JavaScript; hoje, as três.
- **Uma exceção nomeada por página, um ADR para cada**: perdeu porque as três seguem o mesmo molde, e a área da conta e `/getting-started` já foram decididas por ele.
- **Streaming nas páginas novas**: perdeu porque, sem JavaScript, a área da conta e os primeiros passos mostrariam só o fallback, contra a Q-004 da `005` e o CA-65 da `007`.

## Decisão

Escolhida a **rota bloqueante por critério**: uma página só vira bloqueante quando precisa mostrar dados da API sem JavaScript, e a lista das que são fica em `docs/web/reference/arquitetura.md`, seção Rota bloqueante. As outras continuam com o `<Suspense>`.

## Consequências

- Bom: sem JavaScript, as três rotas trazem no HTML o cabeçalho, as abas, os formulários e as listas, e os e2e sem JavaScript de cada uma falham se deixarem de trazer.
- Ruim: abrir uma dessas rotas, ou trocar de aba, espera a API sem `Skeleton`.
- Ruim: o `notFound()` responde HTTP 200, e não 404, e a página leva `noindex`; um `redirect()` depois de a resposta começar precisa de um `<Suspense>` em volta para funcionar sem JavaScript.
- Ruim: uma Server Action que muda o que o shell mostra chama `refresh()` antes do `redirect()`.

## Referências

Consultado em 2026-12-20.

- [Next.js encountered uncached data during prerendering or a navigation](https://nextjs.org/docs/messages/blocking-prerender-dynamic), lida na cópia empacotada com o `next` instalado (`apps/web/node_modules/next/dist/docs/messages/blocking-prerender-dynamic.md`): recomenda o `<Suspense>` para o dado lido a cada requisição e descreve `instant = false`, no layout ou na página, como a saída para a rota em que a navegação espera a renderização.
