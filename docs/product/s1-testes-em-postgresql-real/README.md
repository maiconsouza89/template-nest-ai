# S1 · Testes em PostgreSQL real

- **Depende de:** nada
- **Decisões:** Q6, Q19 (só a infraestrutura), Q24 (só a lista de comandos)
- **Escopo do commit:** `test`, ou sem escopo, porque atravessa o projeto

## Objetivo

Um banco só em todos os testes: o PostgreSQL 19 de produção, num container do Testcontainers. Saem o PGlite, o patch no `pg`, o banco modelo em arquivo, o `withDeadline` e a quarta camada de teste. O comportamento da aplicação não muda. Esta tarefa é a rede de segurança das próximas.

## Escopo

**Muda**
- `vitest.config.ts`: três projetos (`unit`, `int` e `e2e`). `int` e `e2e` usam o global setup do container.
- `test/database/postgres-container.global-setup.ts` vira o único global setup. Ele sobe o container e migra o banco modelo uma vez por execução.
- `test/database/postgres-database.ts` vira o único helper de banco de teste. Ele cria um banco por arquivo com `CREATE DATABASE … TEMPLATE model` e devolve o `Database` (para os testes int) e a URL (para os e2e).
- `test/create-test-app.ts`: o app de teste conecta no banco do arquivo pela URL. Em vez de sobrescrever `DATABASE_OPTIONS`, ele sobrescreve o namespace `databaseConfig.KEY` com `{ url }`. Com isso, o `DatabaseOptionsModule` e o `DATABASE_OPTIONS` saem de `src/database/database.module.ts`.
- Os `*.concurrency-spec.ts` de `src/` viram casos dentro do `*.int-spec.ts` do mesmo repositório ou store.
- `package.json`: sai o script `test:concurrency` e a dependência `@electric-sql/pglite`.
- `.github/workflows/ci.yml`: sai a camada `concurrency` da matriz de testes.
- A lista de comandos em `AGENTS.md`, `README.md` e `CONTRIBUTING.md`: sai o `test:concurrency`, e `test:int` e `test:e2e` passam a dizer "precisa de Docker".

**Sai**
- `test/database/pglite-pool.ts`, `pglite-model.global-setup.ts`, `test-database.ts`, `deadline.ts`.
- Os testes da infraestrutura de teste: `test-database.int-spec.ts`, `test-database-isolation.int-spec.ts`, `deadline.int-spec.ts` e `postgres-database.concurrency-spec.ts`.

**Fora do escopo**
- Cortar ou juntar specs da aplicação. Isso é a S5. Aqui só se movem os casos de concorrência para dentro do int correspondente.

## Orientações

- **Base pronta:** o global setup do container e o clone por `TEMPLATE` já existem e funcionam na suíte de concorrência atual. A tarefa é estender esse caminho às camadas `int` e `e2e` e apagar o outro.
- **Um pool com várias conexões por arquivo:** as corridas só aparecem com conexões simultâneas (skill `nestjs-data`: *"Async drivers yield between statements"*). Cada arquivo fecha o próprio pool no `afterAll`. O banco do arquivo some quando o container para.
- **Variáveis de ambiente nos testes:** a skill `nestjs-testing` lembra que *"module options are read when the module file is imported"*. O `DATABASE_URL` de `vitest.config.ts` continua sendo um valor que não conecta em nada. O banco real chega pelo override do namespace, depois do import.
- **`overrideProvider` no namespace:** o `createTestApp` já sobrescreve o `httpConfig.KEY` do mesmo jeito. Siga o mesmo padrão.
- **Tempo:** o container sobe uma vez por execução e por projeto. Meça `npm run test:int` e `npm run test:e2e` antes e depois, e registre os números na descrição do PR.
- **Sem `withDeadline`:** um global setup que trava é um caso raro (Q2). O Testcontainers já tem timeout próprio para o container ficar pronto.
- **Testcontainers:** antes de usar uma API nova do `@testcontainers/postgresql`, consulte o Context7, como manda o `AGENTS.md`.

## Critérios de aceite

- [x] `vitest.config.ts` tem exatamente os projetos `unit`, `int` e `e2e`, e `int` e `e2e` usam o setup do container.
- [x] `grep -ri pglite` no repositório (fora do `CHANGELOG` e dos ADRs) não encontra nada, e `@electric-sql/pglite` não está no `package.json`.
- [x] Não existe nenhum arquivo `*.concurrency-spec.ts`. Cada caso de corrida que existia está num `*.int-spec.ts` e passa contra o PostgreSQL real.
- [x] Cada arquivo de teste com banco usa um banco próprio. Um teste que grava uma linha não aparece para outro arquivo, e isso fica provado por rodar a suíte em paralelo, sem nenhum teste dedicado a isso.
- [x] `src/database/database.module.ts` não tem mais `DatabaseOptionsModule` nem `DATABASE_OPTIONS`.
- [x] `npm test`, `npm run test:int` e `npm run test:e2e` passam localmente e no CI. O tempo antes e depois está na descrição do PR.
- [x] O CI não tem mais a camada `concurrency`, e o check obrigatório `CI passed` continua verde.
- [x] `AGENTS.md`, `README.md` e `CONTRIBUTING.md` listam os comandos novos.

## Documentação

- **ADR:** um novo registro substitui o 0008 ("Testar com PostgreSQL real em container"). O 0008 ganha `superseded-by`. Use a skill `adr-writer`.
- **Glossário:**
  - "PGlite" sai.
  - "Banco modelo" é reescrito: passa a ser o banco do container que recebe as migrations e é clonado por arquivo.
  - "Teste de concorrência" sai.
  - "Teste de integração" passa a dizer que roda contra PostgreSQL real, com corridas incluídas.
  - "CI" passa a citar três camadas de teste.
- **Referência e how-to:** `docs/reference/testes.md`, `docs/reference/integracao-continua.md`, `docs/reference/banco-de-dados.md` (se citar a injeção do banco nos testes) e `docs/how-to/testar-codigo-que-usa-o-banco.md`.
