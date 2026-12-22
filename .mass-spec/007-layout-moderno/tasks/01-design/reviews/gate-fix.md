# Verificação da correção do gate (passo 12 de `plan.md`)

## Veredito

**Rejeitado.** Dois controles de quadros 390 com sessão continuam abaixo de 44px, contra o "Ao fim" do passo 12 ("nenhum controle interativo com menos de 44px num frame 390 com sessão") e contra o `spec.md`, Celular ("botões, links das listas, …"). Os campos de 44px nas páginas de conta e os quatro diálogos sobre a página estão corretos. Os ids, os nomes, o "nenhum desanexado" e o "nenhum texto fora do quadro" continuam valendo.

Conferi tudo eu mesmo, lendo o arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`) pelo MCP do Figma, só leitura, nas páginas "Telas no computador" (`22:5`) e "Telas no celular" (`22:6`). Os scripts, a saída e as capturas estão em `evidence/figma/gate-fix-review/`. Não usei os resultados do implementador (`evidence/figma/gate-fix/`).

## Achados

1. **Botão "Mostrar senha" de 32px no celular com sessão.**
   - Esperado: no quadro 390 com sessão, todo botão tem pelo menos 44px de altura (passo 12, segundo item e "Ao fim"; `spec.md`, Celular).
   - Observado: em `account-security / default / 390` (`465:2674`), quadro do contrato, os três "Mostrar senha" dos campos de senha têm 32×32: `I465:3093;446:2083;465:3099;442:1519`, `I465:3093;446:2083;465:3102;442:1519` e `I465:3093;446:2083;465:3106;442:1519`. O campo tem 44px, e o botão dentro dele tem 32px. Captura: `evidence/figma/gate-fix-review/controls44-account-security-default-390-465-2674.png`.
   - Origem: o botão vem do componente `PasswordInput` (`442:1534`). Nas variantes `size=lg`, "Mostrar senha" (`442:1519`, em `state=hidden, size=lg`, `442:1523`) e "Esconder senha" (`442:1526`, em `state=shown, size=lg`, `442:1530`) têm 32×32.
   - Como corrigir: nas duas variantes `size=lg` do `PasswordInput`, levar o botão a 44×44, preenchendo a altura do campo, sem mudar a altura do campo. A correção é no componente, e assim chega sem desanexar aos quadros com `AuthSplit` e aos do celular. Os de 1440 com sessão usam `size=default` e não mudam.
2. **Link da lista de organizações com 24px no celular.**
   - Esperado: "links das listas" com pelo menos 44px de altura no quadro 390 com sessão (`spec.md`, Celular; passo 12, segundo item e "Ao fim").
   - Observado: em `organizations-list / default / 390` (`480:70666`), cada um dos 20 itens tem o link `OrganizationLink` só na linha do nome, com 24px de altura (exemplo `480:70678`). O item `OrganizationListItem` (`480:70676`) tem 73px, mas não é o link. É frame, não instância, por isso a leitura por componente do implementador e a da rodada 02 não o pegaram. Captura: `evidence/figma/gate-fix-review/controls44-organizations-list-default-390-480-70666.png`.
   - Como corrigir: fazer do item inteiro o link no quadro 390, como o `TaskListItem` da lista de tarefas (CA-24). Por exemplo, renomear o `OrganizationListItem` para o link, ou dar a ele o papel de link e altura mínima de 44px. A outra saída é dar ao `OrganizationLink` altura mínima de 44px. Depois, reconferir os 20 itens.

## O que passou

- **Campos de 44px nas páginas de conta** (`read_frames.js`, `components_and_sweep.js`):
  - No computador, os 37 quadros com `AuthSplit` têm 53 campos, todos com 44px e texto de 16px.
  - No celular, os 32 quadros com `AuthSplit` também têm todos os campos com 44px e texto de 16px. O `Textarea` de convites tem 64px.
  - Inclui o `SelectTrigger` "Papel" dos primeiros passos (`500:30593`, `size=lg`).
  - Todas essas instâncias vêm de variantes `size=lg`, cujo componente principal já tem 44px, sem altura forçada no quadro e sem desanexar.
  - O campo de 36px continua no computador: 58 `Input` de 36px nas páginas do shell.
  - Capturas: `fields44-login-default-1440-461-20447.png` e `fields44-getting-started-invitations-1440-463-21835.png`. Nenhum texto cortado e nenhum controle sobre outro.
- **Controles de 44px no celular com sessão**, fora os dois achados:
  - Os campos de `organization-general / owner / 390` (`480:65804`), `new-organization / default / 390` (`480:70961`) e `account-profile / default / 390` (`480:65426`) têm 44px.
  - Também têm 44px os campos e botões dos quatro diálogos, os 35 `CalendarDay` e as setas do calendário (`480:71246`), os botões dos recortes (`480:62766` e `480:68190`), o `dialog-close` dos diálogos e o "Fechar primeiros passos" do cartão em `shell / menu-open / 390` (`465:3254`).
  - Capturas: `controls44-*.png`. O popover do calendário e os diálogos cobrem a página de propósito. Nenhum controle que cresceu passou a cobrir outro.
- **Diálogos sobre a página:**
  - Em `task-detail / delete-dialog / 390` (`480:71479`, camada `480:71532`), `dialog-transfer / default / 390` (`480:70992`, `480:71063`), `dialog-delete / typed / 390` (`480:71097`, `480:71168`) e `account-danger / confirm-orgs / 390` (`480:68683`, `480:68706`), a camada de fundo pinta `background` (`VariableID:24:3`) com opacidade 0,8.
  - É o mesmo valor dos recortes do celular e do `dialog-overlay` do computador.
  - Nas capturas `dialog-*.png`, a página aparece atrás do diálogo.
- **O que o passo 11 conferia** (`read_frames.js`, `ids_unchanged.js`):
  - Nenhum nome se repete, com 157 quadros no computador e 62 no celular.
  - Nenhum nó tem `detachedInfo`.
  - O único texto fora do quadro está nos dois chips de `464:2077`, escondidos pela borda esmaecida de propósito (CA-26).
  - Os 219 quadros da rodada 02 existem com o mesmo id e o mesmo nome, e não há quadro novo.
  - Os 46 node ids da tabela de frames do `report.md` batem com eles.

## Observações (não reprovam)

1. **Botões e links das páginas de conta abaixo de 44px: falha do passo, não da execução.** O `spec.md`, em "Páginas de conta em duas metades", diz "Campos e botões têm 44px de altura e texto de 16px". O passo 12 só tratou os campos, como a decisão do gate (os campos de 36px). Nos 37 quadros com `AuthSplit` do computador e nos do celular, ficam abaixo de 44px:
   - o "Mostrar senha"/"Esconder senha", de 32×32, dentro do campo de 44px, que o achado 1 já corrige;
   - o `AuthLink` do alto da coluna ("Criar conta", "Entrar"), com 32px, por exemplo `I461:20448;448:2184` em `login / default / 1440`;
   - o `ForgotPasswordLink` "Esqueci a senha", com 28px, na linha do rótulo, por exemplo `I461:20448;448:2193;461:20581`.

   Os dois últimos são links desenhados com o `Button`. Se "botões" do `spec.md` inclui esses links, a altura deles é decisão para o gate.
2. **Campos do celular com sessão esticados no quadro.** Fora dos quadros com `AuthSplit`, parte dos campos de 44px vem de variantes de 36px esticadas na instância. Não conferi o tamanho do texto delas. São `Input size=default` (`83:179`, `83:189`, `83:195`), `SelectTrigger size=default` (`85:212`), `DatePickerTrigger`, `TimeInput` e `InputGroup`. Já existem as variantes `size=lg` de `Input` e de `SelectTrigger`. O passo só pedia variante nos quadros com `AuthSplit`, mas as tasks do web vão ler a altura da instância, não a da variante.
3. **`Slider` de 16px no recorte do celular** (`480:62766` e `480:68190`). É o único controle de zoom, porque o − e o + são ícones `aria-hidden` no web. A lista do `spec.md` (Celular) não fala em slider, e o passo cita "os recortes de imagem" pelos botões, que estão com 44px.
4. **404 e erro do celular com botão de 36px** (`172:300` e `343:1520`). Ficam fora do shell pelo `spec.md` (Domínio e armadilhas), e a regra de 44px do Celular é das páginas do shell.
5. **"Zona de perigo" cortada no `TabsScroll`, sem esmaecer.** Antes era só em `465:2278` (rodada 02, Observação 7). Agora aparece nos 8 quadros 390 da organização com abas: `465:2278`, `480:65804`, `480:66252`, `480:69709`, `480:70992`, `480:71097`, `480:67736` e `480:68190`. O corte é na largura, e não vem da mudança de altura.
6. **Continuam da rodada 01:** "Nova tarefa" flutuante sobre o último item e sobre "Carregar mais" em `464:2077`, e "AL" num círculo no `OrganizationSwitcher`.
7. **Versões nomeadas.** As ferramentas do MCP que tenho não leem o histórico de versões. Não consegui conferir "layout moderno — antes da correção do gate" nem "layout moderno — correção do gate".
