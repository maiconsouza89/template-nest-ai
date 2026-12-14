# Briefing: verificar `integration`, rodada 01

Você é o verificador desta unidade da spec `002-redesign-saas`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai`
- Commit a avaliar: `239b995d4249e255610f76a8834d2b3e7fda8554` (o diff da unidade: `git diff 9baeba8f12eb56602f59ecf2c7a1182c8f5f8291 239b995d4249e255610f76a8834d2b3e7fda8554`)
- Cenários: CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-07, CA-08, CA-09, CA-10, CA-11, CA-12, CA-13, CA-14, CA-15, CA-16, CA-17, CA-18, CA-19, CA-20, CA-21, CA-22

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `239b995d4249e255610f76a8834d2b3e7fda8554` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-redesign-saas`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `spec.md`, seção **Cenários**: todos. A unidade é a integração inteira.
2. `tasks/<task>/contract.md`, na pasta da spec: os contratos que os cenários exercitam.
3. `tasks/<task>/plan.md`, na pasta da spec, seções **Convenções** e **Ações ⚠️ previstas** de cada task. A integração não tem plano próprio.
4. `spec.md`, seção **Limites**.
5. `breakdown.md`, seção **Decisões transversais**.
6. `context.md`: seção **Checks** e, na seção **Convenções**, as áreas que a unidade toca.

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
- Documentação e changelog que o fluxo de entrega do repositório pede foram atualizados.

## O que escrever

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-redesign-saas`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task integration --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-redesign-saas/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de integration

   ## Veredito

   - CA-01: atendido | não atendido | parcial
- CA-02: atendido | não atendido | parcial
- CA-03: atendido | não atendido | parcial
- CA-04: atendido | não atendido | parcial
- CA-05: atendido | não atendido | parcial
- CA-06: atendido | não atendido | parcial
- CA-07: atendido | não atendido | parcial
- CA-08: atendido | não atendido | parcial
- CA-09: atendido | não atendido | parcial
- CA-10: atendido | não atendido | parcial
- CA-11: atendido | não atendido | parcial
- CA-12: atendido | não atendido | parcial
- CA-13: atendido | não atendido | parcial
- CA-14: atendido | não atendido | parcial
- CA-15: atendido | não atendido | parcial
- CA-16: atendido | não atendido | parcial
- CA-17: atendido | não atendido | parcial
- CA-18: atendido | não atendido | parcial
- CA-19: atendido | não atendido | parcial
- CA-20: atendido | não atendido | parcial
- CA-21: atendido | não atendido | parcial
- CA-22: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report` e preencha as colunas e seções vazias do `report.md` gerado. Preencha também **O que revisar** e **Lições**.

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
- Q-029 (instrucao): Instrução do usuário para a spec ativa: 'implemente a proxima onda' (onda 3, 05-tema).
- Q-030 (decisao): Fase integrate, documentação: escrita por um subagente com a skill documentation-writer, só em docs/ (quatro documentos novos em docs/web: reference/shell.md, reference/tema.md, how-to/adicionar-um-item-a-navegacao.md, explanation/por-que-o-tema-e-o-menu-lateral-nao-sao-lidos-no-servidor.md; CHANGELOG, glossário e os documentos do web afetados). O orquestrador acrescentou os quatro documentos ao índice de apps/web/AGENTS.md e corrigiu a linha do web no README.md ('/' pede login). Sem ADR: a decisão de tema e sidebar só no cliente é barata de reverter (fica na explanation). Correção da hipótese de Q-026: apps/web/turbo.json já repassa E2E_* (passThroughEnv), então pnpm test:e2e da raiz repassa as portas; a causa confirmada das falhas é o .next restaurado do cache sobre outro build (Q-06-002), registrada em docs/web/reference/testes.md.
