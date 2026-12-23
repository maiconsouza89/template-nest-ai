# Plano de 02-login-e-workers

## Desenho

Dois arquivos de teste mudam de comportamento, e o `src/` dos apps não muda.

**`apps/web/test/e2e/support.ts`**

- `signInWithForm(page, conta)`: o corpo do `signIn` de hoje, sem mudar nada.
- `signIn(page, conta)`, o atalho:
  1. Abre a sessão com `openOtherSession(conta)`, que já existe (`POST /__sessions` da API falsa) e devolve o token.
  2. Lê as organizações da conta em `readAuth().memberships` e fica com a primeira, a mesma que o `signIn` de hoje escolhe no diálogo. Conta sem organização fica sem o cookie.
  3. Grava os cookies com `page.context().addCookies()`, com `url` igual ao `baseURL`: o da sessão (`SESSION_COOKIE`, o token) e o da organização ativa (`__Host-Http-organization`, o id). Atributos de `SESSION_COOKIE_OPTIONS`, em `apps/web/src/lib/session/cookie.ts`: `httpOnly`, `secure`, `sameSite: 'Lax'`, e a duração de 7 dias de cada um (`FAKE_SESSION_MAX_AGE`, de `test/fake-api.ts`).
  4. Abre `/` e espera o email da conta no menu lateral, como hoje.
- `cookie.ts` tem `import 'server-only'` e não pode ser importado pelo teste: o nome do cookie da organização e a duração ficam repetidos em `support.ts`, com um comentário que aponta a origem. O teste do CA-06 compara com o formulário e falha se os dois se afastarem.
- `signInOnThePhone` continua chamando `signIn`. `signInWithoutJavaScript` e `fillLogin` não mudam.

**`apps/web/playwright.config.ts`**

- `WORKERS`: 1 no CI; fora dele, `E2E_WORKERS`, com 3 por padrão.
- `webServer`: um par por worker, gerado de `WORKERS`: a API falsa `i` na porta `E2E_FAKE_API_PORT + i` e o web `i` na porta `E2E_WEB_PORT + i`, com `API_URL` na API falsa `i`. Só o primeiro web roda o `prepare:standalone`, para a cópia não acontecer três vezes ao mesmo tempo.
- `use.baseURL` e `process.env.FAKE_API_URL` saem de `process.env.TEST_PARALLEL_INDEX`: o Playwright carrega a configuração de novo em cada worker, com a variável definida. No processo principal ela não existe, e o índice é 0.
- Os arquivos de teste não mudam por causa dos workers: continuam importando `test` de `@playwright/test` e lendo `process.env.FAKE_API_URL`. Sem `fullyParallel`: cada arquivo roda em série num worker (Q-006).

**Conferido ao planejar**, no Playwright 1.66 do repositório:

- Uma configuração mínima com 2 workers e `baseURL` e `FAKE_API_URL` calculados de `TEST_PARALLEL_INDEX` deu a cada worker o seu par (3901 e 4901, 3902 e 4902), em todos os testes.
- `TEST_PARALLEL_INDEX` vai de 0 a `workers - 1`, e um worker reiniciado depois de uma falha mantém o índice (documentação do Playwright, Parallelism, "Worker index and parallel index").
- `addCookies` aceita `url`, `expires`, `httpOnly`, `secure` e `sameSite` (documentação do Playwright, `browserContext.addCookies`).

**A conferir no primeiro passo de cada parte**, porque o plano não provou:

- Que o Chromium aceita, pelo `addCookies`, um cookie `__Host-` com `secure` em `http://localhost`. Se recusar, a task trava e a dúvida vai ao orquestrador.
- Que os três servidores do web podem dividir a mesma pasta `.next/standalone`, inclusive o cache em disco: nenhum `'use cache'` depende de cookie ou da API (`apps/web/AGENTS.md`, Regras do app), mas a suíte inteira com 3 workers é a prova.

## Passos

Os cenários CA-06 e CA-07 têm teste com o ID no nome. CA-08, CA-09 e CA-10 são de execução: a prova é uma execução registrada no relatório, com o comando e a saída.

1. **CA-06 e CA-07, falhando.** Criar `apps/web/test/e2e/sign-in-shortcut.e2e-spec.ts`, com `test.describe.configure({ mode: 'serial' })` e o estado definido antes de cada teste:
   - `CA-06 ...`: `signIn(page)` e `/account`; o menu lateral mostra `ana@example.com`; `requestsTo('/api/v1/auth/login')` está vazio; os cookies da sessão e da organização ativa têm o mesmo nome, `domain`, `path`, `httpOnly`, `secure` e `sameSite` que os de um segundo contexto que entrou com `signInWithForm`, e o `expires` difere em menos de 1 min.
   - `CA-07 ...`: ana também na Globex (`createOrganization`), `signIn(page)` e `/tasks`; `activeOrganization(page)` mostra "Acme", e o diálogo "Escolha a organização" não está na página.

   Ao fim: os dois falham porque `signInWithForm` não existe e o login ainda passa pelo formulário.
2. **`signInWithForm` e o atalho**, em `support.ts`, como no Desenho. Ao fim: CA-06 e CA-07 passam.
3. **Quem continua no formulário.** Trocar `signIn` por `signInWithForm` só onde o teste precisa do formulário (`spec.md`, Premissas, Login nos testes):
   - os arquivos que provam login, cadastro, sessão, redefinição de senha e escolha da organização ativa: `auth.e2e-spec.ts`, `session.e2e-spec.ts`, `sign-up.e2e-spec.ts`, `password-reset.e2e-spec.ts`, `password-visibility.e2e-spec.ts`, `active-organization.e2e-spec.ts`, `active-organization-changes.e2e-spec.ts` e `active-organization-switch.e2e-spec.ts`, teste a teste: o que só precisa de uma sessão fica com o atalho;
   - em qualquer arquivo, o teste que abre `/login?next=...` antes de entrar, que confere para onde o login leva, que conta as requisições de `/api/v1/auth/login` ou que lê o `User-Agent` da sessão (`readSessions()`);
   - os testes sem JavaScript já usam `signInWithoutJavaScript` e ficam como estão.

   Uma sessão do atalho não tem `User-Agent`, navegador nem sistema: um teste de `account-security.e2e-spec.ts` que lista as sessões e depende disso passa o navegador e o sistema pelo atalho ou fica no formulário, o que mantiver a asserção igual. Nenhuma asserção muda. Ao fim: a suíte inteira passa com `E2E_WORKERS=1`, e o relatório lista os testes que ficaram no formulário, com o motivo de cada grupo.
4. **CA-08.** Quebrar o login do web de propósito (a Server Action de `apps/web/src/features/auth/login/` deixa de gravar a sessão), rodar a suíte e registrar no relatório os testes que falham: têm de estar entre eles os de login, de sessão e de escolha da organização ativa. Os que entram pelo atalho passam. Desfazer a quebra antes de qualquer commit (`breakdown.md`, Decisões transversais, "A quebra é temporária"). Ao fim: `git status` não mostra mudança em `src/`.
5. **Workers e portas**, em `playwright.config.ts`, como no Desenho, com os comentários em inglês atualizados. Ao fim, com `rm -rf apps/web/.next && pnpm build` antes:
   - **CA-09:** `pnpm --filter web test:e2e`, sem variável `E2E_*`, informa "using 3 workers" e passa; durante a execução, `ss -ltn` mostra as seis portas, de 3901 a 3903 e de 4901 a 4903; no fim, nenhuma. A saída de três testes de arquivos diferentes, ou o log dos servidores, mostra cada worker na própria porta.
   - **CA-10:** com a execução padrão em andamento, uma segunda, com `E2E_WORKERS=1 E2E_WEB_PORT=3911 E2E_FAKE_API_PORT=4911`, informa "using 1 worker", escuta só em 3911 e 4911, e as duas passam. A segunda roda numa cópia da pasta (outra worktree do mesmo commit, com o build dela), como o cenário descreve.
   - **CI:** `CI=true pnpm exec turbo run test:e2e --filter=web -- --shard=1/4` informa 1 worker e sobe um par de servidores só.
6. **Documentação**, com `/documentation-writer`:
   - `docs/web/reference/testes.md`, seção e2e: a tabela do `playwright.config.ts` (`webServer`, `use.baseURL`, `workers`); o item dos testes em série, que passa a dizer que cada worker tem a sua API falsa; a lista de `support.ts`, com `signIn()` como atalho e `signInWithForm()`; o item do login de várias organizações; o item **Portas**, com as três variáveis, as faixas de 3901 a 3903 e de 4901 a 4903, e a sugestão para uma segunda worktree, que passa a ser `E2E_WEB_PORT=3911 E2E_FAKE_API_PORT=4911`; a seção No CI continua dizendo 1 worker por parte.
   - `docs/web/reference/configuracao.md`, linha "Testes e2e" da tabela de portas.
   - `.mass-spec/context.md` não é da task: a regra das portas da área `apps/web` já aponta para `testes.md`.
   - `docs/CHANGELOG.md`: a entrada da entrega, no alto de Não lançado.

   Ao fim: `pnpm lint:docs` passa, e uma busca por `3902` e `4902` em `docs/`, fora do changelog, não acha a sugestão antiga.
7. **Passos de qualidade e checks**, os do `context.md`. Ao fim: todos passam, o `pnpm test:e2e` com os 3 workers padrão inclusive, e o commit está na branch da task. O relatório traz o tempo da suíte do web com 1 worker antes da task e com 3 depois, medido na mesma máquina.
8. **Pull request da entrega e tempo do CI** (orquestrador). Depois do merge do pull request da `01-shards` na `main`: push da branch da task, pull request em rascunho para a `main` e 3 execuções do mesmo commit, uma por vez. Ao fim: o relatório traz as três medidas, a mediana e o tempo de cada parte, ao lado dos da `01-shards` (`spec.md`, Limites: comparar o tempo real do CI com a meta antes da entrega seguinte).

## Convenções

- Os testes de um arquivo dividem a API falsa do worker e rodam em série: `test.describe.configure({ mode: 'serial' })`, e cada teste define o estado de que precisa (`docs/web/reference/testes.md`, e2e).
- O `baseURL` usa `localhost`, e não `127.0.0.1`: o Chromium só aceita o cookie `Secure` da sessão ali (`docs/web/reference/testes.md`, e2e, item Cookie `Secure`).
- Função nova de `support.ts` entra na lista de `docs/web/reference/testes.md`, e2e.
- Documentação e changelog são desta task, e não da fase `integrate` (`breakdown.md`, Plano de integração).
- Portas desta task ao rodar com outra em andamento: de 3920 e de 4920 (`breakdown.md`, Recursos isolados).

## Ações ⚠️ previstas

- Push da branch da task e abertura do pull request da entrega, em rascunho, no repositório público, depois do merge do pull request da `01-shards`.
- Repetir a execução do CI no mesmo commit, até 3 vezes, para medir o tempo.
- A quebra temporária do login em `apps/web/src/`, do passo 4, desfeita antes do commit.
