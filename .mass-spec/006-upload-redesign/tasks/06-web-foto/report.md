# Relatório de `06-web-foto`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `32882cf21b84adc3c8c9199712d1864bc42bec09`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-30 | Enviar a foto pelo web | `apps/web/test/e2e/account-photo.e2e-spec.ts` › "CA-30: sends the photo…"; a API falsa por `curl` (contrato) | atendido | `evidence/CA-30.md` |
| CA-31 | O diálogo da foto mostra o envio em andamento | `apps/web/test/e2e/account-photo.e2e-spec.ts` › "CA-31: Salvar shows \"Salvando…\"…" | atendido | `evidence/CA-31.md` |
| CA-32 | Com foto, os botões são Trocar foto e Remover | `apps/web/test/e2e/account-photo.e2e-spec.ts` › "CA-32: with a photo…"; `image-upload-block.spec.tsx` | atendido | `evidence/CA-32.md` |
| CA-33 | Remover a foto pelo web | `apps/web/test/e2e/account-photo.e2e-spec.ts` › "CA-33: removes the photo…"; `remove-photo.api.spec.ts`, `photo-actions.spec.ts` | atendido | `evidence/CA-33.md` |
| CA-34 | Arquivo recusado no navegador | `apps/web/test/e2e/account-photo.e2e-spec.ts` › "CA-34: a GIF, or a JPEG of 11 MB…"; `image-file.spec.ts`, `image-upload-block.spec.tsx` | atendido | `evidence/CA-34.md` |
| CA-35 | Imagem recusada pela API fica no diálogo | `apps/web/test/e2e/account-photo.e2e-spec.ts` › "CA-35: the 422 of the API stays in the dialog"; `photo-actions.spec.ts`, `upload-photo.api.spec.ts` | atendido | `evidence/CA-35.md` |
| CA-36 | Bucket fora do ar fica no diálogo | `apps/web/test/e2e/account-photo.e2e-spec.ts` › "CA-36: the 503 of the API stays in the dialog"; `photo-actions.spec.ts`, `upload-photo.api.spec.ts` | atendido | `evidence/CA-36.md` |
| CA-37 | Conta sem email verificado não vê os botões da foto | `apps/web/test/e2e/account-photo.e2e-spec.ts` › "CA-37: an account without its email verified…"; `image-upload-block.spec.tsx` | atendido | `evidence/CA-37.md` |
| CA-38 | O recorte da foto cobre a moldura | `apps/web/test/e2e/account-photo.e2e-spec.ts` › "CA-38: the crop of a wide photo, at the smallest zoom, covers the round frame" | atendido | `evidence/CA-38.md` |
| CA-43 | Sem JavaScript, o bloco pede o JavaScript | `apps/web/test/e2e/account-photo.e2e-spec.ts` › "without JavaScript › CA-43: the block asks for JavaScript…" | atendido | `evidence/CA-43.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Da raiz da worktree, no commit `32882cf`, com `apps/web/.next` apagado, o build forçado e o par de portas 3961/4961, porque a worktree da `04-api-logo` ocupava 3901/4901:

| Check | Saída | Resultado |
|---|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` | 0 | |
| `pnpm exec prettier --check .` | 0 | |
| `pnpm lint` | 0 | |
| `pnpm exec turbo run build --force` | 0 | |
| `pnpm test` | 0 | API 218 e web 997 testes |
| `pnpm test:int` | 0 | API 103 testes |
| `pnpm test:e2e` | 0 | API 296 e web 437 testes |

## Desvios do contrato ou do plano

- **Nomes das props do `ImageUploadBlock`.** O contrato permite trocar os nomes, e a forma ficou: o `kind` e os rótulos por parâmetro. As trocas:
  - `hasImage` virou `imageUrl`;
  - os rótulos `saved` e `removed` saíram, porque os avisos vêm do redirecionamento da ação;
  - entraram os rótulos `cropTitle` e `saveErrorTitle`;
  - entraram `editable` e `notice`, que mostram o aviso da conta sem verificação no lugar dos botões e servem ao `member` da `07-web-logo`.
- Nenhum desvio do plano. A biblioteca `react-easy-crop` foi aprovada (Q-014), e os textos sem fonte no spec também (Q-012, Q-016).

## Observações de convenção

- **`avatar.tsx` editado à mão.** O componente do shadcn ganhou o tamanho `xl` à mão, com um comentário que explica. Um `--overwrite` do CLI apaga o `xl`. Vale registrar em `componentes.md` na `integrate`.
- **`OrganizationAvatar` com `size`.** A prop é nova e ainda não tem uso: prepara a `07-web-logo`.
- **Alerta antigo durante o reenvio.** Depois de um erro, o alerta da tentativa anterior continua visível enquanto Salvar mostra "Salvando…". Nem o spec nem os quadros tratam desse caso.
- **`title` do problema na API falsa.** A API falsa responde com o código no `title`, e a API real com o texto HTTP. É como a API falsa sempre fez, e o web só lê o `type`.
- **`<noscript>` no teste sem JavaScript.** Com o JavaScript desligado, o `getByText` do Playwright só acha o texto do `<noscript>` com `exact: true`. Vale para o teste sem JavaScript da `07-web-logo`.

## Pendências

- **Pilha real.** Os cenários não rodaram contra a API NestJS com RustFS e o web de produção, só contra a API falsa. Isso cabe à verificação da integração.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- **Rodada 01.** Os 10 cenários foram atendidos na primeira verificação, sem correção (`reviews/round-01.md`).
