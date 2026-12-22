# Briefing: verificar `integration`, rodada 01

Você é o verificador desta unidade da spec `007-layout-moderno`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai`
- Commit a avaliar: `71a6bb1981080c7d112ec4cb7d63ef1ab4027c6e` (o diff da unidade: `git diff 38c8f8a87b84b8e566d4522e4f3d49aca7b80729 71a6bb1981080c7d112ec4cb7d63ef1ab4027c6e`)
- Cenários: CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-07, CA-08, CA-09, CA-10, CA-11, CA-12, CA-13, CA-14, CA-15, CA-16, CA-17, CA-18, CA-19, CA-20, CA-21, CA-22, CA-23, CA-24, CA-25, CA-26, CA-27, CA-28, CA-29, CA-30, CA-31, CA-32, CA-33, CA-34, CA-35, CA-36, CA-37, CA-38, CA-39, CA-40, CA-41, CA-42, CA-43, CA-44, CA-45, CA-46, CA-47, CA-48, CA-49, CA-50, CA-51, CA-52, CA-53, CA-54, CA-55, CA-56, CA-57, CA-58, CA-59, CA-60, CA-61, CA-62, CA-63, CA-64, CA-65, CA-66, CA-67, CA-68, CA-69, CA-70, CA-71, CA-72, CA-73, CA-74

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `71a6bb1981080c7d112ec4cb7d63ef1ab4027c6e` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/007-layout-moderno`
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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/007-layout-moderno`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task integration --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/007-layout-moderno/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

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
- CA-28: atendido | não atendido | parcial
- CA-29: atendido | não atendido | parcial
- CA-30: atendido | não atendido | parcial
- CA-31: atendido | não atendido | parcial
- CA-32: atendido | não atendido | parcial
- CA-33: atendido | não atendido | parcial
- CA-34: atendido | não atendido | parcial
- CA-35: atendido | não atendido | parcial
- CA-36: atendido | não atendido | parcial
- CA-37: atendido | não atendido | parcial
- CA-38: atendido | não atendido | parcial
- CA-39: atendido | não atendido | parcial
- CA-40: atendido | não atendido | parcial
- CA-41: atendido | não atendido | parcial
- CA-42: atendido | não atendido | parcial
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
- CA-55: atendido | não atendido | parcial
- CA-56: atendido | não atendido | parcial
- CA-57: atendido | não atendido | parcial
- CA-58: atendido | não atendido | parcial
- CA-59: atendido | não atendido | parcial
- CA-60: atendido | não atendido | parcial
- CA-61: atendido | não atendido | parcial
- CA-62: atendido | não atendido | parcial
- CA-63: atendido | não atendido | parcial
- CA-64: atendido | não atendido | parcial
- CA-65: atendido | não atendido | parcial
- CA-66: atendido | não atendido | parcial
- CA-67: atendido | não atendido | parcial
- CA-68: atendido | não atendido | parcial
- CA-69: atendido | não atendido | parcial
- CA-70: atendido | não atendido | parcial
- CA-71: atendido | não atendido | parcial
- CA-72: atendido | não atendido | parcial
- CA-73: atendido | não atendido | parcial
- CA-74: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report` e preencha as colunas e seções vazias do `report.md` gerado. Preencha também **O que revisar** e **Lições**.

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-014 (instrucao): implemente mas use o modelo high do opus
- Q-015 (pergunta): Destino dos merges: A (branch da spec spec/007-layout-moderno, vira um PR) ou B (direto na main)? Recomendado: A. → A: branch da spec
- Q-016 (pergunta): A onda 1 tem uma task só (01-design, que no repositório só escreve na pasta da spec): roda na worktree principal ou numa worktree própria? Recomendado: principal. → Worktree principal
- Q-021 (decisao): Decisões do orquestrador no plano da onda 3, a partir dos rascunhos dos planos: (1) o campo role do ActiveOrganization e canInvite em lib/organization-roles.ts são da 04-tarefas-lista; o lote 2 (08, 09) só é disparado depois do merge do lote 1 (04, 05, 06) e reaproveita o campo; (2) a mudança do PageBar (phoneActions) e do Person (prop email) é da 04; a 05 não toca neles; (3) o CA-41 passa a 'Perfil salvo' em /account sem JavaScript, porque /tasks/new e /tasks/<id> pedem JavaScript hoje (docs/web/reference/tarefas.md, Sem JavaScript); (4) os arquivos fora das áreas que os planos listam entram nas áreas das tasks no breakdown.json.
- Q-023 (instrucao): Instrução do usuário ao aprovar o gate da onda 3: 'Sim, prossiga até concluir a spec'. O orquestrador segue pelas ondas e fases seguintes sem parar para perguntar o que tem opção recomendada; o gate da onda 4 fica aprovado por esta instrução, com as decisões listadas no relatório final; o gate final apresenta o report.md ao usuário.
