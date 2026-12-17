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
- CA-11: atendido
- CA-12: atendido
- CA-13: atendido
- CA-14: atendido
- CA-15: atendido
- CA-16: atendido
- CA-17: atendido
- CA-18: atendido
- CA-19: atendido
- CA-20: atendido
- CA-21: atendido
- CA-22: atendido
- CA-23: atendido
- CA-24: atendido
- CA-25: atendido
- CA-26: atendido
- CA-27: atendido
- CA-28: atendido
- CA-29: atendido
- CA-30: atendido
- CA-31: atendido
- CA-32: atendido
- CA-33: atendido
- CA-34: atendido
- CA-35: atendido
- CA-36: atendido
- CA-37: atendido
- CA-38: atendido
- CA-39: atendido
- CA-40: atendido
- CA-41: atendido

## Achados

Nenhum. Todo cenário tem um teste que exercita o Dado / Quando / Então, rodado por mim com saída 0. Os cenários de CA-01 a CA-40 também foram exercitados contra a pilha real. O CA-41 foi conferido no arquivo Figma e no inventário da `01-design`. Os itens 4 a 7 passaram.

### Como conferi

**Commit.** `c8b724c6005ad29fab36621ba4e2af4c352e00f4`, o `HEAD` da `spec/005-conta-redesign`. Diff da unidade: `68830a1..c8b724c`, com 461 arquivos. Não mudei código nem teste. O `git status` só mostra a pasta da spec.

**1 e 2. Teste por cenário, rodado por mim.** Li cada teste contra o Dado / Quando / Então. O registro está em `evidence/CA-NN.md`, uma execução por camada, gravada por `evidence/support/record.sh test`.
- **API, e2e:**
  - CA-01, CA-02: `auth.e2e-spec.ts`.
  - CA-03, CA-04: `users.e2e-spec.ts`.
  - CA-05: `organizations.e2e-spec.ts` e `tasks.e2e-spec.ts`.
  - CA-06 a CA-09: `account-password.e2e-spec.ts`.
  - CA-10 a CA-13: `account-sessions.e2e-spec.ts`.
  - CA-14 a CA-17, CA-19, CA-20: `account-deletion.e2e-spec.ts`.
  - CA-21: `organizations.e2e-spec.ts`.
- **API, integração:** CA-16 e CA-18, em `organizations.service.int-spec.ts`. É a corrida sob a trava, com os dois desfechos e a invariante "nenhuma organização com membros sem owner".
- **Web, e2e (Playwright, API falsa):**
  - CA-22: `sign-up`.
  - CA-23: `sign-up-from-invitation`.
  - CA-24 a CA-26, CA-28: `account-profile`.
  - CA-29: `organization-members`.
  - CA-30: `organization-invitations`.
  - CA-31 a CA-35, CA-39: `account-security`.
  - CA-36 a CA-38: `account-danger`.
  - CA-40: `account-a11y`, nos dois temas.
- **Web, unitário:** CA-27, `person-initials.spec.ts`.

Cada execução mostra `1 passed` ou `2 passed` no teste do cenário. Nenhuma passou só por filtro vazio (veja a Observação 4).

**3. Por fora do teste.** `evidence/support/exercise.mjs CA-NN` roda cada cenário de CA-01 a CA-40 contra a pilha real, todos com saída 0. A pilha:
- a API NestJS do build em `:4000`, com `TRUST_PROXY=loopback`, como atrás do web;
- PostgreSQL e Mailpit do `docker compose`, com `pnpm db:migrate` antes;
- o web do build de produção (standalone) em `:3000`, com `API_URL=http://localhost:4000`;
- para o CA-20, uma segunda API em `:4001` com o SMTP fechado.

Os quatro cenários que o `breakdown.md` pede contra a pilha real passaram:
- **CA-06:** dois logins com user agents diferentes, a troca, o cookie novo de A, 401 em B, e o login novo aceito e o antigo recusado.
- **CA-10:** a lista com B (`curl`) primeiro, `browser`/`os` `null`, e A como Chrome/Windows. Nada do IP nem do user agent na resposta. O `metadata` da sessão no banco tem os dois.
- **CA-15:** a Solo e a tarefa dela somem. A Beta fica sem Ana, a tarefa sem autor nem responsável, e o convite de eva pendente com `invitedBy: null`. O `Set-Cookie` apaga o `__Host-sid`.
- **CA-37:** pelo navegador. O diálogo lista a Solo, depois `/login?notice=account-deleted` com "Sua conta foi excluída", e `/account` leva ao login. A conta e a Solo somem do banco, e o email chega ao Mailpit com "Solo".

Outros pontos que só a pilha real mostra:
- **CA-33:** o web repassa o `User-Agent` do navegador (contrato da `09-web-seguranca`). Com o navegador em Firefox no macOS, a linha "Esta sessão" mostra "Firefox no macOS".
- **CA-07 e CA-19:** os emails chegam ao Mailpit.
- **CA-21:** o convite de eva diz "Ana Souza (ana…) convidou você", e o de caio traz só o email de Bia, sem "Sem nome".
- **CA-30:** o convite é enviado por uma conta que depois se excluiu pela rota, sem `UPDATE` no banco.
- **CA-40:** o axe roda em `/register`, no cadastro a convite, nas três abas e nos três diálogos, a 1440px e 390px, nos temas Claro e Escuro, sem nenhuma violação.

Anexei capturas da pilha real em `evidence/CA-24.md`, `CA-33.md` (1440 e 390) e `CA-37.md`. Comparei a aba Segurança com os quadros `405:11323` e `406:17359`: o arranjo é o mesmo.

**CA-41.** Li de novo, pelo MCP do Figma (`get_metadata`, só leitura, 2026-12-17), as Sections "Conta · área, cadastro e pessoas" `403:13466` e `406:17303`. A lista está em `evidence/support/figma-live-frames.txt`. `evidence/support/check_figma_frames.py` compara essa lista com o `contract.md` da `01-design`: são 35 quadros, nenhum a mais nem a menos, com os mesmos node ids do `report.md` dela (execução 1). O `check_ca41_round02.py` da `01-design`, rodado de novo sobre o inventário da rodada 02, sai com 0 falhas (execução 2).

**4. Contrato.**
- `pnpm generate` no commit não deixou diff em `apps/api/openapi.json` nem em `apps/web/src/lib/api/schema.d.ts`.
- O `openapi.json` confere com os exemplos dos contratos:
  - `UserResponse.name` é anulável;
  - `PATCH /users/me` recebe `{ name }` de 1 a 100;
  - o cadastro tem `name` obrigatório e `organizationName` opcional, e o `oneOf` recusa o campo da outra forma;
  - `POST /users/me/password` recebe `{ currentPassword, newPassword }` de 12 a 128 e responde 204;
  - existem `GET`, `DELETE` e `DELETE /{sessionId}` em `/users/me/sessions`, e o `sessionId` tem o padrão `^[A-Za-z0-9_-]{43}$`;
  - `SessionResponse` tem só `id`, `current`, `browser`, `os`, `createdAt` e `lastActiveAt`;
  - `GET /users/me/deletion` responde `AccountDeletionPreviewResponse`, e `DELETE /users/me` recebe `{ password }` e responde 204;
  - em `InvitationResponse`, `invitedBy` é anulável, com `name`;
  - `MemberResponse` tem `name`;
  - em `TaskResponse`, `author` e `assignee` têm `name`.
- Os corpos de erro (`invalid_password`, `session_not_found`, `current_session`, `sole_owner` com o `detail` do contrato), o `@Throttle` de 10 por minuto nas duas rotas e o `Set-Cookie` da troca e da exclusão foram vistos nos testes e na pilha real.

**5. Limites.**
- **Testes de antes.** Nenhum teste foi pulado (`.skip`, `.only`, `.fixme`, `.todo`: nenhum no diff). Os testes tirados ou renomeados foram trocados por versões que afirmam o comportamento novo das Premissas:
  - o 400 "sem nenhuma das duas formas" do cadastro, que deixou de valer com `organizationName` opcional;
  - os testes do `Person` de uma linha;
  - o `AccountDetailsView`, que deu lugar a `account-profile.spec.tsx` e ao `account-header.spec.tsx`;
  - "Olá" com o email;
  - a ordem dos candidatos e dos responsáveis, agora com o nome.
- **Dependências.** Nenhuma nova: nenhum `package.json` mudou, nem o `pnpm-lock.yaml`.
- **Fora de `apps/*/src|test`, `docs/` e `.mass-spec/`:** só as duas migrations previstas e o `openapi.json`.
- **Ações ⚠️:**
  - `FieldSelect` com `description` (`07-web-pessoas`, ⚠️ 1);
  - `LinkTabs` e `useFieldValue` (`08`, ⚠️ 1 e 2);
  - `new-password.ts` e o `User-Agent` repassado (`09`, ⚠️ 1 e 2);
  - `DangerCard` em `components/layout` e o aviso do login (`10`, ⚠️ 1 e 2);
  - a leitura do user agent sem biblioteca (`04`, ⚠️).

  Todas estão nos planos. O `button.tsx` está na Observação 1.
- **Regras 🚫.** O IP, o user agent bruto e o token não aparecem nas respostas (CA-10, na pilha real). Nenhuma organização fica sem owner (CA-18, int e pilha real). O email sai fora da transação: `AccountService.writeDeletion` é `@Transactional()`, e o envio vem depois, com a falha só no log. O CA-20 confere isso na pilha real.

**6. Convenções.**
- **`apps/api`:**
  - a feature `account` não é importada por ninguém (`lint:arch` passa);
  - erros novos em `account.errors.ts`, com os quatro códigos no Catálogo de `docs/api/reference/pipeline-http.md`;
  - nenhum `process.env` nem `Promise.all` em `account`;
  - migrations geradas, com o SQL esperado;
  - os templates de email fora do Prettier.
- **`apps/web`:**
  - rota bloqueante com `instant = false`;
  - avisos em `src/lib/navigation.ts`;
  - a API falsa com as rotas novas;
  - o axe nas páginas e diálogos;
  - o dependency-cruiser passa.
- **Planos:** as convenções de cada plano conferem com o código que li: o `SessionService` na `04`, o `signOutEverywhere` e o `PasswordHasher` na `05`, o cookie gravado na ação na `09` e o `deleteSession()` antes do `redirect()` na `10`.

**7. Checks**, rodados por mim da raiz, no commit, cada código de saída gravado à parte:
- `pnpm lint`: 0. Saiu do cache do Turborepo, por isso rodei de novo sem cache: `pnpm exec turbo run lint check-types lint:arch --force` (6 tasks, 0 em cache), 0, e `pnpm exec prettier --check .`, 0.
- `pnpm build`: rodado como `pnpm exec turbo run build --force`, depois de apagar `apps/web/.next` (0 em cache), 0.
- `pnpm test`: 0. Saiu do cache, e `pnpm exec turbo run test --force` deu 0: API com 19 arquivos e 181 testes, web com 132 arquivos e 950 testes.
- `pnpm test:int`: 0, com 9 arquivos e 101 testes.
- `pnpm test:e2e`: 0, com as portas 3901/4901 conferidas livres antes. API com 10 arquivos e 272 testes; web com 421 testes Playwright.
- Além dos checks:
  - `pnpm lint:docs`: 0;
  - `pnpm generate`: 0, sem diff.

**Documentação.** O `docs/CHANGELOG.md` tem a entrada "2026-12-17 — Conta do redesign…" sob "Não lançado". Ela traz as duas quebras, as duas migrations e os links. Os documentos que o `breakdown.md` lista foram atualizados:
- `docs/api/reference/`: `usuarios`, `autenticacao`, `organizacoes`, `tarefas`, `email`, `pipeline-http` e o novo `conta.md`;
- `docs/web/reference/`: `paginas-de-conta`, `componentes`, `sessao`, `arquitetura` e `testes`.

O `docs/glossario.md` tem **Nome da conta**, **Sessão ativa**, **Exclusão da conta**, **Administrador do sistema** e **Papel no sistema**, este no lugar de **Papel**.

## Observações de convenção

1. **A ⚠️ do `button.tsx` foi aprovada fora do plano.** O commit `82e8ed4` muda o hover escuro da variante `destructive` compartilhada. Isso alcança os botões destrutivos de organizações e de tarefas. A ação não está nas Ações ⚠️ previstas do plano da `10` nem nas Decisões deste briefing. Ela foi aprovada pelo usuário na Q-10-002 (e na Q-10-003, para tarefas), registrada em `tasks/10-web-zona-de-perigo/questions.md`. O e2e inteiro passa sem mudar asserção. O arquivo foi editado à mão, com um comentário, e a mudança está na tabela de `docs/web/reference/componentes.md` (linha da variante `destructive`), que avisa que um `--overwrite` a desfaz.
2. **CA-18 na pilha real só caiu num desfecho.** Nas 4 rodadas, o aceite veio antes, e a exclusão respondeu 409 `sole_owner`, com a invariante conferida. O outro desfecho, a exclusão primeiro, é coberto pelo `int-spec`, que força a ordem com um atraso e repete a corrida em 5 rodadas.
3. **CA-18 testa o service, não a rota.** O teste de integração exercita `OrganizationsService.leaveAllForDeletion` com o aceite, e não o `DELETE /users/me`. É a camada que a convenção pede para corridas (`*.int-spec.ts`). A rota só envolve esse método numa transação (`AccountService.writeDeletion`). Na pilha real, a corrida passou pela rota.
4. **Execução 1 do CA-01.** A primeira execução de `evidence/CA-01.md` saiu com 0, mas pulou os 40 testes. O `-t` do Vitest é uma regex, e os parênteses de "(005-conta-redesign)" não casavam. Corrigi o filtro no `record.sh`, escapando os parênteses. A execução 2 mostra `1 passed`, e todas as outras usam o filtro corrigido. Não conte a execução 1.
5. **A pilha real com `TRUST_PROXY=loopback`.** O `apps/api/.env` local tem `TRUST_PROXY=false`. Subi a API com `loopback`, como atrás do web. Assim cada requisição do script leva um `X-Forwarded-For` próprio, e o limite de 10 logins e 10 cadastros por minuto por IP não segura a execução. Os scripts não guardam conta nem cookie na pasta da spec (Lição da `004`). As contas criadas, com o marcador da execução no email, ficaram no banco local de desenvolvimento.
6. **Sem frame próprio.** As partes de cenário sem quadro próprio continuam como a revisão da `01-design` apontou (Observação 1 da rodada 02): "Outras sessões encerradas", "Informe o seu nome" no cadastro a convite e "Minha organização" no seletor. As telas da pilha real seguem o arranjo dos quadros vizinhos.
