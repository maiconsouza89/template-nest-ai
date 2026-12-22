# Rodada 08 — verificação do Figma (zoom do recorte com 44px no celular)

Verificação independente, só leitura, do arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`), feita com `get_metadata` e `get_screenshot`. O que se confere é a decisão do gate final: o web passou a dar 44px de toque à linha do zoom do recorte no celular, e o Figma precisava acompanhar.

## Veredito

**Aceito.** Pontos 1 a 4 atendidos.

### 1. Componentes (`22:4`): atendido

- Conjunto `Slider` `598:2584` (530×78) com duas variantes:
  - `size=default` `426:1427`: 240×16. `thumb` `426:1429` 16×16 em y=0. `range` `426:1428` e `track` `426:1430` com 4px de altura em y=6.
  - `size=touch` `598:2580`: 240×44. `thumb` `598:2582` 16×16 em y=14, centrado: (44−16)/2 = 14. `range` `598:2581` e `track` `598:2583` com 4px em y=20, também centrados: (44−4)/2 = 20. Traço e polegar têm as mesmas medidas da variante `default`; só muda a altura.
- Conjunto `ImageCropper` `426:1472` com quatro variantes:
  - `shape=circle, touch=false` `426:1431` e `shape=square, touch=false` `426:1449`: 300×332. A área tem 300×300, e `image-cropper-zoom` tem 300×16 em y=316, com `Slider` de 244×16.
  - `shape=circle, touch=true` `598:5429` e `shape=square, touch=true` `598:5448`: 300×360. A área de 300×300 é igual. `image-cropper-zoom` (`598:5437`, `598:5456`) tem 300×44 em y=316, com `Slider` de 244×44 (`598:5439`, `598:5458`; os filhos são os de `598:2580`, então é a variante `touch`). `zoom-out` e `zoom-in` têm 16×16 em y=14, centrados na linha.
  - 360 − 332 = 28px, a mesma diferença de altura do web.

### 2. Celular (`22:6`): atendido

- `organization-general / crop-logo / 390` `480:68190` (390×844):
  - `DialogContent` `480:68644`: 358×507 em y=168,5, de modo que vai até y=675,5, dentro dos 844px.
  - O `ImageCropper` da instância tem 324×360, a área é quadrada e `image-cropper-zoom` tem 324×44 (vem de `598:5448`, `square, touch=true`). O `Slider` tem 268×44.
  - O rodapé (`dialog-footer`) tem 356×77; `DialogClose` 93×44 e `ImageCropSubmit` 74×44. `dialog-close` tem 44×44.
- `account-profile / crop-photo / 390` `480:62766` (390×844):
  - `DialogContent` `480:62981`: 358×507 em y=262,5, de modo que vai até y=769,5, dentro dos 844px.
  - O `ImageCropper` tem 324×360, a área é circular e o zoom tem 324×44 (vem de `598:5429`, `circle, touch=true`). O `Slider` tem 268×44.
  - O rodapé e os botões têm as mesmas medidas do frame anterior.
- Olhei as capturas dos dois frames. Nada aparece cortado ou sobreposto, e o diálogo cabe no frame. O traço do zoom fica alinhado com `−` e `+`, e "Cancelar" e "Salvar" estão visíveis abaixo dele.

### 3. Computador (`22:5`): atendido

- `organization-general / crop-logo / 1440` `480:47241` (1440×900):
  - O `dialog-content` tem 384×471 em y=214,5.
  - O `ImageCropper` tem 350×332, a área é quadrada (vem de `426:1449`, `touch=false`) e `image-cropper-zoom` tem 350×16. O `Slider` tem 294×16, e os botões, 36px.
- `account-profile / crop-photo / 1440` `480:33816` (1440×900):
  - O `dialog-content` tem 384×471 em y=262.
  - O `ImageCropper` tem 350×332, a área é circular (vem de `426:1431`, `touch=false`) e o zoom tem 350×16. O `Slider` tem 294×16.
- A captura de `480:47241` mostra o diálogo como antes, com a linha do zoom fina. Nenhum tamanho mudou.

### 4. Contagem: atendido

- `22:5` (Telas no computador):
  - No topo da página há 8 seções e o frame `Conventions` `154:7`.
  - Dentro das seções há **159** frames de tela, sem nome repetido e sem nenhum filho que não seja frame de tela.
- `22:6` (Telas no celular):
  - No topo da página há 7 seções.
  - Dentro das seções há **63** frames de tela, sem nome repetido e sem nenhum filho que não seja frame de tela.
- Não há frame solto novo em nenhuma das duas páginas.

## Polegar do `Slider` (informação)

- O `thumb` tem **16×16** nas duas variantes (`426:1429`, `598:2582`) e em todas as instâncias medidas, no celular e no computador. O web usa 12px.
- Isso bate com o que o agente disse: a variante `default`, anterior a esta rodada, já tinha 16px. Por isso não reprova.

## Observações (não reprovam)

O overlay do recorte tem altura diferente da altura do frame em dois casos:

- `account-profile / crop-photo / 390`: o `ImageCropDialog` `480:62980` tem 390×**1032**, num frame de 844px. Por isso o diálogo fica centrado em 1032px (y=262,5) e não em 844px; no `crop-logo / 390`, ele fica em y=168,5.
- `account-profile / crop-photo / 1440`: o mesmo acontece, com o `ImageCropDialog` `480:33984` de 1440×**995** num frame de 900px.

Como o padrão aparece também no computador, que esta rodada não mexeu, a diferença não vem desta mudança. Ela não corta nada: o diálogo cabe no frame, e o excesso do overlay fica fora da área visível do frame.
