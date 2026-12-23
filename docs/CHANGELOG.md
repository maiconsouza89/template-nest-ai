# Changelog

## Não lançado

### 2026-12-23 — Três jornadas com o web, a API e o banco de verdade

Última entrega da spec `008-performance-dos-testes`. O código dos dois apps não muda.

- **`pnpm test:journey`** roda o build de produção do web e o da API juntos, com PostgreSQL, Mailpit e RustFS em containers só das jornadas, e percorre três fluxos no navegador: o cadastro com a confirmação do email, o convite enviado e aceito e a criação e conclusão de uma tarefa. Não usa o banco, o email nem o bucket de desenvolvimento, e remove tudo no fim. O comando entra nos checks da entrega. Veja [Jornadas](web/reference/testes.md#jornadas).
- **`Test (journey)`** é o job novo do CI, exigido por `CI passed`. Ele roda também quando só um dos apps muda. Veja [Entrega](reference/entrega.md#jornadas).

Documentos: [Testes do web](web/reference/testes.md#jornadas) · [Entrega](reference/entrega.md#jornadas) · [Monorepo](reference/monorepo.md#tasks) · [Glossário](glossario.md)

### 2026-12-23 — Uma prova por regra nos testes do login, do cadastro e dos primeiros passos

Limpeza da autenticação, da spec `008-performance-dos-testes`. Só os testes e a documentação do web mudam.

- **55 e2e a menos.** A área do login, do cadastro, da senha, da sessão e dos primeiros passos passa de 155 para 100 testes e2e, e o web inteiro, de 514 para 459. Saiu o que outro teste já prova ou passou a provar no Vitest, e a quebra de cada regra no código faz falhar a prova que ficou. Ficam o caminho feliz de cada ação, um erro por formulário, a sessão entre as páginas, os Server Components assíncronos, o layout, a página sem JavaScript e todas as leituras do axe. Veja [O que vai em cada camada](web/reference/testes.md#o-que-vai-em-cada-camada).
- **As ações do login, do logout, do cadastro, da senha, da confirmação do email e das três etapas ganharam testes no Vitest**, com o sucesso e cada recusa da API. Oito formulários dessas páginas ganharam um teste de componente. Veja [Server Actions](web/reference/testes.md#server-actions).
- **Cinco funções de apoio dos e2e saíram**, porque nenhum teste as usa mais.

Documentos: [Testes do web](web/reference/testes.md) · [Páginas de conta](web/reference/paginas-de-conta.md#testes) · [Sessão](web/reference/sessao.md#testes) · [Primeiros passos](web/reference/primeiros-passos.md#testes)

### 2026-12-23 — Menos e2e nas organizações, com uma prova por regra

Entrega da spec `008-performance-dos-testes`. Só os testes e a documentação do web mudam.

- **42 e2e retirados** dos 174 da área de organizações, do convite e da organização ativa; ficam 132. Cada regra deles continua provada, no Vitest ou em outro e2e, e cada prova foi vista falhar com a regra quebrada. Nenhuma leitura do axe saiu. Veja a regra em [O que vai em cada camada](web/reference/testes.md#o-que-vai-em-cada-camada).
- **As ações de aceitar um convite e de escolher a organização ativa ganharam testes no Vitest**, com o sucesso e cada recusa da API. Veja [Server Actions](web/reference/testes.md#server-actions).

Documentos: [Testes do web](web/reference/testes.md) · [Organizações no web](web/reference/organizacoes.md) · [Organização ativa](web/reference/organizacao-ativa.md) · [Páginas de conta](web/reference/paginas-de-conta.md)

### 2026-12-23 — Menos testes e2e repetidos na área da conta

Limpeza da conta, da spec `008-performance-dos-testes`. Só os testes e a documentação do web mudam.

- **A área da conta passa de 70 para 44 testes e2e.** Os 26 que saíram repetiam uma regra que outro teste já provava ou passou a provar. Ficam no navegador o caminho feliz de cada ação, um erro por formulário e o que só existe ali, segundo a regra de [O que vai em cada camada](web/reference/testes.md#o-que-vai-em-cada-camada).
- **Cinco componentes da conta ganharam teste no Vitest**: as abas, o formulário do nome, o botão da foto, o formulário da senha e o diálogo de exclusão. Nenhum deles tinha um spec próprio.
- **Cada regra foi quebrada de propósito no código, e o teste que ficou falhou.** Foi assim que um dos testes retirados se mostrou vazio: o que conferia que a aba Perfil não pede o JavaScript passava também com o aviso na tela. Veja o item **Sem JavaScript, o que chega por streaming fica escondido**, em [Testes do web](web/reference/testes.md#e2e).

Documentos: [Páginas de conta](web/reference/paginas-de-conta.md#testes) · [Testes do web](web/reference/testes.md#server-actions)

### 2026-12-23 — Uma prova por regra nos testes das tarefas

Limpeza das tarefas, da spec `008-performance-dos-testes`. Só os testes e a documentação do web mudam.

- **26 e2e a menos.** A área de tarefas passa de 93 para 67 testes e2e. Saiu o que outro teste já prova ou passou a provar no Vitest, e a quebra de cada regra no código faz falhar a prova que ficou. Ficam o caminho feliz de cada ação, um erro por formulário, os Server Components assíncronos, o foco, o layout, a página sem JavaScript e todas as leituras do axe. Veja [O que vai em cada camada](web/reference/testes.md#o-que-vai-em-cada-camada).
- **Criar e excluir uma tarefa no Vitest.** As duas Server Actions ganham `actions.spec.ts`, com o sucesso, cada recusa da API e a sessão recusada. Os formulários de criar e de editar ganham um teste de componente. Veja [Server Actions](web/reference/testes.md#server-actions).

Documentos: [Testes do web](web/reference/testes.md) · [Tarefas](web/reference/tarefas.md)

### 2026-12-23 — Uma prova por regra nos testes do web e cada tela lida uma vez pelo axe

Terceira entrega da spec `008-performance-dos-testes`. Só os testes e a documentação do web mudam.

- **O que vai em cada camada.** O web passa a seguir a regra "uma regra, uma prova", que era só da API: o e2e fica com o caminho feliz de cada ação, um erro por formulário e o que só existe no navegador; as outras variações vão para o Vitest. Uma Server Action não precisa mais de um e2e para cada resposta. Veja [O que vai em cada camada](web/reference/testes.md#o-que-vai-em-cada-camada).
- **Leituras repetidas do axe retiradas.** O axe lia 332 combinações de página, estado, tema e largura em 375 leituras; agora lê as mesmas 332, uma vez cada. Cada página tem um arquivo dono. Veja [Acessibilidade](web/reference/testes.md#acessibilidade).
- **Um teste instável corrigido.** O do menu no tema Escuro, a 390px, falhava às vezes no CI, porque o axe lia as cores do painel no começo do fade. O `animationsEnd()` agora espera também a transição que ainda não começou, e a correção vale para toda leitura do axe. Um contraste ruim de verdade continua reprovando, e um teste novo prova isso.

Documentos: [Testes do web](web/reference/testes.md) · [Arquitetura do web](web/reference/arquitetura.md) · [Shell](web/reference/shell.md)

### 2026-12-22 — Login direto nos e2e do web e três workers locais

Segunda entrega da spec `008-performance-dos-testes`. Só os testes do web mudam.

- **O `signIn()` dos e2e é um atalho.** Ele abre a sessão na API falsa e grava os mesmos cookies que o formulário de login deixa, o da sessão e o da organização ativa. Os testes que provam o login, a sessão e a escolha da organização ativa entram pelo formulário, com o `signInWithForm()`. Veja [Entrar com uma conta](web/reference/testes.md#entrar-com-uma-conta).
- **Três workers na máquina local**, sem configurar nada, cada um com o seu servidor do web e a sua API falsa. No CI continua 1 worker por parte.
- **Portas.** Uma execução ocupa de 3901 a 3903 e de 4901 a 4903. `E2E_WORKERS` muda o número de workers, e `E2E_WEB_PORT` e `E2E_FAKE_API_PORT` passam a dar a primeira porta de cada faixa. Para uma segunda worktree, use `E2E_WEB_PORT=3911 E2E_FAKE_API_PORT=4911`, no lugar do par 3902 e 4902. Veja [Testes do web](web/reference/testes.md#e2e).
- **Dois testes instáveis corrigidos**, que falhavam às vezes com a máquina ocupada. O do botão de fechar do cartão de primeiros passos, no celular, media o botão durante a animação do menu, e agora espera o fim dela. O da edição de uma tarefa preenchia a descrição antes de o React assumir o formulário, e agora espera por ele.

Documentos: [Testes do web](web/reference/testes.md) · [Configuração do web](web/reference/configuracao.md) · [Monorepo](reference/monorepo.md)

### 2026-12-22 — E2e do CI em quatro partes do web e um job da API

Primeira entrega da spec `008-performance-dos-testes`. Só o CI muda; nenhum teste muda.

- **Quatro partes do e2e do web.** O job `Test (e2e)` dá lugar a `Test (e2e web 1/4)` a `Test (e2e web 4/4)`, que rodam ao mesmo tempo, cada uma com uma parte dos arquivos (`--shard` do Playwright) e 1 worker. O nome do job diz qual parte falhou, e uma que falha não cancela as outras. Veja [Entrega](reference/entrega.md#partes-do-e2e-do-web).
- **Um job do e2e da API**, `Test (e2e api)`, que não instala navegador.
- `CI passed` continua a única verificação a exigir nas regras da branch, e cobre todas as partes.

Documentos: [Entrega](reference/entrega.md) · [Testes do web](web/reference/testes.md#no-ci) · [Glossário](glossario.md)

### 2026-12-21 — Layout moderno: quinta rodada de correções do gate final

Quinta rodada de correções do gate final da spec `007-layout-moderno`. Só o web muda, e o computador fica como estava.

- **O zoom dos diálogos de recorte** ("Recortar a foto" e "Recortar o logo") tem um toque de 44px no celular, no traço e no polegar, sem mudar o desenho; o teclado e o arrasto continuam iguais. Veja [Componentes](web/reference/componentes.md#o-que-o-template-mudou), `slider.tsx`.
- **Fora do shell:** **Tentar de novo**, da página de erro, e **Voltar ao início**, da página não encontrada, têm 44px no celular, e o logo, um toque de 44px em volta dos 28px dele.
- **A varredura do celular** abre também os dois diálogos de recorte, o menu do logo, a lista de atalhos, **Carregar mais**, o menu com o cartão de primeiros passos, a paleta com "Nenhum resultado.", os dois `Select` da tarefa e o de papel do convite, mais estados com o email não confirmado e com a API fora do ar (`database-down` e `offline`) e a página de um endereço que não existe; roda tudo a 390px e a 767px, e sem o modo `serial`: um teste que falha não esconde os seguintes. Veja [Shell](web/reference/shell.md#celular).

Documentos: [Shell](web/reference/shell.md) · [Componentes](web/reference/componentes.md)

### 2026-12-21 — Layout moderno: quarta rodada de correções do gate final

Quarta rodada de correções do gate final da spec `007-layout-moderno`, com a varredura de todo controle do shell a 390px. Só o web muda, e o computador fica como estava.

- **Reenviar**, no aviso "Confirme seu email" da aba Perfil, com 44px no celular.
- **Lista de organizações no celular:** **Criar organização** com 44px, e o item inteiro abre a organização, com o nome como o único link (`stretched`, no `OrganizationName`). A classe do link que cobre o item, `STRETCHED_LINK`, passa para `src/components/navigation/stretched-link.ts`, e o link da tarefa também a usa. Veja [Organizações no web](web/reference/organizacoes.md#lista).
- **Estados vazios, menus, listas de um `Select`, calendário e menu lateral com 44px no celular**, cada um num lugar: o `EmptyContent`, o `DropdownMenuContent`, o `SelectContent`, o `Calendar` e o `SidebarMenuButton` do shadcn/ui. Também os links de uma lista num alerta, como a dos erros de um formulário (no `Alert`), o **Ir para a conta** sozinho numa linha (`ALERT_LINK`), **Ver as tarefas** da tarefa não encontrada, **Criar organização** de quem não tem organização e o link **Transferir a propriedade** do diálogo de sair. O botão de fechar de um diálogo, o da foto e do logo e o de mostrar a senha passam a ter o toque de 44px exatos, contados da caixa de dentro da borda. Veja [Componentes](web/reference/componentes.md#o-que-o-template-mudou).
- **Varredura do celular**, `test/e2e/mobile-sweep.e2e-spec.ts`: abre a 390px toda página do shell, com os menus, os diálogos e os estados, e falha com o controle de toque abaixo de 44px. Veja [Shell](web/reference/shell.md#celular).

Documentos: [Shell](web/reference/shell.md) · [Componentes](web/reference/componentes.md) · [Organizações no web](web/reference/organizacoes.md) · [Tarefas no web](web/reference/tarefas.md)

### 2026-12-20 — Layout moderno: terceira rodada de correções do gate final

Terceira rodada de correções do gate final da spec `007-layout-moderno`. Só o web muda, e o computador fica como estava.

- **Formulários e diálogos com 44px no celular.** Cada campo e cada botão dos formulários de `/tasks/new`, da edição da tarefa e de `/organizations/new`, e dos diálogos do shell, tem 44px de altura abaixo de 768px. A regra fica num lugar por tipo de controle: no `Field` do shadcn/ui, para os campos (o `input`, o grupo em volta de um, o botão de um `Select` e o de uma data); no `DialogFooter` e no `AlertDialogFooter`, para os botões dos diálogos; e no `FormActions`, componente novo de `src/components/form/`, para os botões do fim do formulário de uma página. O botão de fechar do canto de um diálogo ganha uma área de toque de 44px. Veja [Componentes](web/reference/componentes.md#o-que-o-template-mudou).
- **A borda dos botões `outline` no tema Claro.** O `buttonVariants` passa as classes pelo `cn()`, e os links com a cara de botão, como **Editar**, **Cancelar** da edição da tarefa e o da organização não encontrada, voltam a ter a borda. Veja [Componentes](web/reference/componentes.md#o-que-o-template-mudou).
- **Testes.** O e2e do CA-23 ganha os formulários de tarefa e de organização a 390, e outro confere os campos, os botões e o botão de fechar de um diálogo; um e2e confere a borda de **Editar** e **Cancelar** no tema Claro, e um unitário, a fusão do `buttonVariants`. O unitário do `TaskHeader` deixa de citar o CA-03.

Documentos: [Componentes](web/reference/componentes.md) · [Shell](web/reference/shell.md) · [Tarefas no web](web/reference/tarefas.md) · [Organizações no web](web/reference/organizacoes.md)

### 2026-12-20 — Layout moderno: segunda rodada de correções do gate final

Segunda rodada de correções do gate final da spec `007-layout-moderno`. Só o web muda.

- **Link de voltar em toda página abaixo de uma seção, no celular.** O `PageBar` mostra, no alto do conteúdo e antes das ações, o link de voltar à seção, com a seta `chevron-left` e 44px de altura, a partir do primeiro item do breadcrumb, que ganha o campo `back` com o texto: **Voltar às tarefas** em `/tasks/new` e na página da tarefa, **Voltar às organizações** em `/organizations/new` e nas abas da organização. O Início, as listas e a conta não têm o link. O `TaskBackLink` da rodada anterior sai. Veja [Shell](web/reference/shell.md#link-de-voltar-no-celular).
- **Editar e Excluir com 44px no celular**, na página da tarefa. Veja [Tarefas no web](web/reference/tarefas.md#leitura).
- **Botão da paleta "Buscar…".** O rótulo encurta para caber ao lado do atalho, que volta a "Ctrl+K" fora do macOS, no `Kbd` do Figma; o "Ctrl K" estreito da rodada anterior sai. Veja [Shell](web/reference/shell.md#paleta-de-comandos).
- **"Nenhum resultado." anunciado** na região viva da paleta, com a busca e o erro. Veja [Shell](web/reference/shell.md#buscar-tarefas).
- **Testes.** O e2e do CA-75 abre cada página já a 390 e cobre o link de voltar em todas, a seta, os 44px de Editar e Excluir, as páginas sem o link e a 1440; unitários do link no `PageBar` e do anúncio de "Nenhum resultado.".

Documentos: [Shell](web/reference/shell.md) · [Componentes](web/reference/componentes.md) · [Tarefas no web](web/reference/tarefas.md) · [Organizações no web](web/reference/organizacoes.md) · [Criar uma página](web/how-to/criar-uma-pagina.md) · [Glossário](glossario.md)

### 2026-12-20 — Layout moderno: correções do gate final

Correções pedidas no gate final da spec `007-layout-moderno`. Só o web muda.

- **A linha inteira da tabela de tarefas abre a tarefa**, também ao clicar no nome ou no avatar do Responsável e no avatar do Autor, que continuam mostrando o tooltip ao passar o ponteiro e no foco do teclado. Veja [Tarefas no web](web/reference/tarefas.md#tabela-e-lista-do-celular).
- **Voltar às tarefas no celular.** A página da tarefa ganha, abaixo de 768px, o link **Voltar às tarefas** no alto do conteúdo, antes de **Editar** e **Excluir**, com 44px de altura; no computador, o caminho de volta continua sendo o breadcrumb. Veja [Tarefas no web](web/reference/tarefas.md#barra-da-página).
- **Botão da paleta inteiro.** Fora do macOS, o atalho do botão **Buscar ou executar…** aparece como "Ctrl K", num `Kbd` mais estreito, e o rótulo deixa de ser cortado no menu lateral. Veja [Shell](web/reference/shell.md#paleta-de-comandos).
- **Busca da paleta para leitor de tela.** "Buscando tarefas…" e o erro da busca são anunciados por um `role="status"`, sem repetir a cada tecla. Veja [Shell](web/reference/shell.md#buscar-tarefas).
- **Rotas bloqueantes.** O [ADR 0027](adr/0027-servir-como-rota-bloqueante-as-paginas-que-mostram-dados-da-api-sem-javascript.md) substitui o 0024 e cobre as três rotas bloqueantes de hoje: a área da organização, a área da conta e `/getting-started`. Veja [Arquitetura](web/reference/arquitetura.md#rota-bloqueante).
- **Primeiros passos sem JavaScript.** O cartão do menu lateral não aparece sem JavaScript, e a página `/getting-started` continua funcionando; a referência passa a dizer isso. Veja [Primeiros passos](web/reference/primeiros-passos.md#sem-javascript).
- **Testes.** O e2e do CA-11 clica no nome e no avatar do Responsável e no avatar do Autor; e2e novo do CA-75, no celular e no computador; e2e do botão da paleta, no macOS e fora dele; unitário do anúncio da busca da paleta.

Documentos: [Tarefas no web](web/reference/tarefas.md) · [Shell](web/reference/shell.md) · [Primeiros passos](web/reference/primeiros-passos.md) · [Arquitetura](web/reference/arquitetura.md) · [ADR 0027](adr/0027-servir-como-rota-bloqueante-as-paginas-que-mostram-dados-da-api-sem-javascript.md) · [`apps/web/AGENTS.md`](../apps/web/AGENTS.md)

### 2026-12-19 — Layout moderno: a moldura do shell, a barra da página, os toasts, a paleta de comandos e os primeiros passos

O web ganha o layout do redesign, desenhado antes no arquivo Figma `andaime-ai`. No computador, o menu lateral fica sobre uma moldura e a página num painel, com uma barra própria: o breadcrumb, da seção à página, e as ações dela. As páginas de conta passam a um molde de duas metades, com o painel da marca. Os avisos de sucesso viram toasts, uma paleta de comandos (⌘K ou Ctrl+K) vai a qualquer página, busca tarefas e troca a organização e o tema, e a confirmação do email leva o `owner` aos primeiros passos. A spec é a `.mass-spec/007-layout-moderno/spec.md`.

Só o web muda: a API, o contrato, as variáveis de ambiente e o banco ficam como estavam. **Há duas dependências novas no web**, `sonner` 2.0.8 e `cmdk` 1.1.1, que entram com os componentes `sonner` e `command` do shadcn/ui; o `cmdk` traz, como dependências dele, quatro pacotes `@radix-ui/*`, que o web não importa. A decisão e as alternativas estão no [ADR 0026](adr/0026-usar-sonner-nos-toasts-e-cmdk-na-paleta-de-comandos.md). Rode `pnpm install`.

- **Moldura e painel.** O `Sidebar` na variante `inset`, sobre a moldura, e a página num painel de cantos arredondados, a 8px da janela, com os tokens novos `--shell-frame` e `--shell-panel` em `globals.css`: no tema Escuro, o painel é o mais claro. A barra do topo com o nome da seção (`SectionTitle`) sai; no celular, fica a barra com o botão do menu e a organização ativa. Veja [Shell](web/reference/shell.md#moldura-e-painel) e [Tema](web/reference/tema.md#moldura-e-painel).
- **Barra e corpo da página.** Componentes novos em `src/components/layout/`: o `PageBar`, com o botão de recolher o menu, o breadcrumb (o `Breadcrumb` do shadcn/ui, com "/") e as ações, que no celular ficam numa linha no alto do conteúdo; e o `PageBody`, com a largura do tipo da página, até 1240px numa lista ou numa leitura e até 760px num formulário. Toda página do shell os usa. Um item longo do breadcrumb é cortado com reticências, e a seção nunca. O `SidebarToggle` e a leitura do cookie `sidebar_state` passam para `src/components/layout/`, e o script inline, para `src/lib/inline-script.tsx`, que o script do tema também usa. Veja [Componentes](web/reference/componentes.md#barra-e-corpo-da-página) e [Criar uma página](web/how-to/criar-uma-pagina.md).
- **Áreas sem layout.** A área de uma organização e a área da conta perdem o `layout.tsx`: cada página de aba monta a barra, o corpo, o cabeçalho e as abas pelo `OrganizationTab` e pelo `AccountTab`, e continua bloqueante, com `instant = false`. O cabeçalho das duas é o `AreaHeader`, com o avatar de 64px, e as abas são sublinhadas, de 36px no computador e 44px no celular. Veja [Arquitetura](web/reference/arquitetura.md#rota-bloqueante).
- **Foto e logo pelo avatar.** O envio sai de cima do campo Nome e vai para um botão redondo sobre o canto do avatar do cabeçalho, como nas redes sociais: **Enviar foto** sem imagem; **Alterar foto**, com o menu **Trocar foto** e **Remover**, com imagem (e o mesmo para o logo). A nota dos arquivos aceitos é o tooltip do botão, e uma recusa aparece na linha abaixo do nome. Veja [Envio de imagem](web/reference/componentes.md#envio-de-imagem).
- **Cards e Zona de perigo.** Componentes novos: o `SettingsCard`, o card de uma configuração, com o título, os campos e o rodapé com o botão, nas abas Perfil, Segurança e Geral; e a `DangerZone`, com as ações da Zona de perigo como linhas de uma caixa só, de borda destrutiva, no lugar do `DangerCard`. **Encerrar as outras** vai para o rodapé do card Sessões ativas. Veja [Componentes](web/reference/componentes.md#cards-de-configuração).
- **Lista de tarefas.** As abas por status viram chips com a contagem num selo (`StatusChips`), que rolam para o lado no celular. A linha inteira da tabela abre a tarefa, o autor aparece só pelo avatar e, no celular, **Nova tarefa** flutua no canto inferior direito. O primeiro uso oferece **Criar a primeira tarefa** e, a quem pode convidar, **Convidar o time**. O `Person` ganha a prop `email`. Veja [Tarefas no web](web/reference/tarefas.md#lista).
- **Página da tarefa.** Duas colunas, a descrição e as propriedades, uma abaixo da outra numa janela estreita, com **Editar** e **Excluir** na barra da página. Veja [Tarefas no web](web/reference/tarefas.md#tarefa).
- **Membros.** A linha da própria conta mostra o selo "Você", e **Convidar** vai para a barra da página. Veja [Organizações no web](web/reference/organizacoes.md#aba-membros).
- **Alvos de 44px no celular.** Os controles das tarefas, das abas e da aba Membros, os botões dos cards e da Zona de perigo e o botão do menu.
- **Molde de duas metades.** As sete páginas de conta envolvem o conteúdo no `AuthFrame`, de `features/shell/`: a partir de 900px, o painel da marca à esquerda e a coluna à direita. O `layout.tsx` de `(auth)/` sai. O link para a outra página fica no alto da coluna (`AuthSwitch`), **Esqueci a senha** vai para a linha do rótulo Senha (prop nova `labelEnd` do `FieldFrame`), e os campos e o botão principal têm 44px. Veja [Páginas de conta](web/reference/paginas-de-conta.md#o-molde-de-duas-metades).
- **Mostrar a senha.** Todo campo de senha tem o botão **Mostrar senha**, o `PasswordInput`, que só aparece com JavaScript. Sair de um campo com o Tab para um link passa a conferir o campo: só um link sob o ponteiro evita a checagem. Veja [Componentes](web/reference/componentes.md#mostrar-a-senha).
- **Toasts.** Um aviso de sucesso de uma página do shell aparece num toast, no canto inferior direito, por 5 segundos, e sai da URL depois de mostrado: recarregar não o repete. Sem JavaScript, fica no alerta da página, num `<noscript>`. Um erro continua num alerta. Componentes novos `NoticeToast` e `NoticeToaster`, em `src/components/feedback/`, sobre o `Toaster` do shadcn/ui, editado à mão para usar o tema do web. As páginas de conta, fora do shell, continuam com alertas. Veja [Componentes](web/reference/componentes.md#toast).
- **Paleta de comandos.** Feature nova `command-palette`: o botão **Buscar ou executar…** no menu lateral e ⌘K ou Ctrl+K abrem a paleta, com "Ir para" e "Ações" conforme a organização ativa e o papel, a busca das cinco tarefas mais novas com o texto no título, a troca de organização e de tema. Os atalhos C, para uma tarefa nova, e ?, para a lista de atalhos, valem fora de um campo. A busca é a Server Action nova `searchTasksAction`, do fluxo `tasks/search/`. O `canInvite()` passa para `src/lib/organization-roles.ts`, e o `switchDestination()`, para `src/lib/session/`. Componentes novos do shadcn/ui: `Command` e `Kbd`, editados à mão. Veja [Shell](web/reference/shell.md#paleta-de-comandos) e [Adicionar um item à paleta](web/how-to/adicionar-um-item-a-paleta.md).
- **Primeiros passos.** Feature nova `onboarding` e rota nova, bloqueante, `/getting-started`, para o `owner` da organização ativa: as etapas Organização, Convites (até 10 emails de uma vez) e Primeira tarefa, as duas últimas com **Voltar** e **Pular por agora**, todas funcionando sem JavaScript. Confirmar o email leva o `owner` a ela; quem não é `owner` continua indo à conta. No menu lateral, o cartão **Primeiros passos** mostra "`<N>` de 3" e leva à etapa que falta; fechá-lo grava o cookie novo `__Host-Http-getting-started-closed`, por organização. O progresso sai dos dados da organização, sem nada guardado. Os caminhos das etapas ficam em `src/lib/navigation.ts`, que passa a guardar também os caminhos que mais de uma feature monta. Veja [Primeiros passos](web/reference/primeiros-passos.md).
- **Testes.** Unitários novos dos componentes de `layout/`, `feedback/` e `navigation/`, do `PasswordInput`, da paleta, da busca e dos primeiros passos, e das Server Actions `searchTasksAction` e `closeGettingStartedAction`. E2e novos `shell-layout`, `auth-layout`, `password-visibility`, `tasks-layout`, `task-detail-layout`, `toasts`, `organization-account-layout`, `mobile-targets`, `command-palette`, `getting-started` e `getting-started-card`. A API falsa aceita `author` em `POST /__tasks`, e `test/e2e/support.ts` ganha os helpers dos toasts, do botão do avatar e da lista de tarefas. Veja [Testes do web](web/reference/testes.md).

Documentos: [Shell](web/reference/shell.md) · [Componentes](web/reference/componentes.md) · [Primeiros passos](web/reference/primeiros-passos.md) · [Páginas de conta](web/reference/paginas-de-conta.md) · [Tarefas no web](web/reference/tarefas.md) · [Organizações no web](web/reference/organizacoes.md) · [Tema](web/reference/tema.md) · [Organização ativa](web/reference/organizacao-ativa.md) · [Arquitetura do web](web/reference/arquitetura.md) · [Testes do web](web/reference/testes.md) · [Criar uma página](web/how-to/criar-uma-pagina.md) · [Adicionar um item à navegação](web/how-to/adicionar-um-item-a-navegacao.md) · [Adicionar um item à paleta](web/how-to/adicionar-um-item-a-paleta.md) · [ADR 0026](adr/0026-usar-sonner-nos-toasts-e-cmdk-na-paleta-de-comandos.md) · [Glossário](glossario.md)

### 2026-12-18 — Upload do redesign: a foto da conta e o logo da organização

A última fatia do redesign. A conta envia a própria foto, e um `owner` ou `admin` envia o logo da organização, escolhendo no web, num diálogo de recorte, a parte da imagem que aparece. Toda foto e todo logo aparecem onde a conta ou a organização aparece, com as iniciais quando não há imagem ou ela não carrega. A API ganha um armazenamento de arquivos compatível com S3, em todos os ambientes: o RustFS no Docker Compose e nos testes, e AWS S3, Cloudflare R2 ou outro serviço compatível em produção. O fluxo foi desenhado antes no arquivo Figma `andaime-ai`. A spec é a `.mass-spec/006-upload-redesign/spec.md`.

**Há sete variáveis de ambiente novas e obrigatórias na API**, sem as quais ela não sobe: `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_PUBLIC_URL`, `S3_FORCE_PATH_STYLE`, `S3_ACCESS_KEY_ID` e `S3_SECRET_ACCESS_KEY`. O `.env.example` traz os valores do RustFS local; copie-os para o `apps/api/.env`. As credenciais vêm só dessas variáveis, nunca das `AWS_*`. **Há migration nova**, `add_image_keys`, com as colunas anuláveis `users.photo_key` e `organizations.logo_key`: rode `pnpm db:migrate`. **Rode `docker compose up -d --wait`** para subir o RustFS e criar o bucket. O contrato da API só ganha campos e rotas: nada quebra.

- **Armazenamento.** Módulo de infraestrutura novo, `apps/api/src/storage/`, sobre o `@nestjs/storage` 1.0.0 com o `S3Disk` (5 s por tentativa, 3 tentativas). O bucket é de leitura pública e guarda só as imagens, sob chaves com UUID aleatório (`photos/<uuid>.webp`, `logos/<uuid>.webp`) e cache eterno; o banco guarda só a chave, e a resposta leva a URL a partir de `S3_PUBLIC_URL`. A decisão está no ADR 0025.
- **Tratamento da imagem.** A API aceita JPEG, PNG e WebP, conferidos pelos bytes, de até 2 MB e 25 megapixels, e grava sempre um WebP de 256×256, sem os metadados da original, com o `sharp`: a foto cortada no centro, o logo inteiro com o fundo transparente. Outro arquivo, inclusive SVG e GIF, responde 422 `invalid_image`, erro novo.
- **Rotas novas.** `PUT /users/me/photo` e `DELETE /users/me/photo`, para a própria conta; `PUT /organizations/:organizationId/logo` e `DELETE /organizations/:organizationId/logo`, para `owner` e `admin`. O arquivo vai no campo `image` de um corpo `multipart/form-data`. As quatro exigem o email verificado. Os dois envios dividem um limite de 10 por minuto por conta.
- **Campos novos.** Toda pessoa das respostas (o usuário, os membros, o autor e o responsável de uma tarefa, quem convidou) ganha `photoUrl`, e toda organização, `logoUrl`: a URL completa, ou `null` sem imagem.
- **Ciclo de vida dos arquivos.** Trocar ou remover a imagem apaga o arquivo antigo depois do commit; excluir a conta apaga a foto dela e o logo das organizações excluídas junto, e excluir a organização apaga o logo. Dois envios ao mesmo tempo deixam uma imagem só. A falha ao apagar vai para o log, com a chave, e não muda a resposta.
- **Falhas do bucket.** Com o bucket fora do ar, o envio responde 503 `storage_unavailable`, erro novo, e nada muda; o resto da API atende, e `/ready` continua pronto. Quando o banco falha depois do envio, o arquivo novo é apagado.
- **Docker Compose.** Serviço novo `rustfs`, `rustfs/rustfs:1.0.7`, com o console em `http://localhost:9001/rustfs/console/`, que cria o bucket e aplica a leitura pública ao subir, pelo entrypoint da própria imagem, com três `configs` do Compose (Docker Compose 2.23.1 ou mais novo). Quem subiu o ambiente antes desta troca roda uma vez `docker compose up -d --wait --remove-orphans`, para tirar o serviço `rustfs-setup` antigo. Portas em `RUSTFS_PORT` e `RUSTFS_CONSOLE_PORT`.
- **Avatar com imagem no web.** O `PersonAvatar` e o `OrganizationAvatar` mostram a foto e o logo, num `<img>` simples, direto do bucket, com o texto alternativo vazio e as iniciais enquanto a imagem carrega ou quando ela falha. O campo Responsável, o Novo proprietário e o diálogo "Escolha a organização" continuam só com texto. O `Avatar` ganha o tamanho `xl`, editado à mão.
- **Envio no web.** Bloco novo `ImageUploadBlock`, em `src/components/image-upload/`, acima do Nome nas abas Perfil e Geral: **Enviar foto** ou **Trocar foto** e **Remover**, a nota "JPEG, PNG ou WebP, até 10 MB.", o erro do arquivo recusado no navegador e a frase sem JavaScript. O diálogo de recorte, sobre a biblioteca nova `react-easy-crop` 6.2.5 e o `Slider` do shadcn/ui, tem a moldura redonda da foto e a quadrada do logo, com o fundo quadriculado; envia o quadrado em WebP, ou PNG no Safari, e mantém a recusa da API aberta nele. Avisos novos "Foto salva", "Foto removida", "Logo salvo" e "Logo removido". A conta sem email verificado vê "Verifique o seu email para enviar uma foto", e o `member`, o logo sem botões. O `DialogError` passa a morar em `src/components/form/`, e o limite do corpo das Server Actions sobe para 2 MB.
- **Timeout das chamadas de imagem no web.** O envio e a remoção da foto e do logo esperam a API por até 20 s (eram 15 s no envio e 5 s na remoção), com `STORAGE_CALL_TIMEOUT_MS`, de `apps/web/src/lib/api/storage-timeout.ts`: acima dos 15 s que a API espera o bucket mudo, para o web ler o 503 `storage_unavailable` e o 204 de uma remoção que valeu. O `README.md` cita o RustFS entre os serviços do `docker compose up`. Veja [Cliente da API](web/reference/cliente-da-api.md#envio-de-arquivo).
- **Testes.** Na API, os e2e sobem um RustFS em container pelo Testcontainers, da mesma versão do Compose; e2e novos `users-photo` e `organizations-logo`, unitários do tratamento e do `ImageStorageService` sobre o `InMemoryDisk`, e o teste de fumaça da imagem de produção envia uma foto. No web, a API falsa aceita as quatro rotas e serve as próprias imagens em `/__images/`, com os controles `PATCH /__organizations`, `POST /__uploads/next` e `GET /__uploads/last` e o `photoUrl` em `PATCH /__accounts`; e2e novos `account-photo`, `organization-logo`, `avatars` e `upload-a11y`, e as Server Actions da foto e do logo testadas também no Vitest.
- **Ajustes depois da verificação.** O alerta dos diálogos de `members/` e do de cancelar um convite passa a se chamar `OrganizationDialogError` (era `DialogError`, o mesmo nome do alerta de `components/form/dialog-error.tsx`), sem mudar o que mostra. O teste de integração do `UsersRepository` ganha a corrida do `setPhotoKey`: duas gravações em transações diferentes leem a chave uma depois da outra, como já tinha o do `setLogoKey`.

Documentos: [Armazenamento](api/reference/armazenamento.md) · [Configurar o armazenamento em produção](api/how-to/configurar-o-armazenamento-em-producao.md) · [ADR 0025](adr/0025-guardar-as-imagens-num-bucket-s3-publico-com-rustfs-local.md) · [Usuários](api/reference/usuarios.md) · [Organizações](api/reference/organizacoes.md) · [Conta](api/reference/conta.md) · [Tarefas](api/reference/tarefas.md) · [Configuração](api/reference/configuracao.md) · [Saúde e encerramento](api/reference/saude.md) · [Pipeline HTTP](api/reference/pipeline-http.md) · [Arquitetura da API](api/reference/arquitetura.md) · [Testes da API](api/reference/testes.md) · [Rodar a imagem de produção](api/how-to/rodar-a-imagem-de-producao.md) · [Componentes](web/reference/componentes.md) · [Páginas de conta](web/reference/paginas-de-conta.md) · [Organizações no web](web/reference/organizacoes.md) · [Cliente da API](web/reference/cliente-da-api.md) · [Configuração do web](web/reference/configuracao.md) · [Testes do web](web/reference/testes.md) · [Shell](web/reference/shell.md) · [Organização ativa](web/reference/organizacao-ativa.md) · [Tarefas no web](web/reference/tarefas.md) · [Arquitetura do web](web/reference/arquitetura.md) · [Começar um projeto a partir do template](how-to/comecar-um-projeto-a-partir-do-template.md) · [Glossário](glossario.md)
- **Testes.** O global setup do RustFS do e2e da API tenta subir o container até 3 vezes, com 30 segundos de espera em cada uma, antes de falhar. Veja [Testes](api/reference/testes.md).

### 2026-12-17 — Conta do redesign: o nome, a troca de senha, as sessões e a exclusão da conta

A conta ganha o que faltava para cuidar de si mesma e passa ao visual do redesign. Toda conta tem um nome, e toda pessoa aparece pelo nome, com o email embaixo. Na API, a conta troca a senha com a sessão aberta, lista e encerra as sessões dela e se exclui, com uma prévia do que a exclusão leva. No web, `/account` vira uma área com as abas Perfil, Segurança e Zona de perigo, e o cadastro pede o Nome no lugar do Nome da organização. O fluxo foi desenhado antes no arquivo Figma `andaime-ai`.

**Quebra o contrato da API**, duas vezes: o cadastro (`POST /auth/register`) passa a exigir `name`, e `organizationName` vira opcional; e o `invitedBy` de um convite passa a poder ser `null`, quando a conta que convidou foi excluída. Toda pessoa das respostas ganha `name`, `null` para a conta sem nome. **Há duas migrations novas:** `add_name_to_users`, a coluna do nome, anulável, e `keep_invitations_of_deleted_accounts`, que torna `invited_by` anulável e troca a chave estrangeira para `ON DELETE SET NULL`. Rode `pnpm db:migrate`.

- **Nome da conta.** Coluna `users.name`, de 1 a 100 caracteres, aparados. Rota nova, `PATCH /users/me`, com `{ name }`, que não exige email verificado. O usuário, os membros, quem convidou e o autor e o responsável de uma tarefa vêm com `name`. As contas que já existiam ficam sem nome até salvarem um.
- **Cadastro.** `name` é obrigatório. Sem `organizationName`, a conta nasce proprietária de "Minha organização". Cada forma do cadastro recusa o campo da outra: enviar `organizationName` e `invitationToken` juntos continua 400 `validation_error`, agora com os erros nos dois campos, e não em `body`.
- **Nome nos emails.** O convite, a remoção e a transferência dizem "Ana Souza (ana@example.com)", ou só o email para a conta sem nome.
- **Trocar a senha.** Rota nova, `POST /users/me/password`, com `{ currentPassword, newPassword }`: 204, a sessão da requisição sob um cookie novo, as outras sessões da conta encerradas e o email "Sua senha foi alterada". A senha atual errada responde 422 `invalid_password`, erro novo. Limite de 10 chamadas por minuto, por conta.
- **Sessões.** Toda sessão aberta grava o user agent, cortado em 512 caracteres, e o IP. `GET /users/me/sessions` lista as sessões vivas, a da requisição primeiro, com o navegador e o sistema lidos do user agent, sem biblioteca. `DELETE /users/me/sessions/:sessionId` encerra uma, e `DELETE /users/me/sessions`, todas menos a da requisição. Erros novos: 400 `current_session` e 404 `session_not_found`. O ID da sessão é o do `@nestjs/authentication`, um SHA-256 em base64url de 43 caracteres.
- **Excluir a conta.** `GET /users/me/deletion` devolve a prévia: as organizações que bloqueiam, em que a conta é a única proprietária com outros membros, e as que são excluídas junto, em que ela é a única integrante. `DELETE /users/me`, com `{ password }`, responde 204: exclui essas organizações com as tarefas delas, tira a conta das outras, encerra as sessões, limpa o cookie e manda o email "Sua conta foi excluída". Com uma organização que bloqueia, responde 409 `sole_owner`, erro novo, sem a lista. É definitiva, sem lixeira. As tarefas ficam sem autor, e os convites que a conta enviou ficam, com `invitedBy: null`, ao contrário de quando ela sai de uma organização. Limite de 10 chamadas por minuto.
- **Feature `account` na API.** Pasta nova, `apps/api/src/account/`, com as rotas de senha, sessões, prévia e exclusão, todas sob `/users/me`. Usa os arquivos públicos de `auth`, `users` e `organizations`; nenhuma feature a importa.
- **Cadastro no web.** Os dois formulários começam pelo campo Nome. O cadastro simples deixa de pedir o Nome da organização.
- **Pessoas no web.** O `Person` passa a ter duas linhas, o nome e o email, com as iniciais de duas letras no avatar, "Sem nome" para a conta sem nome e "Conta excluída" para a que saiu, inclusive em "Convidado por". O Início diz "Olá, `<primeiro nome>`!", e o menu da conta mostra o avatar, o nome e o email. Os seletores de Responsável e de novo proprietário mostram o nome e o email.
- **Área da conta.** `/account` é uma rota bloqueante, como a área da organização, com o cabeçalho (avatar, nome, email e os selos "Email não verificado" e "Administrador do sistema") e uma rota por aba. A página deixa de mostrar o papel "Usuário", e a data passa a `dd/mm/aaaa`.
- **Aba Perfil.** O formulário do Nome, com **Salvar** desabilitado enquanto o nome não muda e o aviso "Perfil salvo"; o email, só para leitura; "Conta criada em `<data>`".
- **Aba Segurança.** `/account/security`: o formulário de trocar a senha, que funciona sem JavaScript, e as sessões ativas, com "Esta sessão", o último acesso relativo e os diálogos **Encerrar** e **Encerrar as outras**. O web passa a repassar à API o `User-Agent` do navegador em toda chamada, cortado em 512 caracteres.
- **Aba Zona de perigo.** `/account/danger`: o cartão **Excluir conta**. Com uma organização que bloqueia, mostra o alerta com o link de cada uma e o botão desabilitado; sem bloqueio, abre o diálogo, que lista as organizações excluídas junto e pede a senha. Depois da exclusão, o login mostra "Sua conta foi excluída".
- **Componentes e arquitetura do web.** `LinkTabs`, em `src/components/navigation/`, serve as abas das duas áreas; o `DangerCard` sai de `organizations` para `src/components/layout/`; a regra do Nome, a da senha nova e o `useFieldValue` passam a morar em `src/lib/form/`; o `FieldSelect` ganha `description`. No tema escuro, o hover da variante `destructive` do botão clareia o texto, para manter o contraste AA: muda o hover dos botões destrutivos de organizações e de tarefas.
- **Testes.** Na API, e2e novos `account-password`, `account-sessions` e `account-deletion`, e casos de integração para a troca condicional do hash e para a corrida da exclusão. No web, a API falsa segue o contrato novo, cria "Minha organização" em todo cadastro simples e ganha `PATCH /__accounts` (nome e papel), `POST /__sessions`, `GET /__sessions` e `"invitedBy": null` em `POST /__invitations`; e2e novos `account-profile`, `account-security`, `account-danger` e `account-a11y`; helpers novos em `test/e2e/support.ts`, como `signUpWithoutOrganization()`, `nameAccount()` e `violationsOnHover()`.

Documentos: [Conta](api/reference/conta.md) · [Usuários](api/reference/usuarios.md) · [Autenticação](api/reference/autenticacao.md) · [Organizações](api/reference/organizacoes.md) · [Tarefas](api/reference/tarefas.md) · [Email](api/reference/email.md) · [Pipeline HTTP](api/reference/pipeline-http.md) · [Autorização](api/reference/autorizacao.md) · [Arquitetura da API](api/reference/arquitetura.md) · [Testes da API](api/reference/testes.md) · [Páginas de conta](web/reference/paginas-de-conta.md) · [Componentes](web/reference/componentes.md) · [Sessão](web/reference/sessao.md) · [Cliente da API](web/reference/cliente-da-api.md) · [Arquitetura do web](web/reference/arquitetura.md) · [Testes do web](web/reference/testes.md) · [Shell](web/reference/shell.md) · [Tarefas no web](web/reference/tarefas.md) · [Organizações no web](web/reference/organizacoes.md) · [Glossário](glossario.md)

### 2026-12-15 — Organização do redesign: a área com abas, transferir a propriedade e excluir a organização

A organização passa ao visual do redesign e ganha o que faltava para administrá-la. No web, a página única dá lugar a uma área com as abas Geral, Membros, Convites e Zona de perigo, com as ações em diálogos, e `/organizations` vira uma tabela. Na API, um `owner` transfere a propriedade a outro membro e exclui a organização, quem é removido e quem recebe a propriedade são avisados por email, e a lista de membros ganha busca. O link do convite deixa de cair na página de erro quando a API está fora do ar (#79). O fluxo foi desenhado antes no arquivo Figma `andaime-ai`, numa task da spec só de design. A spec é a `.mass-spec/004-organizacao-redesign/spec.md`.

**Quebra o contrato da API:** o `invitedBy` de um convite deixa de ser o `id` de quem convidou e passa a ser `{ id, email }`. A lista de membros passa a vir pela entrada na organização, e não pelo cadastro da conta, e o `nextCursor` dela deixa de ser o `userId` do último membro: é um texto opaco, e um `userId` em `?cursor=` responde 400. **Há uma variável de ambiente nova e obrigatória**, `ORGANIZATION_URL`, a página das organizações no front end (`http://localhost:3000/organizations` no `.env.example`): sem ela a API não sobe. **Há migration nova** (`order_members_by_join`), que só cria um índice: rode `pnpm db:migrate`.

- **Transferir a propriedade.** Rota nova, `POST /organizations/:organizationId/transfer`, com `{ userId }`: o membro vira `owner` e quem chamou vira `admin`, numa operação só, sob a trava da organização; os outros `owner`s não mudam. Só um `owner` chama. O alvo que já é `owner` responde 409 `already_owner`, erro novo; o próprio `userId`, 400; quem não é membro, 404 `member_not_found`. Os convites como `admin` de quem transferiu saem, pela regra de rebaixamento.
- **Excluir a organização.** Rota nova, `DELETE /organizations/:organizationId`, 204: qualquer `owner`, sem a aprovação dos outros. É definitiva, sem lixeira, e leva as tarefas, os vínculos e os convites pela cascata do banco. A API não pede o nome: a confirmação é do web. Uma tarefa criada no meio da exclusão responde 404 `organization_not_found`, e não 500.
- **Emails de aviso.** "Você foi removido da `<organização>`", a quem um `owner` ou `admin` remove, e "Você agora é proprietário da `<organização>`", ao novo `owner`, com o link `ORGANIZATION_URL/<id>`. Saem depois do commit, pelo `OrganizationMembershipMailer`; se o envio falha, a falha vai para o log e a mudança vale, com a resposta de sucesso, ao contrário do convite. Quem sai por conta própria não recebe email, nem os membros de uma organização excluída. A remoção passa a responder só depois da tentativa de envio.
- **Listas da API.** `GET /organizations/:organizationId/members` aceita `?q=`, uma parte do email, com a regra da busca das tarefas, agora num schema só, o `searchQuerySchema`, de `http/pagination.ts`. Arquivo novo `member-cursor.ts`. Toda resposta de uma organização traz `memberCount` e `ownerCount`.
- **Área da organização no web.** `/organizations/<id>` passa a ter um cabeçalho comum, com o avatar, o nome e o papel de quem vê num badge, e uma rota por aba: Geral, `/members`, `/invitations`, só para `owner` e `admin`, e `/danger`. A área é uma rota bloqueante, a primeira do web: exporta `instant = false` e lê a organização e as listas fora de `<Suspense>`, para aparecer sem JavaScript; a página "Organização não encontrada" subiu para `(app)/organizations/not-found.tsx`.
- **Diálogos no lugar da URL.** Toda confirmação é um diálogo sobre a página: `?remove=`, `?leave=1`, `?cancelInvitation=` e `?changeRole=` deixam de existir. A recusa da API fica dentro do diálogo, que continua aberto; o sucesso vira um aviso na aba, por `?notice=`. Os diálogos precisam de JavaScript, e sem ele as abas Membros, Convites e Zona de perigo mostram "Para gerenciar a organização, ligue o JavaScript do navegador."
- **Aba Geral.** O formulário do nome, com o botão **Salvar** (antes **Salvar nome**), desabilitado enquanto o nome não muda, e o aviso novo "Organização salva" (antes "Nome da organização alterado", no formulário). Um `member` vê o nome como texto. Todos veem "Criada em `<data>`".
- **Aba Membros.** Uma tabela com Membro, Papel e Desde, e uma lista de duas linhas no celular; a busca "Buscar membros", que fica na URL (`q`); **Carregar mais** no lugar de **Mais membros**, com o cursor fora da URL; e o menu "⋯" de cada linha, com **Mudar papel**, num diálogo com um `Select`, e **Remover da organização**. A linha de quem vê leva "(você)". O botão **Convidar** abre um diálogo, com Email e Papel, e o aviso novo "Convite enviado para `<email>`".
- **Aba Convites.** Uma tabela com Email, Papel, Convidado por e Vence em, com **Carregar mais** no lugar de **Mais convites**, e o menu "⋯": **Reenviar**, que convida de novo o mesmo email com o mesmo papel, com o aviso novo "Convite reenviado para `<email>`", e **Cancelar convite**. O título "Convites pendentes" sai.
- **Zona de perigo.** Três cartões. **Sair da organização**, para todos; o único `owner` vê um diálogo que manda transferir ou excluir antes, sem o botão **Sair**. **Transferir a propriedade**, só para `owner`, com os membros que não são `owner` num `Select`, e o aviso "A propriedade foi transferida para `<email>`". **Excluir a organização**, só para `owner`, que pede o nome exato da organização, e o aviso "`<nome>` foi excluída", em `/organizations`. Sair e excluir põem a organização ativa em dia.
- **Lista e criação.** `/organizations` mostra uma tabela com Organização, Seu papel e Membros, o badge "Ativa" na organização ativa, o Skeleton, **Carregar mais** e o estado vazio "Você não participa de nenhuma organização" (antes "Você não é membro de nenhuma organização."); **Próxima página**, **Voltar à primeira página** e "Não há mais organizações." deixam de existir. Em `/organizations/new`, o botão passa a **Criar** (antes **Criar organização**), e entra o link **Cancelar**.
- **Convite com a API fora do ar (#79).** `/accept-invitation` e `/register?invitation=` mostram "Não foi possível carregar o convite agora. Tente de novo em instantes.", com **Tentar de novo**, no lugar da página de erro do app. `previewInvitation()` deixa de lançar e devolve o estado `unavailable`.
- **Arquitetura do web.** Pasta nova `src/components/identity/`, com o `Person` (antes `TaskPerson`, de `tasks`) e o `OrganizationAvatar` (antes `organization-initials.ts`, de `active-organization`). O `FieldSelect` sai de `features/tasks/form/` para `src/components/form/` e ganha `onValueChange`. Em `organizations`, entram os fluxos `members/`, `transfer/` e `delete/`, saem `change-role/` e `remove-member/`, e a raiz ganha o que as abas dividem. O `ConfirmCard`, a confirmação por parâmetro na URL, foi removido com `src/components/confirm/`: nenhuma tela o usava mais.
- **Componentes.** Mudanças feitas à mão, que um `--overwrite` desfaz: o `dialog.tsx` e o `alert-dialog.tsx` passam a centralizar o diálogo pelas margens, e não por `translate`, para a lista de um `Select` abrir junto do campo dentro dele.
- **Testes.** Na API, `member-cursor.spec.ts` e casos novos de integração e e2e para as listas, a transferência, a exclusão, as corridas sob a trava e os dois emails. No web, a API falsa segue o contrato novo, responde as duas rotas novas e ganha o controle `POST /__invitations/unavailable`; e2e novos `organization-transfer`, `organization-delete` e `organization-a11y`, este com o axe na lista e nas quatro abas, a 1440px e a 390px, com os diálogos abertos, nos dois temas; os outros e2e de organizações foram reescritos. Helpers novos em `test/e2e/support.ts`, como `openMemberDialog()`, `openInviteDialog()`, `openDangerDialog()` e `expectListByField()`.

Documentos: [Organizações](api/reference/organizacoes.md) · [Email](api/reference/email.md#templates) · [Configuração](api/reference/configuracao.md) · [Pipeline HTTP](api/reference/pipeline-http.md#catálogo) · [Banco de dados](api/reference/banco-de-dados.md#paginação) · [Tarefas](api/reference/tarefas.md#repositório) · [Autorização](api/reference/autorizacao.md#policies) · [Arquitetura da API](api/reference/arquitetura.md#participação-conferida-sem-trava-nas-tarefas) · [Paginar uma lista](api/how-to/paginar-uma-lista.md) · [Rodar a imagem de produção](api/how-to/rodar-a-imagem-de-producao.md) · [Testar os emails no ambiente local](api/how-to/testar-emails-no-ambiente-local.md#problemas-comuns) · [Organizações no web](web/reference/organizacoes.md) · [Organização ativa](web/reference/organizacao-ativa.md#quando-a-organização-ativa-muda) · [Páginas de conta](web/reference/paginas-de-conta.md#aceitar-convite) · [Arquitetura do web](web/reference/arquitetura.md#rota-bloqueante) · [Componentes](web/reference/componentes.md#pessoas-e-organizações) · [Testes do web](web/reference/testes.md#api-falsa) · [Tarefas no web](web/reference/tarefas.md#pessoas) · [Shell](web/reference/shell.md#seletor-de-organização) · [ADR 0024](adr/0024-servir-a-area-da-organizacao-como-rota-bloqueante.md) · [Glossário](glossario.md)

### 2026-12-15 — Tarefas do redesign: responsável, busca, ordenação, contagem e as páginas novas

A tarefa ganha um responsável, e a lista ganha busca pelo título, ordenação, contagem por status e **Carregar mais**. As três páginas de tarefas do web passam ao visual do redesign: a lista vira uma tabela, com abas, e uma lista de duas linhas no celular; o formulário ganha os campos Status e Responsável num `Select` e o prazo num calendário; a página da tarefa abre em leitura. O fluxo foi desenhado antes no arquivo Figma `andaime-ai`, numa task da spec só de design, aprovada antes do código. A spec é a `.mass-spec/003-tarefas-redesign/spec.md`.

**Quebra o contrato da API:** a resposta de uma tarefa perde `createdBy` e ganha `author` e `assignee`, cada um `{ id, email }` ou `null`. A lista passa a vir da criação mais nova para a mais antiga por padrão (`sort=newest`; a ordem de antes é `sort=oldest`), e o `nextCursor` dela deixa de ser o `id` da última tarefa: é um texto opaco, e um `id` em `?cursor=` responde 400. **Há migration nova** (`add_assignee_to_tasks`): rode `pnpm db:migrate`. As tarefas que existem ficam sem responsável.

- **Responsável.** `assigneeId`, opcional no `POST` e no `PATCH`, em que `null` o tira: é o único campo da alteração que aceita `null`. Tem de ser membro da organização da tarefa: outra conta responde 422 `assignee_not_member`, erro novo. Quem garante é o banco, pela chave estrangeira composta `tasks_assignee_membership_fkey`, de `(organization_id, assignee_id)` para `organization_members`, e não uma consulta antes da escrita. Quando o responsável sai, é removido ou tem a conta excluída, a tarefa fica sem responsável (`ON DELETE SET NULL ("assignee_id")`), e o autor não muda. O `migration.sql` foi editado à mão nessa linha: o Drizzle Kit não escreve a lista de colunas.
- **Busca, ordenação e cursor.** `GET /tasks` aceita `?q=`, uma parte do título, sem diferença entre maiúsculas e minúsculas, de até 200 caracteres, e `?sort=`, `newest`, `oldest` ou `due`, este do prazo mais próximo ao mais distante, com as tarefas sem prazo no fim. O cursor leva a ordenação, e mandá-lo com outra responde 400. Arquivo novo `tasks.cursor.ts`; índice novo por organização, prazo e `id`.
- **Contagem.** Rota nova, `GET /tasks/counts?q=`, que responde `{ all, todo, doing, done }` das tarefas que a busca acha, em qualquer status.
- **Infraestrutura da API.** `isForeignKeyViolation`, ao lado de `isUniqueViolation`, os dois sobre `isConstraintViolation`; `containsPattern`, o padrão de `ILIKE` com os curingas escapados; e `pageResponseSchema(item, cursor?)`, para a lista cujo cursor não é um `id`. `TasksService.create` e `update` passam a ser `@Transactional()`, para ler a tarefa de volta com os emails.
- **Lista no web.** `/tasks` mostra uma tabela com Título, Status, Responsável, Prazo e Autor, e, abaixo de 768px, uma lista de duas linhas por tarefa. Acima dela, as abas **Todas**, **A fazer**, **Em andamento** e **Concluída**, com a contagem; a busca "Buscar tarefas", que vale ao enviar; e o menu da ordenação. A aba, a busca e a ordenação ficam na URL (`status`, `q`, `sort`). O cursor sai da URL: **Carregar mais** acrescenta as 20 seguintes por uma Server Action, `loadMoreTasksAction`, e um link antigo com `?cursor=` abre as 20 primeiras. Estados novos: o Skeleton, "Nenhuma tarefa ainda" e "Nenhuma tarefa encontrada", com **Limpar busca**. Deixam de existir o `<nav>` "Filtrar por status", **Próxima página**, **Voltar à primeira página** e "Não há mais tarefas.".
- **Pessoas e prazo vencido.** O responsável e o autor aparecem com um avatar da inicial do email e o email, cortado com reticências e inteiro num tooltip; sem eles, "Sem responsável" e "Conta excluída". O prazo que já passou de uma tarefa não Concluída aparece em vermelho, com "Vencido", pelo instante em que o servidor leu a página.
- **Formulário.** Criar e editar dividem os campos da pasta nova `features/tasks/form/`: Status e Responsável num `Select`, este com "Sem responsável" e os 100 primeiros membros, e Prazo num calendário, num `Popover`, com a Hora ao lado, opcional. Sem hora, o prazo é às 23:59 do dia, no horário de Brasília, e aparece só com a data. O 422 vira "Escolha um membro da organização", no campo. `/tasks/new` passa a precisar de JavaScript e mostra "Para criar uma tarefa, ligue o JavaScript do navegador." sem ele. Dependências novas do web: `react-day-picker` e `date-fns`.
- **Página da tarefa.** `/tasks/<id>` abre em leitura, com **Editar** e **Excluir**. **Editar** leva a `?edit=1`, com o formulário, o botão **Salvar** (antes **Salvar tarefa**) e **Cancelar**; salvar volta à leitura, com o aviso novo `task-saved`, "Tarefa salva". O `PATCH` manda sempre `assigneeId`. **Excluir** abre um diálogo de alerta na própria página; `?delete=1` e a seção **Excluir tarefa** deixam de existir.
- **Arquitetura do web.** A regra `flow-not-to-flow` do dependency-cruiser libera `features/<feature>/form/`, os campos que os formulários de uma feature dividem. Na raiz de `tasks`, as peças novas `task-status-badge.tsx`, `task-person.tsx`, `task-due.tsx` e `task-page.ts`.
- **Componentes.** Entram do shadcn/ui o `Table`, o `Tabs`, o `InputGroup`, o `Empty`, o `Select`, o `Popover`, o `Calendar` e o `AlertDialog`. Mudanças feitas à mão, que um `--overwrite` desfaz: a prop `container` no `select.tsx` e no `popover.tsx`; no `alert-dialog.tsx`, o rodapé sem preenchimento e `dark:bg-destructive/10` na ação destrutiva, pelo contraste.
- **Testes.** Na API, `tasks.cursor.spec.ts`, e casos novos de integração e e2e para o responsável, a busca, as três ordenações e a contagem. No web, a API falsa segue o contrato novo; e2e novo `tasks-a11y`, com o axe nas três páginas, a 1440px e a 390px, com o calendário e o diálogo abertos, nos dois temas; os outros e2e de tarefas foram reescritos; `list/actions.spec.ts` testa a Server Action de **Carregar mais** no Vitest. Helpers novos em `test/e2e/support.ts`: `chooseOption()`, `openSelect()`, `chosenOption()`, `openDueCalendar()`, `openDeleteDialog()` e `yesterday()`.
- **Documentação.** A referência de testes do web passa a dizer quando uma Server Action tem teste de unidade, o que o repositório já fazia. Em `docs/`, "task" sozinho deixa de nomear a tarefa.
- **Ajustes da verificação final.** Na tabela da lista, a coluna Prazo passa a 208px, para caber um prazo vencido com hora e "Vencido" sem invadir a coluna Autor. O hover do botão primário passa de `bg-primary/80` a `bg-primary/90` (`button.tsx`), porque os 80% ficavam em 4,15:1 no tema Claro, abaixo do AA; os e2e deixam de afastar o ponteiro antes do axe, e um e2e novo roda o axe sobre **Nova tarefa** em hover, nos dois temas. O email de uma pessoa de uma tarefa recebe o foco do teclado, que abre o tooltip. Trocar de organização em `/tasks` mantém a aba e a ordenação e descarta a busca. Sai o `FormSelect`, sem uso. Os e2e de tarefas passam as datas fixas de prazo para 2027, que não vencem antes da hora; o do CA-13 cria as tarefas numa ordem que separa **Mais recentes** de **Prazo mais próximo**; e `edit/actions.spec.ts` cobre o 401 na leitura da tarefa. O tutorial da API manda rodar `pnpm generate` e commitar os arquivos gerados.

Documentos: [Tarefas](api/reference/tarefas.md) · [Banco de dados](api/reference/banco-de-dados.md#lista-com-outra-ordenação) · [Pipeline HTTP](api/reference/pipeline-http.md#catálogo) · [Arquitetura da API](api/reference/arquitetura.md#participação-conferida-sem-trava-nas-tarefas) · [Testes da API](api/reference/testes.md) · [Criar uma feature](api/how-to/criar-uma-feature.md) · [Paginar uma lista](api/how-to/paginar-uma-lista.md#lista-em-outra-ordem) · [Criar um erro de domínio](api/how-to/criar-erro-de-dominio.md) · [Conhecer o template](api/tutorials/conhecer-o-template.md) · [Tarefas no web](web/reference/tarefas.md) · [Arquitetura do web](web/reference/arquitetura.md#fluxos-de-uma-feature) · [Componentes](web/reference/componentes.md#o-que-o-template-mudou) · [Testes do web](web/reference/testes.md#server-actions) · [Organização ativa](web/reference/organizacao-ativa.md#destinos-da-troca) · [Glossário](glossario.md)

### 2026-12-14 — Bases do redesign: o shell do web e o tema

O web ganha o visual do arquivo Figma `andaime-ai`, que passa a ser o design-alvo do projeto: as páginas com sessão abrem num shell com menu lateral, o tema escuro chega, e as páginas de conta mudam de layout. O comportamento das páginas que já existiam não muda; muda o lugar da navegação. A API não muda, e `pnpm generate` não altera nada. A spec é a `.mass-spec/002-redesign-saas/spec.md`.

- **Shell.** As páginas com sessão passam ao route group `(app)/`, cujo layout tem o menu lateral (o `Sidebar` do shadcn/ui), a barra do topo e o conteúdo. O menu lateral tem, de cima para baixo, o seletor de organização, a navegação principal (**Início**, **Tarefas** e **Organização**, esta para a página da organização ativa, a seção da página marcada com `aria-current`) e o menu da conta. O cabeçalho com os links **Organizações**, **Tarefas** e **Conta** deixa de existir. Feature nova `shell`.
- **Seletor de organização.** Substitui o nome no cabeçalho, com o mesmo comportamento de troca, as duas primeiras letras do nome no avatar, e os itens novos **Criar organização** e **Gerenciar organizações**. Sem organização, mostra "Sem organização" e só os dois itens.
- **Menu da conta.** A inicial do email no avatar, o email, e os itens **Conta**, **Tema** e **Sair**. O logout passa a ir direto a `/login?next=%2F`.
- **Início.** `/` sai de `PUBLIC_ROUTES` e passa a ser fechada: com sessão, mostra "Olá!", o email e o link **Ver a saúde da API**; sem ela, o login. Com a API fora do ar, abre sem o email. Feature nova `home`.
- **Recolher e celular.** No computador, o menu lateral recolhe para os ícones, pelo botão da barra do topo ou por Ctrl/Cmd+B, com o nome de cada item num tooltip. O estado fica no cookie `sidebar_state`, de 1 ano e `SameSite=Lax`, lido só por um script inline antes da primeira pintura, nunca no servidor. Abaixo de 768px, a barra do topo mostra **Abrir menu** e a organização ativa, e o menu abre num painel que fecha ao navegar.
- **Tema.** Claro, Escuro e Sistema, o padrão. A escolha fica no `localStorage`, na chave `theme`, e um script inline no `<head>` põe a classe no `<html>` antes da primeira pintura; o tema Sistema é CSS (`prefers-color-scheme`) e vale sem JavaScript. Sem biblioteca de tema. O HTML de todas as páginas continua pré-renderizado.
- **Páginas fora do app.** As páginas de conta, `/health`, a 404 e a de erro ficam fora do shell, só com o logo (`OutsideAppLayout`). As de conta perdem o cartão: título, descrição e formulário numa coluna (`AuthPage`), o botão principal centralizado e os links abaixo dele (`AuthLinks`). O login ganha "Não tem conta? Criar conta", com **Esqueci a senha** abaixo do **Entrar**; o cadastro ganha "Já tem conta? Entrar"; em `/verify-email` com o link vencido, o **Reenviar** fica abaixo do aviso. As páginas do convite seguem o mesmo padrão.
- **Tokens e fontes.** O `globals.css` passa aos tokens da coleção Semantic do Figma, nos modos Light e Dark, em OKLCH, com `--success` e `--warning` novos, e a Geist e a Geist Mono entram, pelo `next/font/google`.
- **Componentes.** Entram do shadcn/ui o `Avatar`, o `Sheet`, o `Sidebar`, o `Skeleton` e o `Tooltip`, e o hook `use-mobile.ts`. Mudanças feitas à mão, que um `--overwrite` desfaz: no `sidebar.tsx`, o cookie de 1 ano com `SameSite=Lax`, o `suppressHydrationWarning` e a prop `stateScript`; no `tooltip.tsx`, a prop `container`; textos em pt-BR no `sidebar.tsx` e no `sheet.tsx`; o `use-mobile.ts` com `useSyncExternalStore`. Novos também `src/lib/theme/` e `src/components/theme/theme-menu.tsx`.
- **Testes.** Oito e2e novos: `shell`, `shell-collapse`, `shell-mobile`, `shell-a11y`, `organization-switcher`, `home`, `auth-links` e `theme`, com o axe no shell aberto, recolhido e no celular, nos dois temas, e o tema e o menu recolhido conferidos em todo quadro de três carregamentos, com a rede lenta. Helpers novos em `test/e2e/support.ts` (`sidebar()`, `mainNav()`, `accountMenu()`, `signOut()`, `openThemeMenu()`, `storeTheme()`, entre outros), e o `violationsOf()` passa a esperar o título da página e o fim das animações.

Documentos: [Shell](web/reference/shell.md) · [Tema](web/reference/tema.md) · [Adicionar um item à navegação](web/how-to/adicionar-um-item-a-navegacao.md) · [Por que o tema e o menu lateral não são lidos no servidor](web/explanation/por-que-o-tema-e-o-menu-lateral-nao-sao-lidos-no-servidor.md) · [Arquitetura do web](web/reference/arquitetura.md) · [Componentes](web/reference/componentes.md#o-que-o-template-mudou) · [Páginas de conta](web/reference/paginas-de-conta.md#o-molde-de-duas-metades) · [Sessão do web](web/reference/sessao.md#proxy) · [Organização ativa](web/reference/organizacao-ativa.md#seletor-de-organização) · [Organizações no web](web/reference/organizacoes.md) · [Tarefas no web](web/reference/tarefas.md) · [Testes do web](web/reference/testes.md#o-primeiro-quadro) · [Criar uma página](web/how-to/criar-uma-pagina.md) · [Proteger uma página](web/how-to/proteger-uma-pagina.md) · [Conhecer o web](web/tutorials/conhecer-o-web.md) · [Glossário](glossario.md)

### 2026-12-10 — Organização ativa e tarefas no web

O web passa a ter uma organização ativa, escolhida depois do login e mostrada no cabeçalho, e as páginas de tarefas dela: listar com filtro por status, criar, ver, editar e excluir. A API não muda, e `pnpm generate` não altera nada.

- **Organização ativa.** Fica no cookie `__Host-Http-organization`, do web, só como preferência: a API confere a participação a cada chamada. `readActiveOrganization()`, de `src/lib/session/active-organization.ts`, decide pelo cookie e pelas organizações da conta: com uma, ela é a ativa, sem perguntar; com várias e sem escolha válida, o modal **Escolha a organização** abre sobre qualquer página e só fecha com uma escolha; com nenhuma, não há ativa. O modal e o menu mostram as 20 primeiras organizações.
- **Cabeçalho.** Mostra o nome da organização ativa, que abre um menu com as organizações da conta, a ativa marcada. Trocar renderiza a página de novo; nas páginas de tarefas, leva a `/tasks`, com o filtro e sem o cursor (`switch-destination.ts`). Ganha também o link **Tarefas**.
- **Quando ela muda.** O login escolhe de novo, sem confiar no cookie que havia, e o logout o apaga. Criar uma organização e aceitar um convite tornam essa organização a ativa; sair de uma organização põe o cookie em dia (`syncActiveOrganization()`). Quem é removido por outra conta escolhe de novo na página seguinte.
- **Páginas de tarefas.** `/tasks` lista as tarefas da organização ativa, 20 por página, com o filtro por status e o cursor na URL; `/tasks/new` cria; `/tasks/<id>` mostra a tarefa, com o formulário de edição, em que o status muda, e a exclusão, com a confirmação em `?delete=1`. A tarefa de outra organização aparece como não encontrada. O prazo é lido e mostrado no horário de Brasília. A lista e a página de uma tarefa precisam de JavaScript e mostram um aviso sem ele; o formulário de `/tasks/new` funciona sem.
- **Erros e avisos.** O título repetido (409 `task_title_taken`) vira erro no campo; o email não verificado tem os textos "Confirme seu email para ver as tarefas." e "Confirme seu email para mudar as tarefas."; apagar uma descrição ou um prazo gravados, o que a API não faz, vira erro no campo, sem chamar o `PATCH`. Os avisos de criação e de exclusão vão pela query string, no grupo `/tasks` de `src/lib/navigation.ts`.
- **Estrutura.** Duas features novas, `active-organization` e `tasks`, esta com os fluxos `list/`, `create/`, `detail/`, `edit/` e `delete/`. A leitura e a escrita da organização ativa ficam em `src/lib/session/`, porque cinco features as usam.
- **Componentes.** Entram do shadcn/ui o `Dialog`, o `DropdownMenu`, o `NativeSelect` e o `Textarea`, e em `src/components/form/`, o `FieldFrame`, o `FormSelect` e o `FormTextarea`; o `FormField` passa a usar o `FieldFrame`. O `useFieldChecks()` confere também `<textarea>` e `<select>` e ganha a opção `optional`. O `DropdownMenuContent` ganha a prop `container`, para o menu abrir dentro do cabeçalho, e não no `<body>`, fora de todo landmark.
- **Testes.** A API falsa responde as cinco rotas de tarefas e ganha os controles `POST /__tasks`, `DELETE /__tasks/:id` e `GET /__tasks`, com os helpers `createTask()`, `deleteTaskBehind()` e `readTasks()`; o `signIn()` dos e2e escolhe a primeira organização no modal. Oito e2e novos: `active-organization`, `active-organization-changes`, `active-organization-switch`, `tasks-list`, `tasks-filter`, `task-create`, `task-edit` e `task-delete`, com o axe nas páginas, no modal e no menu. As portas dos e2e passam a aceitar `E2E_WEB_PORT` e `E2E_FAKE_API_PORT`, para duas worktrees rodarem ao mesmo tempo.

Documentos: [Tarefas no web](web/reference/tarefas.md) · [Organização ativa](web/reference/organizacao-ativa.md) · [Sessão do web](web/reference/sessao.md#login-e-logout) · [Arquitetura do web](web/reference/arquitetura.md) · [Organizações no web](web/reference/organizacoes.md) · [Páginas de conta](web/reference/paginas-de-conta.md#aceitar-convite) · [Componentes](web/reference/componentes.md) · [Testes do web](web/reference/testes.md) · [Configuração do web](web/reference/configuracao.md#porta) · [Glossário](glossario.md)

### 2026-12-09 — Skill `mass-spec-ai`: cada fato em um arquivo só

A skill deixa de copiar o mesmo conteúdo entre os arquivos de uma spec: cada fato passa a ter um arquivo dono, e os outros apontam para ele. As fases, os gates e os papéis não mudam. **Quebra:** o formato dos arquivos muda e é o único que o CLI lê e escreve; as specs já entregues (`001-organizations-web`, `002-criar-organizacao`) ficam como estão, sem conversão.

- **Briefing.** Vira um índice: papel, regras, o que é da rodada e a lista do que ler, com arquivo e seção. Não copia mais a task, o contrato, o plano nem as seções do `spec.md`. O retorno do subagente lista os arquivos lidos.
- **Cenários.** O gherkin fica só no `spec.md`; o `task.md` lista o ID e o título de cada cenário, e o `validate` confere os dois.
- **`spec.md`.** As Premissas guardam produto e comportamento, sem nome de função, decorator ou constante; `ready spec` avisa quando encontra um. Domínio e armadilhas não repete o que já é limite ou cenário.
- **`breakdown.md`.** As Decisões transversais guardam só o que nenhum contrato diz e que mais de uma task usa. As Evidências previstas listam só os cenários sem teste automatizado.
- **Convenções.** As gerais de cada área moram uma vez no `.mass-spec/context.md`, seção Convenções nova; o `plan.md` cita só as da task.
- **Evidências e relatórios.** Um arquivo por cenário (`evidence/CA-NN.md`), com um bloco por execução. O relatório da spec traz o resultado da integração e cita o relatório de cada task.
- **Skill.** Exemplo `prazos` reescrito, testes do CLI novos e duas asserções novas nas quatro avaliações. No fluxo do exemplo, o briefing de implementação caiu de 6,3 KB para 3,6 KB e deixou de crescer com o plano.

Documentos: [Skill `mass-spec-ai`](reference/mass-spec.md) · [Spec da mudança](product/specs/mass-spec-ai/formato-2.md)

### 2026-12-09 — Criar uma organização depois do cadastro

Um usuário com o email verificado passa a criar organizações, pela API e pelo web, e é `owner` de cada uma. Antes, uma organização só nascia no cadastro: quem entrou por convite e saiu da organização ficava sem nenhuma e sem como criar outra.

- **API.** Rota nova `POST /api/v1/organizations`, com `{ name }`: 201 com a organização e `role: "owner"`. Exige o email verificado (403 `email_unverified`) e tem limite próprio, de 10 criações a cada 10 minutos por usuário (429 `too_many_requests`). O `OrganizationsService.create` grava a organização e o vínculo `owner` num `@Transactional()`, e o `createWithOwner`, do cadastro, passa a chamá-lo. O nome da criação e do rename vem de um schema só, o `organizationNameSchema`.
- **Contrato.** O `apps/api/openapi.json` e o `apps/web/src/lib/api/schema.d.ts` ganham a rota. Nenhuma rota que já existia muda.
- **Web.** Página nova `/organizations/new`, com o formulário do nome, e o link **Criar organização** na primeira página de `/organizations`, com a lista vazia ou não. O sucesso vai para `/organizations/<id>` com o aviso "Organização `<nome>` criada" (`organizationCreatedPath()`, em `src/lib/navigation.ts`). O email não verificado tem texto próprio, "Confirme seu email para criar uma organização."
- **Estrutura.** A feature `organizations` ganha o fluxo `create/`, o oitavo. O campo Nome sai de `rename/rename-form-state.ts` para `organization-name.ts`, na raiz da feature (`NAME_FIELDS`, `NAME_LABELS`, `NAME_LIMITS` e `NAME_MESSAGES`, no lugar dos `RENAME_*`), porque um fluxo não importa outro. O `refusedState()` ganha o parâmetro opcional `problems`, o mapa de mensagens.
- **Testes.** A API falsa responde `POST /api/v1/organizations` e ganha o controle `POST /__organizations/limit`, com o helper `limitNextOrganizationCreation()`; o e2e novo é o `organization-create.e2e-spec.ts`, com o axe na página, com e sem erro. Na API, o e2e das organizações, o do limite e o teste de integração da criação tudo ou nada.

Documentos: [Organizações](api/reference/organizacoes.md#criar-uma-organização) · [Pipeline HTTP](api/reference/pipeline-http.md#limites) · [Banco de dados](api/reference/banco-de-dados.md) · [Organizações no web](web/reference/organizacoes.md#criar-organização) · [Arquitetura do web](web/reference/arquitetura.md#caminhos-com-aviso-ou-com-token) · [Testes do web](web/reference/testes.md#api-falsa) · [Glossário](glossario.md)

### 2026-12-09 — Organizações no web

O web passa a mostrar e gerir as organizações: toda rota da API de organizações que exige sessão tem uma ação numa página. A API não muda, e `pnpm generate` não altera nada.

- **Páginas.** `/organizations` lista as organizações da conta com o papel em cada uma, e `/organizations/<id>` mostra uma organização, os membros e os convites pendentes. O cabeçalho ganha o link **Organizações**. As duas exigem sessão e precisam de JavaScript; sem ele, mostram um aviso.
- **Ações.** Renomear, mudar o papel de um membro, remover um membro, convidar, cancelar um convite e sair. Cada papel vê só o que a `OrganizationsPolicy` da API lhe permite, por `organization-abilities.ts`; a API continua decidindo. Os papéis aparecem como "proprietário", "administrador" e "membro".
- **Confirmação.** Remover, cancelar um convite, sair e deixar de ser proprietário pedem confirmação num passo que é um estado da URL, sem diálogo, com o componente novo `ConfirmCard`, de `src/components/confirm/`.
- **Erros.** Cada erro de domínio tem uma mensagem em pt-BR, em `ORGANIZATION_PROBLEMS`. Quando o papel, o membro ou o convite mudou depois de a página abrir, ela mostra o alerta ao lado do estado de agora.
- **Listas.** Paginação por cursor, de 20 itens, com `?cursor=`, `?membersCursor=` e `?invitationsCursor=` na URL.
- **Estrutura.** A feature `organizations`, com sete fluxos (`list`, `detail`, `rename`, `change-role`, `remove-member`, `invite` e `leave`), e os caminhos com aviso das duas páginas em `src/lib/navigation.ts`. O `problemMessage()` passa a ler só as chaves próprias do mapa de mensagens: um código como `constructor` cai na mensagem genérica.
- **Testes.** A API falsa ganha as rotas de organizações, várias organizações e os controles `/__organizations` e `/__invitations/fail-next`; sete arquivos de e2e cobrem os 30 cenários, com o axe em cada página. O `.mass-spec/` entra no `.prettierignore`.

Documentos: [Organizações no web](web/reference/organizacoes.md) · [Arquitetura do web](web/reference/arquitetura.md) · [Componentes do web](web/reference/componentes.md#confirmação) · [Testes do web](web/reference/testes.md#api-falsa) · [Páginas de conta](web/reference/paginas-de-conta.md) · [Glossário](glossario.md)

### 2026-12-08 — As skills dos apps vão para a raiz

Nenhum código muda. As skills do Nest (`nestjs`, `nestjs-auth`, `nestjs-data`, `nestjs-feature`, `nestjs-production`, `nestjs-testing`), as do Next (`next-dev-loop`, `next-cache-components-optimizer`, `next-partial-prefetching-optimizer`) e a `shadcn` saem de `apps/api/.claude/skills/` e `apps/web/.claude/skills/` e passam para `.claude/skills/`, na raiz. Desfaz a parte das skills da divisão do `AGENTS.md`: o Claude Code só encontra as skills de uma pasta de app depois que a sessão mexe num arquivo dela, e o planejamento de uma spec parte da raiz, sem tocar código.

- **Agentes.** O `AGENTS.md` da raiz aponta as skills para `.claude/skills/`, o comando do Nest passa a ser `pnpm dlx @nestjs/skills add --dir .claude/skills`, e a regra de carregar as skills do Nest passa a valer também ao planejar uma spec que envolve a API. O `apps/web/AGENTS.md` aponta as skills do Next e a `shadcn` para a raiz.
- **Origem.** O `apps/web/skills-lock.json` sai; as entradas dele vão para o `skills-lock.json` da raiz, e os comandos `pnpm dlx skills add` das skills do web passam a rodar da raiz.

Documentos: [Monorepo](reference/monorepo.md#skills-dos-agentes) · [Desenvolvimento com IA](explanation/desenvolvimento-com-ia.md#a-ordem-das-fontes) · [Começar um projeto a partir do template](how-to/comecar-um-projeto-a-partir-do-template.md) · [Componentes do web](web/reference/componentes.md)

### 2026-12-08 — A sessão do navegador fica no banco da API

**Mudança incompatível.** A API deixa o JWT bearer e o refresh rotativo e passa a autenticar o navegador por uma sessão opaca guardada no PostgreSQL, com o `SessionCookieProvider` do `@nestjs/authentication`. O web só guarda o token da sessão e o repassa à API. A decisão está no [ADR 0023](adr/0023-guardar-a-sessao-do-navegador-no-banco-da-api.md), que substitui os ADRs 0009 e 0021; a análise e o spike estão na [issue 76](https://github.com/maiconsouza89/template-nest-ai/issues/76).

- **Contrato da API v1.** `POST /auth/login` responde 200 com a conta (`UserResponse`) e o cookie `__Host-sid` em `Set-Cookie`, e encerra a sessão que a requisição trazia. `POST /auth/logout` não recebe corpo, encerra a sessão do cookie e o apaga. `POST /auth/refresh` e `Authorization: Bearer` saem; as rotas fechadas pedem o cookie, e o documento OpenAPI declara o esquema `cookie`. Um cliente que lia `accessToken` precisa mudar.
- **Sessão.** Tabela `sessions` (migration `replace_refresh_tokens_with_sessions`, que apaga `refresh_tokens` e `revoked_refresh_token_families`) e `DrizzleSessionStore`, com a suíte de contrato do pacote. Termina depois de 1 dia sem uso, 7 dias depois do login, no logout ou na redefinição de senha; a atividade é gravada no máximo uma vez por minuto. O job de limpeza apaga as sessões vencidas.
- **Outra origem.** A API liga `app.enableCsrfProtection()`: uma escrita com `Origin` ou `Sec-Fetch-Site` de outro site recebe 403. O servidor do web não manda nenhum dos dois e passa.
- **Web.** O cookie `__Host-Http-session` guarda só o token, sem criptografia. Saem a renovação, o single-flight, `/session/refresh`, o `SessionRenewer`, o `reauth` e o `jose`. Entra `/session/end`, para onde uma página vai quando a API recusa a sessão: confere com a API e só então apaga o cookie. Com várias instâncias, o load balancer não precisa mais de sticky session, e a #74 deixa de existir.
- **Ambiente.** Saem `JWT_SECRET`, da API, e `SESSION_SECRET`, do web. Apague as duas do seu `.env` e do `.env.local`. Toda sessão aberta antes termina: faça login de novo depois de rodar `pnpm db:migrate`.
- **Testes.** A API falsa do web passa a ter sessões e recusa `POST` com `Origin`; os e2e da sessão cobrem o cookie repassado, a sessão encerrada na API e `/session/end`. Na API, um e2e confere o 403 de outra origem e o login sem `Origin`.

Documentos: [Autenticação](api/reference/autenticacao.md) · [Pipeline HTTP](api/reference/pipeline-http.md) · [Configuração da API](api/reference/configuracao.md) · [Sessão do web](web/reference/sessao.md) · [Por que a sessão fica no banco da API](web/explanation/por-que-a-sessao-fica-no-banco-da-api.md) · [Configuração do web](web/reference/configuracao.md) · [Testes do web](web/reference/testes.md) · [Rodar a imagem de produção do web](web/how-to/rodar-a-imagem-de-producao.md) · [Glossário](glossario.md) · [ADR 0023](adr/0023-guardar-a-sessao-do-navegador-no-banco-da-api.md)

### 2026-12-08 — Specs da autenticação e da estrutura do web saem do repositório

Só documentação: nenhum código muda. A spec da autenticação no web, com as seis fatias e a pesquisa que a precedeu, e a spec da estrutura do web, com os quatro passos, já foram entregues e saem de `docs/product/`. O estado atual continua em `docs/api/`, `docs/web/` e nos ADRs 0020 a 0022, que já traziam as fontes de cada decisão.

- **Pendências.** As que continuam abertas passam para o documento do assunto: a janela de tolerância de reuso, em [Sessão](web/reference/sessao.md) e em [ADR 0021](adr/0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md); a resposta genérica no cadastro, em [Autenticação](api/reference/autenticacao.md); dois segredos de sessão ao mesmo tempo, em [Sessão](web/reference/sessao.md#cookie); o suporte à Vercel, em [Rodar a imagem de produção](web/how-to/rodar-a-imagem-de-producao.md); e os testes de jornada, em [Testes do web](web/reference/testes.md). A da estrutura já tinha sido fechada no passo 3.
- **Fontes.** A explicação da renovação passa a citar direto o RFC 9700, o RFC 10017, a Auth0, a Okta e o Auth.js, que antes estavam na pesquisa.
- **Links.** O glossário e as entradas antigas deste changelog deixam de apontar para as specs.
- A convenção do `AGENTS.md` continua: uma mudança grande nova ainda começa com pesquisa e spec em `docs/product/`.

Documentos: [Sessão](web/reference/sessao.md) · [ADR 0021](adr/0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md) · [Autenticação](api/reference/autenticacao.md) · [Rodar a imagem de produção](web/how-to/rodar-a-imagem-de-producao.md) · [Testes do web](web/reference/testes.md) · [Glossário](glossario.md)

### 2026-12-08 — Estrutura do web: o route group `(auth)`

O passo 4 de 4, o último, da spec da estrutura do web. As URLs, os textos e o comportamento ficam iguais, e os e2e passam sem alteração.

- **`src/app/(auth)/`.** As sete páginas de conta (`/login`, `/register`, `/register/invitation`, `/forgot-password`, `/reset-password`, `/verify-email` e `/accept-invitation`) entram no route group, que não entra na URL. `/`, `/health`, `/account` e `/session/refresh` ficam fora.
- **O invólucro num lugar só.** O `mx-auto max-w-sm` que cada página repetia no `Card` passa para o `layout.tsx` do grupo. O DOM ganha um `<div>` em volta da página; a largura não muda.
- **O acesso não muda.** O proxy não vê o grupo: quem diz se uma página é pública continua sendo `route-access.ts`.

Documentos: [Criar uma página](web/how-to/criar-uma-pagina.md) · [Proteger uma página](web/how-to/proteger-uma-pagina.md#tornar-uma-página-pública) · [Páginas de conta](web/reference/paginas-de-conta.md) · [Sessão](web/reference/sessao.md#proxy) · [Arquitetura](web/reference/arquitetura.md#pastas)

### 2026-12-08 — Estrutura do web: ações finas

O passo 3 de 4 da spec da estrutura do web. Nada muda para o usuário: os e2e passam sem alteração.

- **Arquivos de dados.** Toda chamada à API de uma feature fica num arquivo `*.api.ts`, que recebe o `ApiClient`, declara o próprio timeout e devolve um resultado simples, sem React, Next, sessão nem `FormData`. Quem cria o cliente é a Server Action ou o Server Component. Em `auth`: `request-tokens.api.ts`, `register/create-account.api.ts`, `register/find-only-organization.api.ts`, `email-verification/confirm-email.api.ts`, `email-verification/request-email-verification.api.ts`, `email-verification/read-email-verified.api.ts`, `password-reset/send-reset-link.api.ts` e `password-reset/set-new-password.api.ts`. Em `invitations`: `join-organization.api.ts`, e `preview-invitation.api.ts` e `find-organization-name.api.ts`, que deixam de criar o cliente. `get-health.ts` vira `get-health.api.ts`.
- **Ações finas.** As Server Actions de `auth` e de `invitations` leem o `FormData`, validam, chamam o arquivo de dados, montam o estado do formulário e redirecionam.
- **`ApiAnswer`.** `src/lib/api/answer.ts` traz `answerOf()`, que transforma a chamada do openapi-fetch num resultado sem exceção: o status e o corpo de um sucesso, o status e o problema de uma recusa, ou nenhum status, sem resposta.
- **Duas regras novas no dependency-cruiser**, que fecham a pendência da spec com o sufixo, como decidiu o mantenedor. `data-file-no-framework` reprova um arquivo de dados que importa o React, o Next, `src/lib/session/` ou `getRequestApi()`. `data-file-gets-the-client` reprova um que importa `createApiClient()`: ele recebe o cliente.
- **Testes.** Um spec por arquivo de dados, contra a API falsa, em cada resposta que quem o usa distingue. O `useFakeApi()`, de `apps/web/test/unit-api.ts`, sobe a API falsa por arquivo de specs e a zera antes de cada teste.

Documentos: [Arquitetura](web/reference/arquitetura.md#a-divisão-dentro-de-uma-feature) · [Cliente da API](web/reference/cliente-da-api.md#apianswer) · [Testes](web/reference/testes.md#unidade) · [Chamar uma rota da API](web/how-to/chamar-uma-rota-da-api.md) · [Proteger uma página](web/how-to/proteger-uma-pagina.md) · [Glossário](glossario.md)

### 2026-12-08 — Estrutura do web: os fluxos de `auth`

O passo 2 de 4 da spec da estrutura do web. Nada muda para o usuário: os e2e passam sem alteração.

- **Um fluxo por pasta.** `features/auth/` se divide em `login/`, `register/`, `email-verification/`, `password-reset/` e `user-menu/`, cada um com os componentes, o estado do formulário e as mensagens dele. O `actions.ts` de 592 linhas vira um `actions.ts` por fluxo, que ainda chama a API direto, até o passo 3.
- **A raiz de `auth`.** O que dois fluxos dividem: `account-fields.ts`, `account-schemas.ts`, `link-request-problems.ts`, com `LINK_REQUEST_PROBLEMS` e `isRefusedLinkToken()`, e `request-tokens.ts`. `problem-messages.ts` se divide em `login/login-problems.ts`, `register/register-problems.ts` e `link-request-problems.ts`, cada um com o seu spec.
- **Duas regras novas no dependency-cruiser.** `flow-not-to-flow` reprova um fluxo que importa outro da mesma feature, e `feature-root-not-to-flow`, um arquivo da raiz que importa de um fluxo.
- **Além da spec.** Dois pontos, decididos com o mantenedor:
  - `requestTokens()` fica na raiz, em `request-tokens.ts`, e não em `login/`: o cadastro também entra logo depois de criar a conta, e `register/` não pode importar de `login/`;
  - o `emailSchema` fica em `account-schemas.ts`, e não em `account-fields.ts`: os formulários importam `account-fields.ts` no navegador, e o Zod entraria no bundle, num chunk de 114 KB.
- **Testes.** `isRefusedLinkToken()` ganha teste de unidade. O `problem()` que os specs das mensagens repetiam vai para `apps/web/test/problem.ts`.

Documentos: [Arquitetura](web/reference/arquitetura.md#fluxos-de-uma-feature) · [Páginas de conta](web/reference/paginas-de-conta.md#mensagens-dos-erros-da-api) · [Sessão](web/reference/sessao.md#login-e-logout) · [Componentes](web/reference/componentes.md#erros-de-formulário) · [Testes](web/reference/testes.md) · [Proteger uma página](web/how-to/proteger-uma-pagina.md) · [Glossário](glossario.md)

### 2026-12-08 — Estrutura do web: o compartilhado

O passo 1 de 4 da spec da estrutura do web, com a spec e o [ADR 0022](adr/0022-organizar-o-web-por-feature-de-dominio-com-fluxos-isolados.md). Nada muda para o usuário: as URLs, os textos e o comportamento ficam iguais, e os e2e passam sem alteração.

- **Formulário fora de `auth`.** `form-field.tsx`, `form-alert.tsx` e `next-input.tsx` vão para `src/components/form/`; `form-state.ts` e `use-field-checks.ts`, para `src/lib/form/`, junto com `form-data.ts`, que sai de `src/lib/`. A próxima feature monta um formulário sem importar de `auth`.
- **Mensagens da conta.** `EMAIL_MESSAGES`, `NEW_PASSWORD_LIMITS` e `NEW_PASSWORD_MESSAGES` saem de `form-state.ts`, que fica sem domínio, para `features/auth/account-fields.ts`. A spec os põe nesse arquivo no passo 2, mas sem ele `form-state.ts` não sairia de `auth`. O `emailSchema` entra nele no passo 2.
- **Caminhos num lugar só.** `features/auth/notices.ts` e `src/lib/invitation-paths.ts` viram `src/lib/navigation.ts`, agrupado pela página de destino.
- **Regra do compartilhado.** O que não conhece o domínio vai para `components/` ou `lib/` desde o primeiro uso, e não mais quando a segunda feature precisar.

Documentos: [Arquitetura](web/reference/arquitetura.md#caminhos-com-aviso-ou-com-token) · [Componentes](web/reference/componentes.md#erros-de-formulário) · [Páginas de conta](web/reference/paginas-de-conta.md#avisos-entre-páginas) · [ADR 0022](adr/0022-organizar-o-web-por-feature-de-dominio-com-fluxos-isolados.md)

### 2026-12-08 — Criar conta a partir de um convite

A fatia 6, a última, da spec da autenticação no web: quem recebe um convite e não tem conta se cadastra pelo link e entra já como membro da organização, com o email verificado e sem criar uma organização própria.

- **API: cadastro a convite.** `POST /auth/register` aceita `{ email, password, organizationName }` ou `{ email, password, invitationToken }`, nunca os dois nem nenhum (`z.xor`). Com o token, `OrganizationsService.createFromInvitation` gasta o convite, cria a conta já verificada e o vínculo com o papel do convite num único `@Transactional()`, sem organização própria e sem email de verificação. Um token que não vale responde 422 `invalid_invitation_token`; outro email, 403 `invitation_email_mismatch`; email cadastrado, 409. Nos dois últimos, o convite continua pendente. O aceite e o cadastro dividem o `consumeInvitation`. `UsersService.create` aceita `emailVerified`. O documento OpenAPI e os tipos do web foram gerados de novo, com as duas formas do body.
- **API: erros de uma união.** O `ValidationPipe` responde a uma união que nenhuma opção aceita com os erros da opção de que o body chegou mais perto: a que pede menos campos que ele não tem e, no empate, a com menos erros. O cadastro com uma senha curta ou um nome de organização em branco recebe só o erro do campo, e não um erro no body inteiro nem um sobre `invitationToken`.
- **Cadastro a convite no web.** `/accept-invitation`, sem sessão, ganha o botão **Criar conta** e passa a dizer "Entre ou crie uma conta com `<email>` para aceitar". `/register?invitation=` mostra "Crie sua conta para entrar na `<organização>`", o email do convite travado e a senha. Com sucesso, entra e vai para `/account` com "Você entrou na `<organização>`". O 409 mostra o link **Entrar**, que volta ao convite. Um convite que não vale mais mostra "Este convite não vale mais. Peça um novo a quem convidou.", ao abrir a página ou ao enviar o formulário.
- **Código do web.** Um rewrite `beforeFiles` serve `/register?invitation=` com `src/app/register/invitation/page.tsx`, e `/register` continua pré-renderizada e funcionando sem JavaScript. A página compõe o `PreviewedInvitation`, de `invitations`, com o `InvitationRegisterForm`, de `auth`, por uma função `children`. Os caminhos do convite vão para `src/lib/invitation-paths.ts`, e o alerta de convite indisponível vira o `InvitationUnavailable`. As ações `register` e `registerFromInvitation` dividem `signUp()` e `refusedSignUp()`. `tokenOf()` aceita o nome do parâmetro.
- **Além da spec.** Três pontos:
  - `/register?invitation=` responde com `Referrer-Policy: no-referrer`, como as outras páginas com token na URL. O header vale só com `invitation`: no `/register` comum, ele faria o navegador enviar o formulário sem JavaScript com `Origin: null`, que a Server Action recusa;
  - o id da organização do alerta de `/account` vem de `GET /organizations`, chamado depois do login: nem o cadastro nem o preview o devolvem;
  - o **Criar conta** de `/accept-invitation` é um `<a>`, e não um `<Link>`: numa navegação sem recarregar, o roteador mostraria a casca de `/register` que já tinha buscado, sem passar pelo rewrite.
- **Testes.** Na API: o schema das duas formas, o `ValidationPipe` com uniões (a opção mais perto, o empate, os caminhos de uma união aninhada), o `AuthService` pelo caminho do convite, a transação tudo ou nada e os dois cadastros simultâneos na integração, e cada resposta do cadastro a convite no e2e, inclusive a conta sem organização própria e sem email de verificação. A API falsa do web ganha o cadastro a convite e `GET /organizations`. Os e2e da fatia ficam em `apps/web/test/e2e/sign-up-from-invitation.e2e-spec.ts`, com o axe em cada estado do formulário.

Documentos: [Autenticação](api/reference/autenticacao.md#cadastro-a-convite) · [Organizações](api/reference/organizacoes.md#aceitar) · [Pipeline HTTP](api/reference/pipeline-http.md#validação-de-entrada) · [Páginas de conta](web/reference/paginas-de-conta.md#cadastro-a-convite) · [Sessão](web/reference/sessao.md#proxy) · [Arquitetura](web/reference/arquitetura.md) · [Testes](web/reference/testes.md#api-falsa) · [Glossário](glossario.md)

### 2026-12-08 — Aceitar um convite no web

A fatia 5 da spec da autenticação no web: quem recebe um convite e já tem conta abre o link, vê de qual organização ele é, entra (ou sai da conta errada) e o aceita.

- **API: preview do convite.** `POST /organizations/invitations/preview`, pública, num controller à parte (`InvitationPreviewController`), para o documento OpenAPI não pedir o access token, com `{ token }`, responde `{ organizationName, email, role, expiresAt }` sem gastar o convite, ou o mesmo 422 `invalid_invitation_token` do aceite. Tem limite próprio, de 10 por minuto por IP. O documento OpenAPI e os tipos do web foram gerados de novo.
- **Aceitar convite.** `/accept-invitation?token=`, pública, servida com `Referrer-Policy: no-referrer`. Pede o preview a cada requisição e mostra, conforme a sessão: o convite e **Entrar**, que leva ao login com o email do convite e volta; **Aceitar convite**, com a conta do email convidado; ou "Este convite é para …, e você entrou como …", com **Sair e continuar**. Um convite que não vale mais mostra "Este convite não vale mais. Peça um novo a quem convidou.", e o 429 do preview pede para aguardar um minuto. Abrir a página não aceita nada: o aceite é o clique.
- **Conta.** Depois do aceite, `/account` mostra "Você entrou na `<organização>`", com o nome que a API dá para uma organização de que a conta é membro.
- **Login.** `/login?email=` preenche o campo Email, se vazio. Precisa de JavaScript.
- **Código do web.** A feature nova `features/invitations/`. `SearchParams`, `tokenOf()` e `hasNotice()` vão para `src/lib/search-params.ts`, e `textOf()` para `src/lib/form-data.ts`, para as duas features usarem. `signOut()`, de `src/lib/session/revoke-session.ts`, revoga a sessão e apaga o cookie, no logout, na redefinição de senha e no **Sair e continuar**. `loginPath()` aceita `email`.
- **Além da spec.** Três pontos:
  - a página do convite precisa de JavaScript, como `/verify-email`: o que ela mostra depende da API e da sessão;
  - quando o aceite responde 403 ou 422, a ação volta para a página do convite, que mostra o estado de agora, em vez de repetir as mensagens;
  - o alerta de `/account` leva o id da organização na URL e pede o nome à API: a query string, qualquer um escreve.
- **Testes.** Na API, o e2e do preview (a resposta, o 422 de cada caso, o convite que continua pendente), o limite na tabela de limites do pipeline e o 429 do 11º preview anônimo do mesmo IP e a consulta no teste de integração do repositório. A API falsa do web ganha o preview, o aceite, `GET /organizations/:organizationId`, a organização Acme e as rotas `/__invitations`, `/__invitations/cancel` e `/__auth/unverify`. Os e2e da fatia ficam em `apps/web/test/e2e/invitations.e2e-spec.ts`, com o axe em cada estado da página.

Documentos: [Páginas de conta](web/reference/paginas-de-conta.md#aceitar-convite) · [Sessão](web/reference/sessao.md#proxy) · [Arquitetura](web/reference/arquitetura.md) · [Testes](web/reference/testes.md#api-falsa) · [Organizações](api/reference/organizacoes.md#ver-o-convite) · [Pipeline HTTP](api/reference/pipeline-http.md#limites) · [Testar os emails no ambiente local](api/how-to/testar-emails-no-ambiente-local.md#aceitar-um-convite) · [Glossário](glossario.md)

### 2026-12-07 — Recuperar a senha no web

A fatia 4 da spec da autenticação no web: quem esqueceu a senha pede um link, troca a senha, é deslogado de todos os aparelhos, recebe um email avisando da troca e entra com a senha nova.

- **API: aviso de senha alterada.** Depois de uma redefinição, a conta recebe o email "Sua senha foi alterada", do template novo `password-changed`, sem link. Quem envia é o `PasswordChangedNotifier`, que ouve o evento `password-reset` do `@nestjs/authentication`: o fluxo do pacote não muda. O email sai depois da resposta; uma falha no envio vai para o log, com o `userId`, e a senha nova continua valendo.
- **Esqueci a senha.** `/forgot-password`, pública, com o campo Email. Depois do envio, sempre "Se houver uma conta com esse email, enviamos um link para redefinir a senha"; o 429 mostra "Aguarde alguns minutos para pedir outro link". O login ganha o link **Esqueci a senha**, e o alerta do 409 do cadastro também.
- **Redefinir a senha.** `/reset-password?token=`, pública, com "Senha nova" e "Confirme a senha nova". A confirmação é conferida pela Server Action. Com sucesso, revoga a sessão deste navegador, que pode ser de outra conta, apaga o cookie e vai para `/login`, com "Senha alterada. Entre com a senha nova"; não faz login. Um link usado, vencido ou sem token mostra "Este link não vale mais", com um link para pedir outro. A resposta traz `Referrer-Policy: no-referrer`.
- **Formulários.** As mensagens do email e os limites e mensagens da senha nova passam a ficar uma vez só em `form-state.ts` (`EMAIL_MESSAGES`, `NEW_PASSWORD_LIMITS`, `NEW_PASSWORD_MESSAGES`), e o schema do email uma vez só em `actions.ts`. `RESEND_VERIFICATION_PROBLEMS` vira `LINK_REQUEST_PROBLEMS`, dividido com o pedido do link de redefinição. O `RegisteredNotice` vira `LoginNotice`, que mostra os dois avisos do login.
- **Login.** Sair de um campo para um link do formulário, como **Esqueci a senha**, não mostra o erro do campo, que empurraria o link para fora do clique. O aviso do login vem de um `Map`: um `?notice=` desconhecido não mostra nada.
- **Além da spec.** Três pontos:
  - `/forgot-password` é pública, e não só para quem não tem sessão: quem está logado e esqueceu a senha não precisa sair antes;
  - `/reset-password` precisa de JavaScript, como `/verify-email`: o formulário só aparece com o token que envia;
  - a hora do aviso de senha alterada vai em UTC: a API não sabe o fuso de quem recebe.
- **Testes.** Na API, um teste de unidade do `PasswordChangedNotifier` e dois e2e: o aviso sai depois da redefinição, e uma falha no envio não desfaz a troca nem muda a resposta. A API falsa do web ganha `POST /auth/password/forgot` e `POST /auth/password/reset`, com o 422, o 429 e a revogação das famílias da conta, e os emails dela passam a ter um tipo (`kind`). Os e2e da fatia ficam em `apps/web/test/e2e/password-reset.e2e-spec.ts`, com o axe nas duas páginas, com e sem erro.

Documentos: [Páginas de conta](web/reference/paginas-de-conta.md#esqueci-a-senha) · [Sessão](web/reference/sessao.md#proxy) · [Testes](web/reference/testes.md#api-falsa) · [Arquitetura](web/reference/arquitetura.md) · [Autenticação](api/reference/autenticacao.md#o-aviso-de-senha-alterada) · [Email](api/reference/email.md#templates) · [Testar os emails no ambiente local](api/how-to/testar-emails-no-ambiente-local.md#redefinir-uma-senha) · [Glossário](glossario.md)

### 2026-12-07 — Log da API legível em desenvolvimento

Em desenvolvimento, o terminal da API mostrava cada linha de requisição com todos os headers da requisição e da resposta. O `apps/api/.pino-prettyrc` passa a configurar o `pino-pretty`: uma linha por entrada, com o contexto antes da mensagem e a linha por requisição resumida em método, URL, status e duração. O JSON que a API escreve, e que vai para produção, não muda.

Documentos: [Pipeline HTTP](api/reference/pipeline-http.md#formato-do-log)

### 2026-12-07 — Criar conta e confirmar o email no web

A fatia 3 da spec da autenticação no web: uma pessoa se cadastra no web, entra direto, vê o aviso de email não verificado, confirma o email pelo link e pode pedir outro. Na API, só o `.env.example` muda.

- **Cadastro.** `/register`, só para quem não tem sessão, com email, senha e nome da organização. A ação cria a conta e entra com as mesmas credenciais; se só o login falhar, vai para o login com "Conta criada. Entre com sua senha". O 409 mostra "Já existe uma conta com este email", com um link para o login. O cabeçalho ganha **Criar conta**.
- **Verificar o email.** `/verify-email?token=`, pública. Abrir a página não chama a API: quem confirma é o clique em **Confirmar email**. A resposta traz `Referrer-Policy: no-referrer`, pelo `headers` do `next.config.ts`.
- **Conta.** Com o email não verificado, `/account` mostra o selo "Email não verificado" e um alerta com o botão **Reenviar**, que pede outro link.
- **Componente.** Entra o `Badge`, do shadcn/ui.
- **Formulários.** O que o login e o cadastro dividem saiu do formulário de login: `useFieldChecks()`, `FormField`, `FormAlert` e `form-state.ts`. Os `id` dos campos passam a vir do `useId()`.
- **API.** O `.env.example` aponta os três links de email para o web, em `http://localhost:3000`. Quem já tem um `apps/api/.env` troca a porta à mão.
- **Além da spec.** Cinco pontos que a implementação acrescentou ou mudou:
  - ao confirmar o email, a ação pergunta à API pela conta da sessão, antes e depois: o link pode ser de outra conta. Só vai para `/account` quando era da conta logada, e não oferece **Reenviar** a uma conta já verificada, para a qual a API não envia nada;
  - `/verify-email` precisa de JavaScript: o servidor lê o token da URL e só então entrega o botão. Com o botão na página pré-renderizada, um clique antes de o token chegar mostrava "Este link não vale mais" para um link válido, e o `no-referrer` tira o `Referer` que o login usa sem JavaScript;
  - os avisos que atravessam um redirecionamento vão na query string (`?notice=registered`, `?notice=email-verified`), e "Email confirmado" só aparece para uma conta que a API diz verificada;
  - o cadastro espera até 30 s pela API, que só responde depois de tentar enviar o email;
  - sair de um campo para o botão de enviar não mostra o erro do campo antes do envio: a mensagem empurrava o botão para fora do clique.
- **Testes.** A API falsa ganha `POST /auth/register`, `POST /auth/email/verify` e `POST /auth/email/verification`, com o 409, o 422 e o 429, os emails enviados em `GET /__auth` e `refuseNextLogin`. Os e2e da fatia ficam em `apps/web/test/e2e/sign-up.e2e-spec.ts`, com o axe em `/register`, `/verify-email` e `/account`.

Documentos: [Páginas de conta](web/reference/paginas-de-conta.md) · [Sessão](web/reference/sessao.md#proxy) · [Proteger uma página](web/how-to/proteger-uma-pagina.md) · [Componentes](web/reference/componentes.md#erros-de-formulário) · [Testes](web/reference/testes.md#api-falsa) · [Arquitetura](web/reference/arquitetura.md) · [Autenticação](api/reference/autenticacao.md#cadastro) · [Configuração](api/reference/configuracao.md) · [Rodar a imagem de produção da API](api/how-to/rodar-a-imagem-de-producao.md) · [Conhecer o template](api/tutorials/conhecer-o-template.md)

### 2026-12-07 — Continuar logado no web

A fatia 2 da spec da autenticação no web: a sessão passa a durar o mesmo que o refresh token, 30 dias a partir da última renovação, e o web renova o access token sem o usuário perceber, uma troca por vez, inclusive com várias abas. A API não muda.

- **Cookie.** O `Max-Age` passa a ser de 30 dias, contados de novo a cada renovação, e o JWE ganha o `iat`, quando os tokens foram emitidos. Um cookie da fatia 1 vale como "sem sessão".
- **Renovação.** `renewSession()`, em `apps/web/src/lib/session/renew-session.ts`, troca o refresh token e regrava o cookie quando o access token venceu ou falta menos de 60 s. Um refresh recusado apaga o cookie e leva ao login.
- **Single-flight.** As trocas do mesmo refresh token viram uma só: as requisições simultâneas esperam a mesma troca, e o resultado fica guardado por 30 s. Só vale dentro de uma instância do web.
- **Onde renova.** O Route Handler `GET /session/refresh`, público no proxy, para onde `getCurrentUser()` e `getAuthenticatedApi()` redirecionam numa página; e as Server Actions, que chamam `renewSession()`. O logout renova antes de revogar, porque a API exige um access token dentro do prazo. O proxy não muda.
- **Mudança de assinatura.** `getAuthenticatedApi()` passa a receber o caminho da página, `getAuthenticatedApi(next)`. `findCurrentUser()` devolve `null` enquanto o access token está na hora de renovar.
- **ADR.** O [0021](adr/0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md) passa a `accepted`.
- **Além da spec.** Cinco pontos que a implementação acrescentou:
  - a margem de 60 s nunca passa da metade da vida do access token: com um token de 1 minuto ou menos, a renovação não teria fim;
  - `/session/refresh` não troca de novo tokens emitidos há menos de 30 s, e um 401 logo depois de renovar leva ao login com `reauth=1`, em vez de renovar sem fim (`redirectRefusedSession()`);
  - com a API fora do ar, `/session/refresh` responde 503 e mantém o cookie;
  - o cabeçalho de uma página pública aberta com o access token vencido pede a renovação pelo navegador (`SessionRenewer` e a Server Action `renew`): sem isso, ele ficava sem o email;
  - o mapa do single-flight fica no `globalThis`, porque o bundler pode carregar o módulo mais de uma vez.
- **Produção.** Com mais de uma instância do web, o load balancer precisa de sticky session.
- **Testes.** A API falsa ganha `POST /auth/refresh`, de uso único e com reuso que revoga a família, e `POST /__auth/revoke`. Os e2e da renovação ficam em `apps/web/test/e2e/session.e2e-spec.ts`, e os auxiliares do login vão para `test/e2e/support.ts`.
- **Glossário:** entram **Renovação** e **Single-flight**; **Sessão** ganha a duração.

Documentos: [Sessão](web/reference/sessao.md) · [ADR 0021](adr/0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md) · [Proteger uma página](web/how-to/proteger-uma-pagina.md) · [Chamar uma rota da API](web/how-to/chamar-uma-rota-da-api.md) · [Rodar a imagem de produção](web/how-to/rodar-a-imagem-de-producao.md#em-produção) · [Testes](web/reference/testes.md) · [Cliente da API](web/reference/cliente-da-api.md) · [ADR 0021](adr/0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md) · [Glossário](glossario.md)

### 2026-12-07 — Entrar e sair no web

A fatia 1 da spec da autenticação no web: uma conta que já existe entra no web, vê `/account` e o próprio email no cabeçalho, e sai. A API não muda. Ainda não há renovação: a sessão dura o mesmo que o access token, 15 minutos, e depois o usuário volta ao login.

- **Componentes.** O shadcn/ui com Base UI entra em `apps/web/src/components/ui/`, com `Alert`, `Button`, `Card`, `Field`, `Input` e `Spinner`; `/` e `/health` passam a usá-los. O [ADR 0020](adr/0020-usar-shadcn-ui-com-base-ui-nos-componentes-do-web.md) passa a `accepted`. A skill `shadcn` entra em `apps/web/.claude/skills/`, com a origem no `apps/web/skills-lock.json`, e o MCP `shadcn` no `.mcp.json` da raiz; os dois entram nas fontes de consulta do `apps/web/AGENTS.md`.
- **Ambiente.** Variável nova e obrigatória no web, `SESSION_SECRET`: o base64 de exatamente 32 bytes, validado quando o servidor sobe.
- **Sessão.** `apps/web/src/lib/session/`: o cookie `__Host-Http-session`, um JWE com os tokens (`HttpOnly`, `Secure`, `SameSite=Lax`), `getSession()`, `getCurrentUser()`, `getAuthenticatedApi()` e `revokeSession()`. A regra `api-client-only-in-features` passa a aceitar essa pasta.
- **Proxy.** `apps/web/src/proxy.ts` roda antes de toda rota e fecha tudo por padrão: públicas são `/` e `/health`, e `/login` é só para quem não tem sessão. Um cookie adulterado ou vencido é apagado.
- **Login e logout.** `/login`, com erros sem os balões do navegador, checagem ao sair do campo e funcionando sem JavaScript; `/account`; e o menu do cabeçalho, com **Entrar** ou o email, **Conta** e **Sair**. O logout apaga o cookie mesmo com a API fora do ar.
- **Cliente da API.** `getApiClient()` sai. Entram `getRequestApi()`, que repete em toda chamada o `X-Forwarded-For` que o web recebeu, e `createApiClient()`. `getHealth()` passa a receber o cliente.
- **Além da spec.** Três pontos que a implementação acrescentou:
  - `safeNext()` também recusa caracteres de controle e o caminho que vira `//...` depois de normalizado;
  - `getCurrentUser()` manda ao login com `reauth=1`, que o proxy deixa passar: sem isso, um cookie que a API recusa (conta apagada, segredo trocado) ficaria num redirecionamento sem fim entre `/account` e `/login`;
  - o login só revoga a sessão anterior depois que a API aceita a nova, para uma senha errada não derrubar quem estava logado.
- **Testes.** A API falsa ganha a autenticação com estado e as rotas `/__auth`; os e2e cobrem os cenários da fatia, o formulário sem JavaScript e a acessibilidade de `/login`, com o `@axe-core/playwright`; o teste de fumaça confere que uma `SESSION_SECRET` inválida encerra o processo. Os e2e passam a rodar com um worker só.
- **Glossário:** entra **Sessão**.

Documentos: [Sessão](web/reference/sessao.md) · [Componentes](web/reference/componentes.md) · [Proteger uma página](web/how-to/proteger-uma-pagina.md) · [Arquitetura](web/reference/arquitetura.md) · [Configuração](web/reference/configuracao.md#variáveis-de-ambiente) · [Cliente da API](web/reference/cliente-da-api.md) · [Testes](web/reference/testes.md) · [Chamar uma rota da API](web/how-to/chamar-uma-rota-da-api.md) · [Criar uma página](web/how-to/criar-uma-pagina.md) · [Rodar a imagem de produção](web/how-to/rodar-a-imagem-de-producao.md#em-produção) · [Conhecer o web](web/tutorials/conhecer-o-web.md) · [Entrega](reference/entrega.md#teste-de-fumaça-do-web) · [Monorepo](reference/monorepo.md) · [ADR 0020](adr/0020-usar-shadcn-ui-com-base-ui-nos-componentes-do-web.md) · [Glossário](glossario.md)

### 2026-12-07 — Spec da autenticação no web

Só documentação: nenhum código muda. A autenticação no web ganha pesquisa, spec e dois ADRs propostos, antes da implementação. A spec leva ao web os fluxos de conta que a API já oferece (entrar, sair, continuar logado, criar conta, confirmar o email, recuperar a senha e aceitar um convite) em seis fatias verticais, cada uma com os critérios de aceite em cenários BDD.

- **Pesquisa:** as fontes consultadas para cada decisão (RFCs 9700 e 10017, OWASP, o artigo de contas pré-sequestradas, Auth0, Okta e Auth.js, AWS e Vercel, GOV.UK, WCAG, NN/g e MDN, a documentação empacotada do Next e o shadcn/ui).
- **Spec:** um `README.md` com as decisões, as páginas, a estrutura, como uma fatia é validada e as pendências, e um arquivo por fatia.
- **ADRs propostos:** [0020](adr/0020-usar-shadcn-ui-com-base-ui-nos-componentes-do-web.md), shadcn/ui com Base UI, aceito na fatia 1, e [0021](adr/0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md), a sessão do web num cookie criptografado renovado fora do proxy, aceito na fatia 2.
- **Glossário:** entra **Fatia**; a entrada **Feature** troca "uma fatia do negócio" por "uma parte do negócio", para não confundir os dois termos.

Documentos: [ADR 0020](adr/0020-usar-shadcn-ui-com-base-ui-nos-componentes-do-web.md) · [ADR 0021](adr/0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md) · [Glossário](glossario.md)

### 2026-12-07 — Dependabot deixa de propor o TypeScript 7

Só configuração: nenhum código muda. O `.github/dependabot.yml` ganha uma regra `ignore` para a versão maior nova do `typescript`. O pull request do Dependabot para a 7.0.2 quebrava o lint do web: o `typescript-eslint`, que vem pelo `eslint-config-next`, não aceita o TypeScript 7.0. A atualização fica para quando ele aceitar, à mão.

Documentos: [Entrega](reference/entrega.md#dependabot)

### 2026-12-07 — Pacotes de autenticação, autorização e email do Nest na 1.0.0

Só dependências: nenhum código da API muda. `@nestjs/authentication` sai da 0.1.8, `@nestjs/authorization` da 0.1.4 e `@nestjs/mail` da 0.0.2, os três para a 1.0.0, ainda em versão exata.

- **Tipos.** Os membros `@internal` saem das declarações de tipo dos três pacotes. A API não usava nenhum.
- **Email.** Um header padrão reservado ou repetido no `MailModule` passa a impedir a subida; o `AppMailModule` não configura headers padrão. O texto que o pacote deriva do HTML mostra uma vez só o link cujo rótulo tem entidades e mantém a quebra de linha de um `<br>` com atributos.
- **Sessões.** A redefinição de senha continua exigindo um store de sessões: o `EmptySessionStore` fica.
- **Não adotado.** Passkeys, código de login por email com o magic link e a entrega do login a um cliente de token chegam no `@nestjs/authentication` e não são usados pelo template.

Documentos: [Email](api/reference/email.md#módulo)

### 2026-12-07 — Specs e pesquisas entregues saem do repositório

Só documentação: nenhum código muda. As specs da migração para monorepo e do web, e as pesquisas que as precederam, já foram entregues e saem do repositório. O estado atual continua em `docs/api/`, `docs/web/`, `docs/reference/` e nos ADRs.

- Os ADRs 0016 a 0019 deixam de citar a spec e a pesquisa. As fontes externas que elas consultaram sobre cada decisão passam para as referências de cada ADR; o 0017 ganha a seção.
- As entradas antigas deste changelog deixam de apontar para elas.
- A convenção do `AGENTS.md` continua: uma mudança grande nova ainda começa com pesquisa e spec em `docs/product/`.

Documentos: [ADR 0016](adr/0016-usar-pnpm-em-vez-de-npm.md) · [ADR 0017](adr/0017-organizar-o-repositorio-como-monorepo-com-turborepo.md) · [ADR 0018](adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) · [ADR 0019](adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md)

### 2026-12-07 — Imagem e CI do web

Quarto e último pull request do web: o web ganha imagem Docker de produção com teste de fumaça, o CI passa a rodar só o que foi afetado nos pull requests, e o Dependabot passa a cobrir o web. O comportamento dos apps não muda.

**Para quem contribui:** o `.dockerignore` da raiz saiu. O contexto do build de cada imagem fica em `apps/<app>/Dockerfile.dockerignore`, ao lado do Dockerfile, e o comando de build continua o mesmo. No CI, o job da imagem passa a se chamar `Docker image (api)` e `Docker image (web)`; a verificação a exigir continua sendo `CI passed`.

- **Imagem do web.** `apps/web/Dockerfile`, construído da raiz com `turbo prune web`, no modelo do da API: imagem final sem pnpm, usuário `node`, porta 3000 e `node apps/web/server.js`. O `next.config.ts` ganha `output: 'standalone'` e `outputFileTracingRoot`. A `API_URL` é a única variável obrigatória, lida quando o servidor sobe.
- **Teste de fumaça do web**, `apps/web/test/image/smoke.sh`, na porta 3900 do host: ambiente inválido, páginas e API, usuário e `SIGTERM`. O web sai com código 143 no `SIGTERM`; a API continua saindo com 0.
- **Um contexto de build por imagem.** `apps/api/Dockerfile.dockerignore` tem o conteúdo do antigo `.dockerignore` da raiz, e `apps/web/Dockerfile.dockerignore` é novo. A imagem da API é a mesma.
- **E2E contra o servidor da imagem.** Os e2e do web sobem o `server.js` standalone, com os arquivos estáticos copiados pelo script novo `prepare:standalone`, no lugar do `next start`.
- **`--affected` no CI.** Num pull request que só muda `apps/`, `packages/` e a documentação, os jobs de lint, build e teste rodam as tasks só dos pacotes afetados. Com qualquer outro arquivo mudado, e em todo push, tudo roda. O `.nvmrc` vira dependência global do turbo.
- **Job de imagem em matriz**, um por app, só na tag e sem publicar.
- **Dependabot.** Grupos novos `nextjs` e `openapi`, antes de `dev-dependencies`, e as imagens base dos dois Dockerfiles num pull request só, pelo grupo `node`.
- **Glossário:** mudam **Imagem de produção**, **CI**, **Dependabot** e **Encerramento**.

Documentos: [Entrega](reference/entrega.md#só-o-que-foi-afetado) · [Imagem do web](reference/entrega.md#imagem-do-web) · [Rodar a imagem de produção do web](web/how-to/rodar-a-imagem-de-producao.md) · [Testes do web](web/reference/testes.md#e2e) · [Configuração do web](web/reference/configuracao.md#nextconfigts) · [Monorepo](reference/monorepo.md#só-os-pacotes-afetados) · [Glossário](glossario.md)

### 2026-12-07 — Esqueleto do web com Next.js

Terceiro dos quatro pull requests do web: o template ganha o app `web`, em `apps/web`, com Next.js 16.5. É só o esqueleto: uma página inicial e uma página que mostra a saúde da API, lida pelo servidor. O comportamento da API não muda.

**Para quem contribui:**

- Crie o `apps/web/.env.local` a partir do `apps/web/.env.example` e rode `pnpm install`. O `pnpm dev` passa a subir os dois apps: a API na porta 4000 e o web na 3000.
- Depois de mudar uma rota ou um schema da API, o comando é `pnpm generate`, que regrava o documento OpenAPI e os tipos do web. O `pnpm openapi` continua existindo e faz só a primeira metade.
- Antes do primeiro `pnpm test:e2e`, instale o navegador do Playwright: `pnpm --filter web exec playwright install --only-shell chromium`.

O que entrou:

- **O app.** Next.js 16.5.1 com App Router, React 19.3, Turbopack, Tailwind CSS 4 e TypeScript 6.0, com `cacheComponents`, `partialPrefetching` e `typedRoutes` ligados. As páginas `/` e `/health`, o `error.tsx` e o `not-found.tsx`, em pt-BR.
- **A API só do servidor.** O cliente da API, em `apps/web/src/lib/api/`, é `server-only` e usa os tipos gerados do `apps/api/openapi.json` pelo openapi-typescript, com o openapi-fetch. A `API_URL` é lida em runtime: o `next build` não precisa dela, e o navegador nunca a recebe.
- **Ambiente validado no boot.** `apps/web/src/lib/env.ts` valida a `API_URL` com Zod, e o `instrumentation.ts` encerra o processo com código 1 se ela for inválida.
- **A feature `health`.** Lê `/health` e `/ready` da API. Com a API fora do ar, a página responde 200 e mostra "API indisponível".
- **Regras de arquitetura do web**, no dependency-cruiser: nada importa de `src/app/`, uma feature não importa outra, e só uma feature importa o cliente da API.
- **Lint e testes.** ESLint com o `eslint-config-next` no web; o oxlint continua na API. Vitest com Testing Library para as unidades, e Playwright para os e2e, contra o build de produção e uma API falsa, sem Docker.
- **Turborepo.** `apps/web/turbo.json`, com a task `generate` e os ajustes de `build` e `test:e2e`. Scripts novos na raiz: `pnpm web:dev` e `pnpm generate`.
- **CI.** O passo `OpenAPI document is up to date` passa a conferir também os tipos do web, e a camada `e2e` instala o Chromium do Playwright.
- **Agentes.** `apps/web/AGENTS.md`, com as regras do app e o bloco que o `next dev` mantém, e `apps/web/CLAUDE.md`. As skills `next-dev-loop`, `next-cache-components-optimizer` e `next-partial-prefetching-optimizer`, do repositório `vercel/next.js`, entram em `apps/web/.claude/skills/`, com a origem em `apps/web/skills-lock.json`. O `AGENTS.md` da raiz ganha o web na tabela de apps, nos comandos, nas fontes de consulta e na documentação.
- **`pnpm-workspace.yaml`.** Os scripts de instalação do `sharp` e do `unrs-resolver` ficam negados, o TypeScript 6 é aceito como peer do openapi-typescript, e o pnpm registrou os pacotes do Next 16.5.1 em `minimumReleaseAgeExclude`.
- **Escopos de commit novos:** `web` e `web/<área>`.
- O [ADR 0018](adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) passa a `accepted`.
- **Glossário:** entram **Web**, **Cliente da API**, **Navegador** e **Aplicação**; mudam **App**, **Feature**, **Regra de arquitetura** e **Teste e2e**. Fora de `docs/api/`, os documentos passam a dizer "a API" no lugar de "a aplicação".

Documentos: [Conhecer o web](web/tutorials/conhecer-o-web.md) · [Chamar uma rota da API](web/how-to/chamar-uma-rota-da-api.md) · [Criar uma página](web/how-to/criar-uma-pagina.md) · [Adicionar uma variável de ambiente ao web](web/how-to/adicionar-variavel-de-ambiente.md) · [Arquitetura do web](web/reference/arquitetura.md) · [Configuração do web](web/reference/configuracao.md) · [Cliente da API](web/reference/cliente-da-api.md) · [Testes do web](web/reference/testes.md) · [Por que o web só chama a API do servidor](web/explanation/por-que-o-web-so-chama-a-api-do-servidor.md) · [Monorepo](reference/monorepo.md) · [Entrega](reference/entrega.md#jobs) · [Desenvolvimento com IA](explanation/desenvolvimento-com-ia.md#a-ordem-das-fontes) · [`CONTRIBUTING.md`](../CONTRIBUTING.md#escopos) · [ADR 0018](adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) · [Glossário](glossario.md)

### 2026-12-07 — Documento OpenAPI versionado

Segundo dos quatro pull requests do web: a API passa a gravar o documento OpenAPI em `apps/api/openapi.json`, versionado. É o contrato de onde um cliente gera os tipos, sem subir a API. O comportamento da API não muda: `/docs` e `/docs-json` continuam iguais.

**Para quem contribui:** depois de mudar uma rota, um schema de requisição ou de resposta, ou um decorator `@Api*`, rode `pnpm openapi` e commite o `apps/api/openapi.json`. Com o arquivo desatualizado, o CI e o `pnpm test:e2e` falham.

- Comando novo, `pnpm openapi`: constrói a API e grava o documento, sem servidor HTTP, `.env`, banco nem SMTP. O script `apps/api/src/openapi.cli.ts` cria a aplicação no modo preview do Nest.
- O documento servido e o gravado saem da mesma função, `createOpenApiDocument()`, e os caminhos, de `configureRouting()`, extraída do `configureApp`.
- Primeiro `turbo.json` de pacote, `apps/api/turbo.json`, com a task `openapi`: depende do `build` do app e tem cache.
- O job `Lint and build` do CI ganha o passo `OpenAPI document is up to date`, que regenera o arquivo e falha se ele diferir do commitado.
- Teste e2e novo: o arquivo commitado é igual ao corpo de `GET /docs-json`.
- O Prettier não formata o `apps/api/openapi.json`.
- O [ADR 0019](adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md) passa a `accepted`.
- O `AGENTS.md` da raiz lista o `pnpm openapi`.
- O `REVIEW.md` e os [casos aceitos](api/reference/arquitetura.md#console-nos-comandos-de-linha-de-comando) da arquitetura passam a listar o `console` do `openapi.cli.ts`.
- Glossário: entra **Documento OpenAPI versionado**.

Documentos: [Pipeline HTTP](api/reference/pipeline-http.md#documento-versionado) · [Criar uma feature](api/how-to/criar-uma-feature.md#passos) · [Monorepo](reference/monorepo.md#configuração-de-pacote) · [Entrega](reference/entrega.md#jobs) · [ADR 0019](adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md) · [Glossário](glossario.md)

### 2026-12-07 — A API escuta na porta 4000

Primeiro dos quatro pull requests do web: a porta padrão da API passa de 3000 para 4000. A 3000 fica livre para o web, e começa a convenção de portas do monorepo: front na faixa 3xxx, back na faixa 4xxx.

**Mudança incompatível:** sem `PORT` definida, a API escuta na 4000, e a imagem expõe a 4000. Para manter a porta antiga, defina `PORT=3000` no `apps/api/.env` ou no ambiente do container. Quem já define `PORT` não precisa fazer nada. Quem publica o container sem definir `PORT` troca o mapeamento para a 4000 (`-p 127.0.0.1:4000:4000`), e o mesmo vale para o proxy ou a verificação de saúde que apontam para a 3000.

- O default de `PORT` no schema do ambiente, o `apps/api/.env.example` e o `EXPOSE` do `Dockerfile` passam a `4000`.
- O teste de fumaça da imagem publica o container na porta 4900 do host, antes 3900; `SMOKE_PORT` continua valendo.
- Seção nova em Monorepo, [Portas](reference/monorepo.md#portas), com a tabela de apps e portas e a regra para um app novo e para as portas de teste.
- O `README.md`, o tutorial, os guias e as referências trocam `localhost:3000` por `localhost:4000`. As entradas antigas deste changelog e os ADRs continuam citando a 3000.

Documentos: [Monorepo](reference/monorepo.md#portas) · [Configuração](api/reference/configuracao.md) · [Pipeline HTTP](api/reference/pipeline-http.md) · [Entrega](reference/entrega.md#execução) · [Rodar a imagem de produção](api/how-to/rodar-a-imagem-de-producao.md) · [Conhecer o template](api/tutorials/conhecer-o-template.md)

### 2026-12-07 — Plano do web com Next.js

Só documentação: nenhum código muda. O template vai ganhar um app web Next.js 16.5 em `apps/web`, só com o esqueleto: página inicial e página de health da API. O trabalho fica dividido em quatro pull requests, cada um com critérios de aceite:

1. A API passa a escutar na porta 4000 por padrão, uma mudança incompatível.
2. O documento OpenAPI passa a ser gravado em `apps/api/openapi.json`, versionado.
3. Entra o esqueleto do web.
4. Entram a imagem e o CI do web.

- ADRs novos, ainda `proposed`: [0018](adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) (Next.js self-hosted, chamando a API só do servidor) e [0019](adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md) (cliente gerado com openapi-typescript e openapi-fetch).
- O plano e os ADRs foram revistos antes do merge, contra a documentação oficial das versões instaladas e com testes em projetos descartáveis. O que a revisão mudou: o openapi-typescript e o openapi-fetch em modo de manutenção, o TypeScript fixado na 6.0, o cliente da API criado sob demanda com `connection()`, o `process.exit(1)` na validação do ambiente, o código 143 no `SIGTERM`, a task `openapi` só na API, um contexto de build por imagem e as lacunas do `--affected`.

Documentos: [ADRs](adr/index.md)

### 2026-12-07 — As tasks rodam pelo Turborepo

Terceiro e último pull request da migração para monorepo: os checks da raiz passam a rodar pelo Turborepo 2.11.13, com cache local. Os comandos da raiz continuam com os mesmos nomes, e o comportamento da API não muda.

- `pnpm build`, `pnpm test`, `pnpm test:int` e `pnpm test:e2e` rodam `turbo run <task>`, e `pnpm lint` roda as tasks `lint`, `check-types` e `lint:arch` em paralelo, antes do Prettier. Uma task que não mudou desde a última execução vem do cache, em `.turbo/`; `test:int` e `test:e2e` rodam sempre.
- No app `api`, os scripts `lint:code` e `lint:types` passam a se chamar `lint` e `check-types`; `lint:arch` continua. O `lint` do app agora é só o oxlint: quem rodava `pnpm --filter api lint` para os três usa `pnpm lint`, da raiz.
- Comando novo, `pnpm dev`: sobe a task `dev` de todos os apps pelo turbo, hoje só a API. `pnpm start:dev` continua.
- `turbo.json` novo. As tasks rodam no modo estrito de ambiente, sem as variáveis do shell; `test:int` e `test:e2e` recebem `TESTCONTAINERS_*`. Os comandos `db:*`, `db:migrate:release` e `users:promote` continuam fora do turbo, por `pnpm --filter api`, para que um `DATABASE_URL` do shell chegue a eles.
- O `Dockerfile` ganha o estágio `prune` (`turbo prune api --docker`): a instalação das dependências só é refeita quando um `package.json` ou o lockfile muda. O conteúdo da imagem é o mesmo.
- O CI roda cada task com `pnpm turbo run <task>`, com a telemetria do turbo desligada.
- A skill `turborepo` entra em `.claude/skills/`, com o `skills-lock.json` na raiz, e o `AGENTS.md` a indica para a configuração do monorepo.
- Glossário: entra **Task**.

Documentos: [Monorepo](reference/monorepo.md) · [Entrega](reference/entrega.md#jobs) · [Arquitetura](api/reference/arquitetura.md#comandos) · [Adicionar uma variável de ambiente](api/how-to/adicionar-variavel-de-ambiente.md#variável-que-uma-task-lê-do-shell) · [Glossário](glossario.md)

### 2026-12-05 — A API em `apps/api` e a documentação dela em `docs/api`

Segundo dos três pull requests da migração para monorepo: o repositório vira um monorepo pnpm, com a API em `apps/api`. O comportamento da API não muda.

**Mudança incompatível para quem contribui:**

- Mova o seu `.env` para `apps/api/.env`. Se você mudava `POSTGRES_PORT`, `MAILPIT_SMTP_PORT` ou `MAILPIT_UI_PORT` nele, crie um `.env` na raiz só com essas variáveis: é o que o Docker Compose lê.
- Apague `node_modules` e `dist` da raiz e rode `pnpm install`.
- A imagem é construída a partir da raiz: `docker build -f apps/api/Dockerfile -t template-nest-ai .`. O teste de fumaça é `bash apps/api/test/image/smoke.sh template-nest-ai`.
- Os caminhos mudam: `src/` é `apps/api/src/`, e os documentos da API estão em `docs/api/`.

O que mudou:

- `src/`, `test/`, `drizzle/`, as configurações (Nest CLI, TypeScript, Vitest, Drizzle Kit, oxlint, dependency-cruiser), o `Dockerfile`, o `.env.example` e o `package.json` foram para `apps/api/`. O pacote se chama `api`.
- `package.json` novo na raiz, com o Prettier e os scripts que delegam ao app: `build`, `lint`, `test`, `test:int`, `test:e2e`, `start:dev`, `db:generate`, `db:migrate`, `db:migrate:release` e `users:promote` continuam rodando da raiz com o mesmo nome. Os outros scripts rodam com `pnpm --filter api <script>` (`arch:graph`, `test:cov`, `lint:arch`...).
- O `Dockerfile` instala pelo lockfile da raiz e separa o app e as dependências de produção com `pnpm deploy`. O conteúdo da imagem é o mesmo.
- O `AGENTS.md` foi dividido: a raiz fica com o projeto, os comandos, o fluxo de entrega, a documentação e os commits; `apps/api/AGENTS.md` (com um `CLAUDE.md` ao lado) fica com a arquitetura da API. As seis skills do Nest foram para `apps/api/.claude/skills/`.
- `docs/api/{tutorials,how-to,reference,explanation}/` recebe os documentos da API. Na raiz de `docs/` ficam os que valem para o repositório inteiro: [Entrega](reference/entrega.md), [Começar um projeto](how-to/comecar-um-projeto-a-partir-do-template.md), [Configurar o repositório no GitHub](how-to/configurar-o-repositorio-no-github.md) e [Desenvolvimento com IA](explanation/desenvolvimento-com-ia.md). Os links, inclusive os das entradas antigas deste changelog, apontam para os lugares novos.
- O CI roda os passos de lint com `pnpm --filter api`, e o Dependabot procura a imagem base em `apps/api`.
- Script novo na raiz, `pnpm lint:docs`: verifica com o `remark-validate-links` se os links relativos e as âncoras da documentação resolvem. O CI ganha o job `Docs links`, que roda também no pull request só de documentação.
- Glossário: entram **App** e **Monorepo**.

Documentos: [ADR 0017](adr/0017-organizar-o-repositorio-como-monorepo-com-turborepo.md) · [Entrega](reference/entrega.md#imagem-de-produção) · [Começar um projeto a partir do template](how-to/comecar-um-projeto-a-partir-do-template.md) · [Configuração](api/reference/configuracao.md) · [Arquitetura](api/reference/arquitetura.md#comandos) · [`CONTRIBUTING.md`](../CONTRIBUTING.md#escopos) · [Glossário](glossario.md)

### 2026-12-05 — pnpm no lugar do npm

Primeiro dos três pull requests da migração para monorepo: o gerenciador de pacotes passa a ser o pnpm 12.26.0, ainda no layout de um pacote só. O comportamento da API não muda.

**Mudança incompatível para quem contribui:** instale o pnpm 12.26.0 (`npm install --global pnpm@12.26.0`), apague o `node_modules` e rode `pnpm install`. Os scripts continuam com os mesmos nomes: `npm run <script>` vira `pnpm <script>`, e o argumento de um script vai sem `--` (`pnpm users:promote ana@example.com`). A exceção é o script `deploy`: `pnpm deploy` é um comando do próprio pnpm, então rode `pnpm run deploy`.

- Sai o `package-lock.json` e entra o `pnpm-lock.yaml`, gerado por `pnpm import`: as versões resolvidas são as mesmas.
- O `package.json` declara a versão do pnpm em `devEngines.packageManager`, com `onFail: "warn"`: quem roda outra versão recebe um aviso. Por isso o `pnpm-lock.yaml` tem dois documentos YAML, o primeiro com a versão do pnpm. O CI (`pnpm/action-setup`) e o `Dockerfile` leem a versão de lá.
- `pnpm-workspace.yaml` novo: nega os quatro scripts de instalação de dependências (`allowBuilds`), nenhum deles necessário, e aprova a skill oficial `drizzle`, que o `pnpm install` liga em `.claude/skills/drizzle` a partir do `drizzle-kit` instalado.
- O `Dockerfile` instala as dependências com o pnpm nos estágios de build. A imagem final parte do Node.js puro e continua sem gerenciador de pacotes: os comandos de operação nela são `node dist/database/migrate.cli.js` e `node dist/users/users.cli.js <email>`.
- A mensagem de uso do `users:promote` passa a ser `Usage: users:promote <email> (in the image: node dist/users/users.cli.js <email>)`.
- O CI instala com `pnpm install --frozen-lockfile` e guarda o cache do pnpm. O Dependabot continua no ecossistema `npm`, que cobre o pnpm.
- Escopo de commit novo, `monorepo`, para o gerenciador de pacotes e a organização do repositório.
- A documentação troca os comandos para o pnpm e explica como instalá-lo. As entradas antigas deste changelog e os ADRs anteriores continuam citando o npm.

Documentos: [ADR 0016](adr/0016-usar-pnpm-em-vez-de-npm.md) · [Entrega](reference/entrega.md#imagem-de-produção) · [Começar um projeto a partir do template](how-to/comecar-um-projeto-a-partir-do-template.md#instalar-o-pnpm) · [Banco de dados](api/reference/banco-de-dados.md#comandos) · [Usuários](api/reference/usuarios.md#comando-userspromote) · [Promover um usuário a administrador](api/how-to/promover-usuario-a-admin.md) · [`CONTRIBUTING.md`](../CONTRIBUTING.md#escopos) · [Glossário](glossario.md)

### 2026-12-05 — Plano da migração para monorepo com Turborepo e pnpm

Só documentação: nenhum código muda. O template vai virar um monorepo com pnpm e Turborepo, com a API em `apps/api`, em três pull requests (pnpm, `apps/api` com `docs/api`, Turborepo). A escolha comparou Turborepo, Nx, dois templates com subtree, fork e esperar um front real.

- O `AGENTS.md` passa a pedir pesquisa e spec antes de implementar uma mudança grande.

### 2026-12-05 — O OpenAPI descreve as respostas de sucesso de tasks, users, auth e health

Fecha a #48. Toda rota de `tasks`, `users`, `auth` e `health` declara a resposta de sucesso no `/docs-json`, com schema e, quando há corpo, exemplo, no padrão que `organizations` estabeleceu. A issue deixava `health` de fora; ela entrou para que toda rota da aplicação tenha o corpo descrito.

- `tasks.mapper.ts` e `users.mapper.ts` declaram `taskResponseSchema` e `userResponseSchema`, com `.meta({ id, example })`, e os tipos `TaskResponse` e `UserResponse` passam a ser inferidos deles. As datas saem dos mappers já como texto ISO 8601; o JSON das respostas não muda.
- Volta o `src/auth/auth.mapper.ts`, agora com os schemas das respostas de `auth` (`TokenPairResponse`, `EmailVerifiedResponse`, `PasswordResetResponse`) e com `toTokenPairResponse`, que lista os campos do `TokenPair` do pacote.
- Os controllers declaram `@ApiCreatedResponse`, `@ApiOkResponse` (com `pageResponseSchema(item)` nas listas), `@ApiNoContentResponse` nos 204 e `@ApiAcceptedResponse` nos 202.
- `tasks.schemas.ts` exporta `taskStatusSchema`, usado no body e na resposta.
- `/health` e `/ready` declaram o corpo do 200, com `livenessResponseSchema` e `readinessResponseSchema` (componentes `LivenessResponse` e `ReadinessResponse`), de `src/health/health-check.schema.ts`. O 503 continua sendo o problema da `default`.
- `test/openapi.e2e-spec.ts` passa a reprovar uma operação sem resposta de sucesso declarada (ou um 200 ou 201 sem corpo) e um `example` que não passa no seu schema. O e2e de cada feature valida as respostas reais com os schemas e confere o `$ref` e o exemplo de uma rota.
- O tutorial e o how-to de feature nova mostram o campo novo no schema de resposta e no exemplo.

Documentos: [Pipeline HTTP](api/reference/pipeline-http.md#o-que-entra-no-documento) · [Saúde e encerramento](api/reference/saude.md#resposta-de-sucesso) · [Tarefas](api/reference/tarefas.md#rotas) · [Usuários](api/reference/usuarios.md#rotas) · [Autenticação](api/reference/autenticacao.md#rotas) · [Criar uma feature](api/how-to/criar-uma-feature.md) · [Conhecer o template](api/tutorials/conhecer-o-template.md) · [Glossário](glossario.md)

### 2026-12-04 — O build reprova global do Vitest em código de produção

Corrige a #38. O `tsconfig.build.json` passa a declarar só os tipos do Node (`"types": ["node"]`), em vez de herdar do `tsconfig.json` também os de `vitest/globals`.

- Um `vi.fn()`, `describe()` ou `expect()` esquecido num arquivo de `src/` que não é `*spec.ts` falha no `npm run build` (`TS2304`). Antes ele passava no lint e no build e só falhava em runtime, com `ReferenceError`.
- O `npm run lint:types` continua usando o `tsconfig.json`, com os globais dos testes: quem pega esse caso é o build.

Documentos: [Arquitetura](api/reference/arquitetura.md#comandos)

### 2026-12-04 — Logs pelo Pino, com o request ID em toda linha

Troca o `ConsoleLogger` do Nest pelo Pino, por meio do `nestjs-pino` (#53). A [ADR 0015](adr/0015-usar-pino-com-nestjs-pino-para-o-request-id-em-toda-linha.md) substitui a 0007.

**Quebra o formato de log:** painéis e alertas que consultam os campos antigos precisam mudar. **Quebra a convenção de log:** o objeto de campos vem antes da mensagem.

- Toda linha escrita durante uma requisição, por qualquer `Logger`, leva o `reqId`, sem que ele seja passado. É o mesmo valor do header `X-Request-Id` e do `requestId` do corpo de erro.
- Configuração padrão do Pino e do `pino-http`. Campos do Pino: `msg` no lugar de `message`, `time` no lugar de `timestamp`, `err` no lugar de `error`, e `hostname`. O `level` vira número (30 `info`, 50 `error`).
- JSON em stdout em todos os ambientes. `npm run start:dev` e `npm run start:debug` mostram o log pelo `pino-pretty`.
- A linha de requisição passa a ser a do `pino-http`: `request completed` (ou `request errored` no 5xx, ainda em nível 30), com `req` (método, URL, headers), `res`, `responseTime` e `reqId`. Saem o contexto `HTTP`, `route`, `status`, `durationMs` e `userId`.
- `/health`, `/ready`, o Swagger UI e uma URL desconhecida fora de `/api` não geram mais linha de requisição. Sai o `STATIC_MOUNTS`.
- Os campos vão antes da mensagem: `logger.log({ orderId }, 'Payment captured')` e `logger.error({ err: error }, 'Charge failed')`. O `ProblemDetailsFilter` não passa mais o `requestId`.
- O mascaramento passa a valer só para os headers `authorization`, `cookie` e `set-cookie` da linha de requisição. O que a aplicação loga não é mais mascarado: nunca passe um segredo ao logger.
- O `ProblemDetailsFilter` fica mais curto: o `detail` vem do `message` da exceção, o `ValidationException` ganha o `errorCode` `validation_error`, e o filtro deixa de encerrar a conexão de uma resposta já iniciada (nenhuma rota faz streaming). O corpo das respostas não muda.
- Nos testes e2e, `logs(app)` lê as linhas JSON no lugar do `CapturingLogger`.

Documentos: [Pipeline HTTP](api/reference/pipeline-http.md#logs) · [Saúde e encerramento](api/reference/saude.md#resposta-de-falha) · [Conhecer o template](api/tutorials/conhecer-o-template.md) · [ADR 0015](adr/0015-usar-pino-com-nestjs-pino-para-o-request-id-em-toda-linha.md) · [Glossário](glossario.md)

### 2026-12-03 — Tarefas pertencem a uma organização

Etapa do roadmap de Organizações (#45). Há migration nova, `move_tasks_to_organizations`.

**Quebra o contrato:** as rotas de tarefas mudaram de `/api/v1/tasks` para `/api/v1/organizations/:organizationId/tasks`; as antigas respondem 404. **Apaga dados:** a migration apaga todas as tarefas existentes, em vez de movê-las para uma organização do dono.

- Uma tarefa pertence a uma organização (`organization_id`, com `ON DELETE CASCADE`), não mais a uma conta (`owner_id` saiu). Todo membro, de qualquer papel, cria, vê, altera e apaga todas as tarefas da organização.
- Quem não é membro, e uma organização que não existe, recebem o mesmo 404 `organization_not_found`. Uma tarefa de outra organização responde 404 `task_not_found`.
- A tarefa guarda quem a criou em `created_by` (`ON DELETE SET NULL`, com índice), e a resposta ganha `createdBy`. As tarefas ficam na organização quando o autor sai ou é removido, e perdem o autor quando a conta dele é excluída.
- O título é único por organização (`tasks_organization_id_title_unique`), não mais por conta.
- `OrganizationsService.membership(userId, organizationId)` é público: devolve o membro ou rejeita com `OrganizationNotFoundError`. É o que uma feature com dados de uma organização chama antes de tocar neles.
- `tasks` continua sendo a feature de referência, agora com dados de uma organização; o como-fazer de criar uma feature diz o que trocar para um recurso que pertence a uma conta.
- Caso aceito novo: a participação é conferida sem trava, e um membro removido no mesmo instante em que grava uma tarefa ainda conclui essa escrita.

Documentos: [Tarefas](api/reference/tarefas.md) · [Organizações](api/reference/organizacoes.md#organizationsservice) · [Autorização](api/reference/autorizacao.md#recursos-de-uma-organização) · [Arquitetura](api/reference/arquitetura.md#participação-conferida-sem-trava-nas-tarefas) · [Criar uma feature](api/how-to/criar-uma-feature.md) · [Conhecer o template](api/tutorials/conhecer-o-template.md) · [Testes](api/reference/testes.md) · [Banco de dados](api/reference/banco-de-dados.md#listas-paginadas) · [Pipeline HTTP](api/reference/pipeline-http.md) · [Glossário](glossario.md)

### 2026-12-03 — Organizações: convidar usuários por email

Etapa 3 do roadmap de Organizações (#44). Há migration nova, `create_organization_invitations`, com a tabela `organization_invitations`.

**Quebra o ambiente:** variável nova e obrigatória, `ORGANIZATION_INVITATION_URL`, a página do front end que o link do convite abre, com `?token=`. Sem ela a aplicação não sobe. **Acrescente-a ao seu `.env`**; o valor do `.env.example` serve no ambiente local.

- Quatro rotas:
  - `POST /organizations/:organizationId/invitations` convida um email como `admin` (só `owner`) ou `member` (`owner` e `admin`). Exige email verificado e aceita 10 convites a cada 10 minutos por usuário. Responde 201 com `{ id, email, role, invitedBy, expiresAt }`; o token só sai no email.
  - `GET /organizations/:organizationId/invitations` lista os convites pendentes, paginados por cursor, a `owner` e `admin`.
  - `DELETE /organizations/:organizationId/invitations/:invitationId` cancela um convite.
  - `POST /organizations/invitations/accept` aceita com o token do link, logado com a conta do email convidado; também marca o email como verificado.
- Um convite vence em 7 dias. Convidar de novo o mesmo email substitui o convite pendente: o link antigo para de funcionar e vale o papel novo. O email sai depois do commit; se o envio falha, o convite é apagado e a resposta é 503 `email_delivery_failed`.
- Dois aceites simultâneos do mesmo token criam um único vínculo: um `DELETE ... RETURNING` gasta o convite.
- Um convite vale enquanto quem o enviou pode convidar com aquele papel: remover o membro, ele sair ou ser rebaixado apaga os convites pendentes que o papel dele não permite mais.
- O job de limpeza (`ExpiredTokensJob`) também apaga os convites vencidos.
- Erros novos: `already_member` (409), `invitation_not_found` (404), `invalid_invitation_token` (422), `invitation_email_mismatch` (403) e `email_delivery_failed` (503).
- Template de email novo, `organization-invitation`. O partial `link-fallback` fica só com o endereço por extenso: cada template escreve o próprio prazo.
- Habilidades novas na `OrganizationsPolicy`: `invite` e `manageInvitations`. Namespace de configuração novo: `organizations` (`invitationUrl`, `invitationTtlDays`). `UsersService` exporta `normalizeEmail`, e `OrganizationsRepository.lock` devolve o nome da organização.

Documentos: [Organizações](api/reference/organizacoes.md#convites) · [Email](api/reference/email.md#templates) · [Configuração](api/reference/configuracao.md) · [Pipeline HTTP](api/reference/pipeline-http.md#catálogo) · [Limites](api/reference/pipeline-http.md#limites) · [Autenticação](api/reference/autenticacao.md#job-de-limpeza) · [Autorização](api/reference/autorizacao.md) · [Banco de dados](api/reference/banco-de-dados.md#tabelas) · [Testar os emails no ambiente local](api/how-to/testar-emails-no-ambiente-local.md#aceitar-um-convite) · [Rodar a imagem de produção](api/how-to/rodar-a-imagem-de-producao.md) · [Glossário](glossario.md)

### 2026-12-03 — Botão Authorize no Swagger UI

- O documento OpenAPI declara o esquema `bearer` (JWT), com `addBearerAuth()` em `src/http/openapi.ts`. O Swagger UI ganha o botão **Authorize**, que recebe o access token e o manda nas chamadas feitas pela página.
- As rotas fechadas pedem o token no documento com `@ApiBearerAuth()`: os controllers `tasks`, `users` e `organizations`, e `POST /auth/logout` e `POST /auth/email/verification`. Elas aparecem com cadeado.
- Teste novo, `test/openapi.e2e-spec.ts`: chama cada operação sem token e confere que as que pedem o token são exatamente as que o guard recusa, com o 401 `missing_credentials`.

Documentos: [Pipeline HTTP](api/reference/pipeline-http.md#autenticação-no-documento), [Autenticação](api/reference/autenticacao.md#rotas-fechadas-por-padrão), [Abrir uma rota e ler o usuário autenticado](api/how-to/abrir-rota-e-ler-o-usuario-autenticado.md#abrir-uma-rota), [Criar uma feature](api/how-to/criar-uma-feature.md), [Testes](api/reference/testes.md)

### 2026-12-03 — Linha de log dos arquivos do Swagger UI

- Os arquivos estáticos do Swagger UI (CSS, `swagger-ui-bundle.js`, favicons), servidos sob `/docs` sem rota, saíam no log como `GET unmatched 200` ou `304`, como se nada tivesse atendido. Agora a linha traz o caminho da montagem: `GET /docs/* 304`. O `requestLogMiddleware` lê o `req.baseUrl` que o `NodeRouter` deixa quando um middleware montado responde, só para os caminhos de `STATIC_MOUNTS`: o `baseUrl` é o trecho da URL que casou, e uma montagem com parâmetro levaria o valor dele ao log.
- Continua `unmatched` a requisição que não chegou a um handler nem a um arquivo, inclusive um arquivo inexistente sob `/docs`.

Documentos: [Pipeline HTTP](api/reference/pipeline-http.md#linha-por-requisição)

### 2026-12-03 — Organizações: criadas no cadastro, com membros e papéis

**Quebra o contrato:** `POST /auth/register` passa a exigir `organizationName` (de 1 a 100 caracteres, sem os espaços das pontas). Um cliente que não o manda recebe 400 `validation_error`.

Etapa 2 do roadmap de Organizações (#43). Há migration nova: `create_organizations`, com as tabelas `organizations` e `organization_members`. As contas que já existem não ganham organização.

- Feature nova `src/organizations/`. O cadastro cria a conta, a organização e o vínculo `owner` num único `@Transactional()` (`OrganizationsService.createWithOwner`); o email de verificação sai depois do commit.
- Sete rotas: `GET /organizations`, `GET` e `PATCH /organizations/:organizationId`, `GET /organizations/:organizationId/members`, `PATCH` e `DELETE /organizations/:organizationId/members/:userId` e `DELETE /organizations/:organizationId/membership`. As que mudam a organização ou os membros exigem email verificado.
- Papéis na organização: `owner`, `admin` e `member`. O papel do sistema não vale dentro de uma organização. As permissões são habilidades da `OrganizationsPolicy`, conferidas no service com `AuthorizationService.authorize()` depois de carregar o vínculo: quem não é membro recebe 404 `organization_not_found`, igual a uma organização que não existe, antes de qualquer 403.
- Uma organização mantém sempre um `owner`: 409 `last_owner`. As mudanças de membros travam a linha da organização, e dois owners que se rebaixam ao mesmo tempo deixam um owner.
- Erros novos: `organization_not_found`, `member_not_found` e `last_owner`.
- O OpenAPI descreve as respostas de sucesso das rotas de organizações, com schema e exemplo: `organizationResponseSchema` e `memberResponseSchema`, do mapper, declarados com `@ApiOkResponse({ standardSchema })`, e `pageResponseSchema(item)` para as listas. As outras features ainda não declaram as delas.
- `toPage` aceita `cursorOf`, para listas ordenadas por outra coluna que não `id`. `signIn`, dos testes e2e, devolve também o `userId`. `users.service.ts` reexporta o tipo `NewUser`.

Documentos: [Organizações](api/reference/organizacoes.md) · [Autorização](api/reference/autorizacao.md#recursos-de-uma-organização) · [Autenticação](api/reference/autenticacao.md#cadastro) · [Banco de dados](api/reference/banco-de-dados.md#tabelas) · [Pipeline HTTP](api/reference/pipeline-http.md#catálogo) · [OpenAPI](api/reference/pipeline-http.md#o-que-entra-no-documento) · [Gravar por duas features numa transação](api/how-to/gravar-por-duas-features-numa-transacao.md) · [Testar os emails no ambiente local](api/how-to/testar-emails-no-ambiente-local.md) · [Conhecer o template](api/tutorials/conhecer-o-template.md) · [Glossário](glossario.md)

### 2026-12-03 — Transações entre providers com nestjs-cls

Nenhuma mudança no contrato HTTP. Prepara a etapa 2 do roadmap de Organizações, em que o cadastro grava por duas features numa transação só.

- Entram `nestjs-cls`, `@nestjs-cls/transactional` e `@nestjs-cls/transactional-adapter-drizzle-orm`. O `DatabaseModule` registra o `ClsModule` global com o plugin transacional sobre o client do `@nestjs/drizzle`.
- `UsersRepository`, `TasksRepository`, `DrizzleRefreshTokenStore` e `DrizzleEmailTokenStore` injetam `TransactionHost<DatabaseAdapter>` e consultam por `txHost.tx`. Dentro de um método com `@Transactional()` eles rodam na mesma transação; fora, cada query é confirmada sozinha, como antes. Só a `DatabaseProbe` continua com o client.
- Nenhuma feature usa `@Transactional()` ainda. `src/database/transactions.int-spec.ts` prova o tudo ou nada com dois repositórios.
- `deleteExpired` do store de refresh tokens roda os dois deletes em sequência, e não mais com `Promise.all`: numa transação eles dividem uma conexão.
- Lint: a regra nova `database-client-only-in-database` reprova `@nestjs/drizzle` fora de `src/database/`; controllers e services não importam os tipos do client (`src/database/database.ts`); o oxlint reprova `TransactionHost` em `*.service.ts`, e o dependency-cruiser, `@nestjs-cls/transactional` em controllers.
- Testes: `createTestDatabase` sai. `createTestDatabaseModule({ providers, imports })` monta o `DatabaseModule` da aplicação sobre o banco do arquivo, `testDatabase(app)` devolve o client e `useTestDatabase(builder)` é o override que `createTestApp` também usa. `test/authentication-storage.ts` tem o `authenticationStorageProvider()` dos testes dos stores.

Documentos: [ADR 0014](adr/0014-propagar-transacoes-com-nestjs-cls.md) · [Banco de dados](api/reference/banco-de-dados.md#transações) · [Arquitetura](api/reference/arquitetura.md#regras-do-dependency-cruiser) · [Testes](api/reference/testes.md#banco-dos-testes-de-integração-e-e2e) · [Gravar por duas features numa transação](api/how-to/gravar-por-duas-features-numa-transacao.md) · [Testar código que usa o banco](api/how-to/testar-codigo-que-usa-o-banco.md) · [Paginar uma lista](api/how-to/paginar-uma-lista.md) · [Glossário](glossario.md) · [`REVIEW.md`](../REVIEW.md)

### 2026-12-03 — Tutoriais e explicações: os quatro pilares do Diátaxis

A documentação passa a ter os quatro tipos do Diátaxis: `docs/tutorials/` e `docs/explanation/`, que o `AGENTS.md` já citava, ganham os primeiros documentos.

- Tutorial [Conhecer o template](api/tutorials/conhecer-o-template.md): sobe a API, cria e confirma uma conta, usa `tasks` como um cliente (201, 409, 400, o 404 da tarefa de outra conta, a linha de log), acrescenta um campo `priority` com migration e testes nas três camadas, passa pelas verificações da entrega, vê o lint reprovar um import entre features e desfaz tudo.
- Explicação [Desenvolvimento com IA](explanation/desenvolvimento-com-ia.md): por que as decisões vêm tomadas, a feature de referência, o lint como cerca, `docs/` como contexto, a ordem das fontes, YAGNI e a ordem do fluxo de entrega.
- Explicação [Arquitetura modular](api/explanation/arquitetura-modular.md): por feature e não por camada, o assunto de cada camada, a fronteira por arquivos públicos, as regras no lint, o repositório de classe concreta e os casos aceitos.
- Explicação [Estratégia de testes](api/explanation/estrategia-de-testes.md): uma regra numa camada só, a comparação do objeto inteiro, o caminho do PGlite ao PostgreSQL em container e os testes de concorrência.
- O README aponta para o tutorial no início rápido e lista as quatro pastas; [Arquitetura](api/reference/arquitetura.md) e [Testes](api/reference/testes.md) apontam para as explicações; o glossário ganha **Feature de referência**.

Documentos: [Conhecer o template](api/tutorials/conhecer-o-template.md) · [Desenvolvimento com IA](explanation/desenvolvimento-com-ia.md) · [Arquitetura modular](api/explanation/arquitetura-modular.md) · [Estratégia de testes](api/explanation/estrategia-de-testes.md) · [Arquitetura](api/reference/arquitetura.md) · [Testes](api/reference/testes.md) · [Glossário](glossario.md) · [`README.md`](../README.md)

### 2026-12-03 — YAGNI e alinhamento às fontes oficiais no `AGENTS.md`

- Toda mudança pondera YAGNI: só o que a tarefa pede hoje, e abstração, opção ou ponto de extensão entram quando um uso real os pede.
- O código fica alinhado às skills do Nest e às documentações oficiais. Divergir delas por um motivo que compense é decisão do usuário: o agente apresenta a recomendação da fonte, a proposta, o motivo e o custo de cada caminho antes de implementar.

Documentos: [`AGENTS.md`](../AGENTS.md)

### 2026-12-03 — Simplificação do template

Fecha a simplificação do template, feita em seis pull requests: o código segue as skills oficiais do Nest na forma e fica só com o que elas recomendam, e o que cerca o código encolhe junto. O resumo das cinco primeiras está nas entradas de 2026-12-02 e 2026-12-03 abaixo:

- Os testes com banco rodam em PostgreSQL real, em container, com um banco por arquivo clonado de um banco modelo.
- `tasks` e `users` na forma das docs do Nest: repositório de classe concreta, erros de domínio que estendem as exceções do Nest com `errorCode`, `:id` validado por schema, um formato de resposta por recurso.
- A autenticação mantém as seis funcionalidades, com stores só com os métodos do contrato do pacote e um job agendado que limpa os tokens vencidos.
- HTTP, configuração e comandos enxutos: 11 variáveis de ambiente, o `@nestjs/throttler` no padrão dele, prefixo com `setGlobalPrefix` e versionamento por URI.
- Cada regra testada uma vez, na camada mais barata que a prova.

Nesta entrega, o processo e a documentação:

- As regras do dependency-cruiser passam de 15 para 11. Saem `not-to-unresolvable` (o `tsc` já recusa o import que não resolve), `test-libs-only-in-tests` (coberta por `not-to-dev-dep`), `no-class-validator` (os pacotes não estão instalados, e instalá-los é uma dependência nova, que a revisão olha; o [ADR 0013](adr/0013-validar-tudo-com-zod-imposto-pela-revisao.md) supersede o 0003) e `no-deprecated-core` (ninguém importa um módulo depreciado do Node por acidente).
- `docs/reference/` passa de 23 para 12 documentos, um por módulo de `src/` mais os assuntos transversais: `pipeline-http.md` absorve erros, segurança HTTP, limite de requisições, OpenAPI, logs e inicialização; `autenticacao.md`, a verificação de email e a redefinição de senha; `banco-de-dados.md`, a paginação. Entram `arquitetura.md` (regras de arquitetura, formatação, antipatterns e casos aceitos) e `entrega.md` (integração contínua e imagem de produção).
- `docs/how-to/` passa de 19 para 17: `testar-emails-no-ambiente-local.md` junta a verificação de email e a redefinição de senha no ambiente local, e `configurar-o-repositorio-no-github.md` junta o merge por squash e o CI obrigatório.
- O `REVIEW.md` fica com os itens que nenhuma ferramenta verifica, um por linha, cada um apontando para a seção de `arquitetura.md` que o explica. Os casos aceitos ficam no `REVIEW.md` com uma linha cada, e o motivo de cada um passa para `arquitetura.md`.

Documentos: [Arquitetura](api/reference/arquitetura.md) · [Pipeline HTTP](api/reference/pipeline-http.md) · [Autenticação](api/reference/autenticacao.md) · [Banco de dados](api/reference/banco-de-dados.md#paginação) · [Entrega](reference/entrega.md) · [Testar os emails no ambiente local](api/how-to/testar-emails-no-ambiente-local.md) · [Configurar o repositório no GitHub](how-to/configurar-o-repositorio-no-github.md) · [Glossário](glossario.md) · [`REVIEW.md`](../REVIEW.md) · [`AGENTS.md`](../AGENTS.md)

### 2026-12-03 — Imagem Docker no CI só na tag de versão

- O workflow `CI` passa a rodar também no push de uma tag `v*`.
- O job `Docker image` (build da imagem e teste de fumaça) roda só nessa tag. Num pull request e na `main` ele é pulado, e `CI passed` passa sem ele.
- Um `Dockerfile` quebrado só aparece na tag: quem mexe nele roda `bash test/image/smoke.sh` na própria máquina antes do merge.

Documentos: [Entrega](reference/entrega.md#imagem-docker-só-na-tag) · [Teste de fumaça](reference/entrega.md#teste-de-fumaça) · [`CONTRIBUTING.md`](../CONTRIBUTING.md)

### 2026-12-03 — Testes focados

Nenhuma mudança de comportamento da aplicação. Os testes passam de 35 arquivos e 354 casos para 17 arquivos e 183 casos, e de 4.532 para 2.374 linhas.

- Cada regra é testada uma vez, na camada mais barata que a prova: unitário para regra de service, policy e função com lógica; integração para repositório, store e job; e2e para o que o cliente vê.
- `tasks` fica com três arquivos de teste (o spec do service, o int do repositório e o e2e), e os de `users` e `auth` seguem a mesma organização.
- Os e2e são `auth`, `users`, `tasks`, `health` e `http-pipeline`. `email-verification` e `password-reset` entram em `auth`; `http-security`, `rate-limit`, `openapi` e `request-log` entram em `http-pipeline`; `auth-storage` vira um caso de `auth`, e `mail` sai.
- Saem os specs que só testavam a ligação de um módulo (`config.module`, `database.module`, `mail.module`, `http.config`, `app-logger`) e os de mapper, schema e middleware cujas regras o e2e exercita (os campos da resposta, o body inválido, os limites de `limit` e `cursor`, o request ID) (`tasks.mapper`, `tasks.schemas`, `users.mapper`, `pagination`, `request-id.middleware`).
- Deixam de ter teste: os vencimentos de token por e2e com relógio adiantado (a suíte de contrato dos stores os prova), o limite de 100 kB do body, o `X-Forwarded-For` com proxy confiável, os `check` das tabelas, a máscara de segredos do logger e o padrão de `OPENAPI_ENABLED` por `NODE_ENV`.
- `createTestApp` recebe as opções num objeto, `{ http, rateLimit }`; saem `withRateLimit` e o terceiro argumento. `signIn(app, email)` cria a conta e emite os tokens sem passar pelo login.

Documentos: [Testes](api/reference/testes.md#o-que-testar-em-cada-camada) · [Tarefas](api/reference/tarefas.md#testes) · [Pipeline HTTP](api/reference/pipeline-http.md#nos-testes) · [Autenticação](api/reference/autenticacao.md#nos-testes) · [Criar uma feature](api/how-to/criar-uma-feature.md) · [Testar código que usa o banco](api/how-to/testar-codigo-que-usa-o-banco.md) · [Limitar as requisições de uma rota](api/how-to/limitar-requisicoes-de-uma-rota.md) · [Paginar uma lista](api/how-to/paginar-uma-lista.md) · [Glossário](glossario.md)

### 2026-12-03 — HTTP, configuração e comandos na forma das docs do Nest

Mudanças de contrato:

- Saem quatro variáveis de ambiente, que viram constantes do código: `KEEP_ALIVE_TIMEOUT_MS` (65 s), `SHUTDOWN_DELAY_MS` (5 s em produção, 0 fora dela), `ACCESS_TOKEN_TTL` (15 min) e `REFRESH_TOKEN_TTL` (30 dias). Definidas no ambiente, elas passam a ser ignoradas. Ficam 11 variáveis.
- `CORS_ORIGINS` e `TRUST_PROXY` são listas separadas por vírgula, sem validação de formato no schema. Um proxy que não é nome, endereço nem sub-rede ainda interrompe o boot, recusado pelo adaptador HTTP, mas `TRUST_PROXY=1` passa a ser lido como um endereço e não confia em proxy nenhum. Uma origem escrita errado só não libera nada. `OPENAPI_ENABLED` aceita o que o `z.stringbool()` aceita (`true`, `1`, `yes`, `on`...).
- O limite padrão de 100 requisições por minuto passa a contar por rota e por cliente; antes era um total por cliente para a API inteira. Endereços IPv6 da mesma sub-rede `/64` deixam de contar juntos.
- Uma URL desconhecida fora de `/api` responde o 404 do adaptador, em `text/plain`; antes respondia `application/problem+json`. Dentro de `/api` nada muda, e as URLs das rotas são as mesmas.
- Um erro de validação lista todas as issues; antes parava em 100.
- No log, a linha de requisição sai como `error` para 5xx e `log` para o resto: o nível `warn` e o campo `incomplete` saem. Um 503 de `/ready` ou do encerramento é registrado como qualquer 5xx. Uma requisição abandonada pelo cliente antes da resposta não gera linha.
- `users:promote` sai com código 1 em qualquer falha (antes 1, 2 ou 3) e não avisa mais sobre email não verificado.

Código:

- O env é lido uma vez por processo: `loadEnv()`, em `src/config/env.schema.ts`, aplica o `envSchema` ao `process.env` e guarda o resultado. Saem `validateEnv`, `readEnv` e o hook `validate` do `ConfigModule`. As durações dos tokens ficam juntas em `src/config/auth.config.ts`.
- O prefixo das rotas é `setGlobalPrefix('api', { exclude: ['health', 'ready'] })` com `enableVersioning({ type: URI, defaultVersion: '1' })`. O `operationIdFactory` mantém os `operationId` de antes (`..._api_v1`).
- O `RateLimitModule` é o `ThrottlerModule.forRoot` com o `getTracker` por usuário ou IP. Saem `src/http/rate-limit.ts` (`@RateLimited`, `DEFAULT_RATE_LIMIT`, `rateLimitTracker`), o `generateKey` e o aviso de `TRUST_PROXY` no boot. As rotas de `auth` usam `@Throttle` direto.
- Saem `src/http/expected-unavailable.exception.ts`, o `markExpectedFailure` e o wrapper `check()` do `HealthController`. O `requestLogMiddleware` escreve a linha no `finish` da resposta.
- No OpenAPI, sai o `standardSchemaConverter`: um schema sem forma em JSON Schema (`z.date()`, `z.bigint()`) numa rota passa a quebrar a geração do documento. No pipe de validação, sai o `MAX_ISSUES`. Em `configure-app.ts`, sai o `useBodyParser`: 100 KiB já é o limite padrão do `NodeAdapter`.
- `db:migrate:release` é um script curto, sem o Nest: lê o `DATABASE_URL` com `loadEnv()`, mantém o `pg_advisory_lock` e roda com `node --env-file-if-exists=.env`. `users:promote` sobe o contexto com config, banco e users. Saem os specs dos dois comandos.
- Saem `src/database/connection.ts` (o timeout de conexão fica em `database.module.ts`), o tratamento do erro do driver em `DatabaseProbe.ping` e o `retry` por extenso do `mail.module.ts`.
- Saem os testes do que saiu, e o e2e do 503 durante o encerramento, que dependia de `SHUTDOWN_DELAY_MS`.

Documentos: [Configuração](api/reference/configuracao.md) · [Pipeline HTTP](api/reference/pipeline-http.md#prefixo-e-versão) · [Inicialização](api/reference/pipeline-http.md#inicialização) · [Limite de requisições](api/reference/pipeline-http.md#limite-de-requisições) · [Logs](api/reference/pipeline-http.md#linha-por-requisição) · [OpenAPI](api/reference/pipeline-http.md#openapi) · [Saúde e encerramento](api/reference/saude.md) · [Segurança HTTP](api/reference/pipeline-http.md#segurança) · [Email](api/reference/email.md) · [Banco de dados](api/reference/banco-de-dados.md) · [Imagem de produção](reference/entrega.md#imagem-de-produção) · [Autenticação](api/reference/autenticacao.md) · [Usuários](api/reference/usuarios.md) · [Erros](api/reference/pipeline-http.md#erros) · [Redefinição de senha](api/reference/autenticacao.md#redefinição-de-senha) · [Testes](api/reference/testes.md) · [Adicionar uma variável de ambiente](api/how-to/adicionar-variavel-de-ambiente.md) · [Limitar as requisições de uma rota](api/how-to/limitar-requisicoes-de-uma-rota.md) · [Promover um usuário a administrador](api/how-to/promover-usuario-a-admin.md) · [Rodar a imagem de produção](api/how-to/rodar-a-imagem-de-producao.md) · [Liberar uma origem no CORS](api/how-to/liberar-origem-no-cors.md) · [Glossário](glossario.md) · [`REVIEW.md`](../REVIEW.md)

### 2026-12-03 — Autenticação enxuta

Mudanças de contrato:

- A senha do cadastro e da redefinição tem de 12 a 128 caracteres contados por `String.length`: um emoji passa a contar dois. Antes a conta era por caractere.
- Uma senha que passa de 4096 bytes depois da normalização NFKC deixa de ser recusada com 400: o cadastro responde 500, e a redefinição, 422.
- `POST /auth/password/forgot` deixa de descartar o pedido de uma conta com 3 links pendentes. O limite que sobra é o da rota, por IP.
- O email diz o prazo do link como `24 h` e `1 h`, no lugar de `24 horas` e `1 hora`.

Código:

- O login só confere a senha e emite os tokens: não refaz mais o hash de custo antigo. Saem `replacePasswordHash` do `UsersService` e do `UsersRepository`.
- Entra o job de limpeza, `ExpiredTokensJob`, com o `@nestjs/schedule` 12.0.4 (`ScheduleModule.forRoot()` no `AppModule`): a cada hora, apaga os refresh tokens de famílias vencidas, as revogações vencidas e os tokens de email vencidos.
- `DrizzleRefreshTokenStore` não apaga mais nada ao gravar. `DrizzleEmailTokenStore` apaga só os tokens vencidos, antes do insert, porque o contrato do pacote exige; saem `maxPending`, o teto de 10.000 tokens e `countPendingEmailTokens`. Os dois ganham `deleteExpired(now)`.
- `MailPasswordResetHandler.send()` só envia o email: saem `MAX_PENDING_PASSWORD_RESETS` e o cálculo do hash do token.
- Sai `formatHours` (`src/mail/format-hours.ts`): os templates recebem `expiresInHours`, um número.
- Migration `index_email_tokens_by_expiry`: o índice `email_tokens_purpose_expires_at_index` dá lugar a `email_tokens_expires_at_index`.
- Dois casos aceitos saem do `REVIEW.md`: o teto de links de redefinição e o login que refaz o hash.

Documentos: [Autenticação](api/reference/autenticacao.md#job-de-limpeza) · [Verificação de email](api/reference/autenticacao.md#tabela-email_tokens) · [Redefinição de senha](api/reference/autenticacao.md#pedir-o-link) · [Email](api/reference/email.md#templates) · [Usuários](api/reference/usuarios.md) · [Antipatterns](api/reference/arquitetura.md#estado-e-desempenho) · [Glossário](glossario.md) · [`REVIEW.md`](../REVIEW.md)

### 2026-12-02 — Feature de referência e `users` na forma das docs do Nest

Mudanças de contrato:

- Um `:id` que não é um UUID passa a responder 400 `validation_error`, com `errors: [{ path: 'id', ... }]`; antes respondia 404 `task_not_found`. Um UUID que não é de nenhuma tarefa da conta continua respondendo 404.
- `POST /auth/register` passa a responder no formato de `GET /users/me`: a resposta ganha `role` e `updatedAt`.
- Um `title` ou `description` de tarefa com o caractere NUL deixa de ser recusado com 400: a query falha e a resposta é 500.

Código:

- Os erros de domínio (`tasks.errors.ts`, `users.errors.ts`, `auth.errors.ts`) estendem as exceções do Nest e passam o `errorCode`. Saem `src/http/domain-error.ts`, as quatro categorias e a tabela de status do `ProblemDetailsFilter`. Os códigos (`task_not_found`, `task_title_taken`, `email_already_registered`, `user_not_found`, `invalid_email_verification_token`, `invalid_password_reset_token`) não mudam.
- `TasksRepository` e `UsersRepository` são classes concretas, injetadas pela própria classe. Saem as interfaces, os tokens `TASKS_REPOSITORY` e `USERS_REPOSITORY` e o prefixo `Drizzle`. Os testes unitários dos services trocam o repositório com `{ provide: TasksRepository, useValue }`.
- O `:id` é validado com `@Param('id', { schema: taskIdSchema })`. Sai o `IdParamPipe`.
- `TasksController` usa `@Can.Anyone()`. Sai a `TasksPolicy`; a `UsersPolicy` é a policy de exemplo.
- Sai `src/auth/auth.mapper.ts`: o cadastro responde com `toUserResponse`.
- Sai o `text()` de `src/http/text.ts`.
- Regras de arquitetura: sai `errors-not-to-nest`, e `*.mapper.ts` passa a ser arquivo público de uma feature.
- O ADR 0011 substitui o 0004, e o ADR 0012 substitui o 0006.

Documentos: [Erros](api/reference/pipeline-http.md#erros) · [Tarefas](api/reference/tarefas.md) · [Usuários](api/reference/usuarios.md) · [Autorização](api/reference/autorizacao.md) · [Autenticação](api/reference/autenticacao.md#rotas) · [Pipeline HTTP](api/reference/pipeline-http.md#id-na-rota) · [Regras de arquitetura](api/reference/arquitetura.md#regras-do-dependency-cruiser) · [Antipatterns](api/reference/arquitetura.md#antipatterns) · [Banco de dados](api/reference/banco-de-dados.md#violação-de-unicidade) · [Criar um erro de domínio](api/how-to/criar-erro-de-dominio.md) · [Criar uma feature](api/how-to/criar-uma-feature.md) · [Restringir uma rota com uma policy](api/how-to/restringir-rota-com-policy.md) · [Paginar uma lista](api/how-to/paginar-uma-lista.md) · [ADR 0011](adr/0011-responder-erros-em-rfc-9457-com-excecoes-do-nest-e-errorcode.md) · [ADR 0012](adr/0012-usar-postgresql-19-com-drizzle-em-repositorio-de-classe-concreta.md) · [Glossário](glossario.md) · [`REVIEW.md`](../REVIEW.md)

### 2026-12-02 — Testes de integração e e2e em PostgreSQL real

- Os testes de integração e e2e rodam no PostgreSQL 19 de produção, num container do Testcontainers, e passam a precisar de Docker. Cada projeto sobe o container uma vez por execução e migra o banco `model`; cada arquivo de teste recebe o seu banco, clonado com `CREATE DATABASE ... TEMPLATE model`.
- Sai o PGlite (`@electric-sql/pglite`), com o adaptador para o `pg`, o banco modelo em arquivo, o `withDeadline` e os testes da infraestrutura de teste.
- Sai a camada de concorrência: o script `test:concurrency`, o projeto `concurrency` do Vitest e o job `Test (concurrency)` do CI. Os casos de corrida estão nos `*.int-spec.ts` de `users`, `tasks` e dos stores de `auth`, que fecham o próprio pool no `afterAll`.
- `test/database/postgres-database.ts` tem as funções do banco de teste: `testDatabaseUrl()` e `createTestDatabase()`, que devolve o banco sobre um pool novo. `test-database.ts` sai.
- `createTestApp` sobrescreve o namespace `databaseConfig.KEY` com a URL do banco do arquivo. Com isso, `DATABASE_OPTIONS` e o `DatabaseOptionsModule` saem de `src/database/database.module.ts`.
- Tempo medido com a imagem em cache: `npm run test:int` de 24,9 s para 8,3 s; `npm run test:e2e` de 14,1 s para 11,8 s.
- O ADR 0010 substitui o 0008.

Documentos: [Testes](api/reference/testes.md) · [Testar código que usa o banco](api/how-to/testar-codigo-que-usa-o-banco.md) · [Integração contínua](reference/entrega.md) · [Banco de dados](api/reference/banco-de-dados.md#arquivos) · [Inicialização](api/reference/pipeline-http.md#scripts) · [ADR 0010](adr/0010-testar-com-postgresql-real-em-container.md) · [Glossário](glossario.md)

### 2026-12-02 — Login não desfaz mais uma redefinição de senha

- Correção: quando o hash guardado tinha custo diferente do atual, o login gravava o hash refeito sem condição. Um login com a senha antiga que terminasse depois de uma redefinição gravava a senha antiga por cima da nova. Agora o login grava só por cima do hash que conferiu. Se o hash mudou no meio, nada é gravado e a senha é conferida de novo contra o hash atual: depois de uma redefinição ela não confere, e o login recebe 401 em vez de tokens.
- Método novo, `replacePasswordHash(id, current, replacement)`, no `UsersService` e no `UsersRepository`: um `UPDATE ... WHERE password_hash = current RETURNING`. Coberto por testes de integração e por um teste de concorrência no PostgreSQL real, em que a gravação espera o lock de uma redefinição e confere o hash de novo depois dela.
- `REVIEW.md`: o caso aceito do hash gravado sem condição passa a cobrir só o `updatePassword` da redefinição, que segue o contrato do pacote. Caso aceito novo: o login que refaz o hash invalida os links de redefinição pendentes da conta.

Documentos: [Autenticação](api/reference/autenticacao.md#login) · [Usuários](api/reference/usuarios.md#usersservice) · [Redefinição de senha](api/reference/autenticacao.md#redefinição-de-senha) · [Casos aceitos](api/reference/arquitetura.md#casos-aceitos)

### 2026-12-02 — Login recusa o caractere NUL e casos aceitos na revisão

- Correção: `POST /auth/login` com o caractere NUL (`\u0000`) no `email` respondia 500, porque o PostgreSQL recusa o NUL no parâmetro da consulta. O `email` do login passa a seguir o formato do cadastro (`z.email()`), depois de tirados os espaços das pontas, e o formato recusa o NUL. Um `email` que não é endereço passa de 401 `invalid_credentials` a 400 `validation_error`.
- O helper `text()`, que faz um schema de texto recusar o NUL, sai de `src/tasks/tasks.schemas.ts` e vai para `src/http/text.ts`, onde qualquer feature pode usá-lo.
- `REVIEW.md` ganha a seção **Casos aceitos**: código que parece violar um item do checklist, mas foi avaliado e fica como está, cada um com onde está, o item, por que é aceito e quando volta a ser problema.
- Antipatterns: o verbete do NUL cobre também a consulta e aponta para o `text()` de `src/http/text.ts`.
- Verificação de email: a doc do reenvio deixa de prometer um só link pendente. Pedidos simultâneos podem deixar mais de um, até o limite da rota.

Documentos: [Pipeline HTTP](api/reference/pipeline-http.md#texto-que-chega-ao-banco) · [Autenticação](api/reference/autenticacao.md#login) · [Antipatterns](api/reference/arquitetura.md#validação-de-entrada) · [Casos aceitos](api/reference/arquitetura.md#casos-aceitos) · [Criar uma feature](api/how-to/criar-uma-feature.md#tipos-de-campo) · [Verificação de email](api/reference/autenticacao.md#reenviar) · [Tarefas](api/reference/tarefas.md#campos) · [Glossário](glossario.md)

### 2026-12-02 — Antipatterns, checklist de revisão e regras de lint novas

- Referência nova, [Antipatterns](api/reference/arquitetura.md#antipatterns): os antipatterns e code smells de uma API NestJS, escritos para o stack do template (Zod, Drizzle, `NodeAdapter`, `@nestjs/authentication` e `@nestjs/authorization`), cada um com o que fazer e o que o barra hoje (lint, padrão do template, teste ou revisão).
- `REVIEW.md` novo, na raiz: o checklist de revisão com o que o lint não pega, apontando para os verbetes de Antipatterns e para o documento de cada assunto.
- oxlint: `typescript/no-explicit-any` passa de desligada a erro. As regras novas `no-restricted-properties` e `no-restricted-imports` reprovam ler `process.env` (inclusive por desestruturação ou por `globalThis.process`) e importar `env`, o default ou o namespace de `node:process` fora de `src/config/env.schema.ts`, que passa a ser o único arquivo que lê o ambiente, e não mais qualquer arquivo de `src/config/`.
- O `transform` do `ValidationPipe` deixa de declarar `any` no parâmetro de tipo.

Documentos: [Antipatterns](api/reference/arquitetura.md#antipatterns) · [`REVIEW.md`](../REVIEW.md) · [Regras de arquitetura](api/reference/arquitetura.md#regras-do-oxlint) · [Configuração](api/reference/configuracao.md#restrições) · [Adicionar uma variável de ambiente](api/how-to/adicionar-variavel-de-ambiente.md) · [Inicialização da aplicação](api/reference/pipeline-http.md#scripts) · [Glossário](glossario.md) · [README](../README.md#documentação)

### 2026-12-02 — Começar um projeto a partir do template

- How-to novo, [Começar um projeto a partir do template](how-to/comecar-um-projeto-a-partir-do-template.md): criar o repositório pelo **Use this template** ou pelo Git, trocar a identidade do template (nome do pacote, `MAIL_FROM`, título da OpenAPI, README, licença, changelog e tag da imagem Docker), configurar o GitHub e marcar o repositório como template.

Documentos: [Começar um projeto a partir do template](how-to/comecar-um-projeto-a-partir-do-template.md) · [Inicialização da aplicação](api/reference/pipeline-http.md#ambiente) · [Glossário](glossario.md) · [README](../README.md#início-rápido)

### 2026-12-02 — Formatação verificada no lint e no CI

- Script novo, `npm run format:check` (`prettier --check .`): falha quando há arquivo fora do estilo do Prettier. `npm run lint` passa a rodá-lo por último, e o CI ganha o passo `Format` no job `Lint and build`.
- `npm run format` passa a formatar o repositório inteiro (`prettier --write .`), e não só os `.ts` de `src/` e `test/`.
- `.prettierignore` novo: o Markdown, `drizzle/`, `.claude/` e os templates de email ficam fora da formatação.
- `.dependency-cruiser.cjs` foi formatado.

Documentos: [Formatação](api/reference/arquitetura.md#formatação) · [Integração contínua](reference/entrega.md#jobs) · [Regras de arquitetura](api/reference/arquitetura.md#regras-do-dependency-cruiser) · [Criar uma feature](api/how-to/criar-uma-feature.md) · [README](../README.md)

## 0.1.0 — 2026-12-01

### 2026-12-01 — Template pronto

- Primeira versão do template: `0.1.0` no `package.json`.
- A rota de exemplo `GET /api/v1` e o `AppController` e o `AppService` que a serviam foram removidos. O `AppModule` só compõe os módulos.
- How-to novo, [Criar uma feature](api/how-to/criar-uma-feature.md): o passo a passo de copiar `src/tasks/`, com o que muda quando o recurso difere dela.
- `README.md` reescrito: o que o template traz, o início rápido e o mapa da documentação.
- O `AGENTS.md` passa a apontar `src/tasks/` como a feature de referência.

Documentos: [Criar uma feature](api/how-to/criar-uma-feature.md) · [Tarefas](api/reference/tarefas.md) · [Autenticação](api/reference/autenticacao.md#rotas-fechadas-por-padrão) · [Autorização](api/reference/autorizacao.md#rotas-e-quem-pode-chamá-las) · [Paginação](api/reference/banco-de-dados.md#listas-paginadas) · [Diagrama de arquitetura](api/reference/arquitetura.mmd) · [README](../README.md)

### 2026-12-01 — Imagem Docker

- `Dockerfile` multi-stage: a imagem final tem o código compilado e só as dependências de produção, roda como o usuário `node` e define `NODE_ENV=production`.
- Comando novo, `npm run db:migrate:release` (`node dist/database/migrate.cli.js`): aplica as migrations pendentes sem o Drizzle Kit. É o passo de release, que roda na imagem antes de subir as instâncias; a aplicação continua sem migrar ao subir.
- Ao receber `SIGTERM` ou `SIGINT`, o processo passa a terminar com código 0, e não mais pelo próprio sinal (143). Os outros sinais deixam de rodar os hooks de encerramento.
- Dois passos de release simultâneos não aplicam a mesma migration duas vezes: o comando segura um advisory lock enquanto migra.
- O CI ganha o job `Docker image`, que constrói a imagem e roda nela o teste de fumaça `test/image/smoke.sh`: migrations, boot, ambiente inválido e encerramento.
- O Dependabot passa a atualizar a imagem base do `Dockerfile`.
- `applyMigrations` passa de `test/database/` para `src/database/migrations.ts`: os bancos de teste e o passo de release aplicam as migrations com o mesmo código.

Documentos: [Imagem de produção](reference/entrega.md#imagem-de-produção) · [Rodar a imagem de produção](api/how-to/rodar-a-imagem-de-producao.md) · [Banco de dados](api/reference/banco-de-dados.md#comandos) · [Criar uma migration](api/how-to/criar-migration.md#em-produção) · [Saúde e encerramento](api/reference/saude.md#encerramento) · [Integração contínua](reference/entrega.md) · [Inicialização da aplicação](api/reference/pipeline-http.md#scripts) · [Testes](api/reference/testes.md) · [Glossário](glossario.md) · [Contribuindo](../CONTRIBUTING.md)

### 2026-12-01 — Tarefas

- Feature `tasks`: `POST`, `GET`, `GET /:id`, `PATCH /:id` e `DELETE /:id` em `/api/v1/tasks`, com `title` (1 a 200 caracteres), `description` (até 2000), `status` (`todo`, `doing`, `done`) e `dueAt` (ISO 8601 com fuso).
- As rotas exigem email verificado: uma conta não verificada recebe 403 `email_unverified`.
- Cada conta só alcança as próprias tarefas. A tarefa de outra conta responde 404 `task_not_found`, também para `admin`.
- `GET /tasks` pagina por cursor e filtra por `?status=`.
- `PATCH` aceita qualquer subconjunto dos campos e recusa `null` e body vazio com 400.
- O título é único por conta: repeti-lo responde 409 `task_title_taken`.
- Um `:id` que não é um UUID responde 404, e não 400. O `IdParamPipe` aplica a regra a qualquer rota.
- Migration nova: tabela `tasks`. **Rode `npm run db:migrate`.**

Documentos: [Tarefas](api/reference/tarefas.md) · [Exigir email verificado em uma rota](api/how-to/exigir-email-verificado-em-uma-rota.md) · [Pipeline HTTP](api/reference/pipeline-http.md#id-na-rota) · [Autorização](api/reference/autorizacao.md#recursos-com-dono) · [Erros](api/reference/pipeline-http.md#catálogo) · [Banco de dados](api/reference/banco-de-dados.md#tabelas) · [Verificação de email](api/reference/autenticacao.md#verificação-de-email) · [Paginar uma lista](api/how-to/paginar-uma-lista.md) · [Diagrama de arquitetura](api/reference/arquitetura.mmd) · [Glossário](glossario.md)

### 2026-12-01 — Redefinição de senha

- `POST /api/v1/auth/password/forgot` responde 202 para qualquer email, no mesmo tempo; só um email com conta recebe a mensagem, enviada depois da resposta.
- `POST /api/v1/auth/password/reset` recebe o `token` do link e a senha nova (12 a 128 caracteres) e responde 200. Token desconhecido, usado ou vencido recebe 422 `invalid_password_reset_token`.
- O link é de uso único, vale 1 hora e deixa de valer se a senha ou o email da conta mudarem.
- A redefinição revoga todos os refresh tokens da conta, invalida os outros links pendentes e marca o email como verificado.
- `POST /api/v1/auth/password/forgot` aceita 5 pedidos a cada 10 minutos por endereço, e uma conta tem no máximo 3 links pendentes: um pedido além disso é descartado, com o mesmo 202.
- Variável nova e obrigatória: `PASSWORD_RESET_URL`, a página do front end que o link abre. **Acrescente-a ao seu `.env`.**
- `EmptySessionStore` registra um store de sessões vazio, que o pacote exige em produção com a redefinição ligada.
- `UserCredentials` passa a trazer o `email` da conta.

Documentos: [Redefinição de senha](api/reference/autenticacao.md#redefinição-de-senha) · [Redefinir uma senha no ambiente local](api/how-to/testar-emails-no-ambiente-local.md#redefinir-uma-senha) · [Autenticação](api/reference/autenticacao.md) · [Autorização](api/reference/autorizacao.md#rotas-e-quem-pode-chamá-las) · [Limite de requisições](api/reference/pipeline-http.md#limites) · [Configuração](api/reference/configuracao.md) · [Erros](api/reference/pipeline-http.md#catálogo) · [Email](api/reference/email.md#templates) · [Verificação de email](api/reference/autenticacao.md#token) · [Usuários](api/reference/usuarios.md#usersservice) · [Glossário](glossario.md)

### 2026-12-01 — Limite de requisições

- `@nestjs/throttler` com guard global, registrado depois da autenticação: 100 requisições por minuto por usuário autenticado, ou por endereço IP quando a requisição é anônima, somando todas as rotas.
- Passado o limite, a API responde 429 `too_many_requests` em `application/problem+json`, com `Retry-After`. As respostas dentro do limite trazem `X-RateLimit-Limit`, `X-RateLimit-Remaining` e `X-RateLimit-Reset`.
- Limites próprios: `POST /api/v1/auth/register` e `POST /api/v1/auth/login`, 10 por minuto por endereço; `POST /api/v1/auth/email/verification`, 3 a cada 10 minutos por usuário.
- `/health` e `/ready` não têm limite.
- O decorator `@RateLimited()` dá um limite próprio a uma rota.
- Os contadores ficam na memória do processo: cada instância conta sozinha.
- **Atrás de um proxy, configure `TRUST_PROXY`**: sem ele, todos os clientes anônimos dividem o limite do endereço do proxy. Em produção, a aplicação avisa no log ao subir com `TRUST_PROXY=false`.
- O CORS passa a expor `Retry-After` e os headers `X-RateLimit-*` ao código do navegador.
- Nos testes e2e, `createTestApp` desliga o limite; `withRateLimit` o religa.

Documentos: [Limite de requisições](api/reference/pipeline-http.md#limite-de-requisições) · [Limitar as requisições de uma rota](api/how-to/limitar-requisicoes-de-uma-rota.md) · [Autenticação](api/reference/autenticacao.md#limite-de-requisições) · [Verificação de email](api/reference/autenticacao.md#reenviar) · [Segurança HTTP](api/reference/pipeline-http.md#proxies-confiáveis) · [Erros](api/reference/pipeline-http.md#catálogo) · [Inicialização da aplicação](api/reference/pipeline-http.md#nos-testes) · [Autorização](api/reference/autorizacao.md#respostas) · [Pipeline HTTP](api/reference/pipeline-http.md) · [Saúde e encerramento](api/reference/saude.md#rotas) · [Diagrama de arquitetura](api/reference/arquitetura.mmd) · [Glossário](glossario.md)

### 2026-12-01 — Verificação de email

- `POST /api/v1/auth/register` envia o email de verificação, com um link de uso único que vale 24 horas. Uma falha no envio não desfaz o cadastro: vai para o log.
- `POST /api/v1/auth/email/verify` recebe o `token` do link, marca `emailVerified` e responde 200. Token desconhecido, usado ou vencido recebe 422 `invalid_email_verification_token`.
- O link abre uma página do front end, que manda o token por `POST`: a API não confirma nada por `GET`.
- `POST /api/v1/auth/email/verification`, autenticada, reenvia o email e responde 202. Os links enviados antes deixam de valer.
- Os tokens ficam no PostgreSQL, na tabela `email_tokens`, pelo `DrizzleEmailTokenStore`, que passa na suíte de contrato de `@nestjs/authentication`. **Rode `npm run db:migrate`.**
- Variável nova e obrigatória: `EMAIL_VERIFICATION_URL`, a página do front end que o link abre. **Acrescente-a ao seu `.env`.**
- Com `NODE_ENV=production`, a aplicação não sobe com os tokens de email em memória.
- `UsersService` ganha `markEmailVerified`.

Documentos: [Verificação de email](api/reference/autenticacao.md#verificação-de-email) · [Verificar um email no ambiente local](api/how-to/testar-emails-no-ambiente-local.md#confirmar-um-email) · [Autenticação](api/reference/autenticacao.md) · [Autorização](api/reference/autorizacao.md#rotas-e-quem-pode-chamá-las) · [Configuração](api/reference/configuracao.md) · [Erros](api/reference/pipeline-http.md#catálogo) · [Banco de dados](api/reference/banco-de-dados.md#tabelas) · [Email](api/reference/email.md#templates) · [Usuários](api/reference/usuarios.md#usersservice) · [Diagrama de arquitetura](api/reference/arquitetura.mmd) · [Glossário](glossario.md)

### 2026-12-01 — Rotas de usuários, autorização por policy e paginação por cursor

- `GET /api/v1/users/me` responde 200 com o usuário autenticado, sem o hash da senha.
- `GET /api/v1/users` lista as contas para quem tem o papel `admin`; os demais recebem 403 `forbidden`.
- `@nestjs/authorization` com guard global: **toda rota precisa declarar quem pode chamá-la** (`@Public()`, `@Can.Anyone()` ou `@Can(Policy, 'habilidade')`). Sem declaração, responde 403 a todo usuário autenticado. `POST /api/v1/auth/logout` passa a declarar `@Can.Anyone()`.
- Policies ficam em `<feature>.policy.ts`; a primeira é a `UsersPolicy`.
- Paginação por cursor para todas as listas: `?limit=&cursor=`, `limit` de 1 a 100 (padrão 20), resposta `{ items, nextCursor }`, sem `OFFSET` nem `COUNT(*)`. `limit` fora da faixa responde 400 `validation_error`.
- Peças novas para listas: `pageQuerySchema` (`src/http/pagination.ts`) e `Page`, `PageParams`, `toPage` e `mapPage` (`src/database/page.ts`).
- `UsersService` ganha `list`, e o repositório, `findPage`.

Documentos: [Usuários](api/reference/usuarios.md#rotas) · [Autorização](api/reference/autorizacao.md) · [Paginação](api/reference/banco-de-dados.md#paginação) · [Restringir uma rota com uma policy](api/how-to/restringir-rota-com-policy.md) · [Paginar uma lista](api/how-to/paginar-uma-lista.md) · [Abrir uma rota e ler o usuário autenticado](api/how-to/abrir-rota-e-ler-o-usuario-autenticado.md) · [Autenticação](api/reference/autenticacao.md#rotas-fechadas-por-padrão) · [Erros](api/reference/pipeline-http.md#catálogo) · [Pipeline HTTP](api/reference/pipeline-http.md) · [Glossário](glossario.md)

### 2026-12-01 — Refresh token rotativo e logout

- `POST /api/v1/auth/login` passa a devolver também um `refreshToken`, opaco e de uso único, que vale 30 dias.
- `POST /api/v1/auth/refresh` troca um refresh token por um par novo (200). Token desconhecido, vencido, revogado ou já gasto recebe 401 `invalid_refresh_token`.
- Um refresh token gasto que volta revoga a família inteira, inclusive em duas trocas simultâneas do mesmo token, e registra um aviso no log.
- `POST /api/v1/auth/logout` revoga a família do refresh token enviado e responde 204. A rota exige o access token.
- Os refresh tokens ficam no PostgreSQL, nas tabelas `refresh_tokens` e `revoked_refresh_token_families`, pelo `DrizzleRefreshTokenStore`, que passa na suíte de contrato de `@nestjs/authentication`. **Rode `npm run db:migrate`.**
- Com `NODE_ENV=production`, a aplicação não sobe com os refresh tokens em memória.
- Variável nova: `REFRESH_TOKEN_TTL` (padrão `30d`, no máximo `90d`), no namespace `auth`. Uma família dura no máximo 90 dias a partir do login.
- `createTestApp` aceita um terceiro argumento, que troca providers antes de o módulo compilar.

Documentos: [Autenticação](api/reference/autenticacao.md) · [Configuração](api/reference/configuracao.md) · [Erros](api/reference/pipeline-http.md#erros) · [Banco de dados](api/reference/banco-de-dados.md#tabelas) · [Inicialização da aplicação](api/reference/pipeline-http.md#nos-testes) · [Diagrama de arquitetura](api/reference/arquitetura.mmd) · [Glossário](glossario.md)

### 2026-12-01 — Cadastro, login e rotas fechadas por padrão

- `@nestjs/authentication` com guard global: toda rota exige um access token, menos as marcadas com `@Public()`. `/health`, `/ready` e a rota de exemplo são públicas.
- `POST /api/v1/auth/register` cria a conta (201); a senha tem de 12 a 128 caracteres, sem regra de mistura, e só é validada no cadastro.
- `POST /api/v1/auth/login` responde 200 com um access token JWT HS256 de 15 minutos. Email inexistente e senha errada recebem o mesmo 401 (`invalid_credentials`), no mesmo tempo.
- Rota fechada sem token responde 401 em RFC 9457, com `WWW-Authenticate`. O filtro de erros passa a usar o `errorCode` de uma `HttpException` como `type` do problema.
- O usuário autenticado é carregado do banco a cada requisição: o papel nunca vem do token.
- Variáveis novas: `JWT_SECRET` (obrigatória, 32 bytes ou mais) e `ACCESS_TOKEN_TTL` (padrão `15m`), no namespace `auth`. **Acrescente `JWT_SECRET` ao seu `.env`.**
- `UsersService` deixa de devolver o hash da senha: seus métodos entregam `UserAccount`, e só `findCredentialsByEmail` entrega o hash. Métodos novos: `findById`, `findCredentialsByEmail` e `setPasswordHash`.
- Nos testes e2e, `createTestApp` troca o `PasswordHasher` por um de custo baixo.

Documentos: [Autenticação](api/reference/autenticacao.md) · [Abrir uma rota e ler o usuário autenticado](api/how-to/abrir-rota-e-ler-o-usuario-autenticado.md) · [Usuários](api/reference/usuarios.md) · [Configuração](api/reference/configuracao.md) · [Erros](api/reference/pipeline-http.md#erros) · [Saúde e encerramento](api/reference/saude.md) · [Testes](api/reference/testes.md) · [ADR 0009](adr/0009-autenticar-com-os-pacotes-do-nest-jwt-bearer-e-refresh-rotativo-no-banco.md) · [Glossário](glossario.md)

### 2026-12-01 — CI pula pull request só de documentação

- Um pull request que só mexe em `docs/` ou em arquivos `.md` não roda lint, build nem testes; `CI passed` passa com esses jobs pulados. Basta um arquivo de fora para tudo rodar, e um push na `main` roda sempre tudo.
- O job `Detect changes` decide isso no início do workflow. `CI passed` continua sendo a única verificação a exigir: os outros jobs ficam pulados nesses pull requests.

Documentos: [Integração contínua](reference/entrega.md#pull-request-só-de-documentação) · [Exigir o CI antes do merge](how-to/configurar-o-repositorio-no-github.md#ci-antes-do-merge) · [Glossário](glossario.md) · [`CONTRIBUTING.md`](../CONTRIBUTING.md)

### 2026-12-01 — Merge por squash

- Os pull requests entram na `main` só por squash, com o título do pull request como título do commit; por isso o título segue o Conventional Commits.
- O GitHub apaga a branch do pull request depois do merge.
- `CONTRIBUTING.md` ganha a seção Pull requests, com essas regras e a exigência de `CI passed`.

Documentos: [Configurar o merge por squash](how-to/configurar-o-repositorio-no-github.md#merge-por-squash) · [`CONTRIBUTING.md`](../CONTRIBUTING.md#pull-requests) · [Glossário](glossario.md)

### 2026-12-01 — Integração contínua e Dependabot

- Workflow `CI` do GitHub Actions em todo pull request e em todo push na `main`: lint, verificação de tipos, regras de arquitetura e build, um passo cada, e as quatro camadas de teste em jobs paralelos; a de concorrência usa o Docker do runner.
- A verificação `CI passed` reúne o resultado de todos os jobs e é a que se exige nas regras da branch para bloquear o merge.
- Dependabot semanal para os pacotes npm e as actions, com grupos para os pacotes `@nestjs/*`, para `drizzle-orm` com `drizzle-kit` e para as atualizações menores das `devDependencies`. As mensagens seguem o Conventional Commits: `build(deps)`, `build(deps-dev)` e `ci(deps)`.
- `npm run lint` passa a encadear três scripts que também rodam sozinhos: `lint:code` (oxlint), `lint:types` (`tsc --noEmit`) e `lint:arch`.
- O escopo de commit `deps-dev` entra no `CONTRIBUTING.md`, para as `devDependencies`.

Documentos: [Integração contínua](reference/entrega.md) · [Exigir o CI antes do merge](how-to/configurar-o-repositorio-no-github.md#ci-antes-do-merge) · [Inicialização da aplicação](api/reference/pipeline-http.md#scripts) · [Regras de arquitetura](api/reference/arquitetura.md#regras-do-dependency-cruiser) · [Glossário](glossario.md)

### 2026-12-01 — Domínio de usuários

- Tabela `users`, com a primeira migration do projeto: ID UUID v7 gerado pelo banco, email único e só em minúsculas, hash da senha, verificação de email, papel (`user` ou `admin`) e datas de criação e atualização.
- `UsersModule` exporta o `UsersService`, que cria usuários e promove a administrador. O service depende do repositório pela interface `UsersRepository` e pelo token `USERS_REPOSITORY`.
- Email duplicado responde com o erro de domínio `EmailAlreadyRegisteredError` (409), decidido pela constraint única; de dois cadastros simultâneos, só um cria a conta.
- `npm run users:promote -- <email>` promove uma conta a `admin`, com um código de saída por situação.
- `isUniqueViolation`, em `src/database/`, reconhece a violação de uma constraint única pelo nome.
- `passwordHash` entra nas chaves mascaradas nos logs.
- Testes de integração e e2e: os query builders do Drizzle (`select`, `insert`, `update`) passam a funcionar sobre o PGlite, e uma query feita logo depois de outra que falhou não falha mais.

Documentos: [Usuários](api/reference/usuarios.md) · [Promover um usuário a administrador](api/how-to/promover-usuario-a-admin.md) · [Banco de dados](api/reference/banco-de-dados.md) · [Erros](api/reference/pipeline-http.md#erros) · [Logs](api/reference/pipeline-http.md#logs) · [Testes](api/reference/testes.md) · [Diagrama da arquitetura](api/reference/arquitetura.mmd) · [Glossário](glossario.md)

### 2026-12-01 — Ajustes nos testes e nos logs de 503

- O container da suíte de concorrência passa a viver só durante a execução: é criado no início e removido ao fim, sem reaproveitamento.
- A preparação dos bancos de teste tem prazo; uma preparação travada falha a execução em vez de encerrá-la sem rodar testes.
- O 503 de `/health` e de `/ready` gera só a linha da requisição, como aviso: o encerramento e uma sonda que falha deixam de gerar linhas de erro repetidas. A causa de uma verificação que falha continua registrada como erro, uma vez, agora também quando o host do banco tem endereços IPv6 e IPv4.
- `npm run lint` passa a verificar os tipos de `src/` e `test/` com `tsc --noEmit`; o build só verificava `src/`.

Documentos: [Testes](api/reference/testes.md) · [Inicialização da aplicação](api/reference/pipeline-http.md#inicialização) · [Testar código que usa o banco](api/how-to/testar-codigo-que-usa-o-banco.md) · [Logs](api/reference/pipeline-http.md#logs) · [Erros](api/reference/pipeline-http.md#erros) · [Saúde e encerramento](api/reference/saude.md) · [ADR 0008](adr/0008-testar-com-pglite-e-reservar-postgresql-real-para-concorrencia.md)

### 2026-12-01 — Saúde, prontidão e encerramento

- `GET /health` (vida) e `GET /ready` (prontidão, consulta o banco) com `@nestjs/terminus`, na raiz, fora de `/api/v1`.
- `/ready` responde 503 com o banco fora do ar; a causa vai para o log, não para a resposta.
- `main.ts` liga os hooks de encerramento: depois de `SIGTERM`, as duas rotas respondem 503 e a aplicação continua atendendo por `SHUTDOWN_DELAY_MS` (5 s em produção, 0 nos outros ambientes) antes de fechar.
- `KEEP_ALIVE_TIMEOUT_MS` (65 s por padrão) define por quanto tempo uma conexão ociosa fica aberta, acima do tempo de ociosidade dos balanceadores comuns.
- `DatabaseProbe`, exportado pelo `DatabaseModule`, e o tipo `Database` do banco injetado.

Documentos: [Saúde e encerramento](api/reference/saude.md) · [Configuração](api/reference/configuracao.md) · [Banco de dados](api/reference/banco-de-dados.md) · [Erros](api/reference/pipeline-http.md#erros) · [Inicialização da aplicação](api/reference/pipeline-http.md#inicialização) · [Diagrama da arquitetura](api/reference/arquitetura.mmd) · [Glossário](glossario.md)

### 2026-12-01 — Pirâmide de testes

- Um projeto Vitest por camada, escolhida pelo sufixo do arquivo: `npm test` (unitária), `npm run test:int` (integração), `npm run test:e2e` e `npm run test:concurrency`. `vitest.config.e2e.ts` deixa de existir.
- Os testes de integração e e2e usam o PGlite, o PostgreSQL 19 em processo: as migrations são aplicadas a um banco modelo e cada arquivo de teste recebe uma cópia (`createTestDatabase`).
- `createTestApp` entrega esse banco à aplicação de teste.
- Os testes de concorrência usam um `postgres:19` em container, via Testcontainers, reaproveitado entre execuções na máquina do desenvolvedor; cada suíte recebe um banco clonado do modelo (`createPostgresDatabase`), e execuções simultâneas não interferem uma na outra.
- `npm run test:cov` roda as camadas unitária, de integração e e2e e gera o relatório de cobertura.
- A regra de arquitetura `data-access-only-in-data-files` passa a liberar `test/database/`.

Documentos: [Testes](api/reference/testes.md) · [Testar código que usa o banco](api/how-to/testar-codigo-que-usa-o-banco.md) · [Configuração](api/reference/configuracao.md) · [Regras de arquitetura](api/reference/arquitetura.md#regras-do-dependency-cruiser) · [Inicialização da aplicação](api/reference/pipeline-http.md#inicialização) · [ADR 0008](adr/0008-testar-com-pglite-e-reservar-postgresql-real-para-concorrencia.md) · [Glossário](glossario.md)

### 2026-12-01 — OpenAPI

- `@nestjs/swagger` serve o Swagger UI em `/docs` e o documento OpenAPI em `/docs-json`, fora de `/api/v1`.
- Corpo, query e parâmetros de rota são descritos pelos mesmos schemas Zod que validam a requisição.
- Toda operação documenta os erros como `application/problem+json`, com o schema `ProblemDetails`.
- `OPENAPI_ENABLED` liga e desliga a documentação: por padrão, ligada fora de produção e desligada com `NODE_ENV=production`.
- A `Content-Security-Policy` deixa de trazer `upgrade-insecure-requests`, para o Swagger UI abrir em HTTP fora de `localhost`.
- A telemetria de instalação do `swagger-ui-dist` (Scarf) fica desligada no `package.json`.

Documentos: [OpenAPI](api/reference/pipeline-http.md#openapi) · [Configuração](api/reference/configuracao.md) · [Segurança HTTP](api/reference/pipeline-http.md#segurança) · [Pipeline HTTP](api/reference/pipeline-http.md) · [Erros](api/reference/pipeline-http.md#erros) · [Inicialização da aplicação](api/reference/pipeline-http.md#inicialização) · [Glossário](glossario.md)

### 2026-12-01 — Segurança HTTP

- `helmet` acrescenta os headers de segurança a toda resposta.
- CORS por lista de origens em `CORS_ORIGINS`; vazia por padrão, com o CORS desligado. Com origens listadas, o header `X-Request-Id` fica legível para o código do navegador.
- Limite de 100 kB no corpo da requisição, explícito na configuração; acima dele a resposta é 413.
- `TRUST_PROXY` define os proxies cujos headers `X-Forwarded-*` são aceitos; `false` por padrão.
- Namespace `http` (`corsOrigins`, `trustProxy`). `configureApp` passa a receber esse namespace, e `createHttpAdapter` cria o adaptador HTTP de `main.ts` e dos testes e2e.
- `createTestApp` aceita valores do namespace `http` para uma suíte.

Documentos: [Segurança HTTP](api/reference/pipeline-http.md#segurança) · [Liberar uma origem no CORS](api/how-to/liberar-origem-no-cors.md) · [Configuração](api/reference/configuracao.md) · [Pipeline HTTP](api/reference/pipeline-http.md) · [Inicialização da aplicação](api/reference/pipeline-http.md#inicialização) · [Glossário](glossario.md)

### 2026-12-01 — Logs estruturados

- Com `NODE_ENV=production` os logs saem em JSON, uma linha por registro, com os campos estruturados no nível raiz; nos outros ambientes, em texto legível.
- Senhas, tokens, cookies e o header `authorization` são mascarados nos objetos logados.
- Uma linha de log por requisição, com método, rota, status, duração, `requestId` e, quando autenticada, `userId`.
- O log de um erro 5xx passa a levar `requestId` e `status` como campos e o erro inteiro, com a cadeia de `cause`.

Documentos: [Logs](api/reference/pipeline-http.md#logs) · [Pipeline HTTP](api/reference/pipeline-http.md) · [Inicialização da aplicação](api/reference/pipeline-http.md#inicialização) · [ADR 0007](adr/0007-usar-consolelogger-em-vez-de-pino.md) · [Glossário](glossario.md)

### 2026-12-01 — Email

- `AppMailModule` registra o `@nestjs/mail` com transporte SMTP, remetente padrão e templates em arquivo; o `Mailer` é injetável em qualquer módulo.
- Cada envio é tentado 3 vezes, com espera crescente entre as tentativas, e cada etapa da conversa SMTP tem prazo curto (5 segundos para conectar).
- Variáveis obrigatórias `SMTP_URL` e `MAIL_FROM` e namespace `mail`. **Mudança incompatível:** sem elas, a aplicação não sobe.
- Templates em pt-BR para confirmação de email e redefinição de senha, com layout comum, copiados para `dist/` no build.
- Mailpit no `docker-compose.yml`: recebe os emails de desenvolvimento e os mostra em `http://localhost:8025`.
- `createTestApp` troca o SMTP por um transporte em memória, e `mailbox(app)` dá acesso aos emails enviados.

Documentos: [Email](api/reference/email.md) · [Enviar um email](api/how-to/enviar-email.md) · [Configuração](api/reference/configuracao.md) · [Inicialização da aplicação](api/reference/pipeline-http.md#inicialização) · [Diagrama da arquitetura](api/reference/arquitetura.mmd) · [Glossário](glossario.md)

### 2026-12-01 — PostgreSQL e Drizzle

- `docker-compose.yml` sobe o `postgres:19` do ambiente local.
- `DatabaseModule` registra o banco com `@nestjs/drizzle` e o driver `pg`; o pool conecta na primeira query, espera no máximo 5 segundos por uma conexão e fecha com a aplicação.
- Variável obrigatória `DATABASE_URL` e namespace `database`. **Mudança incompatível:** sem a variável, a aplicação não sobe.
- `npm run db:generate` grava as migrations em `drizzle/` e `npm run db:migrate` as aplica; a aplicação não migra ao subir.
- Os testes recebem uma `DATABASE_URL` fixa do Vitest, e `vitest.config.e2e.ts` passa a herdar de `vitest.config.ts`.

Documentos: [Banco de dados](api/reference/banco-de-dados.md) · [Criar uma migration](api/how-to/criar-migration.md) · [Configuração](api/reference/configuracao.md) · [Adicionar uma variável de ambiente](api/how-to/adicionar-variavel-de-ambiente.md) · [Inicialização da aplicação](api/reference/pipeline-http.md#inicialização) · [Diagrama da arquitetura](api/reference/arquitetura.mmd) · [ADR 0006](adr/0006-usar-postgresql-19-com-drizzle-atras-de-repositorio-com-token.md) · [Glossário](glossario.md)

### 2026-12-01 — Pipeline HTTP e erros em RFC 9457

- As rotas de negócio passam a ficar sob `/api/v1` (versionamento por URI); a rota de exemplo mudou de `/` para `/api/v1`.
- Toda resposta tem `X-Request-Id`: o valor do cliente, quando válido, ou um UUID novo.
- `ValidationPipe` global valida parâmetros com `@Body/@Query/@Param({ schema })` e responde os erros como `errors: [{ path, message }]`.
- `ProblemDetailsFilter` global responde todo erro em `application/problem+json`, mantém `WWW-Authenticate` e `Retry-After` e devolve 500 genérico, com log, para o inesperado.
- `DomainError` e as categorias `NotFoundError` (404), `ConflictError` (409), `ForbiddenError` (403) e `BusinessRuleError` (422).
- `test/create-test-app.ts` cria a aplicação dos testes e2e.

Documentos: [Pipeline HTTP](api/reference/pipeline-http.md) · [Erros](api/reference/pipeline-http.md#erros) · [Criar um erro de domínio](api/how-to/criar-erro-de-dominio.md) · [Inicialização da aplicação](api/reference/pipeline-http.md#inicialização) · [ADR 0004](adr/0004-responder-erros-em-rfc-9457-com-excecoes-de-dominio-por-categoria.md) · [Glossário](glossario.md)

### 2026-12-01 — Configuração validada no boot

- `@nestjs/config` com o ambiente validado por um schema Zod 4: variável inválida derruba o boot com o nome dela na mensagem.
- Namespace tipado `app` (`nodeEnv`, `port`); `main.ts` lê a porta dele, e `process.env` só é lido em `src/config/`.
- `.env.example` com todas as variáveis.

Documentos: [Configuração](api/reference/configuracao.md) · [Adicionar uma variável de ambiente](api/how-to/adicionar-variavel-de-ambiente.md) · [ADR 0003](adr/0003-validar-tudo-com-zod.md) · [Glossário](glossario.md)

### 2026-12-01 — Regras de arquitetura

- dependency-cruiser verifica fronteiras entre features, camadas e higiene de imports; todas as regras são `error`.
- `npm run lint:arch` roda a verificação e passa a ser chamado por `npm run lint`.
- `npm run arch:graph` gera o diagrama Mermaid da arquitetura em `docs/reference/arquitetura.mmd`.

Documentos: [Regras de arquitetura](api/reference/arquitetura.md#regras-do-dependency-cruiser) · [Diagrama da arquitetura](api/reference/arquitetura.mmd) · [ADR 0005](adr/0005-verificar-regras-de-arquitetura-com-dependency-cruiser.md) · [Glossário](glossario.md)

### 2026-12-01 — Base do projeto

- A aplicação passa a rodar sobre o `NodeAdapter` (`@nestjs/platform-node`) e escuta em `0.0.0.0:$PORT`; `@nestjs/platform-express` e `@types/express` saíram.
- `src/configure-app.ts` concentra a configuração global da aplicação, chamada por `main.ts` e pelo teste e2e.
- Node.js 26: `.nvmrc`, `engines.node` `>=26` e `@types/node` 26.
- Vitest 5 nos testes unitários e e2e.
- Licença MIT: arquivo `LICENSE` e campo `license` do `package.json`.
- Branch padrão renomeada de `master` para `main`.
- Acervo de ADRs criado em `docs/adr/`.
- `CONTRIBUTING.md` define os tipos e escopos de commit, quando marcar uma mudança incompatível e como as versões sobem.

Documentos: [Inicialização da aplicação](api/reference/pipeline-http.md#inicialização) · [ADR 0001](adr/0001-usar-adrs-para-decisoes-de-arquitetura.md) · [ADR 0002](adr/0002-usar-nodeadapter-em-vez-de-express.md) · [Glossário](glossario.md) · [CONTRIBUTING](../CONTRIBUTING.md)
