# AGENTS.md do app `api`

Complementa o `AGENTS.md` da raiz, que traz o fluxo de entrega, as fontes de consulta, a documentação e os commits. Os caminhos abaixo são relativos a `apps/api/`, salvo os de `docs/`.

## Projeto
API em NestJS. ESM, Vitest, PostgreSQL com Drizzle, validação com Zod.

## Comandos
Os checks da entrega rodam da raiz, pelo Turborepo (`pnpm lint`, `pnpm build`, `pnpm test`, `pnpm test:int`, `pnpm test:e2e`, `pnpm test:journey`). Os scripts que só existem neste app rodam com o filtro, de qualquer pasta:

```bash
pnpm --filter api lint:arch                 # só as regras de arquitetura
pnpm --filter api arch:graph                # regenera docs/api/reference/arquitetura.mmd
pnpm --filter api exec vitest run --project int src/tasks/tasks.repository.int-spec.ts
```

Os demais estão no `package.json` deste app; cada um é explicado no documento de `docs/api/` do assunto. O `.env` que a API lê é o `apps/api/.env`.

## Arquitetura
Modular por feature: cada feature é um módulo Nest em `src/<feature>/` com controller, service, repositório, schemas e testes juntos, e outra feature só usa o que ele exporta. Siga SOLID: o controller cuida de HTTP, o service da regra de negócio, o repositório do acesso a dados; dependa de abstrações injetadas por token e provider do Nest. Pondere YAGNI em toda mudança: escreva só o que a tarefa pede hoje, e cada abstração, opção ou ponto de extensão entra quando um uso real o pede. `src/tasks/` é a feature de referência: para criar uma feature, copie-a seguindo `docs/api/how-to/criar-uma-feature.md`.

O detalhe de cada módulo e de cada convenção (configuração, erros, logs, banco, testes...) está em `docs/api/`, na raiz do repositório:
- `docs/api/reference/`: um documento por módulo ou assunto. Leia o do que a tarefa toca antes de mexer nele.
- `docs/api/how-to/`: receitas de tarefas recorrentes (variável de ambiente, erro de domínio, migration, teste com banco...).
- `docs/api/reference/arquitetura.md`: as fronteiras que o `pnpm lint` verifica.
- `docs/adr/`: o porquê das decisões.
- `docs/glossario.md`: os termos do projeto.
