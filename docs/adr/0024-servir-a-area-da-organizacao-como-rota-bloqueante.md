---
status: superseded
date: 2026-12-20
title: 'Servir a área da organização como rota bloqueante'
description: 'Por que a área da organização do web lê a API fora de `<Suspense>`, com `instant = false`, em vez de chegar por streaming como as outras páginas: para o conteúdo aparecer sem JavaScript.'
supersedes:
superseded-by: '0027'
---

# 0024. Servir a área da organização como rota bloqueante

## Contexto e problema

No web, tudo o que depende da API chega por streaming, dentro de `<Suspense>`: é a regra de `apps/web/AGENTS.md`, e a documentação do Next recomenda o `<Suspense>` quando o dado tem de ser lido a cada requisição. O que chega por streaming não aparece sem JavaScript: o HTML traz o fallback, e um script troca o conteúdo depois. A spec `004-organizacao-redesign` pede que a área da organização, `/organizations/<id>` e as abas dela, mostre o cabeçalho, o formulário do nome e as listas sem JavaScript (cenário CA-32 e o quadro `organization-members / no-javascript` do Figma). Um protótipo no Next 16.5.1 confirmou os dois comportamentos, e a escolha foi do usuário (`.mass-spec/004-organizacao-redesign/questions.md`, Q-010).

## Opções consideradas

- **Rota bloqueante só na área da organização**: `instant = false` no layout e em cada página, com a organização e a primeira página de cada lista lidas fora de `<Suspense>`.
- **Streaming, como as outras páginas**: mantém a regra e o Skeleton; perdeu porque sem JavaScript só o aviso apareceria, e o CA-32 e o quadro aprovados teriam de mudar.

## Decisão

Escolhida a **rota bloqueante só na área da organização**, porque é o que o cenário e o design aprovados pedem e o protótipo mostrou que funciona. É uma exceção, e não um segundo padrão: uma página nova fica com o `<Suspense>` e só vira bloqueante quando precisa mostrar dados da API sem JavaScript.

## Consequências

- Bom: sem JavaScript, o cabeçalho, as abas, o formulário do nome e as listas da área vêm no HTML, e o e2e do CA-32 falha se deixarem de vir.
- Ruim: abrir a área ou trocar de aba espera a API sem Skeleton.
- Ruim: o `notFound()` da área responde HTTP 200, e não 404, porque a conferência roda depois de a resposta começar; a página leva `noindex`.
- Ruim: o layout não renderiza de novo entre as abas, então a aba marcada é lida no navegador, e uma Server Action que muda o cabeçalho chama `refresh()` antes do `redirect()`.
- Ruim: `apps/web/AGENTS.md` enuncia a regra do `<Suspense>` sem a exceção, que está em `docs/web/reference/arquitetura.md`, seção Rota bloqueante.

## Referências

Consultado em 2026-12-15.

- [Next.js encountered uncached data during prerendering or a navigation](https://nextjs.org/docs/messages/blocking-prerender-dynamic), lida na cópia empacotada com o `next` 16.5.1 (`messages/blocking-prerender-dynamic.md`): recomenda o `<Suspense>` para o dado lido a cada requisição e descreve `instant = false`, no layout ou na página, como a saída para a rota sem casca estática útil, em que a navegação espera a renderização.
