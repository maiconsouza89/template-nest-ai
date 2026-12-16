# Perguntas e instruções: 005-conta-redesign / 05-api-exclusao

Escrito só pelo comando `question`. Não edite à mão.

## Q-05-001 · pergunta · plan
- **Quando:** 2026-12-16T16:00:12Z
- **Texto:** Se a mesma conta cria uma organização no instante em que se exclui, sobra uma organização vazia e órfã. O plano não fecha esse caso. Aceita?
- **Opções:** A: aceitar o caso, registrado como caso aceito | B: trava na linha da conta durante a exclusão
- **Recomendada:** A
- **Resposta:** A: aceitar. A organização vazia que sobra quando a conta cria uma organização no instante da exclusão é um caso aceito, a registrar nos Casos aceitos de docs/api/reference/arquitetura.md na fase integrate; a 05 não trava a linha da conta.
- **Respondida em:** 2026-12-16T17:17:40Z
- **Impacto:** tasks/05-api-exclusao/plan.md

## Q-05-002 · decisao · plan
- **Quando:** 2026-12-16T19:08:00Z
- **Texto:** (Reregistrada: a primeira, Q-05-002, ficou na worktree da task, removida depois do merge.) Merge da 05-api-exclusao sobre a integração com a 04-api-sessoes: seis conflitos resolvidos mantendo as duas mudanças. openapi.json e schema.d.ts regerados com pnpm generate; account.module.ts com os imports, controllers e providers das duas (ponto de conflito 'apps/api/src/account/, onda 2'); fake-api.ts com os blocos e as linhas do comentário das duas; account.mapper.ts e account.schemas.ts com as definições das duas lado a lado, imports unidos. O breakdown previa conflito só no account.module.ts; a saída nos dois arquivos foi a mesma regra, por serem adições independentes. Regressão: test (API 181, web 837), test:int (101), test:e2e (API 272, web 354), lint e build com saída 0.
