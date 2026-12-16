# Relatório de `04-web-convite-indisponivel`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `152c070bd4ddbe13b702bfbce4ee495d1eb5dff1`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-33 | O convite com a API fora do ar | `apps/web/test/e2e/invitations.e2e-spec.ts` ("CA-33: with the API down, shows the invitation unavailable and retries", "CA-33: with the API down and a session, …"), `apps/web/test/e2e/sign-up-from-invitation.e2e-spec.ts` ("CA-33: with the API down, …"), `apps/web/src/features/invitations/invitation-unavailable.spec.tsx` ("CA-33: …"), `apps/web/src/features/invitations/preview-invitation.api.spec.ts` (503 e sem resposta) | atendido | `evidence/CA-33.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador no commit `152c070`, sem cache, com o `apps/web/.next` apagado antes do build:

| Check | Resultado |
|---|---|
| `pnpm lint` (`turbo run lint check-types lint:arch --force` e `prettier --check .`) | passou |
| `pnpm build` (`turbo run build --force`) | passou |
| `pnpm test` | passou: api 121 testes, web 648 |
| `pnpm test:int` | passou: 77 testes |
| `pnpm test:e2e` (portas 3914/4914) | passou: api 193 testes, web 298. A primeira tentativa falhou no e2e da API antes de qualquer teste, num timeout de porta do testcontainers; a segunda passou inteira. |

## Desvios do contrato ou do plano

- Sem contrato. O plano foi seguido, com uma diferença: os ramos `POST`/`DELETE /__invitations/unavailable` da API falsa ficaram ao lado de `/__invitations/limit`, e não "no fim do arquivo", como dizem os Limites de `task.md`. Pelo mesmo motivo, o helper `makeInvitationPreviewsUnavailable` de `support.ts` não ficou no fim do arquivo, como pede a `breakdown.md`. O merge com a `02-api-listas` e com a `03-api-propriedade` não dá conflito (`git merge-tree`).

## Observações de convenção

- **Tentar de novo** é um `<a>` com o estilo de botão, escolha do plano para recarregar sem JavaScript. Para leitores de tela, é um link, e não o "botão" do texto do cenário.
- O CA-33 com sessão não roda o axe. A mesma tela já passa pelo axe no teste sem sessão.
- Em `accept-invitation.tsx`, há dois `if` seguidos que devolvem `InvitationUnavailable`. Estão corretos: o segundo espera a conta, para preservar a ida ao login com a sessão recusada. Mas vale um comentário.

Detalhes em `reviews/round-01.md`.

## Pendências

- A correção de `docs/web/reference/paginas-de-conta.md`, seção Aceitar convite, cai na fase `integrate` (`task.md`). Hoje o documento diz que a API fora do ar mostra a página de erro genérica.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 01: aceita, sem correções.
