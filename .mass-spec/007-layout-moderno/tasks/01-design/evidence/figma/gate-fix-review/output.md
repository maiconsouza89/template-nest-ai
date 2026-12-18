# Saída das conferências do passo 12 (verificador)

Leitura do arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`) pelo MCP do Figma, só leitura, em 2026-12-18, depois do commit `68417f8`. Os retornos do `use_figma` foram longos; abaixo está o resumo deles, com os ids que sustentam cada linha do `gate-fix.md`. Nada foi escrito no arquivo Figma.

## `read_frames.js`

Celular (`22:6`): rodado com a primeira versão do script, de saída completa (a lógica do celular é a mesma da versão salva; a versão salva só acrescentou o recorte do computador e a saída compacta). Computador (`22:5`): rodado com a versão salva.

| Conferência | Computador (`22:5`) | Celular (`22:6`) |
|---|---|---|
| Quadros nas Sections | 157 | 62 |
| Nomes repetidos | nenhum | nenhum |
| Quadros com `AuthSplit` | 37 | 32 |
| Nós desanexados (`detachedInfo`) | 0 | 0 |
| Campos nos quadros com `AuthSplit` | 53, todos com 44px e texto de 16px | todos com 44px (Textarea 64px) e texto de 16px |
| Texto fora do quadro | nenhum | 2, em `464:2077`: "Concluída" e "3" do chip escondido pela borda esmaecida (CA-26) |
| Texto cortado por ancestral que recorta | nenhum | os 2 acima, mais "Zona de perigo" no `TabsScroll` de 8 quadros: `465:2278`, `480:65804`, `480:66252`, `480:69709`, `480:70992`, `480:71097`, `480:67736`, `480:68190` |
| Controles abaixo de 44px nos quadros com `AuthSplit` | `AuthLink` 32px, `ForgotPasswordLink` 28px, "Mostrar senha"/"Esconder senha" 32×32 dentro do `PasswordInput` | os mesmos |
| Controles abaixo de 44px nos quadros 390 com sessão | não se aplica | "Mostrar senha" 32×32 ×3 em `account-security / default / 390` (`465:2674`): `I465:3093;446:2083;465:3099;442:1519`, `…465:3102;442:1519`, `…465:3106;442:1519`; `Slider` 16px em `480:62766` e `480:68190` |
| Controles abaixo de 44px nos quadros 390 sem sessão | não se aplica | `not-found / default / 390` (`172:300`) e `error / default / 390` (`343:1520`), botão de 36px |
| Fundo dos diálogos do celular | não se aplica | `480:71532` (AlertDialog em `480:71479`), `480:71063` (`480:70992`), `480:71168` (`480:71097`), `480:68706` (`480:68683`): `SOLID` com opacidade 0,8 ligado à variável `VariableID:24:3` (`background`); recortes `480:62980` e `480:68643` também a 0,8 |
| Fundo dos diálogos do computador | `dialog-overlay`/`alert-dialog-overlay` com opacidade 0,8 no nó; paleta com `overlay` a 0,5 | — |
| Sobreposição entre controles | nenhuma nos quadros com `AuthSplit` | só camadas sobre a página (diálogos, popover do calendário em `480:71246`, gaveta do menu) e "Nova tarefa" flutuante sobre o último item e "Carregar mais" em `464:2077` (já na rodada 01) |

## `ids_unchanged.js`

Os 219 quadros da rodada 02 (`round-02/desktop.tsv` e `mobile.tsv`) existem com o mesmo id e o mesmo nome: `{"22:5":{"base":157,"missing":[],"renamed":[]},"22:6":{"base":62,"missing":[],"renamed":[]}}`. Como as contagens de agora são as mesmas (157 e 62), não há quadro novo. Os 46 node ids da tabela de frames do `report.md` batem com essa base.

## `components_and_sweep.js` (celular)

Variantes dos campos:
- Quadros com `AuthSplit`: todos instanciam variantes `size=lg`, com 44px no componente principal: `Input` `500:30553`, `500:30561`, `500:30563`, `500:30571`; `PasswordInput` `442:1523`; `SelectTrigger` `500:30593`; `Textarea` `500:30801`.
- Quadros 390 com sessão: além das variantes `size=lg`, há instâncias de variantes de 36px esticadas a 44px no quadro: `Input size=default` `83:179` ×1, `83:189` ×6, `83:195` ×2; `SelectTrigger size=default` `85:212` ×6; `DatePickerTrigger` `360:1212` ×1, `360:1224` ×2; `TimeInput` `360:1239` ×2, `360:1251` ×1; `InputGroup` `327:1023` ×2.

Varredura por nome: o único controle desenhado como frame abaixo de 44px é `OrganizationLink`, com 24px, ×20 em `organizations-list / default / 390` (`480:70666`; exemplo `480:70678`, dentro do `OrganizationListItem` `480:70676`, de 73px). O resto são rótulos, ícones e camadas internas (`field-label`, `select-value`, `Icon/search`, `input-group-addon`, `calendar-weekdays`, `image-cropper-zoom` com os ícones `Icon/minus` e `Icon/plus`, que no web são `aria-hidden`).

## `small_links_sweep.js`

Confirma `OrganizationLink` (24px, ×20, `480:70666`). `nameRow` e `emailRow` são o cabeçalho da conta, sem link. O Início do celular tem um só `HealthLink`, de 78px.

## Leituras avulsas

- `PasswordInput` (`442:1534`): `size=default` com botão de 28×28 (`442:1502`, `442:1509`); `size=lg` com botão de 32×32: "Mostrar senha" `442:1519`, em `state=hidden, size=lg` (`442:1523`), e "Esconder senha" `442:1526`, em `state=shown, size=lg` (`442:1530`).
- O botão de fechar dos diálogos do celular (`dialog-close`) tem 44×44 em `480:70992`, `480:71097`, `480:68683`, `480:62766` e `480:68190`. O "Fechar primeiros passos" do cartão em `465:3254` tem 44×44.

## Capturas

As capturas desta pasta são de `get_screenshot`, uma por quadro:
- campos de 44px: `fields44-login-default-1440-461-20447.png`, `fields44-getting-started-invitations-1440-463-21835.png`;
- controles de 44px no celular: `controls44-*.png` (perfil, geral da organização, segurança, lista de organizações, calendário aberto, recorte da foto, menu aberto);
- diálogos sobre a página: `dialog-*.png` (`480:70992`, `480:71479`, `480:68683`).
