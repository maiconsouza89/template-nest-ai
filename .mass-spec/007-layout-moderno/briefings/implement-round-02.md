# Briefing: implementar `integration`, rodada 02

Você é o implementador desta task da spec `007-layout-moderno`. Você recebe este arquivo e os que ele manda ler, e nada mais. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai`.

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens, na ordem, antes de escrever código. As fontes valem no commit `71a6bb1981080c7d112ec4cb7d63ef1ab4027c6e` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/007-layout-moderno`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `spec.md`, seção **Cenários**: todos. A unidade é a integração inteira.
2. `tasks/<task>/contract.md`, na pasta da spec: os contratos que os cenários exercitam.
3. `tasks/<task>/plan.md`, na pasta da spec, seções **Convenções** e **Ações ⚠️ previstas** de cada task. A integração não tem plano próprio: a correção segue os achados.
4. `spec.md`, seção **Limites** e seção **Domínio e armadilhas**.
5. `breakdown.md`, seção **Decisões transversais**.
6. `context.md`: seção **Checks**, seção **Passos de qualidade** e, na seção **Convenções**, as áreas que a unidade toca.

## Quando a rodada está pronta

- Cada cenário (CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-07, CA-08, CA-09, CA-10, CA-11, CA-12, CA-13, CA-14, CA-15, CA-16, CA-17, CA-18, CA-19, CA-20, CA-21, CA-22, CA-23, CA-24, CA-25, CA-26, CA-27, CA-28, CA-29, CA-30, CA-31, CA-32, CA-33, CA-34, CA-35, CA-36, CA-37, CA-38, CA-39, CA-40, CA-41, CA-42, CA-43, CA-44, CA-45, CA-46, CA-47, CA-48, CA-49, CA-50, CA-51, CA-52, CA-53, CA-54, CA-55, CA-56, CA-57, CA-58, CA-59, CA-60, CA-61, CA-62, CA-63, CA-64, CA-65, CA-66, CA-67, CA-68, CA-69, CA-70, CA-71, CA-72, CA-73, CA-74) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task integration --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem, os desvios do plano ou do contrato e os arquivos de **Leia antes de começar** que você leu. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Leia `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/007-layout-moderno/reviews/round-01.md`: a seção **Achados** é o que esta rodada corrige.

## Decisões e respostas

- Q-014 (instrucao): implemente mas use o modelo high do opus
- Q-015 (pergunta): Destino dos merges: A (branch da spec spec/007-layout-moderno, vira um PR) ou B (direto na main)? Recomendado: A. → A: branch da spec
- Q-016 (pergunta): A onda 1 tem uma task só (01-design, que no repositório só escreve na pasta da spec): roda na worktree principal ou numa worktree própria? Recomendado: principal. → Worktree principal
- Q-021 (decisao): Decisões do orquestrador no plano da onda 3, a partir dos rascunhos dos planos: (1) o campo role do ActiveOrganization e canInvite em lib/organization-roles.ts são da 04-tarefas-lista; o lote 2 (08, 09) só é disparado depois do merge do lote 1 (04, 05, 06) e reaproveita o campo; (2) a mudança do PageBar (phoneActions) e do Person (prop email) é da 04; a 05 não toca neles; (3) o CA-41 passa a 'Perfil salvo' em /account sem JavaScript, porque /tasks/new e /tasks/<id> pedem JavaScript hoje (docs/web/reference/tarefas.md, Sem JavaScript); (4) os arquivos fora das áreas que os planos listam entram nas áreas das tasks no breakdown.json.
- Q-023 (instrucao): Instrução do usuário ao aprovar o gate da onda 3: 'Sim, prossiga até concluir a spec'. O orquestrador segue pelas ondas e fases seguintes sem parar para perguntar o que tem opção recomendada; o gate da onda 4 fica aprovado por esta instrução, com as decisões listadas no relatório final; o gate final apresenta o report.md ao usuário.
