# Relatório de `10-cartao-primeiros-passos`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `914e474bdcf901e0460cc9753530657ab36b41a5`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-67 | Cartão de primeiros passos | `apps/web/test/e2e/getting-started-card.e2e-spec.ts`, "CA-67: the owner sees \"1 de 3\" and the card leads to Convites" | atendido | `evidence/CA-67.md` |
| CA-68 | Cartão some quando tudo está feito | `apps/web/test/e2e/getting-started-card.e2e-spec.ts`, "CA-68: the card leaves once every step is done" | atendido | `evidence/CA-68.md` |
| CA-69 | Fechar o cartão | `apps/web/test/e2e/getting-started-card.e2e-spec.ts`, "CA-69: closing the card hides it, also after a reload" e "CA-69: closing the card posts the form, and the page comes back without it" | atendido | `evidence/CA-69.md` |
| CA-70 | Cartão fechado vale só para a organização | `apps/web/test/e2e/getting-started-card.e2e-spec.ts`, "CA-70: the card closed in Acme shows in Pessoal" | atendido | `evidence/CA-70.md` |
| CA-71 | Cartão só para o owner | `apps/web/test/e2e/getting-started-card.e2e-spec.ts`, "CA-71: an admin does not see the card" | atendido | `evidence/CA-71.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador da raiz da worktree, no commit `914e474b`, com `apps/web/.next` apagado antes e o Turborepo forçado (`Cached: 0` em todos):

| Comando | Resultado |
|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm exec prettier --check .` (e `pnpm lint`) | saída 0 |
| `pnpm exec turbo run build --force` | saída 0 |
| `pnpm exec turbo run test --force` | saída 0: API 223 testes, web 1188 testes |
| `pnpm test:int` | saída 0: 108 testes |
| `E2E_WEB_PORT=3940 E2E_FAKE_API_PORT=4940 pnpm exec turbo run test:e2e --force` | saída 0: API 309 testes, web 551 testes |

Cada cenário foi exercitado também fora do teste, contra o build de produção e a API falsa, por `evidence/support/exercise.mjs` (execução 2 de cada `evidence/CA-NN.md`); o CA-67 tem as capturas de 1440 e 390 e o frame `463:22141` anexados.

## Desvios do contrato ou do plano

- **Sem JavaScript, o cartão não aparece.** O plano (Estados e larguras) dizia que o cartão e o link aparecem sem JavaScript e que Fechar envia o formulário. O cartão é transmitido num `<Suspense>`, como o menu da conta, e sem JavaScript o fallback (`null`) fica; o teste "the page works without the card, as without the account menu" afirma isso. O formulário de fechar vale antes da hidratação (segundo teste do CA-69). Nenhum cenário nem limite da spec pede o cartão sem JavaScript; a diferença não foi levada ao orquestrador e entra aqui para o relatório final, ao lado da decisão 2 do plano.
- `features/onboarding/actions.spec.ts`: unitário da Server Action, fora da lista de arquivos do plano, na mesma feature e no padrão dos outros `actions.spec.ts` do web.
- `command-palette.e2e-spec.ts`: o filtro `taskRequests` passou a casar só `/tasks`, sem o `/tasks/counts` que o cartão lê; a afirmação sobre a busca da paleta continua valendo (a API falsa registra o caminho sem a query).

## Observações de convenção

- `features/onboarding/actions.ts` lê o cookie sem `import 'server-only'`. A regra escrita (`docs/web/reference/arquitetura.md`, Código só de servidor) cobre `src/lib/session/`, e um módulo `'use server'` não vai ao navegador; mas é o único arquivo de `src/` que chama `cookies()` sem `server-only`.
- Uma linha longa no JSDoc de `getting-started-card-view.tsx`, fora da quebra dos outros comentários.

## Pendências

- Decidir, no relatório final da spec, se o cartão sem JavaScript fica como está (some, como o menu da conta) ou se o plano previa outra coisa que precise de mudança (ver Desvios).

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

1 rodada, sem correção: os cinco cenários atendidos e todos os checks passando na primeira verificação (`reviews/round-01.md`).
