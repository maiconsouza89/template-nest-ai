---
status: proposed
date: 2026-12-07
title: 'Gerar o cliente da API com openapi-typescript e openapi-fetch'
description: 'Por que tipos gerados de um documento OpenAPI versionado, com openapi-fetch, em vez de um pacote Zod compartilhado, de contrato em código ou de orval e hey-api.'
supersedes:
superseded-by:
---

# 0019. Gerar o cliente da API com openapi-typescript e openapi-fetch

## Contexto e problema

O web ([ADR 0018](0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md)) precisa chamar a API com tipos que quebrem a compilação quando o contrato mudar. A API já descreve tudo no OpenAPI, gerado dos schemas Zod ([ADR 0013](0013-validar-tudo-com-zod-imposto-pela-revisao.md)), com `operationId` estáveis. A escolha fixa onde mora o contrato, como uma quebra aparece na revisão e o que um projeto derivado faz quando o front fica em outro repositório.

## Opções consideradas

- **openapi-typescript + openapi-fetch sobre um `openapi.json` versionado**: só tipos gerados, mais um `fetch` tipado pequeno, com middleware para autenticação.
- **orval ou @hey-api/openapi-ts**: perderam porque geram muito mais código e empurram para o TanStack Query. O hey-api ainda se declara em desenvolvimento inicial.
- **Pacote de schemas Zod compartilhado**: perdeu porque prende o web à major do Zod da API, expõe os schemas internos dela e exige um pacote compilado para o Node ESM e para o bundler.
- **Contrato em código (ts-rest, oRPC, tRPC)**: perdeu porque exige reescrever os controllers, e a integração oRPC com Nest é experimental, como a [pesquisa do monorepo](../product/research/monorepo-template/relatorio.md) já tinha registrado.

## Decisão

Escolhidos o **openapi-typescript e o openapi-fetch, com versão exata, sobre o documento OpenAPI versionado em `apps/api/openapi.json`**, porque o gerado é um arquivo de tipos cujo diff mostra a mudança de contrato e o cliente não impõe camada de dados. O mesmo arquivo serve a um front em outro repositório.

## Consequências

- Bom: mudar uma rota sem regenerar o documento e os tipos faz o CI falhar, e o diff dos dois arquivos mostra a quebra na revisão.
- Bom: o web não valida as respostas em runtime nem depende do Zod da API.
- Ruim: o openapi-fetch é 0.x e sem release desde junho de 2026; um upgrade pode quebrar a API do cliente, e por isso a versão é exata.
- Ruim: quem muda a API tem um passo a mais antes do commit (`pnpm openapi generate`).

## Referências

Consultado em 2026-12-07.

- [openapi-fetch](https://openapi-ts.dev/openapi-fetch/): cliente tipado a partir dos tipos gerados, com middleware.
- [@hey-api/openapi-ts, Get Started](https://heyapi.dev/openapi-ts/get-started): "initial development" e versão exata recomendada.
- [orval, Zod](https://orval.dev/docs/guides/zod): o que o orval gera além dos tipos.
