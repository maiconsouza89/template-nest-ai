# Rodada 02 de integration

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

## Achados

Nenhum. O Achado 1 da rodada 01 (os textos dos dois e-mails fora dos quadros aprovados, CA-04 e CA-08) está resolvido no `HEAD` `9f68d26`:

- `apps/api/src/mail/templates/organization-ownership-transferred.html` traz "`{{ transferredBy }}` passou a você a propriedade da organização `{{ organizationName }}`." e "Como proprietário, você gerencia os membros, os convites e a organização, e pode transferir a propriedade ou excluir a organização.", os parágrafos do quadro `331:214`.
- `apps/api/src/mail/templates/organization-member-removed.html` traz "Você não vê mais as tarefas da `{{ organizationName }}`. Para voltar, peça um novo convite a um proprietário ou administrador da organização.", o parágrafo do quadro `331:254`.
- Os testes `CA-04` e `CA-08` de `apps/api/test/organizations.e2e-spec.ts` passaram a afirmar esses parágrafos, além do que já afirmavam: nada saiu deles.
- Evidência:
  - `check_email_texts.py` sai com 0 nos dois (`evidence/CA-04.md` e `evidence/CA-08.md`, commit `9f68d26`).
  - Na pilha real, o e-mail que chega ao Mailpit tem os parágrafos do quadro. Acrescentei essa conferência ao `exercise.mjs` nesta rodada, nas execuções `real` de `CA-04` e `CA-08`.
  - Li de novo os dois quadros no Figma, ao vivo, pelo `get_screenshot`, só leitura. As capturas são iguais byte a byte às da rodada 01 (`cmp`, `evidence/CA-36.md`), e as duas estão anexadas.

## O que conferi

- **O diff da rodada** (`32f95ed..9f68d26`, fora de `.mass-spec/`): só os dois templates e 9 linhas de asserção a mais nos testes `CA-04` e `CA-08`. Nenhum teste saiu ou ficou mais fraco. Nenhum documento nem teste cita o texto antigo (`grep` em `apps/` e `docs/`). O resto da integração não mudou desde a rodada 01, cujo exame do diff inteiro (`1da495f..32f95ed`) continua valendo. Conferi de novo, por amostra:
  - os testes de cada cenário (API: `CA-01` a `CA-11`; web: `organization-detail`, `organization-members`, `organization-leave`, `organization-transfer` e `organization-delete`): seguem o Dado / Quando / Então, sem enfraquecimento;
  - o `openapi.json` contra os contratos da `02` e da `03`: `transfer` com `{ userId }` e 200, `DELETE` com 204, `memberCount` e `ownerCount` obrigatórios, `invitedBy` `{ id, email }` obrigatório, e `q` (até 200) e `cursor` como texto em `/members`.
- **Cenários (itens 1 a 3)**, no `HEAD` `9f68d26`:
  - **Teste:** cada cenário rodou pelo nome do teste (`record.sh test`), com saída 0 e o teste de fato executado:
    - API: `1 passed`;
    - web: `1 passed`, `3 passed` no `CA-33` e `2 passed` no `CA-35`;
    - `CA-23` também pelo teste de view com a data literal.
  - **Pilha real** (`record.sh real`), de `CA-01` a `CA-35`, todos com saída 0:
    - a API do build, com PostgreSQL e Mailpit, migrada;
    - a segunda API com o SMTP fechado, para o `CA-05`. O log registrou o `MailConnectionError`, e a resposta foi 200;
    - o web do build de produção;
    - o segundo web atrás do proxy 503, para o `CA-33`.
  - **`CA-36`:** `check_figma_live.py` e `check_ca36_round02.py` com saída 0, e os e-mails lidos ao vivo, como acima.
- **Checks (item 7)**, na raiz, depois de apagar `apps/web/.next`, com as portas livres e o código de saída de cada um gravado à parte. Todos saíram com 0.

  | Check | Resultado |
  |---|---|
  | `pnpm exec turbo run lint check-types lint:arch --force` | 0 |
  | `pnpm exec prettier --check .` | 0 |
  | `pnpm lint` | 0 |
  | `pnpm exec turbo run build --force` | 0 |
  | `pnpm build` | 0 |
  | `pnpm test` | 0. API: 15 arquivos, 135 testes. Web: 113 arquivos, 836 testes. |
  | `pnpm test:int` | 0. 9 arquivos, 88 testes. |
  | `pnpm test:e2e` | 0. API: 7 arquivos, 222 testes. Web: 354 testes. |
  | `pnpm generate` | 0, sem diferença em `apps/`. |

- **Documentação:** a rodada só muda o texto dos e-mails, que nenhum documento cita. A documentação e o changelog da integração continuam como a rodada 01 os conferiu.
- **Commit:** `fix(mail): …`, no escopo da pasta tocada, `src/mail/`.

## Observações de convenção

As da rodada 01 continuam valendo, e nenhuma reprova:

1. **`apps/web/AGENTS.md`** ainda enuncia a regra do `<Suspense>` sem a exceção da área da organização. É a Q-021, para o gate final.
2. **O `!` da entrega:** o título do PR, com o squash, precisa do `!` da quebra de `invitedBy` e do cursor.
3. **Abas no celular:** a 390px, "Zona de perigo" fica cortada na borda da faixa das abas, que rola na horizontal. É a pendência do design aceita na Q-012.
4. **`CA-34`:** o e2e confere a tabela com `toBeHidden()`.
5. **Sem JavaScript, na pilha real:** o texto do `<noscript>` foi conferido pelo `innerText`.
6. **`next start`:** avisa que não combina com `output: standalone`, mas serve a página.
7. **Tema dos quadros:** a comparação visual foi entre o tema Claro do web e os quadros no modo Dark.

Desta rodada:

8. **O que esta verificação escreveu:** só em `.mass-spec/004-organizacao-redesign/`. São as evidências, as capturas `r2-*.png`, as conferências de texto no `exercise.mjs` e esta rodada. O commit avaliado continua sendo o `HEAD`. Apaguei os `state.json` e `pace.json` que o `exercise.mjs` gera em `evidence/support/`, porque guardam cookies de sessão das contas de teste.
