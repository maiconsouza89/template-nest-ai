# Briefing: implementar `05-web-area`, rodada 01

Você é o implementador desta task da spec `004-organizacao-redesign`. Você recebe este arquivo e os que ele manda ler, e nada mais. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/05-web-area`.

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens, na ordem, antes de escrever código. As fontes valem no commit `77a18df112e7fedbcc35d9478708e27a2eeda11e` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/004-organizacao-redesign`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/05-web-area/.mass-spec/004-organizacao-redesign/tasks/05-web-area`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-12 (As abas por papel); CA-13 (Renomear na aba Geral); CA-14 (A aba Geral para um member); CA-32 (A área sem JavaScript).
3. `contract.md`, na pasta da task: o que ela expõe e consome. O contrato de outra task citado ali está em `tasks/<task>/contract.md`, na pasta da spec.
4. `plan.md`, na pasta da task, inteiro.
5. `spec.md`, seção **Limites** e seção **Domínio e armadilhas**.
6. `breakdown.md`, seção **Decisões transversais**.
7. `context.md`: seção **Checks**, seção **Passos de qualidade** e, na seção **Convenções**, as áreas que a unidade toca.

## Quando a rodada está pronta

- Cada cenário (CA-12, CA-13, CA-14, CA-32) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
- Os achados da seção **Achados a corrigir** estão resolvidos.
- A autochecagem passa inteira: os testes dos cenários, todos os comandos de **Checks** e todos os **Passos de qualidade**.
- Existe um commit com tudo, na branch em que a pasta já está, na convenção de commits do repositório. O commit inclui `.mass-spec/` quando o git a rastreia.

## Regras

- Você escreve código e testes. Os arquivos de planejamento que você leu, `state.json`, `report.md`, `reviews/` e `evidence/` pertencem a outros papéis; o merge, ao orquestrador.
- Siga o plano, de fora para dentro: o teste de aceitação do cenário primeiro, falhando; depois os unitários; depois a implementação.
- Os testes que já existem continuam rodando e afirmando o que afirmavam.
- Deixe documentação geral e changelog como estão: rodam uma vez, depois dos merges.
- Uma ação marcada ⚠️ nos Limites só é sua se estiver em **Ações ⚠️ previstas**, no plano, ou em **Decisões e respostas**, abaixo.
- Ao travar (dúvida que as fontes não respondem, ação ⚠️ não prevista, autochecagem que não fecha), registre e devolva o controle, sem commit:

  ```bash
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 05-web-area --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem, os desvios do plano ou do contrato e os arquivos de **Leia antes de começar** que você leu. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Primeira rodada: não há achados.

## Decisões e respostas

- Q-007 (instrucao): Brief de /mass-spec-ai em 2026-12-15: 'implemente a spec 004 proxima onda'. Instrução para a spec ativa: iniciar a implementação da onda 1, cujo gate (Q-006) foi aprovado com 'não implementar ainda'.
- Q-008 (pergunta): Destino dos merges da 004-organizacao-redesign: (A) a branch da spec, spec/004-organizacao-redesign, que vira um PR para você aprovar; (B) direto na main. → A: branch da spec
- Q-009 (instrucao): Resposta 'sim' ao fim da onda 1, à frase 'O próximo passo é planejar a onda 2 (05-web-area e 06-web-organizacoes) e abrir o gate dela, que inclui o design': seguir para o planejamento da onda 2. Não é a aprovação do design nem do gate da onda 2, que são perguntados à parte.
- Q-05-001 (decisao): A conferir ao planejar a onda 2 (achados do /code-review do implementador da 02-api-listas sobre o planejamento): (1) um not-found.tsx não vale para o notFound() lançado pelo layout de [organizationId]; o plano da 05 precisa dizer de onde sai a página de organização não encontrada e a de aba escondida. (2) Fora do diff, já existente: com mais de 20 organizações, active-organization.ts só enxerga a primeira página.
