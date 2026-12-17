# Briefing: verificar `04-api-sessoes`, rodada 01

Você é o verificador desta unidade da spec `005-conta-redesign`. Você não a implementou e julga só pelo que executar: você recebe este arquivo e os que ele manda ler, e nada mais.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/005-conta-redesign/04-api-sessoes`
- Commit a avaliar: `525b663c81b4dbcebc657d13cd2ca0d0a375757a` (o diff da unidade: `git diff 9383bd4a28f700e7e67fe45591c2acf38acafca8 525b663c81b4dbcebc657d13cd2ca0d0a375757a`)
- Cenários: CA-10, CA-11, CA-12, CA-13

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens antes de conferir. As fontes valem no commit `7bde7bcde0e87f347cd09083ce8735bdba3d3f0d` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/005-conta-redesign`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/005-conta-redesign/04-api-sessoes/.mass-spec/005-conta-redesign/tasks/04-api-sessoes`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-10 (A lista de sessões); CA-11 (Encerrar uma sessão); CA-12 (Encerrar a sessão de outra conta ou a própria); CA-13 (Encerrar as outras sessões).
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

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/005-conta-redesign/04-api-sessoes/.mass-spec/005-conta-redesign/tasks/04-api-sessoes`: `reviews/`, `evidence/` e `report.md`. Código, testes, os arquivos que você leu e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais execuções por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/005-conta-redesign/04-api-sessoes`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 04-api-sessoes --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: cada execução entra em `evidence/CA-NN.md`, com a saída, o commit e a data. Um cenário só é **atendido** com uma execução de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/005-conta-redesign/04-api-sessoes/.mass-spec/005-conta-redesign/tasks/04-api-sessoes/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 04-api-sessoes

   ## Veredito

   - CA-10: atendido | não atendido | parcial
- CA-11: atendido | não atendido | parcial
- CA-12: atendido | não atendido | parcial
- CA-13: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 04-api-sessoes` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Quatro linhas: o veredito por cenário, o caminho do arquivo da rodada e os arquivos de **Leia antes de começar** que você leu.

## Decisões e respostas

- Q-011 (instrucao): Destino dos merges: o usuário pediu 'crie branch da spec' ao aprovar o spec.md, e a branch spec/005-conta-redesign já existe; aprovou a onda 1 com a proposta 'o sugerido é a branch spec/005-conta-redesign, que vira um PR para a main'.
- Q-04-003 (pergunta): O contrato e o plano da 04 dizem que o ID da sessão é um SHA-256 em hexadecimal (64 caracteres, sessionIdSchema /^[0-9a-f]{64}$/). Mas o @nestjs/authentication 1.0.0 grava o ID como SHA-256 em base64url, com 43 caracteres (node_modules/@nestjs/authentication/dist/utils/crypto.util.js, sha256(): digest('base64url')); o ID na coluna sessions.id e o que o revoke(sessionId, { userId }) recebe têm esse formato. Já implementei tudo com o formato real: schema /^[A-Za-z0-9_-]{43}$/, exemplos do OpenAPI e API falsa do web em base64url. Os cenários CA-10 a CA-13 passam, e passam também lint, build, test e test:int. Sem commit, aguardando. O /code-review apontou a divergência com o contrato, por isso a pergunta. → A (usuário): vale o ID nativo do pacote, SHA-256 em base64url de 43 caracteres. Contrato e plano da 04 corrigidos na pasta principal e na worktree; o 400 validation_error vale para o que não tem esse formato.
