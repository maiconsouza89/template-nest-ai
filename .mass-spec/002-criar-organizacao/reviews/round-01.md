# Rodada 01 de integration

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido
- CA-06: atendido
- CA-07: atendido
- CA-08: atendido
- CA-09: atendido
- CA-10: atendido

## Achados

Nenhum. Commit avaliado: `3e2bf238a1354fecdc627e4b55dac5cd0204fc2b` (HEAD, que continua o mesmo; nada fora de `.mass-spec/002-criar-organizacao/` foi alterado).

O que foi conferido:

- **Testes por cenário** (rodados por mim, cada um filtrado pelo nome do cenário; evidências `CA-NN-01.md`):
  - CA-01 a CA-04 em `apps/api/test/organizations.e2e-spec.ts`, contra a API real com PostgreSQL em container: CA-01 confere o corpo inteiro (`name: "Globex"` sem os espaços, `role: "owner"`, só os cinco campos), o schema do mapper e a lista com a organização como `owner`. CA-02 faz o caminho inteiro: convite, aceite, saída, lista vazia, criação, lista só com a Initech. CA-03 confere 400 `problem+json`, `validation_error`, o erro em `name` e a contagem de organizações inalterada. CA-04 confere 403 `email_unverified` e a contagem inalterada.
  - CA-05 em `apps/api/test/http-pipeline.e2e-spec.ts`: 10 criações com 201, a 11ª com 429 `too_many_requests`, e o limite da rota (10 em 600 s) na tabela de limites.
  - CA-06 a CA-10 em `apps/web/test/e2e/organization-create.e2e-spec.ts`, contra a API falsa e sob o lock do e2e. Os testes conferem o texto exato, a URL e, na API falsa, a organização criada ou não criada. O axe roda em CA-07 (sem erro), CA-08 (erro de campo) e CA-09 (erro do formulário), sem violação.
  - O tudo ou nada da criação está em `organizations.service.int-spec.ts`: se o vínculo falha, a organização não fica (`CA-01-03.md`).
- **Por fora dos testes** (evidências `CA-NN-02.md`; nos casos do CA-07 e do CA-08, `CA-07-03.md` e `CA-08-03.md`): a API compilada (`node --env-file=.env dist/main`, porta 4960) e o web de produção (`.next/standalone`, porta 3960, `API_URL` na API real) rodaram sobre o PostgreSQL e o Mailpit do `docker compose`. Os scripts, em `evidence/scripts/` (`lib.cjs`, `api.cjs`, `web.cjs`), cadastram e verificam contas reais pelo link do email, e o Playwright dirige o web. Os dez cenários se comportam como na spec:
  - CA-01: 201 com `Globex`/`owner` e a lista com ela.
  - CA-02: bia, cadastrada pelo convite e já fora da Acme, cria a Initech e a lista só tem ela.
  - CA-03 e CA-04: 400 e 403, com a contagem do banco igual, lida direto do PostgreSQL.
  - CA-05: a 11ª criação recebe 429 com `Retry-After: 600`, e outra conta ainda cria: o contador é por usuário.
  - CA-06: carla, sem organização, vê o texto da lista vazia, e o link leva a `/organizations/new`.
  - CA-07: o web leva para `/organizations/<id da Globex na API>`, com o alerta.
  - CA-08: o campo fica `aria-invalid` e é descrito pela mensagem; sem JavaScript, a Server Action devolve a mesma mensagem; nada é gravado.
  - CA-09: o alerta tem o link "Ir para a conta" para `/account`.
  - CA-10: o 429 real, depois de 10 criações, mostra o texto comum, e a Globex não é criada.
- **Contrato** (`tasks/01-api/contract.md`): rota, body, 201 com `OrganizationResponse` e os erros 400 (`path: "name"`), 403, 429 (`Retry-After: 600`) e 401 batem com o observado. No `openapi.json`, `/api/v1/organizations` ganhou `post`, com o body inline `{ name: string 1..100 }` (o contrato aceita "ou equivalente") e o 201 apontando para `#/components/schemas/OrganizationResponse`. `pnpm generate` não muda `apps/api/openapi.json` nem `apps/web/src/lib/api/schema.d.ts` (`CA-01-04.md`). A `02-web` não tem contrato próprio.
- **Limites**:
  - Os testes que existiam continuam lá: o diff de testes só acrescenta linhas, sem nenhuma removida, e nenhum `.skip` ou `.only`.
  - Nenhuma rota, schema ou resposta existente mudou: o diff do `openapi.json` só acrescenta; o rename passou a usar o mesmo `organizationNameSchema`, com as mesmas regras.
  - Nada no cadastro, no aceite nem na saída: o `createWithOwner` delega a `create`, com o mesmo comportamento, e os testes de integração do cadastro tudo ou nada passam.
  - Nenhuma migração, dependência ou componente shadcn novo (`buttonVariants` já existia).
  - A API é chamada só do servidor (`create-organization.api.ts` com `server-only`).
  - As mensagens vêm de `CREATE_PROBLEMS` e `problems.ts`, nunca do `detail`.
  - Organização e vínculo `owner` ficam num `@Transactional()`.
  - O 401 da página é tratado como nas outras: `CreateOrganizationSession` e `endRefusedSession`, cobertos pelo e2e "without a session" e pelo `actions.spec.ts`.
  - Nenhuma ação ⚠️.
- **Checks** (rodados por mim, da raiz): `pnpm lint`, `pnpm build`, `pnpm test`, `pnpm test:int` e `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` passam. Rodei `lint`, `build` e `test` de novo com `TURBO_FORCE=true`, sem cache, e passaram. Testes: unidade, API 97 e web 326; integração, 61; e2e, API 172 e web 172.
- **Documentação**: entrada em `docs/CHANGELOG.md`, sob "Não lançado", com links; `docs/api/reference/organizacoes.md` (seção "Criar uma organização", tabela de rotas, service e testes), `pipeline-http.md#limites`, `banco-de-dados.md`, `docs/web/reference/{organizacoes,arquitetura,testes}.md` e `docs/glossario.md` atualizados.

Nota sobre as evidências: `CA-07-02.md` e `CA-08-02.md` saíram com código 1. O motivo foi o limite de login da API real (10 por minuto por IP), que os meus próprios scripts gastaram ao rodar os cinco cenários do web em sequência: o log da API mostra os dois 429 em `/api/v1/auth/login`. Não é falha da entrega. Rodados de novo depois da janela, passaram (`CA-07-03.md`, `CA-08-03.md`).

## Observações de convenção

- As decisões transversais falam em "`RENAME_MESSAGES` e `RENAME_LIMITS`". A implementação moveu essas constantes para `apps/web/src/features/organizations/organization-name.ts` (`NAME_*`), porque a regra `flow-not-to-flow` do `apps/web/.dependency-cruiser.cjs` proíbe um fluxo importar de outro. Os valores e o comportamento do rename são os mesmos. Segue a regra escrita; vale ajustar o texto da spec, como a verificação da `02-web` já apontou.
- `createOrganization` usa `AbortSignal.timeout(5_000)` num POST que não é idempotente. Se a API gravar depois que o web desistiu, o usuário vê o erro genérico e pode criar uma segunda organização. O rename faz igual.
- O nome do aviso vai na query (`?notice=organization-created&name=...`): um link forjado mostra "Organização <texto> criada" na página de uma organização de que o usuário é membro. O texto aparece só como texto, como nos outros avisos.
- No e2e do web, o CA-06 monta o Dado pelo cadastro simples da API falsa, que não cria organização; a API real sempre cria uma no cadastro. O caminho real, do convite e da saída, ficou exercitado por fora (`CA-06-02.md`).
- O e2e do CA-10 não roda o axe com o alerta do 429. O CA-09 roda o axe no mesmo componente de alerta.
- Na tabela de rotas de `docs/api/reference/organizacoes.md`, a linha de `POST /organizations` não lista o 403 `email_unverified` na coluna Erros. Segue as outras linhas, em que a coluna "Verificado: sim" cobre esse erro, e a seção "Criar uma organização" o lista.
