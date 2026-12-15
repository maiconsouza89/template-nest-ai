# Briefing: verificar `06-paginas-de-autenticacao`, rodada 01

Você é o verificador desta unidade da spec `002-redesign-saas`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/002-redesign-saas/06-paginas-de-autenticacao`
- Commit a avaliar: `63412814d63b366bfb6a31767bf88a5dd6903e9d` (o diff da unidade: `git diff 5b5a2f6f7510b63f4981c3ac531f05929a3479bf 63412814d63b366bfb6a31767bf88a5dd6903e9d`)
- Cenários: CA-22

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `5b5a2f6f7510b63f4981c3ac531f05929a3479bf` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-redesign-saas`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/002-redesign-saas/06-paginas-de-autenticacao/.mass-spec/002-redesign-saas/tasks/06-paginas-de-autenticacao`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-22 (O login e o cadastro levam um ao outro).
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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/002-redesign-saas/06-paginas-de-autenticacao/.mass-spec/002-redesign-saas/tasks/06-paginas-de-autenticacao`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/002-redesign-saas/06-paginas-de-autenticacao`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 06-paginas-de-autenticacao --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/002-redesign-saas/06-paginas-de-autenticacao/.mass-spec/002-redesign-saas/tasks/06-paginas-de-autenticacao/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 06-paginas-de-autenticacao

   ## Veredito

   - CA-22: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 06-paginas-de-autenticacao` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-002 (decisao): Conflito com a skill: o repositório não tem fluxo de spec próprio (vale a skill), mas esta spec tem trabalho que não é código: o design no Figma. Pela Q21 do brief, o orquestrador executa o Figma pelo MCP, em etapas revisadas pelo usuário; esse trabalho não vira task de implementador nem passa pelo verificador. O código (API e web) segue o fluxo normal da skill.
- Q-012 (instrucao): Etapa 4 do Figma aprovada pelo usuário ('Sim'), com os links novos do login. Decisões que valem para o código das páginas fora do shell: (1) o login ganha o link 'Não tem conta? Criar conta' e o 'Esqueci a senha' fica abaixo do botão Entrar, nos AuthLinks; (2) no verify-email com link vencido, o botão 'Reenviar' fica abaixo do Alert; (3) o layout de fora do app (autenticação, 404, erro) tem só a Logo no canto superior esquerdo, sem botão de tema; (4) erro de formulário é o Alert destructive do topo, nunca Toast; (5) a 404 e o erro ficam fora do shell, com texto centralizado. Quadros nas Sections 'Autenticação · …' e 'Shell · menu lateral, Início, 404 e erro' das páginas Telas no computador (22:5) e Telas no celular (22:6).
- Q-019 (pergunta): Destino dos merges da spec 002: A) branch da spec (spec/002-redesign-saas), que vira um pull request para a main; B) direto na main. → A) Branch da spec (spec/002-redesign-saas), que vira um pull request para a main
- Q-020 (pergunta): A onda 1 tem uma task só (01-shell): ela roda na worktree principal, direto na branch da spec, ou numa worktree própria? → Worktree principal
- Q-024 (decisao): Planos da onda 2, decisões do orquestrador que vão ao gate: (1) Q-023: desenhei no Figma a seção 'Autenticação · convite' nas páginas Telas no computador (357:1036) e Telas no celular (357:1796), com register-invitation e accept-invitation (signed-out, com a conta do convite, other-account, invalid), clonados dos frames aprovados de register e verify-email; (2) áreas do breakdown: a 03 ganha organizations-list.e2e-spec.ts e session.e2e-spec.ts; a 06 ganha src/features/auth/auth-page.tsx, auth-links.tsx e src/features/invitations/ (só visual); (3) 04: o estado do sidebar fica no cookie sidebar_state que o componente do shadcn já grava, lido só por script inline, com validade de 1 ano em vez de 7 dias; (4) 03: o logout não muda e, com '/' fechada, a URL depois de Sair é /login?next=%2F; o teste do link Organizações do menu antigo sai, coberto pelo CA-04 da 02; a descrição 'Mostra se a API está no ar e responde.' do link do Início vem do frame 170:56.
- Q-026 (decisao): Regressão dos merges da 02 e da 03: a primeira execução de pnpm test:e2e depois do merge da 02 falhou no web (24 falharam, 6 passaram: o primeiro teste de 24 arquivos falhou no login, e o resto de cada arquivo foi pulado). O orquestrador não viu a falha (o comando terminava em tail e devolveu 0), marcou a 02 como merged, removeu a worktree e integrou a 03. Refeita com 02 e 03 integradas, com o código de saída gravado à parte: pnpm lint, build, test e test:int passam; pnpm test:e2e passa (API 172, web 247). Causa da primeira falha não confirmada; hipótese: outra execução usando a API falsa das portas padrão 3901/4901 ao mesmo tempo (o turbo.json em modo estrito não repassa E2E_WEB_PORT/E2E_FAKE_API_PORT a pnpm test:e2e da raiz, como o verificador da 03 observou). O verificador de integração roda tudo de novo.
- Q-027 (instrucao): Exceção autorizada pelo usuário: a 06-paginas-de-autenticacao ficou em 'pending' (criada depois do gate do breakdown; o CLI só promove pending → contracted nas transições de fase, já passadas, e recusa o briefing). O usuário mandou trocar à mão o status para 'planned' em tasks/06-paginas-de-autenticacao/state.json, na pasta principal e na worktree da task. Contrato e plano da 06 foram aprovados no gate wave-2 (Q-025). Defeito do script a corrigir na skill.
- Q-06-001 (decisao): Retorno da rodada 1 da 06, decisões do orquestrador: (1) aceito o conserto fora do plano em src/features/invitations: o botão outline 'Criar conta' de /accept-invitation recebia classes sem cn e ficava sem borda; é visual, dentro da área da task e do frame 357:1072. (2) O link 'Criar conta' do login vai a /register sem repassar o next: fica como está, porque é o que o CA-22 e as Premissas de Páginas de autenticação pedem (spec.md) e repassar mudaria o comportamento do cadastro, fora do escopo; vai ao usuário no relatório final. (3) A classe duplicada entre auth e invitations fica: compartilhar exigiria arquivo fora das áreas.
