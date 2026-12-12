# Briefing: verificar `02-acompanhar-mudancas`, rodada 01

Você é o verificador desta unidade da spec `001-tasks`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-tasks/02-acompanhar-mudancas`
- Commit a avaliar: `d68b582267e05ec6d077a64de96d9b745d7ac625` (o diff da unidade: `git diff 505c92409c9a1edfedc1580b392ebfab8e23f3c1 d68b582267e05ec6d077a64de96d9b745d7ac625`)
- Cenários: CA-04, CA-08, CA-09, CA-10, CA-11

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `53442e23118437b0c9dc97c3fb8cf9d0d4926a22` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/001-tasks`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-tasks/02-acompanhar-mudancas/.mass-spec/001-tasks/tasks/02-acompanhar-mudancas`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-04 (Novo login refaz a escolha); CA-08 (Criar uma organização a torna ativa); CA-09 (Aceitar um convite torna a organização ativa); CA-10 (Sair da organização ativa com uma restante); CA-11 (Removido da organização ativa com várias restantes).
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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-tasks/02-acompanhar-mudancas/.mass-spec/001-tasks/tasks/02-acompanhar-mudancas`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-tasks/02-acompanhar-mudancas`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 02-acompanhar-mudancas --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-tasks/02-acompanhar-mudancas/.mass-spec/001-tasks/tasks/02-acompanhar-mudancas/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 02-acompanhar-mudancas

   ## Veredito

   - CA-04: atendido | não atendido | parcial
- CA-08: atendido | não atendido | parcial
- CA-09: atendido | não atendido | parcial
- CA-10: atendido | não atendido | parcial
- CA-11: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 02-acompanhar-mudancas` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-008 (instrucao): ajustar para existir um menu tasks, e o usuario deve pré selecionar a orgização que está logado, sendo somente uma vinculada ao usuairo, não é necessario pedir.
- Q-012 (instrucao): Ao logar o usuario seta uma organização global, existindo somente uma, é setado automatico. Mas existindo duas o usuario selecionar logo apos logar em um modal. E a organização selecionada é exibida no cabeçalho e ao clicar nela abre menu para alterar a organização.
- Q-019 (instrucao): sobre as decisões que valem conferir, questione uma a uma
- Q-025 (decisao): O componente shadcn de menu passa da 01-organizacao-ativa para a 08-trocar-organizacao: o repositório só adiciona um componente quando uma tela o usa (docs/web/reference/componentes.md), e o lint no-orphans reprovaria um componente sem uso.
- Q-028 (instrucao): sim, mas ainda nao implemente.
- Q-029 (pergunta): Destino dos merges da spec 001-tasks? → A: branch da spec; liberado o disparo dos implementadores
- Q-030 (decisao): O contrato de 01-organizacao-ativa se contradizia: o texto de syncActiveOrganization() mantinha a ativa atual, e o exemplo do login dizia que, com várias, apagava. Corrigido no contrato: syncActiveOrganization() mantém a ativa atual (criação, aceite, saída) e o login chama resetActiveOrganization(), nova, que ignora o cookie que havia, como a premissa 'trocado a cada login' do spec.md pede. A 02-acompanhar-mudancas a implementa; as áreas dela e as da 06-ver-e-editar (textarea e select do formulário) cresceram no breakdown.json.
- Q-032 (instrucao): mas nao implemente ainda (dita logo depois de aprovar a onda 2: os implementadores não foram disparados; as worktrees e os briefings da rodada 1 já estavam criados)
- Q-033 (pergunta): A instrução Q-032 ('mas nao implemente ainda') segue valendo, ou os implementadores da onda 2 (02-acompanhar-mudancas, 04-filtrar-e-paginar, 06-ver-e-editar) podem ser disparados agora? → Disparar agora: liberado o disparo dos três implementadores da onda 2
