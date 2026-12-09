# Rodada 01 de 09-acoes-por-papel

## Veredito

- CA-11: atendido
- CA-12: atendido
- CA-28: atendido
- CA-29: atendido
- CA-30: atendido

## Achados

Nenhum. Commit avaliado: `2873005e54614693d7279303e8ef68da587aa93f` (HEAD).

Por cenário:

- **CA-11**: `organization-roles.e2e-spec.ts` › "CA-11: a member only sees and leaves". bia entra como membro, com um convite pendente na Acme (a seção de convites existiria para quem pode), e o teste confere o nome, as linhas de ana e bia e "Sair da organização". Também confere que não aparecem o campo "Nome", o "Convidar", a região "Convites pendentes", nenhum `select` "Papel de …" e nenhum link "Remover", e roda o axe. Cada seletor negativo é usado em sentido positivo noutro teste do mesmo arquivo (CA-12, CA-28 e o da confirmação), então nenhum passa por estar errado. Evidência: `evidence/CA-11-01.md` (e2e) e `evidence/CA-11-02.md` (fora do teste: build standalone contra a API falsa, num Chromium, com o script `evidence/out-of-test-check.mjs`).
- **CA-12**: o teste confere exatamente um link "Remover", e ele fica na linha de caio. Também confere que nenhum `select` de papel aparece, que as opções do papel do convite são exatamente `['membro']` e que o axe não acusa violação. Evidência: `CA-12-01.md` e `CA-12-02.md`.
- **CA-28**: três e2e (remover, renomear, convidar). O de remover abre a confirmação como administradora, rebaixa bia por fora (`PATCH /__organizations/:id/members`) e confirma. Depois confere o alerta "Você não tem mais permissão para isso.", "Seu papel: membro", que não sobrou nenhum "Remover", que caio continua na API e que o axe não acusa violação. Rebaixar depois de abrir a confirmação é a única ordem possível, porque o clique em "Remover" renderiza a página de novo (está no plano). Os unitários novos de `rename/actions.spec.ts` e `invite/actions.spec.ts` cobrem o redirecionamento do 403. Evidência: `CA-28-01.md` (e2e, 3 testes), `CA-28-02.md` (fora do teste; URL final `?notice=action-refused&problem=forbidden&email=caio%40example.com`) e `CA-28-03.md` (unitários).
- **CA-29**: ana abre "Remover bia@example.com da Acme?", bia é tirada por fora (`DELETE /__organizations/:id/members`) e ana confirma. O teste confere o alerta "bia@example.com não está mais na organização.", que a linha de bia sumiu e que o axe não acusa violação. Evidência: `CA-29-01.md` e `CA-29-02.md`.
- **CA-30**: com `javaScriptEnabled: false`, o teste entra por `/login` e abre `/organizations` e `/organizations/<id da Acme>`. As duas páginas mostram o texto pedido, num `<noscript>` fora do `<Suspense>`. Fora do teste, também confirmei que, com JavaScript ligado, o aviso não aparece. Evidência: `CA-30-01.md` e `CA-30-02.md`.

Itens da unidade:

4. **Contrato**: sem contrato de rotas. A API falsa ganhou só os dois controles previstos, `PATCH` e `DELETE /__organizations/:id/members`, no cabeçalho de comentários e num bloco `// 09-acoes-por-papel`, com 400 para corpo inválido. `pnpm generate` não mudou nada.
5. **Limites**: nenhum teste existente foi tirado, pulado ou mudado. Todos os arquivos de teste do diff são novos, e os existentes só foram modificados em `support.ts` e `fake-api.ts`, onde houve só acréscimos e a troca do teste de papel por `isRole`, com o mesmo comportamento. Não há ação ⚠️, rota, schema ou dependência nova. As páginas mudadas são as da própria spec. Nenhuma ação é nova: o diff só corrige o que Q-019 e Q-021 apontaram.
6. **Convenções**: os fluxos só importam da raiz da feature (`organization-cursors.ts`, `organization-viewer.ts`, `organization-problems.ts`), e o depcruise passa. `viewerIdOf()` chama `await connection()`, o que resolve Q-021 (1). A visibilidade por papel continua só em `organization-abilities.ts`. Depois de `forbidden` em renomear e convidar, a ação redireciona para `actionRefusedPath`, que já fica em `src/lib/navigation.ts`, e a página recarrega com o papel de agora. Os cursores agora são mantidos nos links de remover, mudar papel, cancelar convite e sair, o que resolve Q-019 (1) e (3), conferido no e2e "the removal keeps the cursors of the page". A interface está em pt-BR e o código em inglês.
7. **Checks** (rodados por mim na worktree, no commit avaliado): `pnpm lint` ok; `pnpm build` ok; `pnpm test` ok (API 97, web 312); `pnpm test:int` ok (59); `pnpm turbo run build --filter web --force` seguido de `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` ok (API 164, web 166, saída 0).

## Observações de convenção

- CA-30 roda sem axe, porque o axe é injetado como script e a página está sem JavaScript. O Limite pede axe em cada página *nova*, e esta task não cria página. Não reprova.
- Q-021 (5), o e2e de cancelar convite como administradora, não entrou no plano nem no diff. Fica como pendência para o relatório final, junto com a revogação de convites que a API falsa não faz, já registrada no plano.
- `invite-answer.ts` ainda traduz `forbidden` para o formulário, mas o caminho ficou inalcançável a partir de `inviteAction`, que agora redireciona antes. É inofensivo.
- `organizationPath(id, {})` deixou de gerar um `?` no fim. É uma mudança de comportamento pequena e coberta, que o implementador declarou como desvio.
- Fora dos testes, o `getByText` não exato do Playwright não acha o texto dentro de `<noscript>`, e o exato acha (o e2e usa o exato). Isso é da ferramenta, não do código.
