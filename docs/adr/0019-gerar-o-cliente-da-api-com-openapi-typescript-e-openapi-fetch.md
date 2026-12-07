---
status: accepted
date: 2026-12-07
title: 'Gerar o cliente da API com openapi-typescript e openapi-fetch'
description: 'Por que tipos gerados de um documento OpenAPI versionado, com openapi-fetch em versão exata mesmo em modo de manutenção, em vez de um pacote Zod compartilhado, de contrato em código, de orval, de hey-api ou do fork openapi-typesafe.'
supersedes:
superseded-by:
---

# 0019. Gerar o cliente da API com openapi-typescript e openapi-fetch

## Contexto e problema

O web ([ADR 0018](0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md)) precisa chamar a API com tipos que quebrem a compilação quando o contrato mudar. A API já descreve tudo no OpenAPI, gerado dos schemas Zod ([ADR 0013](0013-validar-tudo-com-zod-imposto-pela-revisao.md)), com `operationId` estáveis. A escolha fixa onde mora o contrato, como uma quebra aparece na revisão e o que um projeto derivado faz quando o front fica em outro repositório.

O openapi-typescript e o openapi-fetch, do mesmo repositório, estão em modo de manutenção desde 2026-09-19: o autor anunciou que não haverá mais atualizações, nem de segurança, e não indicou substituto. As versões publicadas continuam funcionando.

## Opções consideradas

- **openapi-typescript + openapi-fetch sobre um `openapi.json` versionado**: só tipos gerados, mais um `fetch` tipado pequeno.
- **Outro gerador: orval, @hey-api/openapi-ts ou o fork openapi-typesafe**: perderam por enquanto. O orval é o mais ativo, mas gera mais código, não tem procedência no npm e pede um wrapper de `fetch` escrito à mão para ler a URL em runtime e autenticar. O hey-api gera cerca do dobro do código para tipar as rotas, ainda se declara em desenvolvimento inicial e está sem versão estável desde junho de 2026. O fork gera a mesma saída, mas tem um mantenedor, um mês de vida, ainda é release candidate e não tem endosso do projeto original.
- **Pacote de schemas Zod compartilhado**: perdeu porque prende o web à major do Zod da API, expõe os schemas internos dela e exige um pacote compilado para o Node ESM e para o bundler.
- **Contrato em código (ts-rest, oRPC, tRPC)**: perdeu porque exige reescrever os controllers, e a integração oRPC com Nest é experimental.

## Decisão

Escolhidos o **openapi-typescript e o openapi-fetch, com versão exata, sobre o documento OpenAPI versionado em `apps/api/openapi.json`**, porque o gerado é um arquivo só de tipos cujo diff mostra a mudança de contrato, o cliente não impõe camada de dados, e o que vai para produção são 17 KB sem dependências. O mesmo arquivo serve a um front em outro repositório.

A troca, pelo fork ou pelo orval, vem com um ADR novo que substitui este, quando acontecer o primeiro destes gatilhos: o repositório precisar do TypeScript 7, sair um alerta de segurança num dos dois pacotes, ou o fork ficar estável com mais de um mantenedor.

## Consequências

- Bom: mudar uma rota sem regenerar o documento e os tipos faz o CI falhar, e o diff dos dois arquivos mostra a quebra na revisão.
- Bom: o web não valida as respostas em runtime nem depende do Zod da API.
- Ruim: os dois pacotes não recebem correções. O risco fica baixo porque o gerador só roda em desenvolvimento e o cliente não tem dependências, mas é um risco aceito. O openapi-typescript declara `typescript ^5.x`: com o TypeScript 6 da API funciona, com uma regra `peerDependencyRules` no `pnpm-workspace.yaml`, e com o 7 quebra.
- Ruim: com um middleware registrado (`client.use()`), o openapi-fetch chama `Math.random()`, o que quebra a pré-renderização com Cache Components. O `Authorization` e o refresh entram por um `fetch` próprio passado ao `createClient`.
- Ruim: quem muda a API tem um passo a mais antes do commit (`pnpm generate`).

## Referências

Consultado em 2026-12-07.

- [openapi-typescript in maintenance mode](https://github.com/openapi-ts/openapi-typescript/issues/2874): o anúncio do autor, de 2026-09-19.
- [openapi-fetch](https://openapi-ts.dev/openapi-fetch/): cliente tipado a partir dos tipos gerados, com middleware.
- [Math.random com Cache Components](https://github.com/openapi-ts/openapi-typescript/issues/2486): o middleware que quebra a pré-renderização.
- [@hey-api/openapi-ts, Get Started](https://heyapi.dev/openapi-ts/get-started): "initial development" e versão exata recomendada.
- [orval, Zod](https://orval.dev/docs/guides/zod): o que o orval gera além dos tipos.
- [openapi-typesafe](https://github.com/openapi-typesafe/openapi-typesafe): o fork, com a mesma saída.
- [oRPC, Nest](https://orpc.unnoq.com/docs/openapi/nest/implement-contract): a integração com Nest é "currently experimental and may be subject to breaking changes".
