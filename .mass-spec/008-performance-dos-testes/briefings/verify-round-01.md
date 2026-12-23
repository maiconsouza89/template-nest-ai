# Briefing: verificar `integration`, rodada 01

Você é o verificador desta unidade da spec `008-performance-dos-testes`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai`
- Commit a avaliar: `912d42310077073ee9d9424ba3e944e9fded119c` (o diff da unidade: `git diff c0b55626634d5f32d9f3a7d7320d483240544727 912d42310077073ee9d9424ba3e944e9fded119c`)
- Cenários: CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-07, CA-08, CA-09, CA-10, CA-11, CA-12, CA-13, CA-14, CA-15, CA-16, CA-17, CA-18, CA-19, CA-20, CA-21, CA-22, CA-23, CA-24, CA-25, CA-26, CA-27

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `912d42310077073ee9d9424ba3e944e9fded119c` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/008-performance-dos-testes`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `spec.md`, seção **Cenários**: todos. A unidade é a integração inteira.
2. `tasks/<task>/contract.md`, na pasta da spec: os contratos que os cenários exercitam.
3. `tasks/<task>/plan.md`, na pasta da spec, seções **Convenções** e **Ações ⚠️ previstas** de cada task. A integração não tem plano próprio.
4. `spec.md`, seção **Limites**.
5. `breakdown.md`, seção **Decisões transversais**.
6. `context.md`: seção **Checks** e, na seção **Convenções**, as áreas que a unidade toca.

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
- Documentação e changelog que o fluxo de entrega do repositório pede foram atualizados.

## O que escrever

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/008-performance-dos-testes`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task integration --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/008-performance-dos-testes/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de integration

   ## Veredito

   - CA-01: atendido | não atendido | parcial
- CA-02: atendido | não atendido | parcial
- CA-03: atendido | não atendido | parcial
- CA-04: atendido | não atendido | parcial
- CA-05: atendido | não atendido | parcial
- CA-06: atendido | não atendido | parcial
- CA-07: atendido | não atendido | parcial
- CA-08: atendido | não atendido | parcial
- CA-09: atendido | não atendido | parcial
- CA-10: atendido | não atendido | parcial
- CA-11: atendido | não atendido | parcial
- CA-12: atendido | não atendido | parcial
- CA-13: atendido | não atendido | parcial
- CA-14: atendido | não atendido | parcial
- CA-15: atendido | não atendido | parcial
- CA-16: atendido | não atendido | parcial
- CA-17: atendido | não atendido | parcial
- CA-18: atendido | não atendido | parcial
- CA-19: atendido | não atendido | parcial
- CA-20: atendido | não atendido | parcial
- CA-21: atendido | não atendido | parcial
- CA-22: atendido | não atendido | parcial
- CA-23: atendido | não atendido | parcial
- CA-24: atendido | não atendido | parcial
- CA-25: atendido | não atendido | parcial
- CA-26: atendido | não atendido | parcial
- CA-27: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report` e preencha as colunas e seções vazias do `report.md` gerado. Preencha também **O que revisar** e **Lições**.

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
- Q-026 (decisao): Fase integrate, documentação e changelog: nada a escrever. Cada uma das oito entregas trouxe os documentos e a entrada do changelog dela (docs/CHANGELOG.md tem as oito, de 'E2e do CI em quatro partes' a 'Três jornadas'), e pnpm lint:docs passa na branch da spec. O orquestrador acrescentou pnpm test:journey à seção Checks do .mass-spec/context.md. Ficam como pendência, sem mudança de código nesta fase: dois comentários desatualizados sobre a escolha de organização no login (task-edit.e2e-spec.ts e active-organization-switch.e2e-spec.ts), os mocks repetidos nos seis actions.spec.ts da autenticação, e o passo de instalar o navegador no CI sem prazo próprio (travou 18, 4 e 15 min em três execuções).
