# Breakdown: 002-criar-organizacao

## Grafo

<!-- mass-spec:graph:start -->
| Task | Cenários | Depende de | Onda | Lote | Áreas |
|---|---|---|---|---|---|
| `01-api` | CA-01, CA-02, CA-03, CA-04, CA-05 | — | 1 | 1 | apps/api/src/organizations/, apps/api/test/organizations.e2e-spec.ts, apps/api/openapi.json, apps/web/src/lib/api/schema.d.ts |
| `02-web` | CA-06, CA-07, CA-08, CA-09, CA-10 | 01-api (merge) | 2 | 1 | apps/web/src/app/organizations/, apps/web/src/features/organizations/, apps/web/src/lib/navigation.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/ |

Ordem dos merges: `01-api` → `02-web`
<!-- mass-spec:graph:end -->

## Pontos de conflito

- `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts` (gerados por `pnpm generate`): dona `01-api`, que regenera e commita os dois. A `02-web` não os edita; ela começa depois do merge da `01-api` (dependência `merge`).
- `apps/api/src/organizations/organizations.controller.ts`: só a `01-api` toca.
- `apps/web/test/fake-api.ts` e `apps/web/test/e2e/support.ts`: só a `02-web` toca.
- `docs/` e `docs/CHANGELOG.md`: nenhuma task; ficam para a fase `integrate`.

## Recursos isolados

- O e2e do web usa as portas fixas 3901 e 4901 (`apps/web/playwright.config.ts`): roda sob `flock /tmp/mass-spec-web-e2e.lock`, como na 001 (seção Checks do `context.md`). As ondas aqui são sequenciais, mas outra worktree ou sessão pode estar rodando o e2e.
- `pnpm test:int` e o e2e da API sobem PostgreSQL em container (Testcontainers), um por execução: não colidem.
- Antes do e2e do web numa worktree: `pnpm turbo run build --filter web --force` (lição da 001, Q-018).

## Decisões transversais

- Rota: `POST /api/v1/organizations`, body `{ name }`, resposta 201 com `OrganizationResponse` e `role: "owner"`; erros 400 `validation_error` (campo `name`), 403 `email_unverified`, 429 `too_many_requests`, 401 sem sessão. Formato completo no contrato de `01-api`.
- Regras do nome: as mesmas do rename e do cadastro (1 a 100 caracteres depois de `trim`), num schema só no `organizations.schemas.ts`, sem duplicar a regra.
- Organização e vínculo `owner` gravados num mesmo `@Transactional()`; o service reaproveita `OrganizationsRepository.create` e `OrganizationsRepository.addMember(..., 'owner')`, como `createWithOwner`.
- Limite: `@Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })`, igual ao do convite.
- Web: página `/organizations/new` (título "Criar organização"), link "Criar organização" em `/organizations` também na lista vazia; campo "Nome" com `RENAME_MESSAGES` e `RENAME_LIMITS`; botão "Criar organização"; sucesso redireciona para `/organizations/<id>` com o aviso "Organização <nome> criada", pelo mecanismo de `?notice=` que a página da organização já usa (`OrganizationNotice`, `navigation.ts`).
- Web: `email_unverified` da criação mostra "Confirme seu email para criar uma organização." com o link para `/account` (como `unverified` de `refusedState`); `too_many_requests`, o texto comum de `@/lib/api/problems`.
- Commits: escopo `api/organizations` na `01-api` e `web/organizations` na `02-web` (`CONTRIBUTING.md`).

## Plano de integração

- Destino dos merges: definido ao iniciar a implementação.
- Merge da `01-api`: atualizar com a base; conferir que `pnpm generate` não muda nada (o commit traz `openapi.json` e `schema.d.ts` regenerados); rodar CA-01 a CA-05 e os checks.
- Merge da `02-web`: atualizar com a base (já com a `01-api`); `pnpm generate` sem diferença; rodar CA-06 a CA-10, o e2e das páginas de organizações da 001 (`organizations-list.e2e-spec.ts` e as outras) e os checks.
- Fluxo de entrega do `AGENTS.md`: `/simplify` e `/code-review` por task, antes dos checks; documentação (`docs/api/reference/organizacoes.md`, `docs/api/reference/pipeline-http.md#limites`, `docs/web/`) e a entrada no `docs/CHANGELOG.md`, uma vez, na fase `integrate`.

## Evidências previstas

| Cenário | Evidência |
|---|---|
| CA-01 | Teste e2e da API em `apps/api/test/organizations.e2e-spec.ts` (`pnpm test:e2e` na API): 201 com `name: "Globex"`, `role: "owner"`, e a lista com a organização |
| CA-02 | Mesmo arquivo: conta criada por cadastro a convite, saída da organização, lista vazia, criação 201, lista só com a nova |
| CA-03 | Mesmo arquivo: 400 `validation_error` com `errors[].path` `name`; contagem de organizações inalterada |
| CA-04 | Mesmo arquivo: conta não verificada, 403 `email_unverified`; contagem inalterada |
| CA-05 | Mesmo arquivo (ou `http-pipeline.e2e-spec.ts`, onde ficam os testes de limite): 10 criações 201, a 11ª 429 `too_many_requests` |
| CA-06 | Playwright em `apps/web/test/e2e/` contra a API falsa: carla sem organização, texto da lista vazia e link para `/organizations/new` |
| CA-07 | Playwright: formulário enviado, URL `/organizations/<id>` e alerta "Organização Globex criada"; axe sem violação em `/organizations/new` |
| CA-08 | Playwright: erro "Informe o nome da organização" no campo, URL inalterada; axe com o erro |
| CA-09 | Playwright: conta não verificada na API falsa, alerta com link para `/account` |
| CA-10 | Playwright: controle da API falsa que faz a próxima criação responder 429, alerta com o texto comum |
