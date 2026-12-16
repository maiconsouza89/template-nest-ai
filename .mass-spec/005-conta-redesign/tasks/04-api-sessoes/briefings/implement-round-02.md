# Briefing: implementar `04-api-sessoes`, rodada 02

Você é o implementador desta task da spec `005-conta-redesign`. Você recebe este arquivo e os que ele manda ler, e nada mais. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/005-conta-redesign/04-api-sessoes`.

## Leia antes de começar

Este briefing é um índice: o conteúdo mora nos arquivos abaixo e não está copiado aqui. Leia todos os itens, na ordem, antes de escrever código. As fontes valem no commit `7bde7bcde0e87f347cd09083ce8735bdba3d3f0d` da integração.

- Pasta da spec: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/005-conta-redesign`
- Pasta da task: `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/005-conta-redesign/04-api-sessoes/.mass-spec/005-conta-redesign/tasks/04-api-sessoes`
- Contexto do repositório: `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/context.md`

`spec.md` e `breakdown.md` ficam na pasta da spec.

1. `task.md`, na pasta da task: a entrega, as dependências e os limites.
2. `spec.md`, seção **Cenários**, só os desta task: CA-10 (A lista de sessões); CA-11 (Encerrar uma sessão); CA-12 (Encerrar a sessão de outra conta ou a própria); CA-13 (Encerrar as outras sessões).
3. `contract.md`, na pasta da task: o que ela expõe e consome. O contrato de outra task citado ali está em `tasks/<task>/contract.md`, na pasta da spec.
4. `plan.md`, na pasta da task, inteiro.
5. `spec.md`, seção **Limites** e seção **Domínio e armadilhas**.
6. `breakdown.md`, seção **Decisões transversais**.
7. `context.md`: seção **Checks**, seção **Passos de qualidade** e, na seção **Convenções**, as áreas que a unidade toca.

## Quando a rodada está pronta

- Cada cenário (CA-10, CA-11, CA-12, CA-13) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 04-api-sessoes --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem, os desvios do plano ou do contrato e os arquivos de **Leia antes de começar** que você leu. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Leia `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/005-conta-redesign/04-api-sessoes/.mass-spec/005-conta-redesign/tasks/04-api-sessoes/reviews/round-01.md`: a seção **Achados** é o que esta rodada corrige.

## Decisões e respostas

- Q-011 (instrucao): Destino dos merges: o usuário pediu 'crie branch da spec' ao aprovar o spec.md, e a branch spec/005-conta-redesign já existe; aprovou a onda 1 com a proposta 'o sugerido é a branch spec/005-conta-redesign, que vira um PR para a main'.
- Q-04-003 (pergunta): O contrato e o plano da 04 dizem que o ID da sessão é um SHA-256 em hexadecimal (64 caracteres, sessionIdSchema /^[0-9a-f]{64}$/). Mas o @nestjs/authentication 1.0.0 grava o ID como SHA-256 em base64url, com 43 caracteres (node_modules/@nestjs/authentication/dist/utils/crypto.util.js, sha256(): digest('base64url')); o ID na coluna sessions.id e o que o revoke(sessionId, { userId }) recebe têm esse formato. Já implementei tudo com o formato real: schema /^[A-Za-z0-9_-]{43}$/, exemplos do OpenAPI e API falsa do web em base64url. Os cenários CA-10 a CA-13 passam, e passam também lint, build, test e test:int. Sem commit, aguardando. O /code-review apontou a divergência com o contrato, por isso a pergunta. → A (usuário): vale o ID nativo do pacote, SHA-256 em base64url de 43 caracteres. Contrato e plano da 04 corrigidos na pasta principal e na worktree; o 400 validation_error vale para o que não tem esse formato.
