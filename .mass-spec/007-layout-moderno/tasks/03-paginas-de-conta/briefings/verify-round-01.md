# Briefing: verificar `03-paginas-de-conta`, rodada 01

Você é o verificador desta unidade da spec `007-layout-moderno`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/03-paginas-de-conta`
- Commit a avaliar: `335e439779f0d45d8f5b559a76b7ee2dab477b2b` (o diff da unidade: `git diff 2b883dc0bc40cee20952e7c229646a162c291578 335e439779f0d45d8f5b559a76b7ee2dab477b2b`)
- Cenários: CA-27, CA-28, CA-29, CA-30, CA-31, CA-32, CA-33, CA-34, CA-35

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `2b883dc0bc40cee20952e7c229646a162c291578` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/007-layout-moderno`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/03-paginas-de-conta/.mass-spec/007-layout-moderno/tasks/03-paginas-de-conta`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-27 (Login em duas metades); CA-28 (Login numa janela estreita); CA-29 (As sete páginas de conta no molde); CA-30 (Esqueci a senha ao lado do rótulo); CA-31 (Botão principal na largura da coluna); CA-32 (Mostrar a senha); CA-33 (Esconder a senha de novo); CA-34 (Mostrar senha em todo campo de senha); CA-35 (Sem JavaScript, sem o botão de mostrar a senha).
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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/03-paginas-de-conta/.mass-spec/007-layout-moderno/tasks/03-paginas-de-conta`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/03-paginas-de-conta`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 03-paginas-de-conta --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/03-paginas-de-conta/.mass-spec/007-layout-moderno/tasks/03-paginas-de-conta/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 03-paginas-de-conta

   ## Veredito

   - CA-27: atendido | não atendido | parcial
- CA-28: atendido | não atendido | parcial
- CA-29: atendido | não atendido | parcial
- CA-30: atendido | não atendido | parcial
- CA-31: atendido | não atendido | parcial
- CA-32: atendido | não atendido | parcial
- CA-33: atendido | não atendido | parcial
- CA-34: atendido | não atendido | parcial
- CA-35: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 03-paginas-de-conta` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-014 (instrucao): implemente mas use o modelo high do opus
- Q-015 (pergunta): Destino dos merges: A (branch da spec spec/007-layout-moderno, vira um PR) ou B (direto na main)? Recomendado: A. → A: branch da spec
- Q-016 (pergunta): A onda 1 tem uma task só (01-design, que no repositório só escreve na pasta da spec): roda na worktree principal ou numa worktree própria? Recomendado: principal. → Worktree principal
