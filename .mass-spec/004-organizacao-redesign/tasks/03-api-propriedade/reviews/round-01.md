# Rodada 01 de 03-api-propriedade

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido
- CA-06: atendido
- CA-07: atendido
- CA-08: atendido

## Achados

Nenhum que reprove. O que foi conferido, commit `8f86bb3`:

- **Cenários (itens 1 a 3).** Cada cenário tem um teste com o ID em `apps/api/test/organizations.e2e-spec.ts` que segue o Dado / Quando / Então da spec, e cada um passou numa execução minha (`evidence/CA-NN.md`, `vitest run --project e2e … -t 'CA-NN:'`). Os oito também foram exercitados por fora do teste: a API compilada (`dist/main`) rodando contra um banco de verificação e o Mailpit local, chamada por HTTP, com cadastro, verificação de email, convites e login de verdade (script `ca.py`, saída em cada `evidence/CA-NN.md`). Destaques:
  - CA-04: o e-mail chega só a Caio, com o assunto "Você agora é proprietário da Acme", o email de Ana no texto e o link `<ORGANIZATION_URL>/<id>` no botão e no `link-fallback`.
  - CA-05: uma segunda instância com o SMTP inalcançável (`smtp://localhost:1`) respondeu 200 à transferência, os papéis mudaram, e o log tem `Could not mail the new owner of an organization` com `organizationId` e `userId` e nenhum email (execução 2 de `evidence/CA-05.md`).
  - CA-06: antes, 2 tarefas, 3 vínculos e 1 convite no banco; depois do 204, zero linhas nas três tabelas e na `organizations`, e 404 `organization_not_found` a Ana, Bia e Caio.
  - CA-08: Bia recebe "Você foi removido da Acme" com o email de Ana; Caio, que saiu sozinho, não recebe nada.
  - A primeira execução de CA-03 falhou com 429 no `POST /auth/register`: o limite de cadastros do meu script, não da unidade; a execução 2, um minuto depois, passou.
- **Contrato (item 4).** `apps/api/openapi.json` tem `POST /api/v1/organizations/{organizationId}/transfer` (corpo `{ userId: uuid }`, 200 `OrganizationResponse`) e `DELETE /api/v1/organizations/{organizationId}` (204), e o teste `OpenAPI` do e2e passou. O `apps/web/src/lib/api/schema.d.ts` é idêntico ao que o `openapi-typescript` gera hoje do `openapi.json`. A tabela de erros do contrato está coberta no e2e: 400 para o próprio id (erro em `userId`) e para um não UUID, 404 `member_not_found`, 404 `organization_not_found` (não membro e organização já excluída), 403 `email_unverified` nas duas rotas, 401 sem sessão; o corpo do 409 bate com o exemplo (`type`, `detail`). A ordem de respostas da convenção (404 da organização, policy, membro alvo, regra) está em `writeTransfer`. A API falsa do web responde as duas rotas como o contrato, com uma linha cada no comentário do topo.
- **Limites (item 5).** Os testes que existiam continuam: o 503 do convite só passou a usar o helper `failNextMail`, com a mesma asserção; `lets other database errors through`, em `tasks.repository.int-spec.ts`, mantém a asserção (`cause.code` 23503), agora com uma chave estrangeira que ainda deixa o erro passar (o autor), e o caso antigo (organização inexistente) ganhou o teste novo de `OrganizationNotFoundError`. A única ação ⚠️ (`ORGANIZATION_URL` obrigatória) está prevista no plano. O e-mail sai depois do commit (`notify` fora dos `@Transactional()` privados), e a transferência grava o novo owner antes de rebaixar quem chama.
- **Convenções (item 6).** Nenhuma violação das regras listadas no `context.md` (área `apps/api`) ou no plano: erro de domínio com `errorCode` e `cause`, policy com uma habilidade por ação, `z.uuid()` no corpo e no parâmetro, nada de email ou `Promise.all` dentro da transação, log por `Logger` com parâmetros estruturados e sem email, variável nova em `env.schema.ts`, `.env.example`, no namespace e no `smoke.sh`, templates com `layout.html` e `link-fallback`, commit `feat(organizations):` sem `!`.
- **Checks (item 7).** Todos passam, rodados por mim na worktree:
  - `pnpm lint`, `pnpm build` e `pnpm test`: passaram, e passaram de novo sem o cache do Turborepo (`turbo run lint check-types lint:arch --force` + `prettier --check .`, `pnpm build --force`, `pnpm test --force`: 126 testes na API, 644 no web).
  - `pnpm test:int`: 82 testes, incluindo as quatro corridas novas sob a trava.
  - `pnpm test:e2e`: a API passou (212 testes). O web falhou na primeira rodada, com 20 falhas em telas que a unidade não toca, por interferência: outra worktree (`01-design`) rodava o Playwright ao mesmo tempo nas portas padrão 3901 e 4901, que o `playwright.config.ts` reaproveita (`reuseExistingServer`); o log mostra `ECONNREFUSED 127.0.0.1:4901` e estado de outra execução na API falsa. Rodado de novo isolado (`E2E_WEB_PORT=3933 E2E_FAKE_API_PORT=4933 pnpm --filter web test:e2e`), passaram os 295 testes.

## Observações de convenção

- `apps/api/src/organizations/organization-invitations.repository.ts`: `deleteAllOf` entrou entre o JSDoc de `deleteSentBy` e o método. O comentário "Deletes the invitations `invitedBy` sent to the organization with one of `roles`" ficou em cima de `deleteAllOf`, que apaga todos os convites, e `deleteSentBy` ficou sem o dele. Vale trocar de lugar e dar um comentário próprio a `deleteAllOf`.
- `src/tasks/` (`tasks.repository.ts`, `tasks.table.ts` e o teste de integração) mudou sem estar no plano: uma tarefa criada enquanto a organização é excluída passa a responder 404 `organization_not_found` em vez de 500. A mudança decorre da exclusão nova e está no corpo do commit, mas o escopo do commit é só `organizations`; o relatório deve citá-la para a `integrate` documentar.
- `service.delete` apaga os convites antes da cascata, para não travar contra uma aceitação em andamento, e há teste de integração disso; o plano previa só `organizations.delete`. É um desvio justificado, que a `integrate` deve levar a `docs/api/reference/organizacoes.md`.
- O teste de integração "keeps an owner when two owners transfer to each other at once" faz as duas owners transferirem para Caio, não uma para a outra (o que daria 409 de cara). Cobre a corrida que o plano pede, mas o nome engana.
- Para a `integrate`, como o plano prevê: `already_owner` no Catálogo de `docs/api/reference/pipeline-http.md` (o `task.md`, Limites, pede isso), `ORGANIZATION_URL` em `configuracao.md` e no `CHANGELOG` como mudança de configuração, as rotas, a policy e os e-mails em `organizacoes.md` e `email.md`.
- Os textos dos dois e-mails batem com o assunto e o conteúdo da spec; não os comparei aos frames da página E-mails no Figma, que são entrega da `01-design`, da mesma onda.
- Para quem verificar o web: com outra worktree rodando o Playwright, o `pnpm test:e2e` só é confiável com `E2E_WEB_PORT` e `E2E_FAKE_API_PORT` próprios, e o Turborepo não repassa essas variáveis à task `test:e2e` (`passThroughEnv` só tem `TESTCONTAINERS_*`).
