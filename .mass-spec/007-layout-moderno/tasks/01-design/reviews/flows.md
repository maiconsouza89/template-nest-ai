# Verificação do passo 13 de `plan.md`: funcionalidades, fluxos e a trilha em wizard horizontal

## Veredito

**Rejeitado, por um achado pequeno, no componente da trilha.** A variante `current=task, labels=current` do `GettingStartedSteps` quebra o rótulo "Primeira tarefa" em duas linhas, e ele sai da variante. Nenhum quadro usa essa variante hoje, mas é ela que o celular usa na última etapa.

Fora isso, o passo 13 está cumprido nas duas páginas de telas:

- Toda seção de primeiro nível é uma funcionalidade da lista do contrato.
- Todo quadro está numa seção de fluxo da sua funcionalidade, no fluxo certo.
- Os 157 quadros do computador e os 62 do celular têm os mesmos ids e nomes da rodada 02.
- Nenhum quadro se sobrepõe a outro.
- Nos cinco quadros `getting-started / *`, a trilha é horizontal e fica acima do formulário.
- O que os passos 11 e 12 conferiam continua valendo.

Conferi tudo eu mesmo. Li o arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`) pelo MCP do Figma, só leitura, nas páginas "Telas no computador" (`22:5`), "Telas no celular" (`22:6`) e Componentes (`22:4`). Não mudei nada no arquivo. A base dos ids e dos nomes é `evidence/figma/round-02/desktop.tsv` e `mobile.tsv`.

Os scripts, a saída e as capturas estão em `evidence/figma/flows-review/`:

- `walk_sections.js`, `check_step13.js` e `compare.py`: os scripts;
- `output.md` e `compare.out`: a saída;
- `frames.tsv`: a tabela quadro → funcionalidade → fluxo;
- os `.png`: as capturas.

Só depois de terminar a minha tabela eu a comparei com a do implementador (`evidence/figma/flows/frames.tsv`): as 219 linhas coincidem.

## Achados

1. **O rótulo da etapa atual sai da variante `current=task, labels=current` da trilha.**
   - **Esperado:** o componente da trilha mostra cada estado sem nada cortado, sobreposto ou fora dele. O pedido da verificação diz isso. O contrato diz, em "Primeiros passos em wizard horizontal", que no celular fica "só o [nome] da etapa atual" quando os quatro não cabem. O `spec.md` diz o mesmo em Premissas, Primeiros passos.
   - **Observado:** na variante `523:2537` (conjunto `GettingStartedSteps`, `523:2577`, página Componentes), o rótulo "Primeira tarefa" tem 86px de largura com `textAutoResize = HEIGHT`. Por isso quebra em duas linhas, com 86×40 a partir de y 32. A variante tem 342×52: o texto passa 20px da borda de baixo e 1px da direita, até x 343. A variante não corta o conteúdo, e o texto aparece fora da caixa.
     - As outras duas variantes `labels=current` ficam numa linha, com 86×20: `523:2381` com "Organização" e `523:2458` com "Convites".
     - As variantes `labels=all` também ficam numa linha, com rótulos de 130×20.
     - Captura: `component-GettingStartedSteps-523-2577.png`, a última linha.
   - **Node id:** `523:2537`. O rótulo é o da etapa `state=current` do `GettingStartedStep` (`523:2324`), na 4ª posição.
   - **Por que importa:** é a variante que um quadro `getting-started / task / 390` usaria, e o web vai segui-la na última etapa no celular. Com o rótulo de duas linhas, a trilha fica 20px mais alta que nas outras etapas e encosta no título, que vem 20px abaixo.
   - **Como corrigir:** sem desanexar, deixe o rótulo da etapa atual em `labels=current` numa linha só, por exemplo com `textAutoResize = WIDTH_AND_HEIGHT` e centrado no marcador, ou com mais largura que os 86px. Ele pode passar da coluna de 130px da etapa, mas não da trilha, de 342px: na 4ª etapa, alinhe o rótulo à direita da trilha. Outra saída é a variante crescer na altura (hug). Depois, confira que todo texto das seis variantes fica dentro de 342×52 ou de 520×52.

## O que passou

- **Funcionalidades e fluxos** (`check_step13.js`, `problems: []` nas duas páginas).
  - No computador, o primeiro nível tem o "Conventions" (`154:7`) e as oito seções de funcionalidade, na ordem do contrato.
  - No celular, tem sete: não há "Paleta de comandos", porque o celular não tem quadro de paleta. O contrato não cria fluxo sem quadro.
  - Cada seção de fluxo é uma da lista daquela funcionalidade. Não há fluxo vazio nem nó solto numa seção de funcionalidade ou no topo.
  - Nenhuma seção se chama "Layout moderno" nem tem o nome de assunto de antes (`oldSections: []`).
  - Fluxos no computador: 30. No celular: 27; faltam "Seletor de organização", "Paleta" e "Atalhos", sem quadro de 390.
- **Cada quadro no fluxo dele.**
  - Montei a tabela de `frames.tsv` a partir da árvore lida. `compare.py` confere cada quadro contra a regra do contrato, escrita à parte: o nome da página dá a funcionalidade, e o estado dá o fluxo. Pela regra, diálogos e menus ficam no fluxo que os abre: `dialog-invite` e `dialog-cancel-invitation` em Convites da organização; `dialog-change-role` e `dialog-remove-member` em Membros; `dialog-leave`, `dialog-transfer` e `dialog-delete` em Zona de perigo. As edições de tarefa ficam em Editar tarefa.
  - Nenhum quadro está fora do fluxo dele.
  - Li a tabela inteira pelo nome da página e do estado e não achei quadro fora do lugar. Os casos de fronteira estão nas Observações.
- **Nomes e ids de antes.**
  - O hash FNV-1a das linhas "id\tnome" ordenadas é igual ao de round-02 nas duas páginas: `3bd88946`, com 157 quadros, e `34888b5d`, com 62.
  - A lista é a mesma, com a mesma contagem, os mesmos ids e os mesmos nomes. Nenhum nome se repete numa página (`dupNames: []`).
  - Os node ids do `report.md` continuam valendo.
- **Linhas sem sobreposição.**
  - Em todos os fluxos, os quadros têm o mesmo `y` e ficam em linha (`sameY`).
  - Cada quadro está dentro da seção do fluxo, e cada fluxo, dentro da funcionalidade.
  - Nenhum par de quadros, de fluxos ou de seções de primeiro nível se cruza (`overlaps: []`).
  - O estado padrão, ou o estado da rota (`with-data`, `owner`, `edit`), vem primeiro em todo fluxo que o tem.
  - As 15 capturas de seção (`sec-d-*.png`, `sec-m-*.png`) mostram as linhas legíveis e sem sobreposição.
- **A trilha nos quadros `getting-started / *`** (`check_step13.js`, `trails`; capturas `gs-*.png`).
  - Os quatro quadros do computador (`463:21762`, `463:21835`, `463:21938` e `463:22048`) e o do celular (`464:2891`) usam o `GettingStartedSteps` (`523:2577`), com auto layout horizontal. A trilha fica no alto do slot form do `AuthSplit brand=false`.
  - As quatro etapas têm o marcador no mesmo `y`, com `x` crescente: 513 < 643 < 773 < 903 no computador e 54,8 < 140,3 < 225,8 < 311,3 no celular.
  - A trilha termina 20px acima do title, e todo o formulário fica abaixo dela (`compare.py`).
  - No computador, a trilha tem 520px e fica centrada com a coluna de 380px: os dois centros estão em x 720. O passo 13 permite isso.
  - No celular, a trilha tem 342px, a largura da coluna, e mostra só o nome da etapa atual ("Convites").
  - A etapa feita (marcador preenchido com ✓), a atual (anel na cor primária, número e nome em destaque) e a que falta (número em cinza) se distinguem nas capturas.
  - A atual é a do quadro: Organização em `organization`, Convites em `invitations` e `invalid-email`, Primeira tarefa em `task`.
  - Nada está cortado, sobreposto ou fora do quadro.
- **Os textos dos cenários continuam nos quadros.**
  - CA-55 e CA-57: "Nome da organização" com "Minha organização" e "Continuar".
  - CA-59: "Emails" com "bruno@acme.com.br, carla@acme.com.br", "Papel" com "Membro", "Enviar convites", "Voltar" e "Pular por agora", no computador e no celular.
  - CA-60: "Confira os emails: carla@" no resumo e abaixo do campo.
  - CA-63: "Título" com "Revisar o contrato do fornecedor", "Criar tarefa" e "Pular por agora".
  - A trilha diz "Email confirmado", "Organização", "Convites" e "Primeira tarefa", na ordem do `spec.md`.
- **Componente da trilha na página Componentes.** O `GettingStartedSteps` (`523:2577`, em `523:2309` "Getting Started Steps") tem seis variantes horizontais: `current` organization, invitations ou task, cada uma com `labels` all ou current. O `GettingStartedStep` (`523:2342`) tem os três estados de etapa: `state=done` (`523:2314`), `state=current` (`523:2324`) e `state=pending` (`523:2333`).
- **O que os passos 11 e 12 conferiam.**
  - Nenhuma instância desanexada (`detached: 0`).
  - Nenhum campo abaixo de 44px num quadro com `AuthSplit`.
  - Nenhum controle abaixo de 44px num quadro 390 com sessão, pelos componentes que o script lista.
  - Nenhum texto fora do quadro, salvo os dois do chip sob a borda esmaecida de `464:2077` (CA-26), que já estavam lá na rodada 02 e no gate-fix-2.
  - Moldes, no computador: 118 quadros com `ShellFrame`, 37 com `AuthSplit`, e `not-found` e `error` fora dos dois.
  - Moldes, no celular: 32 com `AuthSplit`, 28 com o `SidebarInset` do celular, e `not-found` e `error` com `AuthLayout`. É o mesmo de antes.
- **"Conventions" (`154:7`) atualizado.** Tem as regras "Página" (uma Section por funcionalidade e uma por fluxo, com as listas do contrato), "Estados" (uma linha por fluxo, diálogos no fluxo que os abre) e "Primeiros passos" (a trilha horizontal acima do title, 520px no computador, `labels=current` no celular).

## Observações (não reprovam)

1. **Versões nomeadas não conferidas.** Não conferi se existem "layout moderno — antes do wizard e dos fluxos" e "layout moderno — wizard e fluxos": as ferramentas do MCP que usei não leem o histórico de versões do arquivo.
2. **`tasks / toast / 1440` (`454:17131`) fecha o fluxo Tarefas > Criar tarefa.** O "Conventions" diz isso. O CA-38 mostra o toast sobre a página da tarefa criada, então o lugar faz sentido. Pela regra do nome da página, ficaria em Lista.
3. **`organization / not-found / 1440` (`480:35145`) está em Organizações > Geral e logo.** A lista de fluxos não tem um "não encontrada" da área da organização, e Geral é a aba padrão. O nome da página (`organization`) é o de antes do passo 13 e não muda aqui.
4. **Fluxos sem estado padrão.** Shell > Menu lateral, Menu da conta e tema e Seletor de organização começam por `collapse-sidebar`, `account-menu` e `organization-menu`, porque não têm estado `default`.
5. **Capturas no tema escuro.** As capturas saem no tema escuro, o modo Dark escolhido na página, como manda o "Conventions". O nome das seções não aparece nelas; aparece no canvas.
6. **Correção no meu script.** Na execução registrada, `check_step13.js` incluía a própria trilha entre os irmãos do formulário, e por isso `aboveForm` deu falso. Corrigi o filtro no arquivo, e `compare.py` refaz a conta a partir dos `y` que a execução devolveu: a trilha fica acima nos cinco quadros.
