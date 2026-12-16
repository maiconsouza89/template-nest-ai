# Briefing: implementar `08-web-zona-de-perigo`, rodada 02

Você é o implementador desta task da spec `004-organizacao-redesign`. Você recebe este arquivo e os que ele manda ler, e nada mais. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/08-web-zona-de-perigo`.

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens, na ordem, antes de escrever código. As fontes valem no commit `4d6daa15d988ec4b576e355b00db9d117d04577b` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/004-organizacao-redesign`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/08-web-zona-de-perigo/.mass-spec/004-organizacao-redesign/tasks/08-web-zona-de-perigo`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-25 (Sair da organização); CA-26 (O único owner não sai); CA-27 (Transferir pelo web); CA-28 (Ninguém para receber a propriedade); CA-29 (Excluir digitando o nome).
3. `contract.md`, na pasta da task: o que ela expõe e consome. O contrato de outra task citado ali está em `tasks/<task>/contract.md`, na pasta da spec.
4. `plan.md`, na pasta da task, inteiro.
5. `spec.md`, seção **Limites** e seção **Domínio e armadilhas**.
6. `breakdown.md`, seção **Decisões transversais**.
7. `context.md`: seção **Checks**, seção **Passos de qualidade** e, na seção **Convenções**, as áreas que a unidade toca.

## Quando a rodada está pronta

- Cada cenário (CA-25, CA-26, CA-27, CA-28, CA-29) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 08-web-zona-de-perigo --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem, os desvios do plano ou do contrato e os arquivos de **Leia antes de começar** que você leu. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Leia `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/08-web-zona-de-perigo/.mass-spec/004-organizacao-redesign/tasks/08-web-zona-de-perigo/reviews/round-01.md`: a seção **Achados** é o que esta rodada corrige.

## Decisões e respostas

- Q-007 (instrucao): Brief de /mass-spec-ai em 2026-12-15: 'implemente a spec 004 proxima onda'. Instrução para a spec ativa: iniciar a implementação da onda 1, cujo gate (Q-006) foi aprovado com 'não implementar ainda'.
- Q-008 (pergunta): Destino dos merges da 004-organizacao-redesign: (A) a branch da spec, spec/004-organizacao-redesign, que vira um PR para você aprovar; (B) direto na main. → A: branch da spec
- Q-009 (instrucao): Resposta 'sim' ao fim da onda 1, à frase 'O próximo passo é planejar a onda 2 (05-web-area e 06-web-organizacoes) e abrir o gate dela, que inclui o design': seguir para o planejamento da onda 2. Não é a aprovação do design nem do gate da onda 2, que são perguntados à parte.
- Q-013 (instrucao): Brief de /mass-spec-ai em 2026-12-15, com a onda 2 integrada (05-web-area e 06-web-organizacoes em merged): 'prossiga'. Instrução para a spec ativa: seguir para o planejamento da onda 3 (07-web-membros e 08-web-zona-de-perigo). Não é a aprovação do gate da onda 3, que é perguntado à parte.
- Q-08-001 (decisao): Achado 1 da rodada 01 (reviews/round-01.md): aprovada a ação ⚠️ não prevista no plano, a linha 128 de apps/web/test/e2e/organization-roles.e2e-spec.ts (arquivo da 07-web-membros), em que 'Sair da organização' passa de link a botão no teste CA-11. Justificativa: o CA-25 do spec.md troca o link de ?leave=1 pelo botão do diálogo, e o breakdown.md, Pontos de conflito, apps/web/test/e2e/, admite fora das listas 'só o que a tela nova quebra'. A linha fica na 08. No merge, a 07 reescreve esse arquivo: o resultado tem de manter getByRole('button', { name: 'Sair da organização' }) no CA-11.
- Q-08-002 (decisao): Achado 2 da rodada 01 (reviews/round-01.md): a lista do FieldSelect abre deslocada dentro do Dialog. A peça é comum à 07-web-membros e à 08, e o breakdown.md, Pontos de conflito, Peça comum da onda 3, só deixa a 07 mudar o field-select.tsx além do git mv. Para não haver duas correções diferentes da mesma peça, a correção tem uma casa só: a rodada de correção da 08 só é disparada depois do veredito da rodada 01 da 07, que diz em qual das duas tasks a correção entra.
- Q-08-003 (decisao): Branch da 08 atualizada com a integração depois do merge da 07-web-membros (commit 76d82cb na worktree da 08), antes da rodada 02. Um conflito, em apps/web/test/e2e/support.ts, resolvido pela saída do breakdown.md, Pontos de conflito, apps/web/test/e2e/: entram os dois blocos de helpers, o da 07 antes. O organization-roles.e2e-spec.ts mesclou sozinho e manteve o botão 'Sair da organização' no CA-11 (Q-08-001). O field-select.tsx e os dois imports de features/tasks/form/ ficaram iguais aos da integração, com o onValueChange da 07.
- Q-08-004 (decisao): Achado 2 da rodada 01 (reviews/round-01.md), casa da correção (fecha a Q-08-002): a 07-web-membros foi aceita na rodada 01 sem esse achado (o verificador dela não mediu a posição da lista do Select) e já está na integração. A correção entra na rodada 02 da 08, sobre a integração. Fica aprovada a ação ⚠️ não prevista no plano: mudar a peça comum apps/web/src/components/form/field-select.tsx e, se a causa estiver lá, apps/web/src/components/ui/dialog.tsx, para a lista abrir junto do campo dentro de um Dialog. Justificativa: o CA-27 do spec.md e o plano da 08, Desenho, Os diálogos ('a lista do Select abre dentro do próprio campo'). A correção vale também para o diálogo Mudar papel da 07 (CA-16), que usa a mesma peça: confira nele o mesmo deslocamento e, se existir, a mesma correção tem de resolvê-lo; fica aprovado acrescentar a afirmação da posição da lista ao teste do CA-16 em apps/web/test/e2e/organization-members.e2e-spec.ts, além da do CA-27. Os testes da 07 têm de continuar passando sem outra mudança. Se a correção exigir dependência nova, diferença em relação aos frames do Figma ou tirar a lista de dentro do diálogo, pare e pergunte (spec.md, Limites).
