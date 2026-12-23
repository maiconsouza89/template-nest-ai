# Rodada 01 de 02-login-e-workers

## Veredito

- CA-06: atendido
- CA-07: atendido
- CA-08: atendido
- CA-09: atendido
- CA-10: atendido

## Achados

Nenhum que reprove.

O que sustenta o veredito, além de `evidence/`:

- **CA-06:** o teste passa. Uma sonda à parte, sem as asserções da entrega, mostra 0 chamadas a `/api/v1/auth/login` no atalho e 1 no formulário, e os dois cookies com os mesmos nome, `domain`, `path`, `httpOnly`, `secure`, `sameSite` e duração. O teste falha quando o atalho grava `sameSite: 'Strict'`, dura 1 dia, deixa de gravar o cookie da organização ou volta a usar o formulário.
- **CA-07:** o teste passa. Na sonda, com a lista carregada, o menu lateral mostra "Acme" e não há diálogo. O teste falha quando o atalho escolhe a organização mais nova ou não grava o cookie dela.
- **CA-08:** numa worktree descartável, a Server Action do login deixou de gravar o cookie da sessão. Na suíte como ela é, 24 testes falham e 139 não rodam, porque uma falha faz pular o resto de um arquivo em série; estão entre os que falham `auth`, `session`, `active-organization` e `active-organization-changes`. Sem o modo serial, nos arquivos de autenticação, sessão e organização ativa, falham 10 dos 11 testes de `session`, 5 dos 8 de `active-organization`, 4 dos 6 de `active-organization-changes` e 6 dos 20 de `auth`, entre eles "signs in with the right email and password". O CA-07, que entra pelo atalho, passa.
- **CA-09:** sem variável `E2E_*`, "Running 606 tests using 3 workers", 606 passam em 5,3 min. Pelas conexões abertas durante a execução, cada worker, com o navegador dele, só fala com o próprio par (3901 e 4901, 3902 e 4902, 3903 e 4903), e cada web só com a própria API falsa. As seis portas ficam livres no fim.
- **CA-10:** com a execução padrão em andamento, a segunda, noutra worktree do mesmo commit, usa 1 worker e só as portas 3911 e 4911. As duas passam, com 606 testes cada.
- **Contrato:** `signIn` e `signInWithForm` têm os argumentos e o comportamento descritos, e as três variáveis têm os padrões da tabela. No CI, `CI=true` com `--shard=1/4` dá 1 worker, e os 156 testes passam.
- **Limites:** nenhum teste saiu, foi pulado ou perdeu asserção (eram 604, são 606). O diff não toca `src/`, dependência, `retries`, shards nem o workflow.
- **Checks**, sem cache no lint, no build e nos unitários: `pnpm lint`, `pnpm build`, `pnpm test`, `pnpm test:int` e `pnpm test:e2e` passam. `pnpm lint:docs` também.

## Observações de convenção

- As execuções 1 e 2 de `evidence/CA-09.md`, com saída 1, são erro do script de observação do verificador, e não do cenário: nas duas, os 606 testes passaram. O script foi corrigido, e a execução 3 vale. Em `evidence/CA-07.md`, o anexo da execução 2 pegou o Skeleton; vale o da execução 4.
- `task-edit.e2e-spec.ts` e `getting-started-card.e2e-spec.ts` mudaram sem precisar do formulário, o que o `task.md` (Limites da task) não previa. São só esperas acrescentadas, sem mudar asserção. Sem a de `getting-started-card`, o teste do botão de 44px falhou 1 vez em 5 repetições com 3 workers. A falha de `task-edit` não se repetiu em 5 repetições sem a espera.
- Desvios do plano, sem efeito no contrato: o atalho abre `/account`, e não `/`; os cookies vão por `domain` e `path`, e não por `url`; os três servidores do web rodam o `prepare:standalone`, um depois do outro.
- Comentários que ainda falam do login como antes: `task-edit.e2e-spec.ts`, linha 176 ("The dialog of the login chooses the first"), e `active-organization-switch.e2e-spec.ts`, em `signInToAcmeAndGlobex` ("the login chooses the first"). Quem escolhe agora é o atalho.
- O passo 8 do plano (pull request e tempo do CI) está adiado pela Q-02-001 e não foi conferido.
