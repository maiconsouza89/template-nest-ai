# Rodada 01 de 01-lista

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido

## Achados

Nenhum. Commit avaliado: `f1d65235824b66f0bb4e33872a1a70821297545e` (diff contra `20871635`).

O que foi conferido, por item:

1. **Testes dos cenários** (`apps/web/test/e2e/organizations-list.e2e-spec.ts`):
   - CA-01: ana logada abre `/`; o link "Organizações" do `banner` tem `href` `/organizations`.
   - CA-02: cria a Globex com ana como `member`; em `/organizations`, 2 itens, Acme com "proprietário" e Globex com "membro", os `href` `/organizations/<id>` e nenhum "Próxima página"; axe sem violação.
   - CA-03: 20 organizações a mais (21 com a Acme); 20 itens e "Próxima página" para `/organizations?cursor=<ids[18]>`, que é a 20ª por `id`; clica, a URL é essa, 1 item ("Organização 20", a 21ª) e nenhum "Próxima página".
   - CA-04: carla se cadastra pelo formulário (`signUp` usa `CARLA` por padrão; a API falsa não cria organização no cadastro comum); `/organizations` mostra "Você não é membro de nenhuma organização." e nenhum item; axe sem violação.
   Unitários de apoio: `list-organizations.api.spec.ts` (primeira página, 20 por página com o cursor da 20ª, página depois do cursor, 401, sem resposta), `organization-list-view.spec.tsx` (rótulos e `href`, "Próxima página" só com cursor, lista vazia) e `organization.spec.ts` (`roleLabel` dos três papéis). Nenhum é trivial nem desviado.
2. **Os testes passam, rodados por mim**: evidências `CA-0N-01` (e2e filtrado por cenário, sob o lock) e `CA-02-02`/`CA-03-02` (Vitest da feature), todas com saída 0.
3. **Por fora do teste**: subi a API falsa (porta 4911) e o servidor standalone do web (3911) e rodei `evidence/manual_check.py` (cópia do script usado; a evidência aponta a cópia de trabalho no scratchpad), que faz login direto na API falsa, monta o cookie de sessão do web e lê o HTML das páginas com `urllib`: CA-01 (`CA-01-02`: o menu do cabeçalho tem `('/organizations', 'Organizações')`), CA-02 (`CA-02-03`: Acme/proprietário e Globex/membro com os `href` dos ids), CA-03 (`CA-03-03`: 20 itens, cursor = id da 20ª, a página seguinte só com "Organização 20" e sem o link), CA-04 (`CA-04-02`: carla cadastrada pela API vê a mensagem). Sem sessão, `/organizations` responde 307 para `/login?next=%2Forganizations` (página fechada).
4. **Contrato**: `/organizations` lê `?cursor=` e pede `GET /api/v1/organizations?limit=20&cursor=`; link de cada item para `/organizations/<id>`; "Próxima página" só com `nextCursor`. `roleLabel` em `apps/web/src/features/organizations/organization.ts` com os três rótulos. API falsa: `FakeOrganization` no formato do contrato, Acme no começo com ana `owner`, aceite e cadastro a convite continuam pondo o convidado na Acme (`joinAcme`), `DELETE /__auth` volta ao começo, paginação em ordem de `id` com `limit` padrão 20 e `nextCursor` = id da última (igual a `toPage`/`findPageForMember` da API real), `POST /__organizations` responde 201 `{ id }` e o primeiro id criado é `0198c0de-0000-7000-8000-0000000000a1` (visto ao vivo), `joinedAt` opcional com o padrão do contrato, `GET /__auth` com `memberships` `{ organizationId, email, role }[]`.
5. **Limites**: os testes que existiam continuam, sem `skip` nem asserção a menos (a única mudança é `membersOfAcme`, que passa a filtrar pela Acme e mantém o que afirmava). ⚠️: o link no `user-menu.tsx` está previsto; `.prettierignore` está coberto por Q-01-001; nenhuma rota, schema ou resposta da API mudou (`pnpm generate` não mudou nada); nenhuma dependência nova. 🚫: a API só é chamada do servidor (`import 'server-only'` no `*.api.ts`), nenhum `detail` vai para a tela. Não toca em `/organizations/[organizationId]` nem cria o aviso de `07-sair`.
6. **Convenções**: `*.api.ts` recebe o cliente e devolve `ApiAnswer`; Server Component com `connection()`, `getCurrentUser()` e 401 para `endSessionPath()`, dentro de `<Suspense>`; view síncrona testada com Testing Library; `src/app/organizations/page.tsx` só compõe; feature com o fluxo `list/` e `organization.ts` na raiz, sem importar de outra feature; e2e em série com seletores visíveis e axe nas páginas novas (com itens, vazia e com erro).
7. **Checks**, rodados por mim na pasta da worktree, todos com saída 0: `pnpm lint` (e as tasks do turbo de novo com `--force`, 0 do cache), `pnpm build --force`, `pnpm test --force` (api 97, web 162), `pnpm test:int --force` (59), `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e --force` (api 164, web 124).

## Observações de convenção

- O fluxo importa a raiz da feature com caminho relativo (`../organization`), enquanto `docs/web/reference/arquitetura.md` fala em importar com `@/`. Os fluxos de `auth` já fazem o mesmo (`../account-fields`, `../account-schemas`), então segue a prática do repositório.
- Fora do plano, a página depois do cursor que volta vazia mostra "Não há mais organizações." com o link "Voltar à primeira página", em vez da mensagem de quem não é membro de nada. Faz sentido e tem teste unitário. Não está em cenário nem no contrato.
- Sem sessão, ou quando a sessão cai, o `next` do login é `/organizations` sem o `?cursor=`: quem volta cai na primeira página. É pouca coisa.
- `getCurrentUser()` corre em paralelo com a lista: se `/users/me` não responder, a página vai para o `error.tsx` e não para o alerta "Não foi possível carregar as organizações.", como a página `/account`.
- `docs/` e `CHANGELOG.md` não mudaram: o briefing de implementação deixa a documentação para depois dos merges. As etapas `/simplify` e `/code-review` do `AGENTS.md` não deixam rastro no diff, então não dá para conferir aqui.
