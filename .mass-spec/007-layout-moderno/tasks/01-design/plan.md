# Plano de 01-design

## Desenho

Tudo acontece no arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), pelo MCP do Figma; nenhum arquivo do repositório muda fora da pasta da spec.

| Página | O que muda |
|---|---|
| Fundamentos | Duas variáveis semânticas novas, que só apontam para as que existem: `shell/frame` (claro: `sidebar`; escuro: `background`) e `shell/panel` (claro: `background`; escuro: `card`). É o uso no escuro que a Q-005 decidiu; nenhum valor de cor muda. |
| Componentes (`22:4`) | Os componentes do contrato, seção Componentes: os novos e os ajustados (Tabs com a variante sublinhada, Danger Zone em caixa única). Os que existem ganham variante; nenhum é desanexado nas telas que já os usam. |
| Telas no computador (`22:5`) | Os frames 1440 (e os de 1280 e 800 do contrato) nas seções de assunto, no lugar dos antigos; os frames de estado redesenhados no lugar; duas seções novas, da paleta e dos primeiros passos (`contract.md`, Onde ficam os frames). |
| Telas no celular (`22:6`) | O mesmo, com os frames 390. |

**Fontes da direção:**
- O protótipo do canvas `https://claude.ai/artifact/LrQskh8q8JCSzHqG9WTSq8` (brief), lido pela ferramenta de artifacts, se ela estiver disponível. É direção, e não design: medidas, cores e tokens vêm dos Fundamentos do arquivo.
- Os frames aprovados das specs 003 a 006, que são o ponto de partida de cada tela: lista, detalhe e formulário de tarefas; organização; conta; páginas de conta; shell.

**Dados de exemplo**, os dos cenários do `spec.md`:
- Pessoas: "Ana Souza" (`ana@acme.com.br`, avatar "AS"), "Bruno Lima", "Carla Mendes" e "Diego Rocha".
- Organizações: "Acme Ltda" e "Cliente Beta".
- Tarefas:
  - "Revisar contrato do fornecedor de logística", Em andamento, vencida em 12/12;
  - "Preparar relatório mensal de vendas com gráficos";
  - "Agendar reunião";
  - a de 200 caracteres do CA-06.
- Contagens: 5 "A fazer", 4 "Em andamento" e 3 "Concluída".

## Passos

1. **Preparar.**
   - Carregar as skills `figma:figma-use`, obrigatória antes de todo `use_figma`, `figma:figma-generate-design` e `figma:figma-generate-library`; `create_session` com o fileKey.
   - Ler o frame "Conventions" (`154:7`), os Fundamentos, os componentes que mudam e os frames de origem, com `get_metadata` e `get_screenshot`.

   Ao fim: a grafia dos nomes dos frames está confirmada contra o contrato, inclusive a dos frames Dark. Nas specs 004 a 006, o "Conventions" pedia o modo Dark da coleção Semantic na página, sem frame duplicado: vale o dele, e a diferença vai para o retorno.
2. **Versão nomeada.** Salvar no histórico do arquivo a versão "antes do layout moderno" (`save_file_version`), antes de qualquer edição. Ao fim: a versão existe, e o retorno traz o nome.
3. **Fundamentos.** As duas variáveis `shell/frame` e `shell/panel`, nos modos claro e escuro. Ao fim: o retorno lista as variáveis e para o que cada uma aponta.
4. **Componentes.** Os onze do contrato, com as variáveis da coleção Semantic, nos estados que os cenários pedem:
   - Page Bar com o breadcrumb longo cortado;
   - Status Chip atual e não atual;
   - Password Input com a senha escondida e à mostra;
   - Command Palette com a opção marcada;
   - Getting Started Card com 1 de 3 e com 2 de 3.

   Conferir, por amostragem, que as telas que usam Tabs e Danger Card continuam inteiras. Ao fim: o retorno lista os componentes e as variantes.
5. **Shell no computador.** Os frames do contrato, seção "Shell, no computador", montados no Shell Frame com o Page Bar. Cada frame usa a largura do `spec.md` (Largura por tipo de página): 1240 nas listas e no detalhe, 760 nos formulários, nas configurações e no Início. O caso mais largo de cada célula entra: o título longo, o prazo vencido com hora e o nome de 100 caracteres (Lições, "Desenhar e conferir o caso mais largo de cada célula").
6. **Paleta e atalhos.** Os quatro frames `command-palette / *` sobre a lista de tarefas, com a camada escura atrás.
7. **Páginas de conta e primeiros passos.**
   - As sete páginas no Auth Split, com os textos de hoje do web ([Páginas de conta](../../../../docs/web/reference/paginas-de-conta.md)).
   - O painel da marca com o título "O que o time precisa fazer, num lugar só." e a frase do protótipo.
   - Os primeiros passos no Auth Split sem o painel, com a trilha "Email confirmado — Organização — Convites — Primeira tarefa".
   - Os dois frames do cartão no menu lateral.
8. **Celular.** Os frames 390 do contrato:
   - na lista de tarefas, o item de dois andares, os chips que rolam com a borda direita esmaecida e "Nova tarefa" flutuante;
   - controles com pelo menos 44px de altura;
   - o login só com o formulário e o logo no alto.
9. **Tema escuro.** Os frames Dark do contrato, como o "Conventions" manda montar o modo Dark, com `shell/frame` e `shell/panel` aplicados. O painel fica mais claro que a moldura.
10. **Conferir antes de devolver.** Para cada frame do contrato, conferir que:
    - existe, com o nome do contrato ou a grafia do "Conventions";
    - usa instâncias, sem desanexar;
    - não tem cor nem espaço solto fora das variáveis;
    - os textos estão em pt-BR, iguais aos do `spec.md` ou aos de hoje do web, com os termos do `docs/glossario.md`;
    - o texto mais largo cabe.

    Ao fim:
    - o retorno traz a tabela frame → node id → cenários, que o orquestrador grava no `report.md`;
    - todo cenário de CA-01 a CA-71 que mostra uma tela aparece em algum frame;
    - os textos que nem o `spec.md` nem o web dão vão numa tabela à parte, para o gate da onda 2.

11. **Trocar no lugar e redesenhar os estados** (rodada 2; `task.md`, Limites, Q-01-001 e Q-01-002). A rodada 1 deixou os frames novos numa seção "Layout moderno" ao lado das seções antigas. Uma seção de assunto por vez, primeiro no computador e depois no celular:
    - Mover cada frame da seção "Layout moderno" para a seção do assunto dele, na posição do frame antigo da mesma página e estado, e remover o antigo. Os frames sem seção de assunto vão para as duas seções novas do contrato.
    - Redesenhar cada frame de estado que sobrou no layout antigo: partir de uma cópia do frame novo da mesma página, aplicar o conteúdo do estado que o frame antigo mostra (os mesmos textos, erros, menus e diálogos) e remover o antigo. Os diálogos e os menus ficam sobre a página no layout novo.
    - Onde duas seções antigas têm a mesma página e o mesmo estado (por exemplo `account-profile / unverified` em "Conta" e em "Upload"), fica um frame só, com o conteúdo da seção mais recente.
    - Alinhar o nome da página dos estados ao do contrato (`task / edit` vira `task-detail / edit`).
    - Remover a seção "Layout moderno" das duas páginas, vazia.
    - Atualizar o frame "Conventions" para a montagem nova.
    - Salvar a versão nomeada "layout moderno — rodada 02" ao fim. A "antes do layout moderno" guarda o layout antigo.

    Ao fim, conferido por script sobre as duas páginas de telas:
    - nenhum nome de frame se repete numa página;
    - não há seção "Layout moderno";
    - nenhum frame de página do shell fica sem instância do Shell Frame, e nenhum frame de página de conta sem o Auth Split, salvo as páginas que o `spec.md` deixa fora dos dois moldes, listadas no retorno;
    - o passo 10 vale para todos os frames, e a tabela frame → node id → cenários do `report.md` traz os ids novos.

12. **Corrigir as três diferenças entre os frames e o `spec.md`** (depois do merge, pela Q-017 de `questions.md` da spec; os frames e os node ids estão em `reviews/round-02.md`, Observações de convenção, itens 1 a 3). Antes de editar, salvar a versão nomeada "layout moderno — antes da correção do gate".
    - **Campos de 44px nas páginas de conta** (`spec.md`, Premissas, Páginas de conta em duas metades): em todo frame com Auth Split, no computador e no celular, os campos de texto e o seletor "Papel" dos primeiros passos passam a 44px de altura, com texto de 16px, como o botão principal e o Password Input dos mesmos frames. A mudança é no componente ou na variante que os frames instanciam, sem desanexar; o campo de 36px continua existindo para as páginas do shell no computador.
    - **Controles de 44px no celular** (`spec.md`, Premissas, Celular): nos frames 390 com sessão, botões, links das listas, chips, abas, campos e o botão do menu têm pelo menos 44px de altura, inclusive nos diálogos, no calendário, nos recortes de imagem e no botão de fechar do cartão "Primeiros passos".
    - **Diálogos do celular sobre a página**: nos quatro frames do item 3, a camada atrás do diálogo deixa a página aparecer, como no computador e nos recortes do celular.
    - Salvar a versão nomeada "layout moderno — correção do gate" ao fim.

    Ao fim, conferido por script sobre as duas páginas de telas:
    - nenhum campo de texto com menos de 44px num frame com Auth Split;
    - nenhum controle interativo com menos de 44px num frame 390 com sessão;
    - nos quatro diálogos, a camada de fundo com opacidade menor que 100%;
    - o que o passo 11 conferia continua valendo (nomes sem repetição, nenhuma instância desanexada, nenhum texto fora do frame), e os node ids dos frames do contrato não mudaram.

    O retorno lista os frames e os componentes mudados e uma captura de um frame de cada um dos três casos, em `evidence/figma/gate-fix/`.

13. **Organizar por funcionalidade e fluxo, e a trilha em wizard horizontal** (depois do merge, pela Q-01-004 de `questions.md` da task). Antes de editar, salvar a versão nomeada "layout moderno — antes do wizard e dos fluxos".
    - **Seções.** Nas duas páginas de telas, criar as seções de funcionalidade e, dentro delas, as de fluxo, pela lista de `contract.md`, Onde ficam os frames; mover cada frame para a seção do fluxo dele, sem recriar (o node id fica); remover as seções de assunto de antes, vazias. Dentro de um fluxo, os frames ficam em linha, o estado padrão primeiro, sem sobreposição. Um frame que não couber em nenhum fluxo da lista volta no retorno, com a seção onde ficou.
    - **Trilha.** O componente da trilha dos primeiros passos passa a horizontal, como o `spec.md`, Premissas, Primeiros passos, descreve, com os três estados de etapa; todos os frames `getting-started / *` das duas páginas passam a usá-lo, acima do formulário. Se a coluna de 380px não comportar os quatro nomes no computador, a trilha pode ser mais larga que a coluna do formulário, centrada com ela.
    - Atualizar o "Conventions".
    - Salvar a versão nomeada "layout moderno — wizard e fluxos" ao fim.

    Ao fim, conferido por script sobre as duas páginas de telas:
    - toda seção de primeiro nível é uma funcionalidade da lista, e todo frame está numa seção de fluxo dentro dela;
    - os nomes e os node ids dos frames são os de antes do passo (mesma lista, mesma contagem), e nenhum frame se sobrepõe a outro;
    - nos frames `getting-started / *`, as quatro etapas da trilha têm o mesmo `y` e `x` crescente, e a trilha fica acima do formulário;
    - o que os passos 11 e 12 conferiam continua valendo.

    O retorno traz a tabela frame → funcionalidade → fluxo, em `evidence/figma/flows/frames.tsv`, e uma captura de cada frame `getting-started / *`.

14. **A foto e o logo trocados por um botão sobre o avatar do cabeçalho** (depois do merge, pelas Q-01-005 e Q-01-006 de `questions.md` da task). Antes de editar, salvar a versão nomeada "layout moderno — antes do botão do avatar".
    - **Componente.** Em Componentes, os cabeçalhos da área da conta e da área da organização passam a ter o avatar de 64px e, numa variante, o botão redondo de câmera sobre o canto inferior direito dele, como o `spec.md`, Premissas, Configurações em cards e zona de perigo, descreve. Variantes: sem o botão (as outras abas; quem não pode trocar; sem JavaScript), com o botão sem imagem, com o botão com imagem, removendo (o indicador de espera no botão), e o tamanho do botão (28px; 32px com área de toque de 44px, para os frames 390); e a linha abaixo do nome, vazia, com a recusa, com o aviso ou com o pedido de JavaScript. O menu aberto é um `DropdownMenu` do arquivo, com "Trocar foto" ou "Trocar logo" e "Remover". O botão usa o `Button` do arquivo, sem desanexar. O bloco de envio com os botões ao lado do avatar sai de Componentes, se nenhum frame o usar mais.
    - **Frames.** Em todo frame `account-profile / *` e `organization-general / *` das duas páginas de telas, o card Foto ou Logo sai, com os botões **Enviar**, **Trocar** e **Remover**, e o cabeçalho passa a mostrar o estado do frame: o botão sobre o avatar, a recusa (`file-refused`), o aviso (`unverified`) ou o pedido de JavaScript (`no-javascript`) na linha abaixo do nome, e nenhum botão em `member`. Todo outro frame das duas áreas (as outras abas) passa a usar o cabeçalho de 64px sem o botão. Os frames são editados no lugar: o nome, o node id e a seção de fluxo ficam.
    - **Menu aberto.** Dois frames novos no computador, `account-profile / photo-menu / 1440`, no fluxo Perfil e foto, e `organization-general / logo-menu / 1440`, no fluxo Geral e logo, e um no celular, `account-profile / photo-menu / 390`, cada um com o menu aberto sob o botão.
    - Atualizar o "Conventions" e salvar a versão nomeada "layout moderno — botão do avatar" ao fim.

    Ao fim, conferido por script sobre as duas páginas de telas:
    - em nenhum frame das duas áreas há um card com o título "Foto" ou "Logo", nem um botão com o texto "Enviar foto", "Trocar foto", "Enviar logo", "Trocar logo" ou "Remover" fora de um menu;
    - em todo frame `account-profile / *` e `organization-general / *` em que a imagem pode ser trocada, o botão fica dentro dos limites do avatar do cabeçalho ampliados em 8px, e a área de toque tem 44px nos frames 390; em nenhum frame das outras abas o cabeçalho tem o botão;
    - o avatar do cabeçalho tem 64px em todo frame das duas áreas;
    - os três frames novos existem, nas seções de fluxo deles, sem sobrepor outro frame;
    - o que os passos 11, 12 e 13 conferiam continua valendo, e os node ids dos frames de antes não mudaram.

    O retorno lista os componentes e os frames mudados e traz uma captura de `account-profile / no-photo`, `with-photo`, `photo-menu` e `file-refused`, de `organization-general / owner` e `member`, de um frame de outra aba e de um frame 390, em `evidence/figma/avatar-button/`.

## Convenções

- Os nomes, as larguras, a montagem de página e o tema escuro seguem o frame "Conventions" (`154:7`) (`.mass-spec/context.md`, Convenções, "design no Figma").
- Os erros de formulário continuam no formulário, com o resumo no topo, e nunca num toast. O toast é só para os avisos de sucesso da Q-009 ([Componentes](../../../../docs/web/reference/componentes.md#erros-de-formulário); `spec.md`, Premissas, Toasts).
- Marca e E-mails não mudam; Fundamentos só ganha as duas variáveis do Desenho (`tasks/01-design/task.md`, Limites).

## Ações ⚠️ previstas

- Mudar o uso de um token de cor: as variáveis `shell/frame` e `shell/panel` (Q-005). Elas só apontam para tokens que existem.
