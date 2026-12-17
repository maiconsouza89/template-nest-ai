# Briefing: verificar `10-web-zona-de-perigo`, rodada 02

Você é o verificador desta unidade da spec `005-conta-redesign`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai`
- Commit a avaliar: `82e8ed4a356674598f66e00064338cc4414a7751` (o diff da unidade: `git diff 55f4ac04655d261be33ae957da9f13b98f51481f 82e8ed4a356674598f66e00064338cc4414a7751`)
- Cenários: CA-36, CA-37, CA-38, CA-40

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `82e8ed4a356674598f66e00064338cc4414a7751` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/005-conta-redesign`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/005-conta-redesign/tasks/10-web-zona-de-perigo`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-36 (A Zona de perigo bloqueada); CA-37 (Excluir a conta pelo web); CA-38 (A senha errada no diálogo de exclusão); CA-40 (Acessibilidade da área da conta).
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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/005-conta-redesign/tasks/10-web-zona-de-perigo`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 10-web-zona-de-perigo --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/005-conta-redesign/tasks/10-web-zona-de-perigo/reviews/round-02.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 02 de 10-web-zona-de-perigo

   ## Veredito

   - CA-36: atendido | não atendido | parcial
- CA-37: atendido | não atendido | parcial
- CA-38: atendido | não atendido | parcial
- CA-40: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 10-web-zona-de-perigo` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-011 (instrucao): Destino dos merges: o usuário pediu 'crie branch da spec' ao aprovar o spec.md, e a branch spec/005-conta-redesign já existe; aprovou a onda 1 com a proposta 'o sugerido é a branch spec/005-conta-redesign, que vira um PR para a main'.
- Q-10-002 (instrucao): Decisão do usuário sobre o achado da rodada 01 (CA-40): o contraste do hover do botão destrutivo no tema escuro é corrigido na variante compartilhada destructive de apps/web/src/components/ui/button.tsx, até passar no AA (4,5:1) no cartão e no diálogo; é uma ação ⚠️ aprovada, que muda a aparência do hover dos botões destrutivos de organizações no tema escuro, e os e2e de organizações rodam de novo sem mudar asserção. O page.mouse.move(0, 0) sai de violationsOf() (docs/web/reference/testes.md, Acessibilidade). Com a variante corrigida, as sobrescritas locais de cor no diálogo de excluir a conta só ficam se ainda forem necessárias. Acrescentar o axe com o botão do cartão e o do diálogo em hover, nos dois temas, como o round-01.md sugere.
- Q-10-003 (decisao): A correção da variante destructive compartilhada (Q-10-002, decisão do usuário) muda também o hover escuro do botão destrutivo das páginas de tarefas (delete-task.tsx), que a pergunta ao usuário não citou (ela falava de organizações). O orquestrador a trata como parte da mesma decisão: é a mesma variante, a mudança só clareia o texto no hover do tema escuro para passar no AA, e os e2e de tarefas e de organizações passam sem mudar asserção. Fica para o usuário revisar no relatório final.
