# Briefing: verificar `05-web-area`, rodada 01

Você é o verificador desta unidade da spec `004-organizacao-redesign`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/05-web-area`
- Commit a avaliar: `a46774cd98274e3ecbd8bd08453a8a8fedbb87a6` (o diff da unidade: `git diff 29205aa0619b2b3d7b9652e9ff73f371f829ae3a a46774cd98274e3ecbd8bd08453a8a8fedbb87a6`)
- Cenários: CA-12, CA-13, CA-14, CA-32

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `77a18df112e7fedbcc35d9478708e27a2eeda11e` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/004-organizacao-redesign`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/05-web-area/.mass-spec/004-organizacao-redesign/tasks/05-web-area`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-12 (As abas por papel); CA-13 (Renomear na aba Geral); CA-14 (A aba Geral para um member); CA-32 (A área sem JavaScript).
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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/05-web-area/.mass-spec/004-organizacao-redesign/tasks/05-web-area`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/05-web-area`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 05-web-area --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/004-organizacao-redesign/05-web-area/.mass-spec/004-organizacao-redesign/tasks/05-web-area/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 05-web-area

   ## Veredito

   - CA-12: atendido | não atendido | parcial
- CA-13: atendido | não atendido | parcial
- CA-14: atendido | não atendido | parcial
- CA-32: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 05-web-area` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-007 (instrucao): Brief de /mass-spec-ai em 2026-12-15: 'implemente a spec 004 proxima onda'. Instrução para a spec ativa: iniciar a implementação da onda 1, cujo gate (Q-006) foi aprovado com 'não implementar ainda'.
- Q-008 (pergunta): Destino dos merges da 004-organizacao-redesign: (A) a branch da spec, spec/004-organizacao-redesign, que vira um PR para você aprovar; (B) direto na main. → A: branch da spec
- Q-009 (instrucao): Resposta 'sim' ao fim da onda 1, à frase 'O próximo passo é planejar a onda 2 (05-web-area e 06-web-organizacoes) e abrir o gate dela, que inclui o design': seguir para o planejamento da onda 2. Não é a aprovação do design nem do gate da onda 2, que são perguntados à parte.
- Q-05-001 (decisao): A conferir ao planejar a onda 2 (achados do /code-review do implementador da 02-api-listas sobre o planejamento): (1) um not-found.tsx não vale para o notFound() lançado pelo layout de [organizationId]; o plano da 05 precisa dizer de onde sai a página de organização não encontrada e a de aba escondida. (2) Fora do diff, já existente: com mais de 20 organizações, active-organization.ts só enxerga a primeira página.
