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

## Convenções

- Os nomes, as larguras, a montagem de página e o tema escuro seguem o frame "Conventions" (`154:7`) (`.mass-spec/context.md`, Convenções, "design no Figma").
- Os erros de formulário continuam no formulário, com o resumo no topo, e nunca num toast. O toast é só para os avisos de sucesso da Q-009 ([Componentes](../../../../docs/web/reference/componentes.md#erros-de-formulário); `spec.md`, Premissas, Toasts).
- Marca e E-mails não mudam; Fundamentos só ganha as duas variáveis do Desenho (`tasks/01-design/task.md`, Limites).

## Ações ⚠️ previstas

- Mudar o uso de um token de cor: as variáveis `shell/frame` e `shell/panel` (Q-005). Elas só apontam para tokens que existem.
