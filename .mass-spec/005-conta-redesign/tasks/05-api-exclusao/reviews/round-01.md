# Rodada 01 de 05-api-exclusao

## Veredito

- CA-14: atendido
- CA-15: atendido
- CA-16: atendido
- CA-17: atendido
- CA-18: atendido
- CA-19: atendido
- CA-20: atendido

## Achados

Nenhum. Para cada cenário há um teste que exercita o Dado / Quando / Então, passou quando eu o rodei, e o mesmo comportamento aparece na pilha real. Os itens 4 a 7 passam.

**Cenários.** As evidências estão em `evidence/CA-NN.md`.

- CA-14, CA-15, CA-16, CA-17, CA-19 e CA-20: um teste por cenário em `apps/api/test/account-deletion.e2e-spec.ts`, com o ID no nome.
  - O CA-14 valida a resposta pelo schema do mapper. A "Beta", com dois `owner`s, separa os dois casos, e não aparece em nenhuma das listas.
  - O CA-15 confere:
    - o 204 sem corpo e o `Set-Cookie` que apaga o `__Host-sid`;
    - o 401 da sessão antiga;
    - que a "Solo" e a tarefa dela já não estão no banco;
    - a "Beta" pelo Caio: sem a Ana, com a tarefa de `author` e `assignee` `null`, e com o convite da Eva com `invitedBy: null`.
  - O CA-16 confere o corpo inteiro do contrato. Depois, a sessão da Ana segue com 200 e a "Acme" segue com os dois membros.
  - O CA-17 confere o 422 `invalid_password`, a sessão que continua e o login que continua.
  - O CA-19 confere que sai um email só, para a Ana, com o assunto do cenário, com "Solo" e com as frases dos frames.
  - O CA-20 confere o 204 com o envio falhando, e o login recusado com 401.
- CA-18: dois testes em `apps/api/src/organizations/organizations.service.int-spec.ts`.
  - Um, determinístico, segura o aceite entre gastar o convite e acrescentar o membro. A exclusão espera o convite, conta os membros de novo e rejeita com `SoleOwnerError`.
  - O outro roda cinco rodadas concorrentes. Aceita cada uma das duas saídas e confere, nas duas, que nenhuma organização fica com membros e sem `owner`.
- Pela HTTP, com o `dist/main.js` desta worktree, um banco próprio (`verify_05_api_exclusao`, apagado depois) e o Mailpit, o script `evidence/support/exercise.mjs` exercitou os sete cenários.
  - Para o CA-20, uma segunda instância usou `SMTP_URL=smtp://localhost:2`, uma porta fechada. A resposta foi 204 e o login, 401. O log registrou `Could not mail that the account was deleted`, com o `userId` e sem o email.
  - No CA-18, o `DELETE /users/me` e o aceite correram ao mesmo tempo em 12 rodadas, e as duas ordens aconteceram:
    - aceite antes, 6 vezes: 200 no aceite, 409 `sole_owner` na exclusão e a "Solo" mantida com a Bia;
    - exclusão antes, 6 vezes: 204 na exclusão e 422 `invalid_invitation_token` no aceite, com a Bia fora de qualquer "Solo".

    Em todas as rodadas, nenhuma organização ficou com membros e sem `owner`.
  - No CA-19, o email do Mailpit tem o texto dos frames `331:179` e `408:133`. Comparei com as capturas `CA-41-37-331-179.png` e `CA-41-38-408-133.png` da `01-design`: o cabeçalho e o rodapé vêm do `layout.html`, e a data sai no formato "16/12/2026 17:47 (UTC)".

**Contrato (item 4).**

- No `apps/api/openapi.json`:
  - `GET /api/v1/users/me/deletion` responde 200 com `AccountDeletionPreviewResponse`, que traz o exemplo do contrato;
  - `DELETE /api/v1/users/me` recebe `{ password }`, com `maxLength` 1024, e responde 204;
  - `invitedBy` é `nullable`.
- O `test/openapi.e2e-spec.ts` passa.
- Regenerei o `schema.d.ts` com o `openapi-typescript` a partir do `openapi.json` commitado, e o arquivo saiu idêntico ao do commit.
- Todos os exemplos e linhas da tabela do contrato estão cobertos e passam no e2e:
  - o 409 sai sem a lista;
  - o 422;
  - o 400 `validation_error`;
  - o 401 nas duas rotas;
  - o 429 com `Retry-After` na 11ª chamada, contado por conta mesmo vindo de dois IPs;
  - as duas listas vazias.
- A API falsa traz as três entradas do contrato, com uma linha cada no comentário do topo.

**Limites (item 5).**

- Nenhum teste foi removido nem enfraquecido: no diff, os arquivos de teste só ganham linhas.
- Nenhuma ação ⚠️ fora do plano, e o plano não prevê nenhuma.
- A migration foi gerada com o nome do plano e traz só o `DROP NOT NULL` e a troca da chave estrangeira; o índice fica. Apliquei-a num banco limpo, e o `drizzle-kit check` responde "Everything's fine".
- O email sai depois da transação (`writeDeletion` com `@Transactional()`, e o envio fora dela).
- No web, a mudança é a mínima: o `<Person>` só aparece quando há `invitedBy`, e um teste de view cobre o caso.
- O commit leva `feat(account)!:` e o rodapé `BREAKING CHANGE:`.

**Convenções (item 6).** Conferi as do `context.md` (`apps/api` e `apps/web`) e as do plano. Nenhuma violação:

- `account` usa as outras features só pelo service, pelos erros e pelo mapper delas, sem injetar repositório, e o `lint:arch` passa;
- a trava vem primeiro, e os vínculos são relidos depois dela;
- os convites saem antes da organização;
- a senha é conferida pelo `PasswordHasher` mesmo sem credencial;
- o `signOutEverywhere` roda dentro da transação;
- o template novo não foi formatado, e os outros templates não têm diff;
- `delete` é condicional, com `returning()`.

**Checks (item 7).** Rodei todos da raiz da worktree, depois de `rm -rf apps/web/.next` e com o build forçado. Todos saíram com código 0:

- `pnpm exec turbo run lint check-types lint:arch --force`;
- `pnpm exec prettier --check .`;
- `pnpm lint`;
- `pnpm exec turbo run build --force`;
- `pnpm test`: API 158/158, web 837/837;
- `pnpm test:int`: 101/101;
- `pnpm test:e2e`, com `E2E_WEB_PORT=3925 E2E_FAKE_API_PORT=4925`: API 264/264, web 354/354.

## Observações de convenção

- **A frase do CA-18 e o contrato.** O cenário diz "a exclusão responde 409 'sole_owner' com a 'Solo'". A implementação responde 409 sem a lista, como mandam o contrato e as Premissas (Q-008); quem chama lê a "Solo" pela prévia. Vale alinhar a redação do cenário na `integrate`, se o orquestrador achar útil.
- **O `sole_owner` ainda não está no Catálogo.** A convenção de `apps/api` pede que todo `errorCode` novo entre no Catálogo de `docs/api/reference/pipeline-http.md`. O plano deixa isso para a `integrate`, como manda o `context.md` em Passos de qualidade. Fica para lá, com `organizacoes.md` (o `invitedBy` anulável e a regra "a conta apagada leva os convites", que deixou de valer), `email.md` e o CHANGELOG.
- **O rollback no e2e do CA-16.** No e2e, a "Acme", que bloqueia, é criada antes da "Solo" e é processada primeiro, então o teste não prova o desfazer de uma organização já apagada. O `CA-16` do `organizations.service.int-spec.ts` cobre isso: a "Solo" vem primeiro, e o teste confere que tudo volta.
- **Os erros no OpenAPI.** O 409 e o 422 não aparecem um a um no OpenAPI, só a resposta `default` com `ProblemDetails`, como na rota vizinha `POST /users/me/password`. O plano pedia "como nas rotas vizinhas", e é o que está lá.
- **O 401 de uma conta já excluída.** Quando a conta é excluída por outra requisição no meio, `writeDeletion` responde 401 (`AuthenticationError`, `missing_credentials`). O contrato não lista esse caso. Ele equivale ao "Sem sessão → 401" e não manda um segundo email.
- **O script da pilha real.** O `evidence/support/exercise.mjs` não grava sessão nem conta na pasta da spec. O `api.env` ao lado dele só tem URLs locais, sem segredo. Para rodar o script de novo, recrie o banco `verify_05_api_exclusao` (`drizzle-kit migrate`) e suba o `dist/main.js` com esse env nas portas 4955 (Mailpit) e 4956 (SMTP fechado).
