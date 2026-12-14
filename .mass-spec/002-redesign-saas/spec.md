# Bases do redesign: design system no Figma e shell do web

## Objetivo

Começar o redesign do template para um SaaS B2B pronto. O arquivo Figma `andaime-ai` passa a ser o design-alvo deste projeto, e o web ganha o shell que todas as fatias seguintes vão usar: sidebar com o seletor de organização, menu da conta com tema, versão para celular, Início e páginas fora do app no visual novo. Hoje o web é uma coluna estreita com links no cabeçalho, sem tema escuro nem navegação no celular. As decisões de produto do roteiro inteiro estão no brief desta spec (`questions.md`, entrada `brief`, Q1 a Q22). Esta spec cobre só as bases (Q-003); tarefas, organização, conta e upload terão uma spec cada, escrita depois que o design da fatia for aprovado.

## Público

- Contas com sessão no web, de qualquer papel na organização, no computador e no celular.
- Visitantes sem sessão, nas páginas de autenticação.
- Quem parte do template: o Figma e o shell são a base que vai receber as próximas features.

## Critérios de sucesso

- O arquivo Figma representa este projeto, em pt-BR e com os termos do [glossário](../../docs/glossario.md), e você aprovou cada etapa de design antes de o código dela começar.
- Toda página com sessão abre dentro do shell, e a navegação principal fica a um clique, no computador e no celular.
- A organização ativa aparece sempre no topo do sidebar e troca por ali.
- O tema escolhido vale em todas as páginas e é lembrado entre visitas, sem a página aparecer no tema errado ao carregar.
- O comportamento das páginas que já existem não muda. Só o lugar da navegação e o visual mudam.

## Fora do escopo

- Qualquer mudança na API, inclusive o nome da conta (Q-008), que entra na spec da fatia Conta.
- O redesign das páginas de tarefas, de organizações e da conta, além de elas passarem a abrir dentro do shell. Cada uma tem a sua fatia.
- Busca, ordenação, contagem, responsável, sessões ativas, excluir conta ou organização, transferir propriedade e upload de imagem. Ficam nas fatias seguintes.
- E-mails no código: nesta spec, os e-mails só mudam no Figma.
- Landing page pública (Q18).
- Atalhos no Início além do link para `/health` (Q-005).

## Premissas

### Design no Figma

- O trabalho no Figma é do orquestrador, pelo MCP do Figma, em etapas que você revisa no arquivo. Ele não vira task de implementador nem passa pelo verificador (Q-002).
- As etapas desta spec, nesta ordem (Q21, Q-003):
  1. salvar a versão nomeada "andaime original" no histórico e mover o F18 e a landing para uma página "Arquivo";
  2. componentes novos (Table, "Carregar mais", Empty state, enviar imagem, seletor de organização, busca, seletor de data) e os que já existem com textos de exemplo em pt-BR;
  3. e-mails: os três que a API já envia com os textos e assuntos reais, mais convite, conta excluída, propriedade transferida, removido da organização e `existing-account` (Q20);
  4. telas de autenticação (F06 e F07), shell (F08), Início, 404 e erro, adaptadas a este projeto, no computador (1440) e no celular (390), com os estados da Q19.
- O código de uma etapa só começa depois que você aprovar o design dela no Figma. As páginas do shell seguem os frames aprovados na etapa 4.
- Fundamentos e Marca do arquivo não mudam. Os tokens do web seguem os do Figma (Q4, Q5).

### Shell

- Toda página com sessão abre dentro do shell, inclusive as de tarefas, organizações e conta, que mantêm o conteúdo de hoje (Q11).
- As páginas de autenticação (login, cadastro, cadastro a convite, esqueci a senha, redefinir a senha, verificar o email, aceitar convite), `/health`, 404 e erro ficam fora do shell, num layout só com a marca e o conteúdo ([Páginas de conta](../../docs/web/reference/paginas-de-conta.md)).
- O sidebar tem, de cima para baixo: o seletor de organização; a navegação principal (Início, Tarefas, Organização); e, no rodapé, o menu da conta (Q11).
- **Início** leva a `/`, **Tarefas** a `/tasks` e **Organização** à página da organização ativa (`/organizations/<id>`). Sem organização ativa, **Organização** leva a `/organizations` (Q-006).
- O item da página em que a conta está aparece marcado. Uma página de dentro de uma seção marca a seção: `/tasks/<id>` marca Tarefas.
- O seletor de organização substitui o nome no cabeçalho de hoje e mantém o comportamento dele: a lista das organizações da conta, a ativa marcada, e os [destinos da troca](../../docs/web/reference/organizacao-ativa.md#destinos-da-troca). Ele ganha os itens **Criar organização** (`/organizations/new`) e **Gerenciar organizações** (`/organizations`) (Q11).
- Sem organização, o seletor mostra "Sem organização", e o menu dele tem só **Criar organização** e **Gerenciar organizações** (Q-006).
- O modal **Escolha a organização** continua como está ([Modal](../../docs/web/reference/organizacao-ativa.md#modal)).
- O menu da conta mostra a inicial do email no avatar e o email ao lado, e abre com **Conta** (`/account`), **Tema** e **Sair** (Q-008). Sair faz o mesmo logout de hoje.
- O cabeçalho de hoje, com os links Organizações, Tarefas e Conta, deixa de existir.

### Páginas de autenticação

- O conteúdo das páginas de autenticação segue os frames aprovados na etapa 4 (Q-012, Q-013): título, descrição e formulário numa coluna, sem cartão, e os links abaixo do botão principal.
- O login ganha o link **Criar conta** ("Não tem conta? Criar conta"), e **Esqueci a senha** fica abaixo do botão **Entrar**. O cadastro ganha o link **Entrar** ("Já tem conta? Entrar"). Esses links substituem os de **Entrar** e **Criar conta** do cabeçalho de hoje, que deixa de existir.
- Em verificar o email com o link vencido, o botão **Reenviar** fica abaixo do aviso.
- Os textos, os campos, as mensagens e o comportamento dos formulários não mudam. O erro de formulário continua no aviso do topo, nunca num toast ([Erros de formulário](../../docs/web/reference/componentes.md#erros-de-formulário)).

### Sidebar recolhido

- No computador, o sidebar recolhe para uma faixa só com os ícones, pelo botão **Recolher menu** ou pelo atalho Ctrl+B (Cmd+B no Mac). O nome de cada item aparece num tooltip (Q-007).
- O estado recolhido ou aberto é lembrado entre visitas, e a página já aparece nele desde o primeiro quadro, sem animar a partir do outro (Q-010).

### Celular

- Abaixo da largura de tablet (768px), o sidebar some, e uma barra no topo mostra o botão **Abrir menu** e o nome da organização ativa. O botão abre o sidebar inteiro num painel lateral (Q11).
- Escolher um item no painel navega e fecha o painel.

### Tema

- **Tema** abre as opções Claro, Escuro e Sistema. Sistema, que é o padrão, segue a preferência do sistema operacional (Q-004).
- A escolha é lembrada entre visitas, e a página aparece no tema escolhido desde o primeiro quadro, sem piscar o outro. O HTML continua pré-renderizado, sem depender da escolha ([Preventing Flash](../../apps/web/node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md#themes), Q-010).
- Sem JavaScript, a página segue o tema do sistema operacional.
- O tema vale também nas páginas fora do shell.

### Início

- Com sessão, `/` mostra a saudação "Olá!", o email da conta abaixo dela e o link **Ver a saúde da API**, que leva a `/health` (Q-005, Q-008).
- Sem sessão, `/` leva ao login (Q18).

## Domínio e armadilhas

- A conta não tem nome hoje: a API devolve só o email ([Usuários](../../docs/api/reference/usuarios.md)). Por isso o avatar usa a inicial do email até a fatia Conta.
- "Organização" no sidebar é a organização ativa. "Gerenciar organizações" é a lista de todas. Não são o mesmo destino.
- O seletor de organização é só uma preferência, como o cookie que a guarda hoje: a API decide o acesso a cada chamada ([Organização ativa no web](../../docs/web/reference/organizacao-ativa.md)).
- O tema e o sidebar recolhido são preferências do navegador, não da conta: outro navegador da mesma conta começa no padrão.
- O tema "Sistema" muda sozinho quando o sistema operacional muda, sem recarregar a página.

## Limites

- ✅ Sempre: seguir os frames aprovados no Figma. Uma diferença que a implementação exija volta para você antes de entrar.
- ✅ Sempre: os itens do sidebar são links de verdade, que funcionam sem JavaScript no computador.
- ✅ Sempre: os componentes de sidebar, painel lateral e tooltip entram pelo CLI do shadcn ([Componentes](../../docs/web/reference/componentes.md#adicionar-um-componente)).
- ✅ Sempre: texto visível e rótulo acessível em pt-BR.
- ⚠️ Pergunte antes: adicionar ao web uma dependência que não seja um componente shadcn. O tema não usa biblioteca (Q-010).
- ⚠️ Pergunte antes: mudar o conteúdo ou o comportamento de uma página de tarefas, organizações, conta ou autenticação além de colocá-la no shell ou no layout novo e, nas de autenticação, do que está em Premissas, Páginas de autenticação.
- ⚠️ Pergunte antes: mudar Fundamentos ou Marca no Figma.
- 🚫 Nunca: mudar a API ou o `openapi.json`.
- 🚫 Nunca: editar o Figma sem a versão nomeada "andaime original" salva antes.
- 🚫 Nunca: apagar o F18 ou a landing do Figma. Eles vão para a página "Arquivo".

## Cenários

### CA-01: Página com sessão abre no shell

```gherkin
Dado uma conta com sessão, membro só da organização "Acme"
Quando ela abre "/tasks" numa janela de 1440px
Então a página mostra a navegação "Navegação principal" com os links "Início", "Tarefas" e "Organização"
E o topo do sidebar mostra "Acme"
```

### CA-02: O item da seção atual aparece marcado

```gherkin
Dado uma conta com sessão e uma tarefa da organização ativa
Quando ela abre a página da tarefa, "/tasks/<id>"
Então o link "Tarefas" da navegação principal tem aria-current="page"
E os links "Início" e "Organização" não têm aria-current
```

### CA-03: Organização leva à organização ativa

```gherkin
Dado uma conta com sessão e a organização ativa "Acme", de id <acme>
Quando ela clica em "Organização" no sidebar
Então o navegador vai para "/organizations/<acme>"
```

### CA-04: O seletor lista as organizações e os atalhos

```gherkin
Dado uma conta com sessão, membro de "Acme" e "Beta", com "Acme" ativa
Quando ela abre o seletor de organização
Então o menu mostra "Acme" marcada e "Beta" sem marca
E os itens "Criar organização", que leva a "/organizations/new", e "Gerenciar organizações", que leva a "/organizations"
```

### CA-05: Trocar a organização pelo seletor

```gherkin
Dado uma conta com sessão, membro de "Acme" e "Beta", com "Acme" ativa, em "/tasks"
Quando ela escolhe "Beta" no seletor de organização
Então o topo do sidebar mostra "Beta"
E o navegador fica em "/tasks", com as tarefas de "Beta"
```

### CA-06: Conta sem organização

```gherkin
Dado uma conta com sessão que não é membro de nenhuma organização
Quando ela abre o seletor de organização
Então o seletor mostra "Sem organização"
E o menu tem só os itens "Criar organização" e "Gerenciar organizações"
```

### CA-07: Organização sem organização ativa

```gherkin
Dado uma conta com sessão que não é membro de nenhuma organização
Quando ela clica em "Organização" no sidebar
Então o navegador vai para "/organizations"
```

### CA-08: Menu da conta

```gherkin
Dado uma conta com sessão, de email "ana@example.com"
Quando ela abre o menu da conta no rodapé do sidebar
Então o botão do menu mostra o avatar "A" e "ana@example.com"
E o menu tem os itens "Conta", que leva a "/account", "Tema" e "Sair"
```

### CA-09: Sair pelo menu da conta

```gherkin
Dado uma conta com sessão
Quando ela escolhe "Sair" no menu da conta
Então a sessão é encerrada
E o navegador vai para "/login"
```

### CA-10: Recolher o sidebar pelo botão

```gherkin
Dado uma conta com sessão numa janela de 1440px, com o sidebar aberto
Quando ela clica em "Recolher menu"
Então o sidebar mostra só os ícones, sem os nomes dos itens visíveis
E focar o link "Tarefas" mostra o tooltip "Tarefas"
```

### CA-11: Recolher e abrir pelo atalho

```gherkin
Dado uma conta com sessão numa janela de 1440px, com o sidebar aberto
Quando ela aperta Ctrl+B
Então o sidebar fica recolhido
E apertar Ctrl+B de novo abre o sidebar
```

### CA-12: O sidebar recolhido é lembrado

```gherkin
Dado uma conta com sessão que recolheu o sidebar
Quando ela recarrega a página
Então o sidebar aparece recolhido desde o primeiro quadro, sem passar pelo aberto
```

### CA-13: Barra do celular

```gherkin
Dado uma conta com sessão e a organização ativa "Acme", numa janela de 390px
Quando ela abre "/"
Então o sidebar não aparece
E a barra no topo mostra o botão "Abrir menu" e "Acme"
```

### CA-14: Painel do menu no celular

```gherkin
Dado uma conta com sessão numa janela de 390px, em "/"
Quando ela toca em "Abrir menu" e depois em "Tarefas"
Então o navegador vai para "/tasks"
E o painel do menu fica fechado
```

### CA-15: Escolher o tema escuro

```gherkin
Dado uma conta com sessão, com o tema Sistema e o sistema operacional no claro
Quando ela escolhe "Tema" > "Escuro" no menu da conta
Então a página passa ao tema escuro, sem recarregar
```

### CA-16: O tema é lembrado sem piscar

```gherkin
Dado uma conta que escolheu o tema Escuro
Quando ela abre "/login" numa visita seguinte
Então a página aparece no tema escuro desde o primeiro quadro, sem passar pelo claro
```

### CA-17: Tema Sistema segue o sistema operacional

```gherkin
Dado uma conta com o tema Sistema
Quando o sistema operacional passa do claro ao escuro
Então a página passa ao tema escuro, sem recarregar
```

### CA-18: Início com sessão

```gherkin
Dado uma conta com sessão, de email "ana@example.com"
Quando ela abre "/"
Então a página mostra o título "Olá!" e "ana@example.com"
E o link "Ver a saúde da API", que leva a "/health"
```

### CA-19: Início sem sessão leva ao login

```gherkin
Dado um visitante sem sessão
Quando ele abre "/"
Então o navegador vai para "/login"
```

### CA-20: Páginas fora do shell

```gherkin
Dado um visitante sem sessão
Quando ele abre "/login", "/register", "/forgot-password" ou "/health"
Então a página não tem a navegação "Navegação principal" nem o menu da conta
```

### CA-21: Acessibilidade do shell nos dois temas

```gherkin
Dado uma conta com sessão
Quando o axe roda em "/", com o sidebar aberto e recolhido, a 1440px e a 390px com o painel aberto, nos temas Claro e Escuro
Então o axe não aponta nenhuma violação
```

### CA-22: O login e o cadastro levam um ao outro

```gherkin
Dado um visitante sem sessão em "/login"
Quando ele clica em "Criar conta"
Então o navegador vai para "/register"
E o link "Entrar" da página leva de volta a "/login"
```
