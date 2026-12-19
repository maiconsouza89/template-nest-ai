# Briefing: verificar `08-paleta`, rodada 01

Você é o verificador desta unidade da spec `007-layout-moderno`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/08-paleta`
- Commit a avaliar: `5b642e680dd50c8754abdae554ddbff040169c41` (o diff da unidade: `git diff 2470887af52671e6844bb96218f59cf11ac317b8 5b642e680dd50c8754abdae554ddbff040169c41`)
- Cenários: CA-43, CA-44, CA-45, CA-46, CA-47, CA-48, CA-49, CA-50, CA-51, CA-52, CA-53, CA-54

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `5f8b76b0937a73cc2b88c130b01b8abd8db97735` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/007-layout-moderno`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/08-paleta/.mass-spec/007-layout-moderno/tasks/08-paleta`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-43 (Abrir a paleta pelo teclado); CA-44 (Fechar a paleta devolve o foco); CA-45 (A paleta sem texto); CA-46 (A paleta para quem não pode convidar); CA-47 (Buscar tarefa na paleta); CA-48 (No máximo cinco tarefas na paleta); CA-49 (Trocar de organização pela paleta); CA-50 (Trocar o tema pela paleta); CA-51 (A paleta sem organização ativa); CA-52 (Atalho C cria tarefa); CA-53 (Atalho C não dispara num campo); CA-54 (Lista de atalhos).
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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/08-paleta/.mass-spec/007-layout-moderno/tasks/08-paleta`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/08-paleta`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 08-paleta --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/08-paleta/.mass-spec/007-layout-moderno/tasks/08-paleta/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 08-paleta

   ## Veredito

   - CA-43: atendido | não atendido | parcial
- CA-44: atendido | não atendido | parcial
- CA-45: atendido | não atendido | parcial
- CA-46: atendido | não atendido | parcial
- CA-47: atendido | não atendido | parcial
- CA-48: atendido | não atendido | parcial
- CA-49: atendido | não atendido | parcial
- CA-50: atendido | não atendido | parcial
- CA-51: atendido | não atendido | parcial
- CA-52: atendido | não atendido | parcial
- CA-53: atendido | não atendido | parcial
- CA-54: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 08-paleta` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-014 (instrucao): implemente mas use o modelo high do opus
- Q-015 (pergunta): Destino dos merges: A (branch da spec spec/007-layout-moderno, vira um PR) ou B (direto na main)? Recomendado: A. → A: branch da spec
- Q-016 (pergunta): A onda 1 tem uma task só (01-design, que no repositório só escreve na pasta da spec): roda na worktree principal ou numa worktree própria? Recomendado: principal. → Worktree principal
- Q-021 (decisao): Decisões do orquestrador no plano da onda 3, a partir dos rascunhos dos planos: (1) o campo role do ActiveOrganization e canInvite em lib/organization-roles.ts são da 04-tarefas-lista; o lote 2 (08, 09) só é disparado depois do merge do lote 1 (04, 05, 06) e reaproveita o campo; (2) a mudança do PageBar (phoneActions) e do Person (prop email) é da 04; a 05 não toca neles; (3) o CA-41 passa a 'Perfil salvo' em /account sem JavaScript, porque /tasks/new e /tasks/<id> pedem JavaScript hoje (docs/web/reference/tarefas.md, Sem JavaScript); (4) os arquivos fora das áreas que os planos listam entram nas áreas das tasks no breakdown.json.
- Q-023 (instrucao): Instrução do usuário ao aprovar o gate da onda 3: 'Sim, prossiga até concluir a spec'. O orquestrador segue pelas ondas e fases seguintes sem parar para perguntar o que tem opção recomendada; o gate da onda 4 fica aprovado por esta instrução, com as decisões listadas no relatório final; o gate final apresenta o report.md ao usuário.
