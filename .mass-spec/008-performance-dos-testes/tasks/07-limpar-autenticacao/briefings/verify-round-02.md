# Briefing: verificar `07-limpar-autenticacao`, rodada 02

Você é o verificador desta unidade da spec `008-performance-dos-testes`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/008-performance-dos-testes/07-limpar-autenticacao`
- Commit a avaliar: `331fd730ae8ae2e10ec97629b6f5ddab0fbc21ed` (o diff da unidade: `git diff b9f91c75b407a9625fc399eae3fb8e6d0998d714 331fd730ae8ae2e10ec97629b6f5ddab0fbc21ed`)
- Cenários: CA-20, CA-21, CA-22

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `b9f91c75b407a9625fc399eae3fb8e6d0998d714` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/008-performance-dos-testes`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/008-performance-dos-testes/07-limpar-autenticacao/.mass-spec/008-performance-dos-testes/tasks/07-limpar-autenticacao`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-20 (Limpar os e2e da autenticação); CA-21 (Provar no Vitest as ações de autenticação e dos primeiros passos); CA-22 (Terminar o CI em até 5 minutos).
3. `contract.md`, na pasta da task: o que ela expõe e consome. O contrato de outra task citado ali está em `tasks/<task>/contract.md`, na pasta da spec.
4. `plan.md`, na pasta da task: seções **Convenções** e **Ações ⚠️ previstas**.
5. `spec.md`, seção **Limites**.
6. `breakdown.md`, seção **Decisões transversais**.
7. `context.md`: seção **Checks** e, na seção **Convenções**, as áreas que a unidade toca.

## O que conferir

Para cada cenário:

1. Há um teste que exercita de fato o Dado / Quando / Então. Teste enfraquecido, trivial ou desviado reprova o cenário.
2. O teste passa, rodado por você.
3. O cenário também se comporta assim por fora do teste, quando dá para exercitá-lo (chamar o comando ou o endpoint, abrir a tela).

Para a unidade:

4. O contrato foi respeitado: formatos, rotas, erros e cada exemplo. Se o contrato aponta um arquivo em formato de máquina, o gerado bate com ele.
5. Os Limites foram respeitados. No diff: os testes que existiam continuam lá, sem pular nem afirmar menos; toda ação ⚠️ está em **Ações ⚠️ previstas**, no plano, ou em **Decisões e respostas**, abaixo; nada fora do escopo.
6. As convenções foram seguidas: as da área, no `context.md`, e as da task, no plano. Só a violação de uma regra citada numa das duas listas e escrita no repositório reprova; o resto vira observação.
7. Todos os comandos de **Checks** passam, rodados por você.


## O que escrever

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/008-performance-dos-testes/07-limpar-autenticacao/.mass-spec/008-performance-dos-testes/tasks/07-limpar-autenticacao`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/008-performance-dos-testes/07-limpar-autenticacao`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 07-limpar-autenticacao --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/008-performance-dos-testes/07-limpar-autenticacao/.mass-spec/008-performance-dos-testes/tasks/07-limpar-autenticacao/reviews/round-02.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 02 de 07-limpar-autenticacao

   ## Veredito

   - CA-20: atendido | não atendido | parcial
- CA-21: atendido | não atendido | parcial
- CA-22: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 07-limpar-autenticacao` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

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
- Q-07-002 (decisao): CA-22 no commit corrigido 331fd730 (só acrescenta 6 testes unitários ao 81d9eb8d): execução 51299120879, 3 tentativas, todas success: 5 min 14 s, 5 min 15 s e 7 min 44 s; mediana 5 min 15 s, acima da meta de 5 min. Na 3ª, o passo 'Install the browser of Playwright' da parte 4/4 levou 3 min 56 s (15 a 23 s nas outras). O passo dos testes da parte 2/4 levou 222, 226 e 196 s; o job dela, 264, 279 e 237 s. As seis medidas das duas execuções da 07: 4:24, 4:55, 4:56, 5:14, 5:15 e 7:44. A meta fica na borda do ruído do executor; pelo task.md, a task não muda os shards e o orquestrador leva os tempos ao usuário.
- Q-07-003 (pergunta): CA-22 na borda: no PR #114 a mediana do CI foi 4 min 55 s no commit 81d9eb8d e 5 min 15 s no commit corrigido 331fd730 (Q-07-001 e Q-07-002). Como seguimos? → Aceitar como está: registrar o CA-22 como atendido na borda (medianas de 4:55 e 5:15, ruído do executor do GitHub) e seguir para as jornadas com 4 partes; o CA-27 das jornadas usa a mesma meta e pode ficar igual. Resposta do usuário em 2026-12-23.
