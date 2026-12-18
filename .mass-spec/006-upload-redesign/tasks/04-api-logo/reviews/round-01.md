# Rodada 01 de 04-api-logo

## Veredito

- CA-12: atendido
- CA-19: atendido
- CA-20: atendido
- CA-21: atendido
- CA-22: atendido
- CA-23: atendido
- CA-25: atendido
- CA-26: atendido
- CA-27: atendido

## Achados

Nenhum. Commit avaliado: `bbdeea5f0cc050f23f25f6c2fd8c6aa485f95573` (`HEAD` da worktree).

O que foi conferido:

- **Testes dos cenários** (item 1 e 2): cada cenário tem teste com o ID no nome, que exercita o Dado / Quando / Então sem enfraquecer: CA-12, CA-19, CA-20, CA-21, CA-22, CA-23, CA-25 e CA-27 em `apps/api/test/organizations-logo.e2e-spec.ts`; CA-26 em `apps/api/test/account-deletion.e2e-spec.ts` (e2e, URLs da foto e do logo da Solo respondem 404 depois do `DELETE /users/me`) e em `apps/api/src/account/account.service.spec.ts` (as chaves do registro apagado, não da sessão, e o descarte depois das escritas). O CA-12 soma foto e logo no mesmo contador (5 de cada, o 11º de cada rota responde 429 com `Retry-After`) e confere que é por conta. O CA-20 confere 256×256, linhas 0 e 255 com alfa 0 e linha 128 com alfa 255 de ponta a ponta. Cada teste rodado isolado passou (`evidence/CA-NN.md`, primeiras execuções).
- **Por fora do teste** (item 3): API compilada (`apps/api/dist`) na porta 4100, com um banco descartável (`verify_04_logo`, migrado e apagado no fim) e o bucket do Compose. O roteiro (`evidence/live/setup.sh` e `evidence/live/live.py`) chama as rotas com curl e baixa as URLs do bucket sem sessão; todos os cenários passaram (`evidence/CA-NN.md`, execução com `live.py`). Os arquivos enviados foram removidos pela própria API no fim.
- **Contrato** (item 4): `pnpm generate` na worktree não muda nada; `apps/api/openapi.json` tem `PUT` (multipart, 200 `OrganizationResponse`, 503) e `DELETE` (204) do logo, e `logoUrl` obrigatório no `OrganizationResponse`, devolvido na lista, detalhe, criação, `PATCH`, transferência, aceite e envio. Os erros 400, 403 (`forbidden`, `email_unverified`), 404, 422 e 429 foram observados nos testes e, os de CA-12/21/22, na API rodando.
- **Limites** (item 5): nenhum teste existente removido nem enfraquecido (o `download` de `users-photo.e2e-spec.ts` só mudou para `test/storage/images.ts`; os testes de `users.repository.int-spec.ts` e `account.service.spec.ts` passaram a afirmar mais). Sem migration, sem ação ⚠️, sem mudança de formato de campo existente, nada fora do escopo.
- **Convenções** (item 6): 404 antes do 403 pela policy (`rename`, como o `PATCH`); upload antes da transação e remoção dos arquivos só depois do commit (`writeLogoKey`, `writeOrganizationDeletion`, `writeDeletion`); ordem das travas da exclusão da conta e da organização igual à anterior; falha ao apagar vai ao log com a chave (`deleteFile`); `storage` não importa feature (dependency-cruiser no `pnpm lint`); `@Throttle(IMAGE_UPLOAD_RATE_LIMIT)` na rota do logo; `@Param` com schema, resposta pelo mapper, `@ApiOkResponse({ standardSchema })`; commit `feat(organizations):` sem `!`.
- **Checks** (item 7), rodados por mim na worktree: `pnpm lint` (de novo sem cache: `turbo run lint check-types lint:arch --force` e `prettier --check .`), `pnpm build --force`, `pnpm test --force` (API 223, web 959), `pnpm test:int` (API, 107 testes, sem cache), `pnpm test:e2e` (API 309 testes; web Playwright 425) — todos com saída 0.

## Observações de convenção

- `removeLogo` e `setLogo` consultam a participação duas vezes (fora da transação, para recusar antes do bucket, e de novo travada). No `DELETE` não há bucket antes da escrita, então a primeira consulta é redundante; custa uma query.
- `OrganizationsRepository.setLogoKey` trava a linha com `for('no key update')` mesmo sendo chamado depois de `lockedMembership`, que já a travou. Inofensivo e documentado no próprio método (vale para quem chamar sem a trava).
- O `openapi.json` do `PUT .../logo` declara só 200, 503 e `default`; 400/403/404/422/429 caem no `default`, como no `PUT /users/me/photo` da `02-api-foto`. Não contraria o contrato.
- Ambiente, não código: uma primeira execução isolada de `vitest -t CA-19` terminou com `Errors 1 error` / `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL` (saída truncada, sem a causa). Não se reproduziu em outras cinco execuções (três do arquivo inteiro, 12/12), nem na suíte completa; o registro dessa execução foi descartado por ter sido gravado com o código de saída do `tail` e não do teste.
- Ambiente, não código: o `apps/api/.env` do checkout principal não tem as variáveis `S3_*`; a API local só sobe com elas (usei o `.env.example` da worktree para a verificação ao vivo).
