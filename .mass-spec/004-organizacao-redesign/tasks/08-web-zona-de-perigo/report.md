# Relatório de `08-web-zona-de-perigo`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `58c347ba9ed762789db4efc025e33a97bf5cc45d`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-25 | Sair da organização | `apps/web/test/e2e/organization-leave.e2e-spec.ts`, "CA-25: leaves the organization, from the dialog"; unitários em `src/features/organizations/leave/` (`actions.spec.ts`, `leave-organization.spec.tsx`) | atendido | `evidence/CA-25.md` |
| CA-26 | O único owner não sai | `apps/web/test/e2e/organization-leave.e2e-spec.ts`, "CA-26: the only owner is told to transfer first, with no \"Sair\""; `leave/only-owner.spec.ts`, `leave/leave-organization.spec.tsx` | atendido | `evidence/CA-26.md` |
| CA-27 | Transferir pelo web | `apps/web/test/e2e/organization-transfer.e2e-spec.ts`, "CA-27: transfers the ownership to the member chosen", com `expectListByField` (a lista do Select junto do campo, a 390px e a 1440px); unitários em `src/features/organizations/transfer/` | atendido | `evidence/CA-27.md` |
| CA-28 | Ninguém para receber a propriedade | `apps/web/test/e2e/organization-transfer.e2e-spec.ts`, "CA-28: with every member an owner, the card has no button"; `transfer/transfer-ownership-card.spec.tsx` | atendido | `evidence/CA-28.md` |
| CA-29 | Excluir digitando o nome | `apps/web/test/e2e/organization-delete.e2e-spec.ts`, "CA-29: deletes the organization once its name is typed"; `delete/delete-organization.spec.tsx`, `delete/actions.spec.ts` | atendido | `evidence/CA-29.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador no `HEAD` `58c347b`, da raiz da worktree, com `E2E_WEB_PORT=3918 E2E_FAKE_API_PORT=4918`, todos com saída 0:

- `pnpm lint`;
- `pnpm build`;
- `pnpm test`: web 793 testes (112 arquivos), API 135;
- `pnpm test:int`: 88;
- `pnpm test:e2e`: API 222, web 341, nenhum pulado nem instável.

## Desvios do contrato ou do plano

- Contrato respeitado: o aviso `ownership-transferred` e os nomes dos botões que abrem os diálogos, conferidos por fora do teste (`evidence/CA-27.md`, execuções 10 e 14).
- `apps/web/test/e2e/organization-roles.e2e-spec.ts` (arquivo da `07`): o "Sair da organização" do teste "a member only sees and leaves" passa de link a botão. Ação ⚠️ fora do plano, aprovada na Q-08-001.
- `apps/web/src/components/ui/dialog.tsx`: o `DialogContent` centraliza por `inset-0 m-auto h-fit`, sem `translate`, para a lista do Select abrir junto do campo dentro do diálogo. Ação ⚠️ fora do plano, aprovada na Q-08-004; a mesma correção resolve o diálogo **Mudar papel** da `07` (CA-16), cujo e2e ganhou a afirmação da posição da lista, como a Q-08-004 aprova.
- O email do aviso da transferência vem de um campo escondido por candidato (`email:<userId>`, `transfer/transfer-form.ts`), e não de um campo que acompanha a escolha, como o plano previa. O resultado é o mesmo; declarado pelo implementador na rodada 01.

## Observações de convenção

- O helper `expectListByField` entrou no meio de `apps/web/test/e2e/support.ts`, e não no fim, como pede o `breakdown.md`, Pontos de conflito. Sem conflito à vista, porque a `07` já está integrada.
- A mudança à mão em `dialog.tsx` deve entrar em `docs/web/reference/componentes.md` na fase `integrate`, como as outras de `src/components/ui/`, para não se perder num `--overwrite` do CLI. Com ela, um `Dialog` mais alto que a janela transborda só para baixo; nenhum diálogo de hoje chega perto disso.
- O e2e do CA-27 confere "Administrador" na página inteira, e não só no cabeçalho; basta hoje, e a captura `CA-27-18-CA-27-after.png` mostra o badge no cabeçalho.
- O axe com a lista do Select aberta roda num tamanho só, o padrão do teste do CA-27.

## Pendências

- Na fase `integrate`: documentar em `docs/web/reference/componentes.md` a centralização do `Dialog` sem `translate`, feita à mão, e o motivo dela.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- **Rodada 01** (commit `876c3e5`): CA-25 não atendido, por uma linha de `organization-roles.e2e-spec.ts`, da `07`, mudada fora das Ações ⚠️ previstas; CA-27 parcial, porque a lista do campo **Novo proprietário** abria longe do campo, fora do diálogo, por causa do `translate` do `DialogContent`. Os outros cenários foram atendidos.
- **Rodada 02** (commit `58c347b`): a linha foi aprovada na Q-08-001 e se manteve depois do merge da `07` (Q-08-003); o `DialogContent` passou a centralizar sem `transform` (`16af8e0`), e o e2e do CA-27 e o do CA-16 passaram a afirmar a lista junto do campo, a 390px e a 1440px (`58c347b`). Todos os cenários atendidos.
