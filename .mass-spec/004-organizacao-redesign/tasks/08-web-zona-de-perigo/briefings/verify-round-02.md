# Briefing: verificar `08-web-zona-de-perigo`, rodada 02

Você é o verificador desta unidade da spec `004-organizacao-redesign`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/08-web-zona-de-perigo`
- Commit a avaliar: `58c347ba9ed762789db4efc025e33a97bf5cc45d` (o diff da unidade: `git diff 0309104999462863c343658460c7f4dd921c5ec5 58c347ba9ed762789db4efc025e33a97bf5cc45d`)
- Cenários: CA-25, CA-26, CA-27, CA-28, CA-29

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `5c4440a8fb56d9b20f1b14a27fb868f670d4d600` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/004-organizacao-redesign`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/08-web-zona-de-perigo/.mass-spec/004-organizacao-redesign/tasks/08-web-zona-de-perigo`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-25 (Sair da organização); CA-26 (O único owner não sai); CA-27 (Transferir pelo web); CA-28 (Ninguém para receber a propriedade); CA-29 (Excluir digitando o nome).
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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/08-web-zona-de-perigo/.mass-spec/004-organizacao-redesign/tasks/08-web-zona-de-perigo`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/08-web-zona-de-perigo`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 08-web-zona-de-perigo --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/08-web-zona-de-perigo/.mass-spec/004-organizacao-redesign/tasks/08-web-zona-de-perigo/reviews/round-02.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 02 de 08-web-zona-de-perigo

   ## Veredito

   - CA-25: atendido | não atendido | parcial
- CA-26: atendido | não atendido | parcial
- CA-27: atendido | não atendido | parcial
- CA-28: atendido | não atendido | parcial
- CA-29: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 08-web-zona-de-perigo` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-007 (instrucao): Brief de /mass-spec-ai em 2026-12-15: 'implemente a spec 004 proxima onda'. Instrução para a spec ativa: iniciar a implementação da onda 1, cujo gate (Q-006) foi aprovado com 'não implementar ainda'.
- Q-008 (pergunta): Destino dos merges da 004-organizacao-redesign: (A) a branch da spec, spec/004-organizacao-redesign, que vira um PR para você aprovar; (B) direto na main. → A: branch da spec
- Q-009 (instrucao): Resposta 'sim' ao fim da onda 1, à frase 'O próximo passo é planejar a onda 2 (05-web-area e 06-web-organizacoes) e abrir o gate dela, que inclui o design': seguir para o planejamento da onda 2. Não é a aprovação do design nem do gate da onda 2, que são perguntados à parte.
- Q-013 (instrucao): Brief de /mass-spec-ai em 2026-12-15, com a onda 2 integrada (05-web-area e 06-web-organizacoes em merged): 'prossiga'. Instrução para a spec ativa: seguir para o planejamento da onda 3 (07-web-membros e 08-web-zona-de-perigo). Não é a aprovação do gate da onda 3, que é perguntado à parte.
- Q-08-001 (decisao): Achado 1 da rodada 01 (reviews/round-01.md): aprovada a ação ⚠️ não prevista no plano, a linha 128 de apps/web/test/e2e/organization-roles.e2e-spec.ts (arquivo da 07-web-membros), em que 'Sair da organização' passa de link a botão no teste CA-11. Justificativa: o CA-25 do spec.md troca o link de ?leave=1 pelo botão do diálogo, e o breakdown.md, Pontos de conflito, apps/web/test/e2e/, admite fora das listas 'só o que a tela nova quebra'. A linha fica na 08. No merge, a 07 reescreve esse arquivo: o resultado tem de manter getByRole('button', { name: 'Sair da organização' }) no CA-11.
- Q-08-002 (decisao): Achado 2 da rodada 01 (reviews/round-01.md): a lista do FieldSelect abre deslocada dentro do Dialog. A peça é comum à 07-web-membros e à 08, e o breakdown.md, Pontos de conflito, Peça comum da onda 3, só deixa a 07 mudar o field-select.tsx além do git mv. Para não haver duas correções diferentes da mesma peça, a correção tem uma casa só: a rodada de correção da 08 só é disparada depois do veredito da rodada 01 da 07, que diz em qual das duas tasks a correção entra.
- Q-08-003 (decisao): Branch da 08 atualizada com a integração depois do merge da 07-web-membros (commit 76d82cb na worktree da 08), antes da rodada 02. Um conflito, em apps/web/test/e2e/support.ts, resolvido pela saída do breakdown.md, Pontos de conflito, apps/web/test/e2e/: entram os dois blocos de helpers, o da 07 antes. O organization-roles.e2e-spec.ts mesclou sozinho e manteve o botão 'Sair da organização' no CA-11 (Q-08-001). O field-select.tsx e os dois imports de features/tasks/form/ ficaram iguais aos da integração, com o onValueChange da 07.
- Q-08-004 (decisao): Achado 2 da rodada 01 (reviews/round-01.md), casa da correção (fecha a Q-08-002): a 07-web-membros foi aceita na rodada 01 sem esse achado (o verificador dela não mediu a posição da lista do Select) e já está na integração. A correção entra na rodada 02 da 08, sobre a integração. Fica aprovada a ação ⚠️ não prevista no plano: mudar a peça comum apps/web/src/components/form/field-select.tsx e, se a causa estiver lá, apps/web/src/components/ui/dialog.tsx, para a lista abrir junto do campo dentro de um Dialog. Justificativa: o CA-27 do spec.md e o plano da 08, Desenho, Os diálogos ('a lista do Select abre dentro do próprio campo'). A correção vale também para o diálogo Mudar papel da 07 (CA-16), que usa a mesma peça: confira nele o mesmo deslocamento e, se existir, a mesma correção tem de resolvê-lo; fica aprovado acrescentar a afirmação da posição da lista ao teste do CA-16 em apps/web/test/e2e/organization-members.e2e-spec.ts, além da do CA-27. Os testes da 07 têm de continuar passando sem outra mudança. Se a correção exigir dependência nova, diferença em relação aos frames do Figma ou tirar a lista de dentro do diálogo, pare e pergunte (spec.md, Limites).
