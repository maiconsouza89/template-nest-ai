# Briefing: implementar `05-tema`, rodada 02

Você é o implementador desta task da spec `002-redesign-saas`. Você recebe este arquivo e os que ele manda ler, e nada mais. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai`.

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens, na ordem, antes de escrever código. As fontes valem no commit `acd24e687b2c7ac913122b54300c455f5b78a5cb` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-redesign-saas`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-redesign-saas/tasks/05-tema`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-08 (Menu da conta); CA-15 (Escolher o tema escuro); CA-16 (O tema é lembrado sem piscar); CA-17 (Tema Sistema segue o sistema operacional); CA-21 (Acessibilidade do shell nos dois temas).
3. `contract.md`, na pasta da task: o que ela expõe e consome. O contrato de outra task citado ali está em `tasks/<task>/contract.md`, na pasta da spec.
4. `plan.md`, na pasta da task, inteiro.
5. `spec.md`, seção **Limites** e seção **Domínio e armadilhas**.
6. `breakdown.md`, seção **Decisões transversais**.
7. `context.md`: seção **Checks**, seção **Passos de qualidade** e, na seção **Convenções**, as áreas que a unidade toca.

## Quando a rodada está pronta

- Cada cenário (CA-08, CA-15, CA-16, CA-17, CA-21) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 05-tema --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem, os desvios do plano ou do contrato e os arquivos de **Leia antes de começar** que você leu. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Leia `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-redesign-saas/tasks/05-tema/reviews/round-01.md`: a seção **Achados** é o que esta rodada corrige.

## Decisões e respostas

- Q-002 (decisao): Conflito com a skill: o repositório não tem fluxo de spec próprio (vale a skill), mas esta spec tem trabalho que não é código: o design no Figma. Pela Q21 do brief, o orquestrador executa o Figma pelo MCP, em etapas revisadas pelo usuário; esse trabalho não vira task de implementador nem passa pelo verificador. O código (API e web) segue o fluxo normal da skill.
- Q-012 (instrucao): Etapa 4 do Figma aprovada pelo usuário ('Sim'), com os links novos do login. Decisões que valem para o código das páginas fora do shell: (1) o login ganha o link 'Não tem conta? Criar conta' e o 'Esqueci a senha' fica abaixo do botão Entrar, nos AuthLinks; (2) no verify-email com link vencido, o botão 'Reenviar' fica abaixo do Alert; (3) o layout de fora do app (autenticação, 404, erro) tem só a Logo no canto superior esquerdo, sem botão de tema; (4) erro de formulário é o Alert destructive do topo, nunca Toast; (5) a 404 e o erro ficam fora do shell, com texto centralizado. Quadros nas Sections 'Autenticação · …' e 'Shell · menu lateral, Início, 404 e erro' das páginas Telas no computador (22:5) e Telas no celular (22:6).
- Q-019 (pergunta): Destino dos merges da spec 002: A) branch da spec (spec/002-redesign-saas), que vira um pull request para a main; B) direto na main. → A) Branch da spec (spec/002-redesign-saas), que vira um pull request para a main
- Q-020 (pergunta): A onda 1 tem uma task só (01-shell): ela roda na worktree principal, direto na branch da spec, ou numa worktree própria? → Worktree principal
- Q-024 (decisao): Planos da onda 2, decisões do orquestrador que vão ao gate: (1) Q-023: desenhei no Figma a seção 'Autenticação · convite' nas páginas Telas no computador (357:1036) e Telas no celular (357:1796), com register-invitation e accept-invitation (signed-out, com a conta do convite, other-account, invalid), clonados dos frames aprovados de register e verify-email; (2) áreas do breakdown: a 03 ganha organizations-list.e2e-spec.ts e session.e2e-spec.ts; a 06 ganha src/features/auth/auth-page.tsx, auth-links.tsx e src/features/invitations/ (só visual); (3) 04: o estado do sidebar fica no cookie sidebar_state que o componente do shadcn já grava, lido só por script inline, com validade de 1 ano em vez de 7 dias; (4) 03: o logout não muda e, com '/' fechada, a URL depois de Sair é /login?next=%2F; o teste do link Organizações do menu antigo sai, coberto pelo CA-04 da 02; a descrição 'Mostra se a API está no ar e responde.' do link do Início vem do frame 170:56.
- Q-026 (decisao): Regressão dos merges da 02 e da 03: a primeira execução de pnpm test:e2e depois do merge da 02 falhou no web (24 falharam, 6 passaram: o primeiro teste de 24 arquivos falhou no login, e o resto de cada arquivo foi pulado). O orquestrador não viu a falha (o comando terminava em tail e devolveu 0), marcou a 02 como merged, removeu a worktree e integrou a 03. Refeita com 02 e 03 integradas, com o código de saída gravado à parte: pnpm lint, build, test e test:int passam; pnpm test:e2e passa (API 172, web 247). Causa da primeira falha não confirmada; hipótese: outra execução usando a API falsa das portas padrão 3901/4901 ao mesmo tempo (o turbo.json em modo estrito não repassa E2E_WEB_PORT/E2E_FAKE_API_PORT a pnpm test:e2e da raiz, como o verificador da 03 observou). O verificador de integração roda tudo de novo.
- Q-027 (instrucao): Exceção autorizada pelo usuário: a 06-paginas-de-autenticacao ficou em 'pending' (criada depois do gate do breakdown; o CLI só promove pending → contracted nas transições de fase, já passadas, e recusa o briefing). O usuário mandou trocar à mão o status para 'planned' em tasks/06-paginas-de-autenticacao/state.json, na pasta principal e na worktree da task. Contrato e plano da 06 foram aprovados no gate wave-2 (Q-025). Defeito do script a corrigir na skill.
- Q-029 (instrucao): Instrução do usuário para a spec ativa: 'implemente a proxima onda' (onda 3, 05-tema).
