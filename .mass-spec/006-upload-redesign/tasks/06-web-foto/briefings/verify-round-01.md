# Briefing: verificar `06-web-foto`, rodada 01

Você é o verificador desta unidade da spec `006-upload-redesign`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/006-upload-redesign/06-web-foto`
- Commit a avaliar: `32882cf21b84adc3c8c9199712d1864bc42bec09` (o diff da unidade: `git diff cbd17a3716bbeedaf8d9ba20001298470c338005 32882cf21b84adc3c8c9199712d1864bc42bec09`)
- Cenários: CA-30, CA-31, CA-32, CA-33, CA-34, CA-35, CA-36, CA-37, CA-38, CA-43

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `cbd17a3716bbeedaf8d9ba20001298470c338005` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/006-upload-redesign`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/006-upload-redesign/06-web-foto/.mass-spec/006-upload-redesign/tasks/06-web-foto`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-30 (Enviar a foto pelo web); CA-31 (O diálogo da foto mostra o envio em andamento); CA-32 (Com foto, os botões são Trocar foto e Remover); CA-33 (Remover a foto pelo web); CA-34 (Arquivo recusado no navegador); CA-35 (Imagem recusada pela API fica no diálogo); CA-36 (Bucket fora do ar fica no diálogo); CA-37 (Conta sem email verificado não vê os botões da foto); CA-38 (O recorte da foto cobre a moldura); CA-43 (Sem JavaScript, o bloco pede o JavaScript).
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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/006-upload-redesign/06-web-foto/.mass-spec/006-upload-redesign/tasks/06-web-foto`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/006-upload-redesign/06-web-foto`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 06-web-foto --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/006-upload-redesign/06-web-foto/.mass-spec/006-upload-redesign/tasks/06-web-foto/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 06-web-foto

   ## Veredito

   - CA-30: atendido | não atendido | parcial
- CA-31: atendido | não atendido | parcial
- CA-32: atendido | não atendido | parcial
- CA-33: atendido | não atendido | parcial
- CA-34: atendido | não atendido | parcial
- CA-35: atendido | não atendido | parcial
- CA-36: atendido | não atendido | parcial
- CA-37: atendido | não atendido | parcial
- CA-38: atendido | não atendido | parcial
- CA-43: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 06-web-foto` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-008 (instrucao): Parar depois do gate da onda 1: não iniciar a implementação; só criar a branch spec/006-upload-redesign e commitar o planejamento.
- Q-009 (pergunta): Destino dos merges da 006-upload-redesign: (A) a branch da spec spec/006-upload-redesign, já criada, que vira um PR para aprovar; (B) direto na branch principal. → A: branch da spec
