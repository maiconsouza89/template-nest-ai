# Briefing: verificar `09-web-convites`, rodada 01

Você é o verificador desta unidade da spec `004-organizacao-redesign`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai`
- Commit a avaliar: `e56683a6b149ceebabced4ba053234671f6b9ee2` (o diff da unidade: `git diff 97294576f0eef3d9b595af141fc5c125d177275f e56683a6b149ceebabced4ba053234671f6b9ee2`)
- Cenários: CA-19, CA-20, CA-23, CA-24, CA-35

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `e56683a6b149ceebabced4ba053234671f6b9ee2` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/004-organizacao-redesign`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/004-organizacao-redesign/tasks/09-web-convites`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-19 (Convidar pelo diálogo); CA-20 (O erro fica no diálogo); CA-23 (A tabela de convites e o reenvio); CA-24 (Cancelar um convite pelo diálogo); CA-35 (Acessibilidade da área da organização).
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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/004-organizacao-redesign/tasks/09-web-convites`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 09-web-convites --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/004-organizacao-redesign/tasks/09-web-convites/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 09-web-convites

   ## Veredito

   - CA-19: atendido | não atendido | parcial
- CA-20: atendido | não atendido | parcial
- CA-23: atendido | não atendido | parcial
- CA-24: atendido | não atendido | parcial
- CA-35: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 09-web-convites` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-007 (instrucao): Brief de /mass-spec-ai em 2026-12-15: 'implemente a spec 004 proxima onda'. Instrução para a spec ativa: iniciar a implementação da onda 1, cujo gate (Q-006) foi aprovado com 'não implementar ainda'.
- Q-008 (pergunta): Destino dos merges da 004-organizacao-redesign: (A) a branch da spec, spec/004-organizacao-redesign, que vira um PR para você aprovar; (B) direto na main. → A: branch da spec
- Q-009 (instrucao): Resposta 'sim' ao fim da onda 1, à frase 'O próximo passo é planejar a onda 2 (05-web-area e 06-web-organizacoes) e abrir o gate dela, que inclui o design': seguir para o planejamento da onda 2. Não é a aprovação do design nem do gate da onda 2, que são perguntados à parte.
- Q-013 (instrucao): Brief de /mass-spec-ai em 2026-12-15, com a onda 2 integrada (05-web-area e 06-web-organizacoes em merged): 'prossiga'. Instrução para a spec ativa: seguir para o planejamento da onda 3 (07-web-membros e 08-web-zona-de-perigo). Não é a aprovação do gate da onda 3, que é perguntado à parte.
- Q-018 (instrucao): Dada pelo usuário junto com a aprovação do gate wave-4 (Q-017): 'Aprovo, mas não implemente'. A onda 4 está aprovada, mas a 09-web-convites não entra em implementação: nada de transition --to implement, worktree ou disparo de implementador até o usuário mandar seguir.
- Q-019 (pergunta): Início da implementação da onda 4 (09-web-convites). O gate wave-4 (Q-017) foi aprovado com 'Aprovo, mas não implemente' (Q-018: nada de transition --to implement, worktree ou disparo até o usuário mandar seguir). Em seguida o usuário limpou o contexto e chamou /mass-spec-ai sem brief. Nesta sessão o orquestrador rodou transition --to implement (commit 9b9765c) seguindo o next do status, antes de ler a Q-018; nenhuma worktree foi criada e nenhum implementador foi disparado. A chamada sem brief é a ordem de seguir? → A: implementar a onda 4 agora
- Q-020 (pergunta): Onda 4 tem uma task só (09-web-convites): ela roda numa worktree própria ou na worktree principal? → A: na worktree principal
