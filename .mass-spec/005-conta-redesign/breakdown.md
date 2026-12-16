# Breakdown: 005-conta-redesign

## Grafo

<!-- mass-spec:graph:start -->
| Task | Cenários | Depende de | Onda | Lote | Áreas |
|---|---|---|---|---|---|
| `01-design` | CA-41 | — | 1 | 1 | — |
| `02-api-nome` | CA-01, CA-02, CA-03, CA-04, CA-05, CA-21 | — | 1 | 1 | apps/api/src/users/, apps/api/src/auth/auth.schemas.ts, apps/api/src/auth/auth.service.ts, apps/api/src/organizations/, apps/api/src/tasks/, apps/api/src/mail/templates/, apps/api/drizzle/, apps/api/test/, apps/api/openapi.json, apps/web/src/lib/api/schema.d.ts, apps/web/src/features/auth/register/, apps/web/test/fake-api.ts |
| `03-api-senha` | CA-06, CA-07, CA-08, CA-09 | — | 1 | 1 | apps/api/src/account/, apps/api/src/app.module.ts, apps/api/src/auth/, apps/api/src/http/, apps/api/test/account-password.e2e-spec.ts, apps/api/openapi.json, apps/web/src/lib/api/schema.d.ts, apps/web/test/fake-api.ts |
| `04-api-sessoes` | CA-10, CA-11, CA-12, CA-13 | 03-api-senha (merge) | 2 | 1 | apps/api/src/account/, apps/api/src/auth/, apps/api/package.json, pnpm-lock.yaml, apps/api/test/account-sessions.e2e-spec.ts, apps/api/openapi.json, apps/web/src/lib/api/schema.d.ts, apps/web/test/fake-api.ts |
| `05-api-exclusao` | CA-14, CA-15, CA-16, CA-17, CA-18, CA-19, CA-20 | 01-design (merge), 02-api-nome (merge), 03-api-senha (merge) | 2 | 1 | apps/api/src/account/, apps/api/src/organizations/, apps/api/src/users/, apps/api/src/mail/templates/, apps/api/drizzle/, apps/api/test/account-deletion.e2e-spec.ts, apps/api/openapi.json, apps/web/src/lib/api/schema.d.ts, apps/web/src/features/organizations/invite/, apps/web/test/fake-api.ts |
| `06-web-cadastro` | CA-22, CA-23 | 01-design (merge), 02-api-nome (merge) | 2 | 1 | apps/web/src/features/auth/register/, apps/web/src/features/auth/account-fields.ts, apps/web/src/features/auth/account-schemas.ts, apps/web/test/e2e/sign-up.e2e-spec.ts, apps/web/test/e2e/sign-up-from-invitation.e2e-spec.ts |
| `07-web-pessoas` | CA-27, CA-29, CA-30 | 01-design (merge), 02-api-nome (merge), 05-api-exclusao (contract) | 2 | 2 | apps/web/src/components/identity/, apps/web/src/features/auth/user-menu/, apps/web/src/features/home/, apps/web/src/features/tasks/, apps/web/src/features/organizations/members/, apps/web/src/features/organizations/invite/, apps/web/src/features/organizations/transfer/, apps/web/test/e2e/ |
| `08-web-perfil` | CA-24, CA-25, CA-26, CA-28 | 07-web-pessoas (merge) | 3 | 1 | apps/web/src/app/(app)/account/, apps/web/src/features/account/, apps/web/src/lib/navigation.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/ |
| `09-web-seguranca` | CA-31, CA-32, CA-33, CA-34, CA-35, CA-39 | 04-api-sessoes (merge), 08-web-perfil (merge) | 4 | 1 | apps/web/src/app/(app)/account/security/, apps/web/src/features/account/, apps/web/src/lib/api/request-api.ts, apps/web/src/lib/session/, apps/web/src/lib/navigation.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/ |
| `10-web-zona-de-perigo` | CA-36, CA-37, CA-38, CA-40 | 05-api-exclusao (merge), 09-web-seguranca (merge) | 5 | 1 | apps/web/src/app/(app)/account/danger/, apps/web/src/features/account/, apps/web/src/features/auth/login/login-notice.tsx, apps/web/src/lib/navigation.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/ |

Ordem dos merges: `01-design` → `02-api-nome` → `03-api-senha` → `04-api-sessoes` → `05-api-exclusao` → `06-web-cadastro` → `07-web-pessoas` → `08-web-perfil` → `09-web-seguranca` → `10-web-zona-de-perigo`
<!-- mass-spec:graph:end -->

## Pontos de conflito

- **`apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`**: tocados por todas as tasks da API. Nunca se resolvem à mão: no merge, `pnpm generate` na integração, e o `schema.d.ts` não muda além dos contratos.
- **`apps/web/test/fake-api.ts`**: as tasks da API acrescentam as rotas e os controles dos contratos delas, cada uma no seu bloco, com uma linha no comentário do topo marcada com o id da task. No merge, entram os blocos das duas; nenhum bloco de outra task muda.
- **`apps/api/drizzle/`**: duas migrations, a da `02-api-nome` (a coluna do nome) e a da `05-api-exclusao` (a chave estrangeira de `invited_by`). Serializadas: a `05` depende da `02` por `merge` e gera a sua sobre a integração.
- **`apps/api/src/auth/`, onda 1**: a `02-api-nome` muda só o schema e o service do cadastro; a `03-api-senha` não toca no cadastro e usa de `auth` só o que a troca de senha precisa (o hash, o aviso "senha alterada", a rotação da sessão). Um conflito no merge da `03` se resolve mantendo as duas mudanças.
- **`apps/api/src/account/`, onda 2**: a `03-api-senha` cria a feature; a `04-api-sessoes` e a `05-api-exclusao` a completam em paralelo. Cada uma tem o seu controller, o seu e2e (`account-password`, `account-sessions`, `account-deletion`) e os seus arquivos; o que as duas mudam juntas é só o `account.module.ts`, que no merge recebe os providers das duas.
- **`apps/web/src/features/organizations/invite/`, onda 2**: a `05-api-exclusao` só faz o web compilar com `invitedBy` anulável; a `07-web-pessoas` faz o desenho. A `05` entra antes, e a `07` se atualiza com a integração antes do merge.
- **`apps/web/test/e2e/support.ts`**: helpers novos entram no fim do arquivo, um bloco por task; no merge, os blocos das duas.
- **`apps/web/src/features/account/` e `apps/web/src/lib/navigation.ts`**: a `08`, a `09` e a `10` são serializadas por `merge`.

## Recursos isolados

- **Portas dos e2e do web**, como nas specs anteriores: a task `NN` roda com `E2E_WEB_PORT=39(20+NN)` e `E2E_FAKE_API_PORT=49(20+NN)`.
  - `02` usa 3922 e 4922; `03`, 3923 e 4923; `04`, 3924 e 4924; `05`, 3925 e 4925;
  - `06`, 3926 e 4926; `07`, 3927 e 4927; `08`, 3928 e 4928; `09`, 3929 e 4929; `10`, 3930 e 4930.

  A integração usa as portas padrão, 3901 e 4901. Antes de rodar, confira que as portas estão livres (`ss -ltnp | grep -E ':(39NN|49NN) '`).
- **Banco:** as tasks da API usam o PostgreSQL em container dos testes de integração e e2e, um por execução, e rodam em paralelo sem colidir.
- **Figma:** a `01-design` não usa worktree de código. Trabalha no Figma, e o que escreve no repositório fica só na pasta da spec.

## Decisões transversais

- Formas de rota, payload e erro: contratos da `02-api-nome` (o nome, o cadastro, a pessoa nas respostas, a pessoa nos emails), da `03-api-senha` (trocar a senha, `invalid_password`), da `04-api-sessoes` (o que a sessão grava, a lista, encerrar) e da `05-api-exclusao` (a prévia, a exclusão, `invitedBy` anulável, o email).
- Os frames que o web e o email da exclusão seguem: contrato da `01-design`, com os node ids no `report.md` dela. As tasks leem os frames pelo MCP do Figma antes de escrever a tela, e um desvio do frame volta ao orquestrador (`spec.md`, Limites).
- **O nome mora em `users`.** A coluna, a regra de 1 a 100 caracteres aparados e `PATCH /users/me` ficam na feature `users`, ao lado do `GET /users/me`.
- **Feature nova `account` na API** (`apps/api/src/account/`), para o que a conta faz com a própria segurança: trocar a senha, as sessões, a prévia e a exclusão, todas sob `/users/me`. Ela usa os arquivos públicos de `users` e `organizations` e o `SessionService` do `@nestjs/authentication`; nenhuma feature importa `account`. Assim `users` não passa a depender de `organizations`, que já depende dele.
- **A exclusão usa a trava e as regras de `organizations`.** A ordem das travas, a exclusão de uma organização e a saída de um membro são as do `OrganizationsService`, exposto pelos arquivos públicos; a `05-api-exclusao` não reescreve SQL de outra feature.
- **O que a sessão grava:** o user agent, do cabeçalho `User-Agent` da requisição, e o IP do cliente, na coluna `metadata` da sessão, que já existe (`apps/api/src/auth/sessions.table.ts`). Sem migration. O navegador e o sistema são lidos do user agent na resposta, não gravados.
- **O web repassa o user agent no próprio cabeçalho `User-Agent`**, em toda chamada, como já repassa o `X-Forwarded-For` (`apps/web/src/lib/api/request-api.ts`): contrato da `09-web-seguranca`.
- **Pessoas no web em `src/components/identity/`**: a pessoa, o avatar de duas letras e "Sem nome" e "Conta excluída" são do contrato da `07-web-pessoas`; a área da conta e as telas de tarefas e organizações usam as mesmas peças.
- **A área da conta é uma rota bloqueante,** no molde da área da organização, e as abas compõem o layout da `08-web-perfil` (contrato dela).
- **O padrão dos diálogos** é o da área da organização: um Client Component com uma Server Action por `useActionState`; na recusa, o diálogo continua aberto com a mensagem; no sucesso, a ação redireciona para a aba com `?notice=` ([Organizações no web](../../docs/web/reference/organizacoes.md)).
- **Textos.** Valem os do `spec.md` e, para o que ele não muda, os de [Páginas de conta](../../docs/web/reference/paginas-de-conta.md). Nenhuma task inventa outro texto para o mesmo estado.
- **Os e2e novos** se chamam `account-*.e2e-spec.ts`, e os IDs de cenário no nome dos testes são os desta spec.

## Plano de integração

- **Destino dos merges:** perguntado ao iniciar a implementação; o sugerido é A, a branch `spec/005-conta-redesign`, que vira um PR para a `main`.
- **Antes da onda 2:** a `01-design` verificada e o gate da onda 2 aprovado por você no arquivo Figma (convenção "design no Figma", `.mass-spec/context.md`). A `02-api-nome` e a `03-api-senha` não dependem do design e entram na integração na onda 1.
- **A cada merge:**
  1. Atualizar a branch da task com a integração.
  2. Se a task mudou rota, rodar `pnpm generate` na integração e conferir que o `schema.d.ts` não mudou além do contrato.
  3. Se a task mudou o lockfile, rodar `pnpm install`.
  4. Rodar os cenários da task e os das já integradas.
  5. Rodar os checks do `.mass-spec/context.md`, seção Checks, com as lições sobre o `.next` e as portas.
- **Stub da `07-web-pessoas`:** o controle `POST /__invitations` com `"invitedBy": null` entra na API falsa pela `05-api-exclusao`; se a `07` o escreveu como stub, no merge fica o da `05`, e a `07` roda os e2e de novo contra ele.
- **Migrations:** duas, a da `02` e a da `05`, nessa ordem.
- **Passos de qualidade:** por task de código, os do `.mass-spec/context.md`, seção Passos de qualidade. A `01-design` não tem código: os passos dela são as conferências do verificador da convenção "design no Figma".
- **Documentação, uma vez, na fase `integrate`:**
  - `/documentation-writer`;
  - `docs/api/reference/usuarios.md` (o nome, `PATCH /users/me`), `autenticacao.md` (o cadastro, as sessões, a troca de senha, a exclusão), `organizacoes.md` (`invitedBy` anulável, a pessoa com nome), `tarefas.md`, `email.md` (o email novo, o nome nos emails) e, em `pipeline-http.md`, o catálogo de erros e os limites;
  - um documento novo para a feature `account`, em `docs/api/reference/`;
  - `docs/web/reference/paginas-de-conta.md` (a área da conta, o cadastro), `componentes.md` (a pessoa, o avatar), `sessao.md` (o user agent repassado), `arquitetura.md` (a área nas rotas bloqueantes) e `testes.md`;
  - `docs/CHANGELOG.md`, com as duas quebras (`name` no cadastro, `invitedBy` anulável) e as duas migrations;
  - `docs/glossario.md`, com os termos do `spec.md`, Documentação e glossário;
  - os commits com `!`.

## Evidências previstas

Todos os outros cenários: teste automatizado, descrito no Passo do plano de cada task.

| Cenário | Evidência |
|---|---|
| CA-41 | A conferência do verificador da `01-design`: a tabela cenário → frame com os node ids, uma captura de cada frame em `tasks/01-design/evidence/`, os estados por tipo de página, um frame Dark de cada aba e o assunto e o texto do email "Sua conta foi excluída" |
| CA-06, CA-10, CA-15, CA-37 | Além do teste automatizado, exercitados contra a pilha real (API NestJS, PostgreSQL, Mailpit e o web do build de produção) pelo verificador da integração, como nas specs anteriores (Lições, "Exercitar os cenários também contra a pilha real"): o login de dois navegadores com user agents diferentes, a lista de sessões, a troca de senha e a exclusão com o email no Mailpit |
