# Briefing: implementar `08-trocar-organizacao`, rodada 01

Você é o implementador desta task da spec `001-tasks`. Você recebe este arquivo e os que ele manda ler, e nada mais. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-tasks/08-trocar-organizacao`.

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens, na ordem, antes de escrever código. As fontes valem no commit `967922deb41277942b875276efb7c9cd2651fb34` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/001-tasks`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-tasks/08-trocar-organizacao/.mass-spec/001-tasks/tasks/08-trocar-organizacao`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-06 (Trocar a organização pelo cabeçalho); CA-07 (Trocar numa página de tarefa volta à lista).
3. `contract.md`, na pasta da task: o que ela expõe e consome. O contrato de outra task citado ali está em `tasks/<task>/contract.md`, na pasta da spec.
4. `plan.md`, na pasta da task, inteiro.
5. `spec.md`, seção **Limites** e seção **Domínio e armadilhas**.
6. `breakdown.md`, seção **Decisões transversais**.
7. `context.md`: seção **Checks**, seção **Passos de qualidade** e, na seção **Convenções**, as áreas que a unidade toca.

## Quando a rodada está pronta

- Cada cenário (CA-06, CA-07) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
- Os achados da seção **Achados a corrigir** estão resolvidos.
- A autochecagem passa inteira: os testes dos cenários, todos os comandos de **Checks** e todos os **Passos de qualidade**.
- Existe um commit com tudo, na branch em que a pasta já está, na convenção de commits do repositório. O commit inclui `.mass-spec/` quando o git a rastreia.

## Regras

- Você escreve código e testes. Os arquivos de planejamento que você leu, `state.json`, `report.md`, `reviews/` e `evidence/` pertencem a outros papéis; o merge, ao orquestrador.
- Siga o plano, de fora para dentro: o teste de aceitação do cenário primeiro, falhando; depois os unitários; depois a implementação.
- Os testes que já existem continuam rodando e afirmando o que afirmavam.
- Deixe documentação geral e changelog como estão: rodam uma vez, depois dos merges.
- Uma ação marcada ⚠️ nos Limites só é sua se estiver em **Ações ⚠️ previstas**, no plano, ou em **Decisões e respostas**, abaixo.
- Ao travar (dúvida que as fontes não respondem, ação ⚠️ não prevista, autochecagem que não fecha), registre e devolva o controle, sem commit:

  ```bash
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 08-trocar-organizacao --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem, os desvios do plano ou do contrato e os arquivos de **Leia antes de começar** que você leu. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Primeira rodada: não há achados.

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
