# Briefing: verificar `06-web-tarefa`, rodada 01

Você é o verificador desta unidade da spec `003-tarefas-redesign`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/003-tarefas-redesign/06-web-tarefa`
- Commit a avaliar: `e36c0151a13f7c29385f82edea66638cca9b9274` (o diff da unidade: `git diff fe972a608297fd0f14239c980d461f519e43e01b e36c0151a13f7c29385f82edea66638cca9b9274`)
- Cenários: CA-21, CA-22, CA-23, CA-24, CA-25, CA-26

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `fe972a608297fd0f14239c980d461f519e43e01b` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/003-tarefas-redesign`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/003-tarefas-redesign/06-web-tarefa/.mass-spec/003-tarefas-redesign/tasks/06-web-tarefa`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-21 (A tarefa em leitura); CA-22 (Editar e salvar); CA-23 (Cancelar a edição); CA-24 (Tirar o responsável pelo web); CA-25 (Excluir pelo diálogo); CA-26 (Acessibilidade das páginas de tarefas).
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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/003-tarefas-redesign/06-web-tarefa/.mass-spec/003-tarefas-redesign/tasks/06-web-tarefa`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/003-tarefas-redesign/06-web-tarefa`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 06-web-tarefa --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/003-tarefas-redesign/06-web-tarefa/.mass-spec/003-tarefas-redesign/tasks/06-web-tarefa/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 06-web-tarefa

   ## Veredito

   - CA-21: atendido | não atendido | parcial
- CA-22: atendido | não atendido | parcial
- CA-23: atendido | não atendido | parcial
- CA-24: atendido | não atendido | parcial
- CA-25: atendido | não atendido | parcial
- CA-26: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 06-web-tarefa` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-002 (decisao): Conflito com a Q-002 da spec 002-redesign-saas: o design no Figma passa a ser uma task da spec (implementador, verificador e gate do usuário), e os cenários do spec.md vêm antes do design (reverte a Q-003 da 002). Decidido com o usuário antes do init (brief, G2 a G4, G17 a G19); vale para todas as fatias seguintes e está no .mass-spec/context.md, Convenções, 'design no Figma'.
- Q-012 (pergunta): Destino dos merges da 003-tarefas-redesign: (A) uma branch da spec, spec/003-tarefas-redesign, que vira um PR para você aprovar; (B) direto na main. → (A) branch da spec e PR
