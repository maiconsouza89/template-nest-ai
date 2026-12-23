# Briefing: implementar `07-limpar-autenticacao`, rodada 02

Você é o implementador desta task da spec `008-performance-dos-testes`. Você recebe este arquivo e os que ele manda ler, e nada mais. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/008-performance-dos-testes/07-limpar-autenticacao`.

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens, na ordem, antes de escrever código. As fontes valem no commit `b9f91c75b407a9625fc399eae3fb8e6d0998d714` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/008-performance-dos-testes`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/008-performance-dos-testes/07-limpar-autenticacao/.mass-spec/008-performance-dos-testes/tasks/07-limpar-autenticacao`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-20 (Limpar os e2e da autenticação); CA-21 (Provar no Vitest as ações de autenticação e dos primeiros passos); CA-22 (Terminar o CI em até 5 minutos).
3. `contract.md`, na pasta da task: o que ela expõe e consome. O contrato de outra task citado ali está em `tasks/<task>/contract.md`, na pasta da spec.
4. `plan.md`, na pasta da task, inteiro.
5. `spec.md`, seção **Limites** e seção **Domínio e armadilhas**.
6. `breakdown.md`, seção **Decisões transversais**.
7. `context.md`: seção **Checks**, seção **Passos de qualidade** e, na seção **Convenções**, as áreas que a unidade toca.

## Quando a rodada está pronta

- Cada cenário (CA-20, CA-21, CA-22) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 07-limpar-autenticacao --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem, os desvios do plano ou do contrato e os arquivos de **Leia antes de começar** que você leu. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Leia `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/008-performance-dos-testes/07-limpar-autenticacao/.mass-spec/008-performance-dos-testes/tasks/07-limpar-autenticacao/reviews/round-01.md`: a seção **Achados** é o que esta rodada corrige.

## Decisões e respostas

- Q-002 (decisao): Entrevista 1, meta de tempo: 4 shards do e2e do web, com o CI de um PR em até 6 min agora e até 5 min depois da limpeza (hoje, 13 a 15 min). Resposta do usuário: b.
- Q-003 (decisao): Entrevista 2, o que merece um e2e no web: adotar no web a regra "uma regra, uma prova". No navegador ficam o caminho feliz de cada ação, um erro por formulário e o que só existe ali (foco, layout, acessibilidade, sem JavaScript, Server Components assíncronos); as outras variações vão para o Vitest. Um e2e só sai depois que outro teste provar a mesma regra. Resposta: sim.
- Q-004 (decisao): Entrevista 3, o que roda em cada PR: a suíte inteira continua obrigatória em todo PR; nada passa a rodar só na main. Resposta: a.
- Q-005 (decisao): Entrevista 4, login: o signIn() de apps/web/test/e2e/support.ts cria a sessão direto na API falsa e grava também o cookie da organização ativa; os testes de login, cadastro, sessão e escolha de organização continuam pela tela, por uma função separada. Resposta: sim.
- Q-006 (decisao): Entrevista 5, equilíbrio: divisão padrão do Playwright (--shard=N/4), sem lista por duração e sem fullyParallel; rever com os tempos reais do CI. Resposta: a.
- Q-007 (decisao): Entrevista 6, e2e da API: job próprio, separado dos shards do web; CI passed continua o único check obrigatório. Resposta: a.
- Q-008 (decisao): Entrevista 7, Dependabot: a configuração fica como está. Resposta: a.
- Q-009 (decisao): Entrevista 8, varreduras de acessibilidade e mobile: tirar só as repetições (mesma página, estado, tema e largura conferidos mais de uma vez); os dois temas e as duas larguras ficam. Resposta: a.
- Q-010 (decisao): Entrevista 9, jornadas: 3 testes com web, API e banco reais, num job próprio, como última entrega: cadastro com confirmação de email; convite enviado e aceito; criação e conclusão de uma tarefa. Resposta: a.
- Q-011 (decisao): Entrevista 10, execução local: 3 workers por padrão, cada um com o seu servidor do web e a sua API falsa, em portas próprias, só pelo playwright.config.ts, com o número ajustável por variável de ambiente; no CI, 1 worker por shard. Resposta: sim.
- Q-012 (decisao): Entrevista 11, ordem das entregas, em PRs pequenos: (1) shards e job da API; (2) login direto e workers locais; (3) a regra na documentação do web, as varreduras repetidas e a correção do teste instável shell-a11y no tema Escuro; (4 em diante) limpeza por área: conta, organizações, tarefas, autenticação; (último) as jornadas. Resposta: sim.
- Q-017 (instrucao): Destino A: o breakdown (Q-015) e o plano da onda 1 (Q-016), aprovados, pedem a branch da spec, um pull request por entrega e o merge na main feito pelo usuário, o que exclui o destino B
- Q-018 (instrucao): Worktree própria na onda 1: o plano da 01-shards (Q-016), aprovado, pede uma branch da task, de onde sai o pull request da entrega
- Q-019 (instrucao): Brief de 2026-12-22 ao chamar /mass-spec-ai de novo: 'use o modelo opus 5.6 no lugar do 5.5'. Instrução para a spec ativa: implementador e verificador rodam no Claude Opus 5.6, high effort (confirma a Q-016).
- Q-021 (instrucao): Instrução do usuário em 2026-12-22, em resposta ao gate da onda 2: 'Prossiga até concluir a spec'. Vale como aprovação antecipada dos gates das ondas seguintes (contratos, planos e ações ⚠️ previstas neles); o orquestrador segue sem parar a cada onda e leva ao usuário só divergências, bloqueios que as fontes não respondem e o gate final. O merge dos pull requests na main continua sendo do usuário.
- Q-07-001 (decisao): Passo 9 do plano (CA-22): PR #114 em rascunho, empilhado sobre a branch da 05 (a main ainda não recebeu os PRs anteriores). Execução 51290722716 do commit 81d9eb8d (árvore com as quatro limpezas), 3 tentativas, uma por vez, todas success: 4 min 24 s, 4 min 55 s e 4 min 56 s; mediana 4 min 55 s, dentro da meta de 5 min, contra 4 min 46 s da 05. Jobs: parte 2/4 232, 237 e 251 s (a mais lenta); 1/4 188 a 214 s; 3/4 155 a 190 s; 4/4 177 a 217 s; e2e api 51 a 69 s; lint e build 65 a 77 s. Folga pequena: 4 a 5 s em duas das três medidas. Ver com: gh run view 51290722716 --attempt N.
