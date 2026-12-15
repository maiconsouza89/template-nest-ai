# Briefing: implementar `01-shell`, rodada 02

Você é o implementador desta task da spec `002-redesign-saas`. Você recebe este arquivo e os que ele manda ler, e nada mais. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai`.

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens, na ordem, antes de escrever código. As fontes valem no commit `2714318dbdb5f3b93850131d7bd0ddc33d633b0e` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-redesign-saas`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-redesign-saas/tasks/01-shell`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-01 (Página com sessão abre no shell); CA-02 (O item da seção atual aparece marcado); CA-03 (Organização leva à organização ativa); CA-07 (Organização sem organização ativa); CA-20 (Páginas fora do shell).
3. `contract.md`, na pasta da task: o que ela expõe e consome. O contrato de outra task citado ali está em `tasks/<task>/contract.md`, na pasta da spec.
4. `plan.md`, na pasta da task, inteiro.
5. `spec.md`, seção **Limites** e seção **Domínio e armadilhas**.
6. `breakdown.md`, seção **Decisões transversais**.
7. `context.md`: seção **Checks**, seção **Passos de qualidade** e, na seção **Convenções**, as áreas que a unidade toca.

## Quando a rodada está pronta

- Cada cenário (CA-01, CA-02, CA-03, CA-07, CA-20) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 01-shell --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem, os desvios do plano ou do contrato e os arquivos de **Leia antes de começar** que você leu. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Leia `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-redesign-saas/tasks/01-shell/reviews/round-01.md`: a seção **Achados** é o que esta rodada corrige.

## Decisões e respostas

- Q-002 (decisao): Conflito com a skill: o repositório não tem fluxo de spec próprio (vale a skill), mas esta spec tem trabalho que não é código: o design no Figma. Pela Q21 do brief, o orquestrador executa o Figma pelo MCP, em etapas revisadas pelo usuário; esse trabalho não vira task de implementador nem passa pelo verificador. O código (API e web) segue o fluxo normal da skill.
- Q-012 (instrucao): Etapa 4 do Figma aprovada pelo usuário ('Sim'), com os links novos do login. Decisões que valem para o código das páginas fora do shell: (1) o login ganha o link 'Não tem conta? Criar conta' e o 'Esqueci a senha' fica abaixo do botão Entrar, nos AuthLinks; (2) no verify-email com link vencido, o botão 'Reenviar' fica abaixo do Alert; (3) o layout de fora do app (autenticação, 404, erro) tem só a Logo no canto superior esquerdo, sem botão de tema; (4) erro de formulário é o Alert destructive do topo, nunca Toast; (5) a 404 e o erro ficam fora do shell, com texto centralizado. Quadros nas Sections 'Autenticação · …' e 'Shell · menu lateral, Início, 404 e erro' das páginas Telas no computador (22:5) e Telas no celular (22:6).
- Q-019 (pergunta): Destino dos merges da spec 002: A) branch da spec (spec/002-redesign-saas), que vira um pull request para a main; B) direto na main. → A) Branch da spec (spec/002-redesign-saas), que vira um pull request para a main
- Q-020 (pergunta): A onda 1 tem uma task só (01-shell): ela roda na worktree principal, direto na branch da spec, ou numa worktree própria? → Worktree principal
