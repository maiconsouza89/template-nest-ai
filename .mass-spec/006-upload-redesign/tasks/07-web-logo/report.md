# Relatório de `07-web-logo`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `393f5aff3ead7e3d385af8401b6711db64659dc5`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-39 | O recorte do logo mostra o logo largo inteiro | `apps/web/test/e2e/organization-logo.e2e-spec.ts`, "CA-39: the crop of a wide logo shows it whole in the square frame, and sends it with transparent bands" | atendido | `evidence/CA-39.md` |
| CA-40 | Enviar o logo pelo web | `apps/web/test/e2e/organization-logo.e2e-spec.ts`, "CA-40: sends the logo, and the avatars of the header of the area and of the switcher show it" | atendido | `evidence/CA-40.md` |
| CA-41 | Remover o logo pelo web | `apps/web/test/e2e/organization-logo.e2e-spec.ts`, "CA-41: removes the logo, and the header of the area shows the initials of Acme" | atendido | `evidence/CA-41.md` |
| CA-42 | Member vê o logo sem os botões | `apps/web/test/e2e/organization-logo.e2e-spec.ts`, "CA-42: a member sees the logo, …"; `apps/web/src/features/organizations/logo/organization-logo.spec.tsx`, "CA-42: shows a member the logo, without a button nor the note" | atendido | `evidence/CA-42.md` |
| CA-47 | Acessibilidade das abas e do recorte | `apps/web/test/e2e/upload-a11y.e2e-spec.ts`, "CA-47: the tabs Profile and General, and the two dialogs of the crop, have no violation" (16 execuções do axe) | atendido | `evidence/CA-47.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados da raiz pelo verificador, no commit `393f5af`:

- `pnpm lint`: passou (também sem cache: `turbo run lint check-types lint:arch --force` e `prettier --check .`).
- `pnpm build`: passou (também com `--force`).
- `pnpm test`: passou, com `--force` (API 223, web 1029).
- `pnpm test:int`: passou (107).
- `pnpm test:e2e`: passou (API 309 em 12 arquivos, web 442). Uma execução anterior caiu antes dos testes, no global setup do e2e da API, com o container do RustFS sem responder `/health/ready` em 60 s; a execução isolada da API e a completa seguinte passaram.

## Desvios do contrato ou do plano

Nenhum. As rotas do logo seguem o contrato da `04-api-logo`, nos arquivos de dados e na API falsa. A mensagem do diálogo (`IMAGE_PROBLEMS`) passou de `features/account/profile/actions.ts` para `components/image-upload/image-kind.ts`, compartilhada pela foto e pelo logo, sem mudar texto.

## Observações de convenção

- `logo-actions.spec.ts` testa as Server Actions no Vitest (com `next/navigation`, `next/cache` e a sessão simulados), enquanto `docs/web/reference/testes.md` põe a Server Action só no e2e; segue o molde que o plano pediu (`photo-actions.spec.ts`) e não substitui o e2e.
- No CA-39, a checagem `borderRadius !== '50%'` é fraca sozinha; a forma quadrada fica garantida pela caixa (largura = altura) e pela captura.
- O e2e usa Bia no papel de Duda, comentado no teste.

## Pendências

- Observar na integração a queda intermitente do container do RustFS no global setup do e2e da API (timeout de 60 s), sem relação com esta task.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada (`reviews/round-01.md`), aceita sem correção.
