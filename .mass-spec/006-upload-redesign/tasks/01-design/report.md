# Relatório de `01-design`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `2d2bdfb2e596ffdbad757fc7c8cf573b3685b516`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-48 | O design cobre os cenários e os estados | `evidence/figma/check_ca48.py` sobre `evidence/figma/inventory.json` (a leitura do arquivo Figma pelo MCP, em 2026-12-17), e as capturas dos 23 quadros | atendido | `evidence/CA-48.md` |

### Quadros e node ids

Arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`). Sections "Upload · foto da conta e logo da organização": `426:14566` (Telas no computador) e `426:19922` (Telas no celular).

| Quadro | Node id | Cenários |
|---|---|---|
| `account-profile / no-photo / 1440` | `426:14567` | CA-30 |
| `account-profile / with-photo / 1440` | `426:14659` | CA-30, CA-32 |
| `account-profile / crop-photo / 1440` | `426:14783` | CA-30, CA-38 |
| `account-profile / saving / 1440` | `426:14964` | CA-31 |
| `account-profile / dialog-error / 1440` | `426:15147` | CA-35 |
| `account-profile / file-refused / 1440` | `426:15332` | CA-34 |
| `account-profile / removed / 1440` | `426:15425` | CA-33 |
| `account-profile / unverified / 1440` | `426:15524` | CA-37 |
| `account-profile / no-javascript / 1440` | `426:15613` | CA-43 |
| `organization-general / no-logo / 1440` | `426:15818` | CA-40 |
| `organization-general / with-logo / 1440` | `426:15922` | CA-40 |
| `organization-general / crop-logo / 1440` | `426:16043` | CA-39 |
| `organization-general / saving / 1440` | `426:16231` | Q19 da 002 (salvando) |
| `organization-general / dialog-error / 1440` | `426:16421` | CA-36 |
| `organization-general / removed / 1440` | `426:16617` | CA-41 |
| `organization-general / member / 1440` | `426:16727` | CA-42 |
| `organization-members / with-photos / 1440` | `426:16813` | CA-44, CA-45 |
| `home / with-images / 1440` (no contrato, `shell / with-images / 1440`) | `426:17624` | CA-30, CA-40 |
| `organizations / with-logo / 1440` (no contrato, `organizations-list / with-logo / 1440`) | `426:17687` | CA-45 |
| `account-profile / with-photo / 390` | `426:19923` | padrão do celular |
| `account-profile / crop-photo / 390` | `426:20000` | diálogo de recorte no celular |
| `organization-general / with-logo / 390` | `426:20131` | padrão do celular |
| `organization-general / crop-logo / 390` | `426:20203` | diálogo de recorte do logo no celular |

Tema escuro: o modo Dark da coleção Semantic nas duas páginas, sem quadro `/ dark`. Os três quadros Dark do contrato são os quadros `account-profile / with-photo / 1440`, `organization-general / with-logo / 1440` e `organization-general / crop-logo / 1440` com a página no Dark.

Componentes, na página Componentes (`22:4`):

| Componente | Node id | O que tem |
|---|---|---|
| Avatar (ajustado) | `104:266` | `size` (default, sm, lg) × `image` (false, true) × `shape` (circle, square) |
| ImageCropper (novo, "Recorte de imagem") | `426:1472`, no quadro `426:1467` | `shape` circle e square; quadriculado, imagem, véu, moldura e zoom |
| Slider (novo) | `426:1427`, no quadro `426:1422` | track, range e thumb |
| ImageUpload (ajustado) | `328:1224` | `shape` × `image` × `state` (default, loading, invalid, unverified, no-javascript, read-only) |

### Textos sem fonte no `spec.md`

| Texto | Onde | Decisão |
|---|---|---|
| "Recortar a foto" | o título do diálogo de recorte da foto | para o gate |
| "Recortar o logo" | o título do diálogo de recorte do logo | para o gate |

## Checks

Rodados pelo verificador na worktree, no commit `2d2bdfb`:

| Check | Resultado |
|---|---|
| `pnpm lint` | 0 (6 tasks, 0 em cache) |
| `pnpm build` | 0 (2 tasks, 0 em cache) |
| `pnpm test` | 0. Na web, 132 arquivos e 950 testes |
| `pnpm test:int` | 0 (9 arquivos, 101 testes) |
| `pnpm test:e2e` | 0, com `E2E_WEB_PORT=3961 E2E_FAKE_API_PORT=4961`. API: 272 testes; web: 421 testes do Playwright |

Na primeira vez, o e2e da web falhou sem rodar nenhum teste, porque faltava o navegador do Playwright da versão instalada. O verificador o instalou, como manda `docs/web/reference/testes.md`, e rodou o e2e de novo.

## Desvios do contrato ou do plano

- **Nomes de dois quadros**, pela grafia do "Conventions": `home / with-images / 1440` e `organizations / with-logo / 1440`. O contrato manda seguir o Conventions nesse caso.
- **Quadros Dark:** são o modo Dark da página, sem quadro duplicado, como manda o "Conventions".
- **No celular, o bloco fica lado a lado.** O plano pedia o bloco empilhado; lado a lado, ele cabe na coluna (315 de 342px).
- **Cancelar e Salvar** ficam no `dialog-footer` do Dialog, e não dentro do ImageCropper.
- **O bloco é o `ImageUpload` (`328:1224`)**, que já existia e foi ajustado com os estados novos. O contrato não lista esse componente.
- **O caso mais largo do plano não foi desenhado:** o nome de 100 caracteres no cabeçalho e as mensagens de erro no diálogo a 390.

## Observações de convenção

1. Nos dois quadros `dialog-error` (`426:15147`, `426:16421`), o `FormAlert` destructive mostra o `Icon/circle-check`, o ícone de sucesso. Os `FormAlert` aprovados e o `form-alert.tsx` não têm ícone. Vale esconder o `icon-wrap` antes de o web seguir os quadros.
2. Nos quadros `saving`, o **Cancelar** também fica desabilitado, o que o `spec.md` não diz.
3. Herdado dos quadros de origem:
   - nas abas da organização e na lista, o menu da conta mostra "A" e o email, sem o nome;
   - o `unverified` usa Ana, e não Bia, e o email do cabeçalho quebra em duas linhas, como no quadro aprovado `404:11375`.
4. Em `account-profile / with-photo / 390`, o aviso "Foto salva" fica mais alto que o texto.

O detalhe de cada observação está em `reviews/round-01.md`.

## Pendências

- Para o gate da onda 2:
  - aprovar o design;
  - decidir os dois títulos de diálogo;
  - decidir o Cancelar desabilitado ao salvar;
  - decidir o ícone dos alertas de erro dos diálogos.
- O MCP do Figma não lê o histórico de versões. A versão nomeada "antes da fatia de upload", que o implementador diz ter salvado, não foi confirmada pelo verificador.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, sem correção: a rodada 01 foi aceita com o commit `2d2bdfb`, que é vazio, porque a entrega está toda no arquivo Figma.
