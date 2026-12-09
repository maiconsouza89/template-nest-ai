# Relatório de `09-acoes-por-papel`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `2873005e54614693d7279303e8ef68da587aa93f`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-11 | O membro só vê e sai | `apps/web/test/e2e/organization-roles.e2e-spec.ts` › "CA-11: a member only sees and leaves" | atendido | `evidence/CA-11-01.md`, `evidence/CA-11-02.md` |
| CA-12 | O admin gere só os membros | `apps/web/test/e2e/organization-roles.e2e-spec.ts` › "CA-12: an admin manages only the members" | atendido | `evidence/CA-12-01.md`, `evidence/CA-12-02.md` |
| CA-28 | Ação negada por papel que mudou | `apps/web/test/e2e/organization-roles.e2e-spec.ts` › "CA-28: a removal / a rename / an invitation refused by a role that changed"; `rename/actions.spec.ts` e `invite/actions.spec.ts` (403 redireciona) | atendido | `evidence/CA-28-01.md`, `evidence/CA-28-02.md`, `evidence/CA-28-03.md` |
| CA-29 | Alvo que não existe mais | `apps/web/test/e2e/organization-roles.e2e-spec.ts` › "CA-29: a target that is gone" | atendido | `evidence/CA-29-01.md`, `evidence/CA-29-02.md` |
| CA-30 | Pedir JavaScript | `apps/web/test/e2e/organization-roles.e2e-spec.ts` › "without JavaScript › CA-30: asks for JavaScript" | atendido | `evidence/CA-30-01.md`, `evidence/CA-30-02.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Todos os checks rodaram na worktree, no commit `2873005`:

- `pnpm lint`: ok (oxlint, tsc, depcruise e prettier).
- `pnpm build`: ok.
- `pnpm test`: ok, com 97 testes na API e 312 no web.
- `pnpm test:int`: ok, com 59 testes.
- `pnpm turbo run build --filter web --force` e depois `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e`: ok, com 164 testes na API e 166 no web.
- `pnpm generate`: não mudou nenhum arquivo.

## Desvios do contrato ou do plano

- `cursorsOf` sempre devolve um record, e o plano dizia `undefined` quando não há cursor. Para não deixar `?` no fim do caminho, `organizationPath` agora omite a query quando ela fica vazia.
- Os unitários dos helpers foram escritos depois deles, e não antes como o plano pedia.
- CA-30 roda sem axe, porque o axe não roda numa página sem JavaScript.
- Há unitários a mais, além do plano: as ações de renomear e convidar com 403, e a de sair com 404 (`leave/actions.spec.ts`).

## Observações de convenção

- `invite-answer.ts` ainda traduz `forbidden` para o formulário, mas `inviteAction` agora redireciona antes, então esse caminho ficou inalcançável. É inofensivo.
- Nenhuma regra escrita foi violada: os fluxos importam só da raiz da feature, a visibilidade fica em `organization-abilities.ts`, `viewerIdOf()` chama `connection()` e os avisos usam `src/lib/navigation.ts`.

## Pendências

- A API falsa não revoga os convites enviados por quem é rebaixado ou sai, e a API real revoga. Nenhum cenário depende disso, e o plano já o deixava de fora.
- Q-021 (5): falta um e2e de cancelar convite como administradora (CA-26 só exercita a proprietária). Não entrou no plano desta task.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, aceita na primeira verificação, sem correções.
