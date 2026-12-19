# Briefing: implementar `04-tarefas-lista`, rodada 03

Você é o implementador desta task da spec `007-layout-moderno`. Você recebe este arquivo e os que ele manda ler, e nada mais. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/04-tarefas-lista`.

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens, na ordem, antes de escrever código. As fontes valem no commit `b79257fcf323df2db17a61186333e4d51e258d81` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/007-layout-moderno`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/04-tarefas-lista/.mass-spec/007-layout-moderno/tasks/04-tarefas-lista`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-07 (Lista larga no computador); CA-10 (Chips de status com contador); CA-11 (Linha inteira da tarefa abre a tarefa); CA-12 (Autor só com o avatar); CA-13 (Autor de conta excluída); CA-24 (Item inteiro da lista no celular); CA-25 (Nova tarefa flutuante no celular); CA-26 (Chips que não cabem no celular); CA-36 (Primeiro uso das tarefas para quem pode convidar); CA-37 (Primeiro uso das tarefas para quem não pode convidar).
3. `contract.md`, na pasta da task: o que ela expõe e consome. O contrato de outra task citado ali está em `tasks/<task>/contract.md`, na pasta da spec.
4. `plan.md`, na pasta da task, inteiro.
5. `spec.md`, seção **Limites** e seção **Domínio e armadilhas**.
6. `breakdown.md`, seção **Decisões transversais**.
7. `context.md`: seção **Checks**, seção **Passos de qualidade** e, na seção **Convenções**, as áreas que a unidade toca.

## Quando a rodada está pronta

- Cada cenário (CA-07, CA-10, CA-11, CA-12, CA-13, CA-24, CA-25, CA-26, CA-36, CA-37) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 04-tarefas-lista --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem, os desvios do plano ou do contrato e os arquivos de **Leia antes de começar** que você leu. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Leia `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/04-tarefas-lista/.mass-spec/007-layout-moderno/tasks/04-tarefas-lista/reviews/round-02.md`: a seção **Achados** é o que esta rodada corrige.

## Decisões e respostas

- Q-014 (instrucao): implemente mas use o modelo high do opus
- Q-015 (pergunta): Destino dos merges: A (branch da spec spec/007-layout-moderno, vira um PR) ou B (direto na main)? Recomendado: A. → A: branch da spec
- Q-016 (pergunta): A onda 1 tem uma task só (01-design, que no repositório só escreve na pasta da spec): roda na worktree principal ou numa worktree própria? Recomendado: principal. → Worktree principal
- Q-021 (decisao): Decisões do orquestrador no plano da onda 3, a partir dos rascunhos dos planos: (1) o campo role do ActiveOrganization e canInvite em lib/organization-roles.ts são da 04-tarefas-lista; o lote 2 (08, 09) só é disparado depois do merge do lote 1 (04, 05, 06) e reaproveita o campo; (2) a mudança do PageBar (phoneActions) e do Person (prop email) é da 04; a 05 não toca neles; (3) o CA-41 passa a 'Perfil salvo' em /account sem JavaScript, porque /tasks/new e /tasks/<id> pedem JavaScript hoje (docs/web/reference/tarefas.md, Sem JavaScript); (4) os arquivos fora das áreas que os planos listam entram nas áreas das tasks no breakdown.json.
- Q-023 (instrucao): Instrução do usuário ao aprovar o gate da onda 3: 'Sim, prossiga até concluir a spec'. O orquestrador segue pelas ondas e fases seguintes sem parar para perguntar o que tem opção recomendada; o gate da onda 4 fica aprovado por esta instrução, com as decisões listadas no relatório final; o gate final apresenta o report.md ao usuário.
