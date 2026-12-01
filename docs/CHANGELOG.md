# Changelog

## Não lançado

### 2026-12-01 — Base do projeto

- A aplicação passa a rodar sobre o `NodeAdapter` (`@nestjs/platform-node`) e escuta em `0.0.0.0:$PORT`; `@nestjs/platform-express` e `@types/express` saíram.
- `src/configure-app.ts` concentra a configuração global da aplicação, chamada por `main.ts` e pelo teste e2e.
- Node.js 26: `.nvmrc`, `engines.node` `>=26` e `@types/node` 26.
- Vitest 5 nos testes unitários e e2e.
- Licença MIT: arquivo `LICENSE` e campo `license` do `package.json`.
- Branch padrão renomeada de `master` para `main`.
- Acervo de ADRs criado em `docs/adr/`.
- `CONTRIBUTING.md` define os tipos e escopos de commit, quando marcar uma mudança incompatível e como as versões sobem.

Documentos: [Inicialização da aplicação](reference/inicializacao.md) · [ADR 0001](adr/0001-usar-adrs-para-decisoes-de-arquitetura.md) · [ADR 0002](adr/0002-usar-nodeadapter-em-vez-de-express.md) · [Glossário](glossario.md) · [CONTRIBUTING](../CONTRIBUTING.md)
