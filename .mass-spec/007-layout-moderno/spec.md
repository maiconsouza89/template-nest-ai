# Layout moderno no Figma e no web: moldura inset, páginas por largura, páginas de conta em duas metades, toasts, paleta ⌘K e primeiros passos

## Objetivo

Levar o web de um layout de documento, numa coluna única de 768px, a um layout de aplicativo SaaS, e dar a ele os recursos de interação que os produtos de referência têm, sem mudar a API. A auditoria de UI/UX desta conversa comparou o web a Primer, Carbon, Polaris, GOV.UK, às Vercel Web Interface Guidelines, ao WCAG 2.2, à NN/g e ao Baymard. Ela achou quatro problemas: a coluna única corta as tabelas e deixa metade da tela vazia; a barra do topo repete o título da página; abas de navegação e filtros têm o mesmo visual; no celular, os alvos de toque ficam abaixo de 44px. O protótipo no canvas `https://claude.ai/artifact/LrQskh8q8JCSzHqG9WTSq8` mostra a direção. Esta spec desenha essa direção no arquivo Figma `andaime-ai`, que é o estado-alvo, e leva o web aos frames aprovados. Também traz toasts de sucesso, a paleta ⌘K com atalhos e os primeiros passos depois do cadastro. As decisões estão em `questions.md`: brief, Q-002 a Q-009.

## Público

- Toda conta, no web, no computador e no celular: usa as listas, o detalhe da tarefa, as áreas da organização e da conta e as páginas de conta no layout novo.
- Quem acabou de se cadastrar e confirmou o email: passa pelos primeiros passos.
- Quem usa o teclado: abre a paleta com ⌘K ou Ctrl+K e cria uma tarefa com C.
- Quem parte do template: o layout novo é a base visual das próximas features.

## Critérios de sucesso

- O layout novo existe no Figma, no computador, no celular e no modo Dark, e você o aprovou antes de o código começar.
- No computador, as listas usam a largura da tela, e nenhuma coluna de título é cortada enquanto houver espaço.
- O título da página e as ações dela aparecem uma vez só, sem repetição entre a barra do topo e o conteúdo.
- No celular, os controles das listas, das abas e dos formulários têm pelo menos 44px de altura.
- Toda página continua funcionando sem JavaScript, como hoje; toasts, paleta, atalhos e o botão de mostrar a senha são acréscimos para quem tem JavaScript.
- Uma conta nova termina os primeiros passos com a organização nomeada, convites enviados e uma tarefa, ou os pula e os retoma pelo menu lateral.
- As páginas seguem os frames aprovados.

## Fora do escopo

- Qualquer mudança na API, nas rotas dela ou no `openapi.json` (Q-002).
- Mudar a navegação: o menu lateral continua com Início, Tarefas e Organização, e as áreas da organização e da conta continuam com abas (Q-003).
- Editar status, responsável ou prazo direto no detalhe da tarefa (Q-004).
- O Início como painel, com "atribuídas a você" e "vencidas": a API não filtra tarefas por responsável. O Início continua com a saudação e o link para a saúde da API ([spec 002](../002-redesign-saas/questions.md), Q-005), agora dentro da moldura nova.
- Histórico de atividade da tarefa: a API não guarda eventos.
- Buscar membros na paleta (Q-008).
- Ações em lote nas tabelas, visões salvas e quadro por status.
- Desfazer no toast.
- Mudar o comportamento de qualquer ação, mensagem de erro ou regra de acesso que já existe, além do que os cenários desta spec dizem.

## Premissas

### Design no Figma

- O design é uma task desta spec, a primeira. As tasks de código esperam o gate dele, pelas regras de `.mass-spec/context.md`, Convenções, "design no Figma".
- O protótipo do canvas é a direção, e não o design: os frames do Figma é que são aprovados. Uma diferença entre os dois, decidida no gate do design, vale pelo Figma.
- Os componentes novos ou mudados vão para a página Componentes: a moldura inset, a barra do topo com breadcrumb, as abas sublinhadas, o chip com contador, o card de configuração com rodapé, a caixa da zona de perigo, o toast, a paleta, o cartão "Primeiros passos" e o campo de senha com o botão de mostrar.
- Os frames que a task de design entrega, no computador (1440):
  - **Shell**: a lista de tarefas com dados, a nova tarefa, o detalhe da tarefa com e sem descrição, a área da organização nas quatro abas, a área da conta nas três abas, a lista de organizações, o Início.
  - **Estados vazios**: as tarefas no primeiro uso, para quem pode convidar e para quem não pode; a busca sem resultado.
  - **Páginas de conta**: as sete do molde de duas metades, cada uma no estado padrão; o login com erro; o campo de senha com a senha à mostra.
  - **Toast**: um toast de sucesso sobre a lista de tarefas.
  - **Paleta**: aberta sem texto; com a busca "contr" e uma tarefa achada; a lista "Trocar de organização"; a lista de atalhos.
  - **Primeiros passos**: as três etapas; a etapa de convites com um email inválido; o cartão no menu lateral com 1 de 3 e com 2 de 3.
- No celular (390): a lista de tarefas, o detalhe da tarefa, a aba Membros, a aba Segurança, o login, uma etapa dos primeiros passos e o menu lateral aberto com o cartão.
- No modo Dark: um frame de cada página do shell e o login.
- Os textos do painel da marca, o título "O que o time precisa fazer, num lugar só." e a frase abaixo dele, são os do protótipo e se decidem no gate do design.

### Moldura e barra do topo

- No computador, o menu lateral fica sobre a cor de fundo da moldura, e o conteúdo, num painel com borda, cantos arredondados e sombra leve, afastado da borda da janela e do menu lateral.
- No tema claro, a moldura tem a cor do menu lateral e o painel, a cor de fundo. No escuro, a moldura tem a cor de fundo e o painel, a cor de card, mais clara (Q-005). Os valores são os de `apps/web/src/app/globals.css`; o que muda no escuro é qual token pinta cada parte.
- Recolher o menu lateral para a faixa de ícones continua como hoje ([Shell](../../docs/web/reference/shell.md)).
- A barra do topo fica dentro do painel. À esquerda: o botão de recolher e o breadcrumb da página; à direita, as ações principais dela. O título da página e as abas ficam no conteúdo, abaixo da barra.
- O breadcrumb começa na seção e termina na página, com o último item sem link e marcado como a página atual:

| Página | Breadcrumb |
|---|---|
| `/` | Início |
| `/tasks` | Tarefas |
| `/tasks/new` | Tarefas / Nova tarefa |
| `/tasks/<id>` | Tarefas / `<título da tarefa>` |
| `/organizations` | Organizações |
| `/organizations/new` | Organizações / Criar organização |
| `/organizations/<id>` e as abas | Organizações / `<nome>` / `<aba>` |
| `/account` e as abas | Conta / `<aba>` |

- Um item do breadcrumb que não cabe é cortado com reticências, e o nome completo fica no nome acessível.
- As ações que vão para a barra do topo: **Nova tarefa**, em `/tasks`; **Editar** e **Excluir**, no detalhe da tarefa; **Convidar**, nas abas Membros e Convites, para quem pode convidar ([O que cada papel vê](../../docs/web/reference/organizacoes.md#o-que-cada-papel-vê)). No computador, o link "Voltar às tarefas" sai, porque o breadcrumb faz esse papel.
- No celular, a barra continua como hoje: o botão do menu e o nome da organização ativa ([Shell](../../docs/web/reference/shell.md#partes-do-shell)). As ações vão para o alto do conteúdo, acima do título (gate final, Q-025); como o breadcrumb não aparece no celular, toda página cujo breadcrumb começa numa seção com link ganha, no alto do conteúdo e antes das ações, um link de voltar para a seção, com uma seta para a esquerda antes do texto e área de toque de 44px: "Voltar às tarefas" em `/tasks/new` e no detalhe da tarefa, "Voltar às organizações" em `/organizations/new` e nas abas da organização; as páginas da conta, o Início e as listas não têm o link (gate final, Q-025 e Q-027); "Editar" e "Excluir", no detalhe da tarefa, têm 44px de altura no celular; **Nova tarefa** vira um botão flutuante no canto inferior direito da lista de tarefas.

### Largura por tipo de página

| Tipo | Páginas | Largura máxima do conteúdo |
|---|---|---|
| Lista | `/tasks`, `/organizations`, as abas Membros e Convites | 1240px |
| Detalhe | `/tasks/<id>` | 1240px, em duas colunas |
| Formulário e configuração | `/tasks/new`, a edição da tarefa, `/organizations/new`, as abas Geral e Zona de perigo, as três abas da conta, `/` | 760px |

### Abas, filtros e tabelas

- As abas das áreas da organização e da conta ficam sublinhadas: a atual tem o texto escuro e uma linha na cor primária embaixo, e as outras, o texto cinza, sem fundo. Continuam sendo links, com `aria-current="page"` na atual ([Abas que são links](../../docs/web/reference/componentes.md#abas-que-são-links)).
- As abas de status da lista de tarefas viram chips: o atual fica preenchido com a cor do texto, e os outros, com borda. A contagem vai num selo separado dentro do chip. Continuam sendo links que mudam a URL ([Tarefas](../../docs/web/reference/tarefas.md)).
- Busca e ordenação ficam na mesma linha dos chips quando cabem.
- Tabelas: o cabeçalho tem fundo suave, a linha muda de fundo ao passar o mouse e o conjunto fica numa caixa com borda e cantos arredondados.
- Na tabela de tarefas, a linha inteira abre a tarefa, inclusive o clique no nome ou no avatar do Responsável e no avatar do Autor, que continuam mostrando o tooltip ao passar o ponteiro (gate final, Q-025); a coluna Título ocupa o espaço que sobra e a coluna Autor mostra só o avatar, com o nome no tooltip e no nome acessível. A tabela de membros não abre nada ao clicar na linha.
- Na tabela de membros, "Você" vira um selo ao lado do nome.

### Detalhe da tarefa

- Duas colunas. À esquerda: o título, uma linha com "Criada por `<autor>` em `<data>`" e a descrição como texto principal. À direita: um painel com Status, Responsável, Prazo, Autor e Criada em, só para mostrar (Q-004).
- Sem descrição, o lugar dela mostra "Sem descrição", em cinza.
- O prazo vencido continua em vermelho, como hoje ([Tarefas](../../docs/web/reference/tarefas.md)).
- Abaixo de 900px de largura, o painel vai para baixo da descrição.

### Configurações em cards e zona de perigo

- Cada grupo das abas Perfil e Segurança da conta e da aba Geral da organização vira um card: título, os campos e um rodapé com o botão à direita, sem descrição e sem dica, como nos frames (gate final, Q-025). Os cards são Nome e Email, no Perfil; Senha e Sessões ativas, na Segurança; Nome, na Geral. A foto e o logo não têm card: trocam-se no cabeçalho da área.
- Os campos de texto dos cards têm até 360px de largura.
- A foto e o logo se trocam no cabeçalho da área, por um botão redondo com o ícone de câmera sobre o canto inferior direito do avatar que fica ao lado do nome, como nas redes sociais. Os cards Foto e Logo e os botões **Enviar**, **Trocar** e **Remover** deixam de existir (Q-01-005 e Q-01-006, em `tasks/01-design/questions.md`):
  - o avatar do cabeçalho tem 64px nas duas áreas, em todas as abas, redondo na conta e quadrado na organização;
  - o botão aparece na aba Perfil, da conta, e na aba Geral, da organização, para quem pode trocar a imagem; nas outras abas o cabeçalho mostra só o avatar. Ele tem 28px no computador e, no celular, 32px com área de toque de 44px;
  - sem imagem, o botão se chama "Enviar foto" ou "Enviar logo" e abre a escolha do arquivo;
  - com imagem, ele se chama "Alterar foto" ou "Alterar logo" e abre um menu com "Trocar foto" ou "Trocar logo", que abre a escolha do arquivo, e "Remover";
  - a nota dos arquivos aceitos é a dica (tooltip) e a descrição acessível do botão. Uma recusa do arquivo ou da remoção aparece numa linha abaixo do nome, no cabeçalho, na cor destrutiva;
  - o recorte, o envio, a remoção, as recusas e os textos deles não mudam ([Componentes](../../docs/web/reference/componentes.md#envio-de-imagem));
  - quem não pode trocar a imagem vê o avatar sem o botão; o aviso de antes ("Verifique o seu email para enviar uma foto"), quando existe, fica na linha abaixo do nome. Sem JavaScript, o botão também não aparece, e essa linha pede para ligá-lo.
- A Zona de perigo da organização e a da conta viram uma caixa só, com borda vermelha. Cada ação é uma linha, com o título e a descrição à esquerda e o botão à direita, separada da seguinte por uma linha. As ações, os diálogos e as regras de quem vê cada uma não mudam ([Organizações](../../docs/web/reference/organizacoes.md), [Páginas de conta](../../docs/web/reference/paginas-de-conta.md#aba-zona-de-perigo)).

### Celular

- Os controles das páginas do shell têm pelo menos 44px de altura: botões, links das listas, chips, abas, campos e o botão do menu.
- O item da lista de tarefas é um link inteiro, com o título numa linha e o status, o prazo e o avatar do responsável na linha de baixo.
- Os chips de status rolam para o lado quando não cabem, com a borda direita esmaecida para mostrar que há mais.

### Páginas de conta em duas metades

- As sete páginas de conta usam o molde: login, cadastro, cadastro a convite, esqueci a senha, redefinir a senha, confirmar o email e aceitar convite (Q-006).
- No computador, a metade esquerda é o painel da marca, na cor primária, com a grade fina do protótipo, o logo, o título, a frase e uma prévia decorativa da lista de tarefas, escondida dos leitores de tela. A metade direita tem, no alto, o link para a outra página de conta (no login, "Não tem conta? **Criar conta**"; no cadastro, "Já tem conta? **Entrar**") e, no centro, o formulário numa coluna de até 380px.
- Abaixo de 900px de largura, o painel da marca some e fica só o formulário, com o logo no alto.
- Campos e botões têm 44px de altura e texto de 16px; o botão principal ocupa a largura da coluna.
- No login, **Esqueci a senha** fica na linha do rótulo Senha, alinhado à direita.
- Todo campo de senha do web, nas páginas de conta e na aba Segurança, ganha um botão no fim do campo. O rótulo é "Mostrar senha" com a senha escondida e "Esconder senha" com ela à mostra, e o botão marca o estado com `aria-pressed`. Sem JavaScript, o botão não aparece.
- Os textos, os campos, as mensagens de erro e os destinos de cada página não mudam ([Páginas de conta](../../docs/web/reference/paginas-de-conta.md)), salvo o que esta seção diz.

### Estados vazios

- O primeiro uso das tarefas (organização sem nenhuma tarefa) esconde os chips, a busca e a ordenação. Mostra um ícone, "Nenhuma tarefa ainda", o texto de hoje e o botão **Criar a primeira tarefa**, mais **Convidar o time** para quem pode convidar. O último leva à aba Membros.
- Os outros estados vazios mantêm os textos de hoje e ganham o visual do Figma.

### Toasts

- Com JavaScript, um aviso de sucesso de uma página do shell aparece como toast no canto inferior direito e some sozinho depois de 5 segundos. O texto é o mesmo de hoje ([Avisos entre páginas](../../docs/web/reference/paginas-de-conta.md#avisos-entre-páginas) e os avisos das tarefas e das organizações) (Q-009).
- Ao mostrar o toast, o aviso sai da URL, e recarregar a página não o mostra de novo.
- Sem JavaScript, o aviso continua na página, como hoje.
- Os avisos que não são de sucesso continuam na página, com ou sem JavaScript: "ação recusada" (`notice=action-refused`) e "tarefa não existe mais" (`notice=task-gone`). Os do login também ficam na página, porque o login fica fora do shell.
- O toast é lido pelo leitor de tela como status, sem roubar o foco.

### Paleta ⌘K e atalhos

- ⌘K no macOS e Ctrl+K nos outros sistemas abrem a paleta em toda página do shell, assim como o botão "Buscar…" do menu lateral, que mostra o atalho, "⌘K" ou "Ctrl+K" (Q-008; o rótulo era "Buscar ou executar…" e foi encurtado no gate final, Q-027, para caber inteiro ao lado de "Ctrl+K"). "Buscando tarefas…", o erro da busca e "Nenhum resultado." são anunciados a leitor de tela.
- Ao abrir, o foco vai para o campo. Esc fecha a paleta e devolve o foco a quem a abriu. Setas mudam a opção marcada, e Enter executa a marcada.
- Sem texto, a paleta lista os grupos "Ir para" (Início, Tarefas, Membros, Convites para quem pode convidar, Conta) e "Ações" (Nova tarefa, Convidar pessoa para quem pode convidar, Trocar de organização…, Tema: Claro, Tema: Escuro, Tema: Sistema).
- Com texto, a paleta filtra as páginas e as ações pelo nome e busca, nas tarefas da organização ativa, as que têm o texto no título: a mesma busca da lista de tarefas ([Tarefas](../../docs/web/reference/tarefas.md)). Mostra até 5 tarefas, no grupo "Tarefas".
- "Trocar de organização…" troca a lista pelas organizações da conta, com a ativa marcada. Escolher outra troca a organização ativa, como o seletor faz hoje ([Organização ativa](../../docs/web/reference/organizacao-ativa.md)).
- Sem organização ativa, a paleta não mostra Tarefas, Membros, Convites, Nova tarefa nem Convidar pessoa, e não busca tarefas.
- O atalho C abre `/tasks/new`, e ? abre a lista de atalhos (⌘K/Ctrl+K, C, ?, Ctrl/⌘+B). Os dois não disparam com o foco num campo de texto nem com Ctrl, ⌘ ou Alt apertado.
- Sem JavaScript não há paleta nem atalhos, e o botão do menu lateral não aparece.

### Primeiros passos

- São três etapas, numa página fora do shell, com o molde das páginas de conta sem o painel da marca: **Organização**, **Convites** e **Primeira tarefa**, com "Email confirmado" já marcado na trilha (Q-007).
- A trilha é um wizard horizontal: as etapas ficam lado a lado, numa linha acima do formulário, ligadas por uma linha, cada uma com o marcador e o nome, na ordem "Email confirmado", "Organização", "Convites", "Primeira tarefa". A etapa feita, a atual e a que falta têm marcadores diferentes, e a atual é marcada com `aria-current="step"`. É horizontal em toda largura; no celular, se os quatro nomes não couberem, ficam os marcadores e o nome da etapa atual (Q-01-004, em `tasks/01-design/questions.md`).
- A conta chega lá ao confirmar o email com sessão, quando é `owner` da organização ativa. Antes, ia para `/account?notice=email-verified`. Os outros casos da confirmação não mudam ([Verificar o email](../../docs/web/reference/paginas-de-conta.md#verificar-o-email)).
- **Organização**: o campo "Nome da organização" vem com o nome atual. **Continuar** renomeia a organização com as regras e as mensagens da aba Geral ([Organizações](../../docs/web/reference/organizacoes.md)) e passa à etapa seguinte.
- **Convites**: o campo "Emails" aceita até 10 emails, separados por vírgula ou por linha, e o campo Papel oferece os papéis que a conta pode convidar. **Enviar convites** confere todos os emails antes de enviar qualquer um e então envia um convite por email, como o diálogo **Convidar** faz. **Pular por agora** passa à etapa seguinte sem enviar.
- **Primeira tarefa**: o campo Título, com as regras e as mensagens da criação de tarefa. **Criar tarefa** cria a tarefa e abre a página dela, com o aviso "Tarefa `<título>` criada". **Pular por agora** leva a `/tasks`.
- **Voltar**, a partir da segunda etapa, leva à etapa anterior. A etapa fica na URL, e cada uma funciona sem JavaScript.
- O cartão "Primeiros passos" aparece no menu lateral, acima do menu da conta, para quem é `owner` da organização ativa enquanto falta alguma etapa. Mostra "`<feitas>` de 3", uma barra de progresso, a primeira etapa que falta e um botão para fechar. Sem JavaScript o cartão não aparece; a página `/getting-started` continua funcionando sem ele (gate final, Q-025).
- Cada etapa conta como feita pelos dados da organização ativa: **Organização**, quando o nome não é mais "Minha organização", o nome que a API dá à organização do cadastro (`apps/api/src/auth/auth.service.ts`); **Convites**, quando há outro membro ou um convite pendente; **Primeira tarefa**, quando há ao menos uma tarefa.
- O cartão leva à primeira etapa que falta. Fechar o cartão o esconde para aquela organização, naquele navegador, por um cookie.

## Domínio e armadilhas

- "Primeiros passos feitos" é deduzido dos dados, e não gravado: renomear a organização para "Minha organização" de novo, ou excluir a única tarefa, faz a etapa voltar a faltar. É o esperado, e o cartão fechado continua fechado.
- O cookie de fechar o cartão vale por organização e por navegador: em outro navegador, o cartão volta enquanto faltar etapa.
- A paleta busca com a mesma regra da lista de tarefas; a busca da lista é só pelo título, e a paleta não promete mais que isso.
- O atalho C não pode roubar a letra de quem digita: um campo de texto, um `textarea` ou um elemento editável com foco desligam os atalhos de uma tecla.
- Um aviso de sucesso que vira toast e sai da URL não pode sumir sem ser visto: o toast só tira o aviso da URL depois de aparecer.
- Mudar o token que pinta o painel no escuro muda todas as páginas do shell de uma vez; as páginas fora do shell (as de conta, a de erro e a não encontrada) não têm painel.

## Limites

- ✅ Sempre: seguir os frames aprovados no Figma; manter cada página funcionando sem JavaScript; manter os nomes acessíveis e os `aria-current` de hoje, ou os que esta spec dá; respeitar `prefers-reduced-motion` no toast, na paleta e nos painéis; deixar o toast e a paleta fora do caminho do foco (WCAG 2.4.11); textos em pt-BR com os termos de `docs/glossario.md`.
- ⚠️ Pergunte antes: mudar um texto visível que esta spec ou o Figma não dão; tirar ou renomear um link, um botão ou um rótulo de campo de hoje; mudar uma URL; acrescentar uma dependência além dos componentes do shadcn/ui; mudar um token de cor além do uso no tema escuro que a Q-005 decidiu.
- 🚫 Nunca: mudar a API ou o `openapi.json`; chamar a API do navegador (a paleta e o cartão chamam pelo servidor, como o resto do web); guardar no cookie dos primeiros passos algo além de ter fechado o cartão; fazer um atalho de uma tecla disparar com o foco num campo.

## Cenários

### CA-01: Conteúdo num painel separado da moldura

```gherkin
Dado uma conta com sessão, numa janela de 1440 por 900
Quando ela abre /tasks
Então o conteúdo fica num painel com borda de 1px e cantos arredondados de 12px, afastado 8px da borda da janela e do menu lateral
```

### CA-02: Breadcrumb da lista de tarefas

```gherkin
Dado uma conta com sessão e organização ativa, no computador
Quando ela abre /tasks
Então a barra do topo mostra o breadcrumb "Tarefas", com aria-current="page"
E o botão "Nova tarefa" aparece na barra do topo e em nenhum outro lugar da página
```

### CA-03: Breadcrumb do detalhe da tarefa

```gherkin
Dado a tarefa "Revisar contrato do fornecedor de logística", no computador
Quando a conta abre a página dela
Então o breadcrumb é "Tarefas / Revisar contrato do fornecedor de logística"
E "Tarefas" é um link para /tasks
E a página não tem o link "Voltar às tarefas"
E "Editar" e "Excluir" aparecem na barra do topo
```

### CA-04: Breadcrumb da área da organização

```gherkin
Dado a organização "Acme Ltda", no computador
Quando a conta abre a aba Membros dela
Então o breadcrumb é "Organizações / Acme Ltda / Membros"
E "Organizações" leva a /organizations e "Acme Ltda" leva à aba Geral
```

### CA-05: Breadcrumb da conta

```gherkin
Dado uma conta com sessão, no computador
Quando ela abre /account/security
Então o breadcrumb é "Conta / Segurança"
```

### CA-06: Título longo no breadcrumb

```gherkin
Dado uma tarefa com um título de 200 caracteres, numa janela de 1280 de largura
Quando a conta abre a página dela
Então o último item do breadcrumb fica numa linha só, cortado com reticências
E o nome acessível dele é o título inteiro
```

### CA-07: Lista larga no computador

```gherkin
Dado a tarefa "Preparar relatório mensal de vendas com gráficos", numa janela de 1440
Quando a conta abre /tasks
Então a tabela tem mais de 1000px de largura
E o título aparece inteiro, sem reticências
```

### CA-08: Formulário estreito no computador

```gherkin
Dado uma janela de 1440
Quando a conta abre /tasks/new
Então o conteúdo da página tem no máximo 760px de largura
```

### CA-09: Abas sublinhadas

```gherkin
Dado a área da organização, na aba Membros
Quando a página carrega
Então a aba "Membros" tem aria-current="page" e uma linha de 2px na cor primária embaixo
E as outras abas não têm fundo nem linha
```

### CA-10: Chips de status com contador

```gherkin
Dado uma organização com 5 tarefas "A fazer", 4 "Em andamento" e 3 "Concluída"
Quando a conta abre /tasks
Então os chips são "Todas" com 12, "A fazer" com 5, "Em andamento" com 4 e "Concluída" com 3, cada número num selo à parte
E o chip "Todas" tem aria-current e fica preenchido
```

### CA-11: Linha inteira da tarefa abre a tarefa

```gherkin
Dado a lista de tarefas no computador
Quando a conta clica na célula Prazo da linha de "Agendar reunião"
Então a página da tarefa "Agendar reunião" abre
E o mesmo acontece ao clicar no nome do Responsável, no avatar do Responsável e no avatar do Autor da linha
```

### CA-12: Autor só com o avatar

```gherkin
Dado uma tarefa criada por "Bruno Lima"
Quando a conta abre /tasks no computador
Então a célula Autor mostra só o avatar com "BL"
E o nome acessível da célula é "Autor: Bruno Lima"
E passar o mouse sobre o avatar mostra "Bruno Lima"
```

### CA-13: Autor de conta excluída

```gherkin
Dado uma tarefa cujo autor excluiu a conta
Quando a conta abre /tasks no computador
Então a célula Autor mostra o avatar de conta excluída
E o nome acessível da célula é "Autor: Conta excluída"
```

### CA-14: "Você" como selo na tabela de membros

```gherkin
Dado a conta "Ana Souza", membro da organização
Quando ela abre a aba Membros no computador
Então a linha dela mostra "Ana Souza" e, ao lado, o selo "Você"
```

### CA-15: Detalhe da tarefa em duas colunas

```gherkin
Dado a tarefa "Revisar contrato do fornecedor de logística", com descrição, criada por "Bruno Lima" em 2/12/2026, numa janela de 1440
Quando a conta abre a página dela
Então a descrição aparece abaixo do título, na coluna da esquerda
E abaixo do título aparece "Criada por Bruno Lima em 02/12/2026"
E a coluna da direita mostra Status, Responsável, Prazo, Autor e Criada em, sem campos de edição
```

### CA-16: Tarefa sem descrição

```gherkin
Dado uma tarefa sem descrição
Quando a conta abre a página dela
Então o lugar da descrição mostra "Sem descrição"
```

### CA-17: Detalhe da tarefa numa janela estreita

```gherkin
Dado uma tarefa com descrição, numa janela de 800 de largura
Quando a conta abre a página dela
Então o painel de propriedades aparece abaixo da descrição
```

### CA-18: Segurança em cards

```gherkin
Dado uma conta com outra sessão aberta
Quando ela abre /account/security
Então a aba tem o card "Senha", com "Alterar senha" no rodapé
E o card "Sessões ativas", com "Encerrar as outras" no rodapé
```

### CA-19: Geral da organização em cards

```gherkin
Dado a conta "owner" da organização "Acme Ltda", sem logo
Quando ela abre a aba Geral
Então a aba tem o card "Nome", com o botão no rodapé
E a aba não tem o card "Logo"
E o avatar da organização, ao lado do nome dela no cabeçalho, tem o botão "Enviar logo" sobre o canto
```

### CA-20: Zona de perigo da organização numa caixa só

```gherkin
Dado a conta "owner" da organização "Acme Ltda", com outro membro
Quando ela abre a aba Zona de perigo
Então as ações "Sair da organização", "Transferir a propriedade" e "Excluir a organização" ficam numa caixa só, com borda na cor destrutiva
E cada ação é uma linha com o botão à direita
```

### CA-21: Moldura e painel no tema escuro

```gherkin
Dado o tema "Escuro"
Quando a conta abre /tasks no computador
Então a moldura tem a cor do token de fundo e o painel, a cor do token de card
```

### CA-22: Moldura e painel no tema claro

```gherkin
Dado o tema "Claro"
Quando a conta abre /tasks no computador
Então a moldura tem a cor do token do menu lateral e o painel, a cor do token de fundo
```

### CA-23: Alvos de 44px no celular

```gherkin
Dado uma janela de 390 por 844
Quando a conta abre /tasks e depois a aba Membros
Então o botão do menu, os chips, as abas, o campo de busca, os botões e cada item da lista têm pelo menos 44px de altura
E em /tasks/new, na edição de uma tarefa e em /organizations/new, cada campo e cada botão do formulário tem pelo menos 44px de altura
```

### CA-24: Item inteiro da lista no celular

```gherkin
Dado a lista de tarefas numa janela de 390
Quando a conta toca na linha de baixo do item "Agendar reunião", fora do título
Então a página da tarefa "Agendar reunião" abre
```

### CA-25: Nova tarefa flutuante no celular

```gherkin
Dado a lista de tarefas numa janela de 390
Quando a página carrega
Então o botão "Nova tarefa" fica no canto inferior direito, sobre a lista, e leva a /tasks/new
```

### CA-26: Chips que não cabem no celular

```gherkin
Dado a lista de tarefas numa janela de 390
Quando a página carrega
Então os chips de status ficam numa linha só, que rola para o lado
E a borda direita da linha fica esmaecida enquanto há chips escondidos
```

### CA-27: Login em duas metades

```gherkin
Dado uma janela de 1440 sem sessão
Quando a pessoa abre /login
Então a metade esquerda mostra o painel da marca, com o logo e "O que o time precisa fazer, num lugar só."
E a metade direita mostra "Não tem conta? Criar conta" no alto e o formulário "Entrar" no centro
```

### CA-28: Login numa janela estreita

```gherkin
Dado uma janela de 800 de largura sem sessão
Quando a pessoa abre /login
Então o painel da marca não aparece
E o logo e o formulário aparecem
```

### CA-29: As sete páginas de conta no molde

```gherkin
Dado uma janela de 1440
Quando a pessoa abre cada uma das páginas: login, cadastro, cadastro a convite, esqueci a senha, redefinir a senha, confirmar o email e aceitar convite
Então cada uma mostra o painel da marca à esquerda e o conteúdo dela à direita
```

### CA-30: Esqueci a senha ao lado do rótulo

```gherkin
Dado o login no computador
Quando a página carrega
Então o link "Esqueci a senha" fica na mesma linha do rótulo "Senha", alinhado à direita, e leva a /forgot-password
```

### CA-31: Botão principal na largura da coluna

```gherkin
Dado o login no computador
Quando a página carrega
Então o botão "Entrar" tem 44px de altura e a largura dos campos
```

### CA-32: Mostrar a senha

```gherkin
Dado o login com "senha-da-ana" no campo Senha
Quando a pessoa clica em "Mostrar senha"
Então o campo mostra "senha-da-ana" em texto
E o botão passa a se chamar "Esconder senha", com aria-pressed="true"
```

### CA-33: Esconder a senha de novo

```gherkin
Dado o login com a senha à mostra
Quando a pessoa clica em "Esconder senha"
Então o campo volta a esconder a senha
E o botão volta a se chamar "Mostrar senha", com aria-pressed="false"
```

### CA-34: Mostrar senha em todo campo de senha

```gherkin
Dado cada campo de senha do web: o do login, o do cadastro, o do cadastro a convite, os dois de redefinir a senha e os três da aba Segurança
Quando a página dele carrega com JavaScript
Então o campo tem o botão "Mostrar senha"
```

### CA-35: Sem JavaScript, sem o botão de mostrar a senha

```gherkin
Dado o navegador sem JavaScript
Quando a pessoa abre /login, preenche email e senha e clica em "Entrar"
Então o campo Senha não tem o botão "Mostrar senha"
E o login acontece, como hoje
```

### CA-36: Primeiro uso das tarefas para quem pode convidar

```gherkin
Dado a conta "owner" de uma organização sem tarefas
Quando ela abre /tasks
Então a página mostra "Nenhuma tarefa ainda", o botão "Criar a primeira tarefa" e o botão "Convidar o time"
E não mostra os chips de status, a busca nem a ordenação
```

### CA-37: Primeiro uso das tarefas para quem não pode convidar

```gherkin
Dado a conta "member" de uma organização sem tarefas
Quando ela abre /tasks
Então a página mostra "Criar a primeira tarefa" e não mostra "Convidar o time"
```

### CA-38: Toast de sucesso com JavaScript

```gherkin
Dado o formulário de nova tarefa, com JavaScript
Quando a conta cria a tarefa "Agendar reunião"
Então a página da tarefa abre com o toast "Tarefa Agendar reunião criada" no canto inferior direito, num elemento com role="status"
E a URL não tem mais notice nem title
```

### CA-39: O toast some sozinho

```gherkin
Dado o toast "Tarefa Agendar reunião criada" na tela
Quando passam 5 segundos
Então o toast não está mais na tela
```

### CA-40: Recarregar não mostra o toast de novo

```gherkin
Dado a página da tarefa depois do toast "Tarefa Agendar reunião criada"
Quando a conta recarrega a página
Então nenhum toast nem aviso aparece
```

### CA-41: Sem JavaScript, o aviso fica na página

```gherkin
Dado o navegador sem JavaScript
Quando a conta salva o nome dela na aba Perfil, em /account
Então a aba Perfil mostra o aviso "Perfil salvo" no conteúdo, como hoje
E nenhum toast aparece
```

### CA-42: Aviso que não é de sucesso fica na página

```gherkin
Dado uma ação recusada que leva a ?notice=action-refused, com JavaScript
Quando a página de destino carrega
Então o aviso aparece no conteúdo da página, e não como toast
```

### CA-43: Abrir a paleta pelo teclado

```gherkin
Dado uma página do shell, com JavaScript
Quando a conta aperta Ctrl+K (⌘K no macOS)
Então a paleta abre com o foco no campo "Buscar tarefas, pessoas ou ações…"
```

### CA-44: Fechar a paleta devolve o foco

```gherkin
Dado a paleta aberta pelo botão "Buscar…" do menu lateral
Quando a conta aperta Esc
Então a paleta fecha e o foco volta ao botão "Buscar…"
```

### CA-45: A paleta sem texto

```gherkin
Dado a conta "owner" com organização ativa
Quando ela abre a paleta
Então o grupo "Ir para" tem Início, Tarefas, Membros, Convites e Conta
E o grupo "Ações" tem Nova tarefa, Convidar pessoa, Trocar de organização…, Tema: Claro, Tema: Escuro e Tema: Sistema
```

### CA-46: A paleta para quem não pode convidar

```gherkin
Dado a conta "member" com organização ativa
Quando ela abre a paleta
Então a paleta não tem Convites nem Convidar pessoa
```

### CA-47: Buscar tarefa na paleta

```gherkin
Dado as tarefas "Revisar contrato do fornecedor de logística" e "Agendar reunião" na organização ativa
Quando a conta abre a paleta e digita "contr"
Então o grupo "Tarefas" mostra só "Revisar contrato do fornecedor de logística"
E Enter abre a página dessa tarefa
```

### CA-48: No máximo cinco tarefas na paleta

```gherkin
Dado 7 tarefas com "relatório" no título
Quando a conta digita "relatório" na paleta
Então o grupo "Tarefas" mostra 5 tarefas
```

### CA-49: Trocar de organização pela paleta

```gherkin
Dado a conta membro de "Acme Ltda", a ativa, e de "Cliente Beta"
Quando ela escolhe "Trocar de organização…" na paleta e depois "Cliente Beta"
Então a organização ativa passa a ser "Cliente Beta"
```

### CA-50: Trocar o tema pela paleta

```gherkin
Dado o tema "Claro"
Quando a conta escolhe "Tema: Escuro" na paleta
Então a página passa para o tema escuro, como o item Tema do menu da conta faz
```

### CA-51: A paleta sem organização ativa

```gherkin
Dado uma conta sem organização
Quando ela abre a paleta e digita "contr"
Então a paleta não tem Tarefas, Membros, Convites, Nova tarefa nem Convidar pessoa
E não mostra o grupo "Tarefas"
```

### CA-52: Atalho C cria tarefa

```gherkin
Dado /tasks aberta, com o foco fora de qualquer campo
Quando a conta aperta C
Então /tasks/new abre
```

### CA-53: Atalho C não dispara num campo

```gherkin
Dado o foco no campo de busca de /tasks
Quando a conta digita "c"
Então o campo recebe "c" e a página não muda
```

### CA-54: Lista de atalhos

```gherkin
Dado uma página do shell, com o foco fora de qualquer campo
Quando a conta aperta ?
Então abre a lista de atalhos com ⌘K/Ctrl+K, C, ? e ⌘B/Ctrl+B, cada um com o que faz
```

### CA-55: Confirmar o email leva aos primeiros passos

```gherkin
Dado a conta "owner" da organização "Minha organização", com sessão e o email não verificado
Quando ela abre o link do email de verificação e clica em "Confirmar email"
Então ela vai para a etapa Organização dos primeiros passos
E o campo "Nome da organização" vem com "Minha organização"
```

### CA-56: Confirmar o email sem ser owner

```gherkin
Dado uma conta com sessão e o email não verificado, "member" da organização ativa
Quando ela confirma o email
Então ela vai para /account?notice=email-verified, como hoje
```

### CA-57: Etapa Organização

```gherkin
Dado a etapa Organização
Quando a conta troca o nome para "Acme Ltda" e clica em "Continuar"
Então a organização passa a se chamar "Acme Ltda"
E a etapa Convites aparece, com "Organização" marcada como feita na trilha
```

### CA-58: Etapa Organização com o nome vazio

```gherkin
Dado a etapa Organização
Quando a conta apaga o nome e clica em "Continuar"
Então a etapa mostra "Informe o nome da organização" abaixo do campo
E a organização não muda
```

### CA-59: Etapa Convites com dois emails

```gherkin
Dado a etapa Convites da conta "owner"
Quando ela escreve "bruno@acme.com.br, carla@acme.com.br", escolhe o papel "Membro" e clica em "Enviar convites"
Então a organização tem dois convites pendentes, para os dois emails, com o papel "Membro"
E a etapa Primeira tarefa aparece
```

### CA-60: Etapa Convites com um email inválido

```gherkin
Dado a etapa Convites
Quando a conta escreve "bruno@acme.com.br, carla@" e clica em "Enviar convites"
Então a etapa mostra "Confira os emails: carla@" abaixo do campo
E nenhum convite é enviado
```

### CA-61: Etapa Convites com mais de 10 emails

```gherkin
Dado a etapa Convites
Quando a conta escreve 11 emails válidos e clica em "Enviar convites"
Então a etapa mostra "Convide até 10 pessoas de cada vez" abaixo do campo
E nenhum convite é enviado
```

### CA-62: Pular os convites

```gherkin
Dado a etapa Convites
Quando a conta clica em "Pular por agora"
Então a etapa Primeira tarefa aparece e nenhum convite é enviado
```

### CA-63: Etapa Primeira tarefa

```gherkin
Dado a etapa Primeira tarefa
Quando a conta escreve "Revisar o contrato do fornecedor" e clica em "Criar tarefa"
Então a tarefa é criada na organização ativa
E a página dela abre com o aviso "Tarefa Revisar o contrato do fornecedor criada"
```

### CA-64: Pular a primeira tarefa

```gherkin
Dado a etapa Primeira tarefa
Quando a conta clica em "Pular por agora"
Então /tasks abre
```

### CA-65: Primeiros passos sem JavaScript

```gherkin
Dado o navegador sem JavaScript, na etapa Organização
Quando a conta envia o nome "Acme Ltda", depois "Pular por agora" nos convites e depois cria a tarefa "Agendar reunião"
Então a organização se chama "Acme Ltda" e a tarefa "Agendar reunião" existe
```

### CA-66: Voltar à etapa anterior

```gherkin
Dado a etapa Convites
Quando a conta clica em "Voltar"
Então a etapa Organização aparece, com o nome atual da organização no campo
```

### CA-67: Cartão de primeiros passos

```gherkin
Dado a conta "owner" da organização ativa "Acme Ltda", sem outros membros, sem convites e sem tarefas
Quando ela abre /tasks no computador
Então o menu lateral mostra o cartão "Primeiros passos" com "1 de 3" e "Falta: convidar o time"
E o cartão leva à etapa Convites
```

### CA-68: Cartão some quando tudo está feito

```gherkin
Dado a organização ativa renomeada, com um convite pendente e uma tarefa
Quando a conta "owner" abre /tasks
Então o menu lateral não mostra o cartão "Primeiros passos"
```

### CA-69: Fechar o cartão

```gherkin
Dado o cartão "Primeiros passos" no menu lateral
Quando a conta clica em "Fechar primeiros passos" e recarrega a página
Então o cartão não aparece
```

### CA-70: Cartão fechado vale só para a organização

```gherkin
Dado o cartão fechado na organização "Acme Ltda"
Quando a conta troca para "Pessoal", da qual é "owner" e onde falta alguma etapa
Então o cartão "Primeiros passos" aparece
```

### CA-71: Cartão só para o owner

```gherkin
Dado a conta "admin" da organização ativa, sem tarefas
Quando ela abre /tasks
Então o menu lateral não mostra o cartão "Primeiros passos"
```

### CA-72: O design cobre os cenários e os estados

```gherkin
Dado o layout novo desenhado no arquivo "andaime-ai"
Quando o verificador confere os frames contra este spec.md
Então cada cenário de CA-01 a CA-71, o CA-73, o CA-74 e o CA-75, que mostra uma tela tem um frame que o mostra, e os frames de Premissas, Design no Figma, existem, no computador, no celular e no modo Dark
```

### CA-75: Voltar às tarefas no celular

```gherkin
Dado a página de uma tarefa, numa janela de 390 de largura
Quando a página carrega
Então o link "Voltar às tarefas" aparece no alto do conteúdo, com pelo menos 44px de altura
E ele tem uma seta para a esquerda antes do texto e leva a /tasks
E "Editar" e "Excluir" têm pelo menos 44px de altura
E /tasks/new mostra "Voltar às tarefas", e /organizations/new e a aba Membros de uma organização mostram "Voltar às organizações", que leva a /organizations
E /tasks, /organizations, / e /account não mostram link de voltar
E numa janela de 1440 nenhuma dessas páginas mostra o link
```

### CA-73: Enviar a foto pelo botão do avatar do cabeçalho

```gherkin
Dado uma conta sem foto
Quando ela abre a aba Perfil, em /account
Então o avatar ao lado do nome dela, no cabeçalho, tem o botão "Enviar foto" sobre o canto
E a aba não tem o card "Foto"
E acionar o botão abre a escolha do arquivo
```

### CA-74: Trocar ou remover a foto pelo menu do avatar

```gherkin
Dado uma conta com foto
Quando ela aciona "Alterar foto", sobre o avatar do cabeçalho
Então um menu abre com "Trocar foto" e "Remover"
E escolher "Remover" tira a foto, e o botão do avatar volta a ser "Enviar foto"
```
