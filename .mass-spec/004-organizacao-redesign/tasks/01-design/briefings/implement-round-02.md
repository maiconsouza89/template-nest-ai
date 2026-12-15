# Briefing: implementar `01-design`, rodada 02

Você é o implementador desta task da spec `004-organizacao-redesign`. Você recebe este arquivo e os que ele manda ler, e nada mais. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/01-design`.

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens, na ordem, antes de escrever código. As fontes valem no commit `da76dc08077b4bd2d8328b62bf6256e6489cfb25` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/004-organizacao-redesign`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/01-design/.mass-spec/004-organizacao-redesign/tasks/01-design`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-36 (O design cobre os cenários e os estados).
3. `contract.md`, na pasta da task: o que ela expõe e consome. O contrato de outra task citado ali está em `tasks/<task>/contract.md`, na pasta da spec.
4. `plan.md`, na pasta da task, inteiro.
5. `spec.md`, seção **Limites** e seção **Domínio e armadilhas**.
6. `breakdown.md`, seção **Decisões transversais**.
7. `context.md`: seção **Checks**, seção **Passos de qualidade** e, na seção **Convenções**, as áreas que a unidade toca.

## Quando a rodada está pronta

- Cada cenário (CA-36) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 01-design --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem, os desvios do plano ou do contrato e os arquivos de **Leia antes de começar** que você leu. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Leia `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/01-design/.mass-spec/004-organizacao-redesign/tasks/01-design/reviews/round-01.md`: a seção **Achados** é o que esta rodada corrige.

## Decisões e respostas

- Q-007 (instrucao): Brief de /mass-spec-ai em 2026-12-15: 'implemente a spec 004 proxima onda'. Instrução para a spec ativa: iniciar a implementação da onda 1, cujo gate (Q-006) foi aprovado com 'não implementar ainda'.
- Q-008 (pergunta): Destino dos merges da 004-organizacao-redesign: (A) a branch da spec, spec/004-organizacao-redesign, que vira um PR para você aprovar; (B) direto na main. → A: branch da spec
- Q-01-001 (decisao): Correção do contrato da 01-design depois da rodada 01 (achado 1 do verificador): a linha 'organization-general / no-javascript / 1440' contradizia o CA-32 do spec.md (a aba Membros com a tabela e o aviso) e o contrato da 05-web-area (Aviso sem JavaScript: a aba Geral não o usa). Passa a 'organization-members / no-javascript / 1440': a aba Membros do owner, igual a organization-members / owner, com o aviso acima da busca; o quadro 385:8499 da aba Geral sai. Convidar e os menus '⋯' continuam no quadro: o spec.md (Área da organização, O9) só diz que os diálogos precisam de JavaScript e que as listas continuam visíveis, e o contrato da 05 só acrescenta o <noscript> acima do conteúdo. O total de quadros não muda (36 e 8). A conferir pelo usuário no gate do design.
