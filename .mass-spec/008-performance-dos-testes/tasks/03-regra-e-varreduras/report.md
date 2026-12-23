# Relatório de `03-regra-e-varreduras`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `372051eb072f8e1b63dbdc711659dd3aa3c8fc87`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-11 | Documentar a regra das camadas do web | Nenhum: é documentação, conferida por busca do texto e por `pnpm lint:docs` | atendido | `evidence/CA-11.md` |
| CA-12 | Conferir cada combinação de acessibilidade uma vez | A suíte inteira, com o inventário de `evidence/support/axe_inventory.py compare` | atendido | `evidence/CA-12.md` |
| CA-13 | Estabilizar a acessibilidade do menu no tema Escuro | `shell-a11y.e2e-spec.ts`: "CA-21 the shell has no violations in both themes: Escuro", 30 vezes, e "CA-13 (008-performance-dos-testes): waits for a panel that has not begun to fade in" | atendido | `evidence/CA-13.md` |
| CA-14 | Continuar reprovando um contraste ruim de verdade | `shell-a11y.e2e-spec.ts`: "CA-14 (008-performance-dos-testes): a contrast that is low once the panel is still fails" | atendido | `evidence/CA-14.md` |

## Checks

| Check | Resultado |
|---|---|
| `pnpm lint` | passou, também sem cache |
| `pnpm build` | passou, sem cache |
| `pnpm test` | passou, sem cache: 223 na API e 1211 no web |
| `pnpm test:int` | passou: 108 |
| `pnpm test:e2e` | passou: 309 na API e 608 no web, em 5,3 min com 3 workers |

| Medida | Antes | Depois |
|---|---|---|
| Testes de e2e do web | 606 | 608 |
| Leituras do axe | 375 | 332, mais a do CA-14 |
| Combinações lidas | 332 | 332 |
| CA-21 no Escuro, 30 vezes | 0 falha em 300 (`evidence/flaky-menu.md`, do implementador) | 0 falha em 60 |
| Sonda do quadro atrasado | 8 falhas em 26 | 0 em 26 |
| CI, mediana de 3 execuções (Q-03-001, do orquestrador) | 5 min 14 s | 5 min 23 s (5 min 23 s, 5 min 17 s e 5 min 24 s) |

A causa da falha instável: o painel do menu aparece com opacidade 0, e a transição só começa no quadro seguinte. Nesse intervalo, a espera antiga não a via.

## Desvios do contrato ou do plano

- O pull request #110 foi empilhado sobre a branch da `02-login-e-workers`, e não sobre a `main` (Q-03-001); o passo 9 do plano prevê essa base enquanto o anterior não for mesclado.

## Observações de convenção

Em `reviews/round-01.md`: a conta do menu lateral não entra na combinação; 13 grupos de leituras parecidas ficaram, com conteúdo diferente; o "arquivo só" do contrato vale por combinação, e não por página.

## Pendências

- O tempo da suíte do web com 3 workers antes da mudança, que o passo 8 do plano pede, não foi medido nesta verificação.
- O CI não ficou mais rápido com esta entrega. A meta de 5 min (CA-22) depende das limpezas.

## Rodadas

Uma, sem correções.
