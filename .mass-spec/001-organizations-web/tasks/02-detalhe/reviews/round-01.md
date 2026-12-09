# Rodada 01 de 02-detalhe

## Veredito

- CA-05: atendido
- CA-06: atendido
- CA-07: atendido
- CA-08: atendido

## Achados

Nenhum cenário reprovado, e nenhuma falha nos itens 4 a 7.

O que foi conferido, no commit `d49815a` (HEAD da worktree, sem mudança no código):

1. **Testes dos cenários.** Cada cenário tem um teste em `apps/web/test/e2e/organization-detail.e2e-spec.ts` que faz o Dado / Quando / Então inteiro:
   - CA-05: ana abre a Acme; afirma o `h1` "Acme" e "Seu papel: proprietário".
   - CA-06: bia abre a Globex (só ana é membro), um UUID que não existe e `abc`. Em cada um afirma o `h1` "Organização não encontrada" e a meta robots `noindex`, compara o texto do `<main>` dos três (iguais) e roda o axe.
   - CA-07: afirma as 2 linhas da região "Membros", ana com "proprietário" e "01/12/2026", e bia com "membro". Roda o axe.
   - CA-08: com 21 membros, afirma 20 linhas e o `href` de "Mais membros" igual a `?membersCursor=<userId do 20º>`, com os `userId` lidos da API falsa. Depois do clique, afirma 1 linha com o email do 21º e nenhum link.
   
   Há testes de unidade de apoio: `find-organization.api.spec.ts` (200, 404, 400, 401, offline), `list-members.api.spec.ts` (página de 20, cursor, 404, 401, offline), `member-row.spec.tsx` e `organization-members-view.spec.tsx`.
2. **Os testes passam, rodados por mim.** Evidências `CA-0N-01` (e2e do cenário) e `CA-0N-03` (Vitest), todas com saída 0.
3. **Por fora do teste.** `evidence/manual.sh` sobe a API falsa (porta 4917) e o servidor standalone do build (porta 3917). Ele entra com ana e bia direto na API falsa e pede as páginas com o cookie `__Host-Http-session`, por `curl`. Evidências `CA-0N-02`, todas com saída 0. Os resultados:
   - CA-05: "Acme" no `h1` e "Seu papel: proprietário".
   - CA-06: para os três ids, "Organização não encontrada" e `<meta name="robots" content="noindex"/>`. O nome "Globex" e "Seu papel" não aparecem, e o `<main>` tem o mesmo hash nos três.
   - CA-07: as linhas "ana@example.com proprietário · desde 01/12/2026" e "bia@example.com membro · desde 01/12/2026".
   - CA-08: 20 linhas na primeira página, o link para `?membersCursor=<userId do 20º>` e 1 linha (o 21º) na segunda, sem link.
4. **Contrato.**
   - A página `/organizations/[organizationId]` compõe `OrganizationHeader` e `OrganizationMembers` na ordem do contrato, com os lugares de 03, 05 e 07 marcados. Ela usa a forma de `children` em função aceita em Q-02-001.
   - 404 e 400 levam a `notFound()`.
   - `OrganizationMembers` pede `limit=20&cursor=` com o `membersCursor` da URL.
   - `MemberRow` recebe `member`, `viewer` e `children`, e mostra a data em `dd/mm/aaaa` (`Intl.DateTimeFormat('pt-BR')`).
   - `organization-abilities.ts` cumpre cada exemplo do contrato e espelha `apps/api/src/organizations/organizations.policy.ts`; a API também deixa um admin renomear.
   - A API falsa responde 200, 404 `organization_not_found` e 400 `validation_error`. Os membros vêm em ordem de `userId`, com `nextCursor` igual ao `userId` do último.
   - `pnpm generate` não mudou nenhum arquivo.
5. **Limites.**
   - Nenhum teste anterior foi removido ou enfraquecido. Em `support.ts`, `membersOfAcme` passou a filtrar por Acme, que é o mesmo resultado agora que há mais organizações.
   - Não há Server Action, chamada à API pelo navegador nem `detail` em inglês na tela.
   - A página chama `getAuthenticatedApi()` e trata o 401 (Q-02-002); o e2e cobre sem sessão e com sessão recusada.
   - O axe roda na página com dados, na de não encontrada e na de erro.
   - Não há ação ⚠️.
6. **Convenções.**
   - Os arquivos de dados `*.api.ts` têm timeout próprio e não usam framework.
   - Os Server Components assíncronos chamam `connection()` e ficam dentro de `<Suspense>`; as views síncronas têm teste no jsdom.
   - `src/app/` só compõe o que a feature exporta, e nenhuma feature importa outra (`lint:arch` passa).
   - A interface está em pt-BR e o código em inglês.
7. **Checks, rodados por mim** (da raiz da worktree):
   - `pnpm lint`: 0. Também rodei sem cache: `turbo run lint check-types lint:arch --force` e `prettier --check .`, ambos 0.
   - `pnpm build`: 0.
   - `pnpm test`: 0. Também rodei sem cache: `pnpm --filter web test`, 178 testes passando.
   - `pnpm test:int`: 0 (59 testes).
   - `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e`: 0 (API 164 testes, web 125 testes).

## Observações de convenção

- `breakdown.json` entrou no commit só reformatado pelo Prettier (listas numa linha); o conteúdo não mudou. É arquivo da mass-spec, fora do código do app.
- A documentação em `docs/web/` e o `docs/CHANGELOG.md` não mudaram. É o previsto no briefing de implementação, que adia os dois para a fase `integrate`. Lá precisam entrar: a página de detalhe, `organization-abilities.ts`, as rotas novas da API falsa (`POST /__organizations`, `GET /:id/members`) e os helpers novos de `support.ts` (`createOrganization`, `membersOf`). Hoje `docs/web/reference/testes.md` lista os helpers de `support.ts` e ainda não tem os novos.
- `MemberRow` recebe `viewer` e não o usa ainda. O contrato pede o parâmetro para as tasks 04 e 06.
- `not-found.tsx` diz "Ela não existe ou você não é membro dela." O texto é o mesmo nos dois casos, então não revela se a organização existe.
- O `fake-api.ts` desta task é a versão mínima prevista na dependência de `01-lista`. No merge, vale a de `01-lista`.
