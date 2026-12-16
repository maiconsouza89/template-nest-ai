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
