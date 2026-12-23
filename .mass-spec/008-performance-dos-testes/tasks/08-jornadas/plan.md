# Plano de 08-jornadas

## Desenho

- **`apps/web/test/journey/`** (pasta nova), com tudo das jornadas:
  - `compose.yml`: PostgreSQL, Mailpit e RustFS só das jornadas, nas mesmas imagens e versões do `docker-compose.yml` da raiz, sem volume nomeado e com a porta do host deixada ao Docker (`127.0.0.1::5432`), para nunca disputar porta com o ambiente de desenvolvimento. Sobe com um nome de projeto próprio e único por execução (`docker compose -p journey-<sufixo> -f ...`). Não usa o `docker-compose.yml` da raiz nem o projeto dele.
  - `run.ts` (ou `.mjs`): o que `pnpm test:journey` executa. Sobe os containers com `up --wait`, lê as portas com `docker compose port`, aplica as migrações no banco das jornadas (`apps/api`, `db:migrate:release`, que roda do `dist/`), sobe a API (`node dist/main`, de `apps/api`) e o web (`prepare:standalone` e `node .next/standalone/apps/web/server.js`, como em `apps/web/playwright.config.ts`) em portas livres escolhidas na hora, espera os dois responderem, roda `playwright test -c test/journey/playwright.config.ts` e, num `finally` e também em `SIGINT`/`SIGTERM`, encerra os dois processos e roda `docker compose down --volumes`. O código de saída é o do Playwright.
  - `playwright.config.ts`: `testDir` nesta pasta, 1 worker, sem `webServer` (quem sobe os servidores é o `run.ts`), `baseURL` e o endereço do Mailpit lidos do ambiente que o `run.ts` passa. Sem retry local; no CI, o mesmo valor do e2e do web.
  - `mailbox.ts`: lê a caixa do Mailpit das jornadas pela API HTTP dele e devolve o link do email mais recente de um destinatário.
  - `sign-up.journey-spec.ts` (CA-23), `invitation.journey-spec.ts` (CA-24) e `task.journey-spec.ts` (CA-25). O sufixo não é `e2e-spec`, para o `playwright test` do e2e não os pegar.
- **Ambiente da API nas jornadas**: todas as variáveis de `apps/api/.env.example`, apontando só para os containers das jornadas; `EMAIL_VERIFICATION_URL`, `PASSWORD_RESET_URL`, `ORGANIZATION_INVITATION_URL` e `ORGANIZATION_URL` com a porta do web das jornadas. Nenhum `.env` de desenvolvimento é lido: o `run.ts` passa o ambiente inteiro aos processos.
- **Scripts e Turborepo**: `test:journey` em `apps/web/package.json`; `"test:journey": "turbo run test:journey"` no `package.json` da raiz; a task em `turbo.json` (e em `apps/web/turbo.json`, se o ambiente precisar passar), sem cache e dependendo do build do web e do build da API. Carregue a skill `turborepo` e leia `docs/reference/monorepo.md` antes.
- **CI**, em `.github/workflows/ci.yml`: uma entrada nova na matriz do job `test`, com `layer: journey`, que dá o nome `Test (journey)` (contrato). Instala o navegador como as partes do e2e do web. Como `CI passed` já exige o job `test`, ele passa a depender das jornadas sem mudar. As jornadas rodam quando qualquer um dos dois apps é afetado: com `--affected` e só a API mudada, a task do web não pode ser pulada. Mostre no retorno como garantiu isso.
- **Documentação**: `AGENTS.md` da raiz (o comando na lista de checks); `docs/reference/entrega.md` (o job); `docs/web/reference/testes.md` (a camada nova, e sai a frase sobre a falta das jornadas); `docs/reference/monorepo.md` (se as portas mudarem); `docs/glossario.md` ("teste de jornada"); `docs/CHANGELOG.md`.
- **Ambiente desta task**: o e2e do web, nos checks, roda com `E2E_WEB_PORT=3980 E2E_FAKE_API_PORT=4980`. Arquivos temporários só em `/tmp/claude-1000/s/740548813181/scratchpad/tasks08/`.

## Passos

1. **Fontes.** Consulte o Context7 (Playwright 1.66) para o que o repositório ainda não usa: o segundo arquivo de configuração e a leitura de email por `request`. Leia a documentação da API HTTP do Mailpit da versão do `docker-compose.yml`. Carregue a skill `turborepo`.
2. **O esqueleto falhando.** Crie `compose.yml`, `run.ts`, `playwright.config.ts` e os três arquivos de jornada, cada teste com o ID no nome (`CA-23 ...`, `CA-24 ...`, `CA-25 ...`) e as asserções do `spec.md`, antes de os passos existirem. `pnpm test:journey` sobe a pilha, falha nos três pelas asserções e não deixa container nem processo para trás.
3. **CA-23.** Pelo formulário de cadastro, carla@example.com cria a conta; o teste lê o email no Mailpit das jornadas, abre o link, escolhe "Confirmar email" e confere a etapa "Organização" com "Minha organização" no campo do nome e que `/account` não mostra "Email não verificado". É o primeiro a rodar, com o banco sem contas.
4. **CA-24.** A Ana, owner da Acme, é preparada pela própria interface ou por chamadas HTTP à API de verdade (não há atalho de sessão nesta pilha: o `signIn()` do e2e fala com a API falsa e não serve aqui). Ela convida edu@example.com pela aba Membros; ele cria a conta pelo link do email e vê "Você entrou na Acme"; a aba Membros da Ana mostra "edu@example.com".
5. **CA-25.** A Ana, com o email verificado pelo link, cria "Escrever o relatório", edita com o status "Concluída", vê "Tarefa salva" e o status, e a lista recarregada mostra a tarefa como "Concluída".
6. **CA-26.** Evidência em `evidence/CA-26.md`: com um ambiente de desenvolvimento de pé e com dados, a contagem de linhas das tabelas do banco e de mensagens do Mailpit de desenvolvimento antes e depois de `pnpm test:journey`, e `docker ps -a` no fim, sem container das jornadas. Se o ambiente de desenvolvimento do usuário já estiver de pé nesta máquina (`docker ps`), só leia dele (`SELECT count(*)`, `GET` no Mailpit): não escreva nele nem o derrube. Se não estiver, suba o `docker-compose.yml` da worktree com `POSTGRES_PORT`, `MAILPIT_*_PORT` e `RUSTFS_*_PORT` livres, aplique as migrações e crie uma conta, e derrube-o com `down --volumes` no fim. Interrompa também uma execução no meio (`SIGINT`) e mostre que nada sobra.
7. **CI (CA-27).** A entrada da matriz, a instalação do navegador e a garantia de rodar quando só a API muda. `pnpm test:journey` precisa caber no tempo da parte mais lenta do e2e do web (cerca de 4 min de job): meça o comando local, com o build já feito, e diga o tempo no retorno.
8. **Documentação**, pelos arquivos do Desenho, com a skill `/documentation-writer`.
9. **Fluxo de entrega e checks** (`AGENTS.md`): `/simplify`, `/code-review`, depois `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test`, `pnpm test:int`, `pnpm test:e2e` e `pnpm test:journey`, este último duas vezes seguidas (o limite de cadastros por IP da API não pode derrubar a segunda).
10. **Do orquestrador, depois do retorno**: push, pull request em rascunho, 3 execuções do CI do mesmo commit, uma por vez, com o tempo do job `Test (journey)` e a mediana do workflow comparada com 5 min e com a da entrega anterior (4 min 55 s e 5 min 15 s na `07-limpar-autenticacao`; o usuário aceitou a meta na borda, Q-07-003).

## Convenções

- As jornadas não usam o banco, o servidor de email nem o bucket de desenvolvimento, e a produção não ganha caminho de login só para teste: `spec.md`, Limites.
- Só três jornadas, sem repetir os erros e as variações das outras camadas: `task.md`, Limites da task.
- Configuração do monorepo e portas: `docs/reference/monorepo.md` e a skill `turborepo` (`AGENTS.md`, Fontes de consulta).
- API de biblioteca que o repositório ainda não usa pede o Context7 antes: `AGENTS.md`, Fontes de consulta.
- O que vai em cada camada do web: `docs/web/reference/testes.md`.

## Ações ⚠️ previstas

Nenhuma. Os containers sobem pelo Docker Compose, sem dependência nova, e o `pnpm-lock.yaml` não muda; o `src/` dos dois apps não muda; o número de partes do e2e do web e a divisão não mudam. Se as jornadas só passarem com uma dependência nova ou com mudança em `src/`, a task para e pergunta.
