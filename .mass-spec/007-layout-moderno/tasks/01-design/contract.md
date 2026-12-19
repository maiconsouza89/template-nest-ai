# Contrato de 01-design

O que a task expõe são frames do arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), nas seções de assunto de "Telas no computador" e de "Telas no celular" (seção Onde ficam os frames), e os componentes novos ou mudados da página Componentes. Os nomes seguem o frame "Conventions" (`154:7`): `página / estado / largura`; se ele pedir outra grafia, vale a dele, e o relatório diz a diferença. O `report.md` da task registra o node id de cada frame; as tasks do web abrem os frames por ele.

## Expõe

### Componentes

```
Shell Frame (novo)          moldura inset: menu lateral sobre a moldura, painel com borda 1px, raio 12px, afastado 8px; claro e Dark
Page Bar (novo)             botão de recolher, breadcrumb (itens com link, último com aria-current, reticências) e ações à direita
Tabs (ajustado)             variante sublinhada: atual com texto escuro e linha de 2px na cor primária; demais em cinza, sem fundo
Status Chip (novo)          chip com selo de contagem; atual preenchido, demais com borda
Settings Card (novo)        título, descrição, conteúdo e rodapé com dica à esquerda e botão à direita
Danger Zone (ajustado)      caixa única com borda destrutiva, uma linha por ação, botão à direita
Password Input (novo)       campo com o botão "Mostrar senha" / "Esconder senha" no fim
Toast (novo)                toast de sucesso, canto inferior direito
Command Palette (novo)      campo, grupos "Ir para", "Ações" e "Tarefas", opção marcada, rodapé com as teclas
Getting Started Card (novo) "Primeiros passos", "N de 3", barra de progresso, "Falta: …", botão de fechar
Auth Split (novo)           painel da marca (cor primária, grade fina, logo, título, frase, prévia decorativa) e coluna do formulário de 380px
```

### Shell, no computador

```
tasks / with-data / 1440                CA-01, CA-02, CA-07, CA-10, CA-12: moldura, breadcrumb "Tarefas", "Nova tarefa" na barra, chips "Todas 12", "A fazer 5", "Em andamento 4", "Concluída 3", Autor só com o avatar; a linha mais larga de cada célula, inclusive "Preparar relatório mensal de vendas com gráficos" e o prazo vencido com hora
tasks / deleted-author / 1440           CA-13: a célula Autor de uma conta excluída
tasks / first-use / 1440                CA-36: "Nenhuma tarefa ainda", "Criar a primeira tarefa" e "Convidar o time", sem chips, busca nem ordenação
tasks / first-use-member / 1440         CA-37: sem "Convidar o time"
tasks / no-results / 1440               a busca sem resultado, com o visual novo
tasks / toast / 1440                    CA-38: o toast "Tarefa Agendar reunião criada" sobre a página da tarefa
task-new / default / 1440               CA-08: o formulário em até 760px, breadcrumb "Tarefas / Nova tarefa"
task-detail / default / 1440            CA-03, CA-15: breadcrumb "Tarefas / Revisar contrato do fornecedor de logística", Editar e Excluir na barra, duas colunas, "Criada por Bruno Lima em 02/12/2026"
task-detail / no-description / 1440     CA-16: "Sem descrição"
task-detail / long-title / 1280         CA-06: o título de 200 caracteres cortado no breadcrumb
task-detail / narrow / 800              CA-17: o painel abaixo da descrição
organization-general / owner / 1440     CA-04: breadcrumb "Organizações / Acme Ltda / Geral", abas sublinhadas, card Nome, "Alterar logo" no avatar do cabeçalho
organization-general / no-logo / 1440   CA-19: card Nome, sem card Logo, "Enviar logo" no avatar do cabeçalho
account-profile / no-photo / 1440       CA-73: "Enviar foto" no avatar do cabeçalho
account-profile / photo-menu / 1440     CA-74: menu "Trocar foto" e "Remover"
organization-members / owner / 1440     CA-09, CA-14: aba Membros sublinhada, "Convidar" na barra, "Ana Souza" com o selo "Você"
organization-invitations / owner / 1440 a aba Convites com a lista larga
organization-danger / owner / 1440      CA-20: a caixa única com as três ações
organizations-list / default / 1440     a lista de organizações larga, breadcrumb "Organizações"
account-profile / default / 1440        cards Nome e Email, breadcrumb "Conta / Perfil"
account-security / default / 1440       CA-05, CA-18: cards Senha e Sessões ativas, os três campos com "Mostrar senha"
account-danger / default / 1440         a caixa única da conta
home / default / 1440                   o Início na largura de formulário
```

### Paleta e atalhos, no computador

```
command-palette / empty / 1440          CA-43, CA-45: o campo com foco, "Ir para" e "Ações" do owner
command-palette / search / 1440         CA-47: "contr", o grupo "Tarefas" com "Revisar contrato do fornecedor de logística"
command-palette / organizations / 1440  CA-49: a lista "Trocar de organização" com "Acme Ltda" marcada e "Cliente Beta"
command-palette / shortcuts / 1440      CA-54: a lista de atalhos com ⌘K/Ctrl+K, C, ? e ⌘B/Ctrl+B
```

### Páginas de conta e primeiros passos, no computador

```
login / default / 1440                  CA-27, CA-30, CA-31: as duas metades, "Esqueci a senha" na linha do rótulo, "Entrar" na largura da coluna
login / error / 1440                    o login com o alerta de erro de hoje
login / password-shown / 1440           CA-32: a senha à mostra, "Esconder senha"
register / default / 1440               CA-29
register-invitation / default / 1440    CA-29
forgot-password / default / 1440        CA-29
reset-password / default / 1440         CA-29
verify-email / default / 1440           CA-29
accept-invitation / default / 1440      CA-29
getting-started / organization / 1440   CA-55, CA-57: a trilha com "Email confirmado" feito e "Nome da organização" com "Minha organização"
getting-started / invitations / 1440    CA-59: o campo Emails, o Papel, "Enviar convites", "Pular por agora", "Voltar"
getting-started / invalid-email / 1440  CA-60: "Confira os emails: carla@"
getting-started / task / 1440           CA-63: o campo Título, "Criar tarefa", "Pular por agora"
shell / getting-started-1 / 1440        CA-67: o cartão com "1 de 3" e "Falta: convidar o time"
shell / getting-started-2 / 1440        o cartão com "2 de 3"
```

### Celular e Dark

```
tasks / with-data / 390                 CA-23, CA-24, CA-25, CA-26: itens de dois andares, chips que rolam com a borda esmaecida, "Nova tarefa" flutuante
task-detail / default / 390             o detalhe com o painel abaixo
organization-members / owner / 390      CA-23: abas e itens com 44px
account-security / default / 390        os cards empilhados
login / default / 390                   CA-28: só o formulário, com o logo
getting-started / invitations / 390     uma etapa no celular
shell / menu-open / 390                 o menu lateral aberto com o cartão "Primeiros passos"
tasks / with-data / 1440 / dark         CA-21: moldura com o token de fundo, painel com o de card
task-detail / default / 1440 / dark
organization-members / owner / 1440 / dark
account-security / default / 1440 / dark
command-palette / empty / 1440 / dark
login / default / 1440 / dark
```

### Onde ficam os frames

As regras são as de `task.md`, Limites (Q-01-001, Q-01-002 e Q-01-004). Nas duas páginas de telas, cada frame fica numa seção de fluxo, e cada seção de fluxo, dentro da seção da funcionalidade dela. Uma seção de fluxo sem frame numa página não existe nela.

```
Autenticação          Entrar · Criar conta · Confirmar o email · Esqueci a senha · Redefinir a senha
Convites              Cadastro a convite · Aceitar convite
Shell                 Início · Menu lateral · Menu da conta e tema · Seletor de organização · Página não encontrada e erro
Tarefas               Lista · Criar tarefa · Ver tarefa · Editar tarefa · Excluir tarefa
Organizações          Lista · Criar organização · Geral e logo · Membros · Convites da organização · Zona de perigo
Conta                 Perfil e foto · Segurança · Zona de perigo
Paleta de comandos    Paleta · Atalhos
Primeiros passos      Etapas · Cartão no menu lateral
```

```
um fluxo por frame       o frame de um diálogo ou de um menu fica no fluxo que o abre: `dialog-invite` em Convites da organização, `dialog-change-role` e `dialog-remove-member` em Membros, `dialog-leave`, `dialog-transfer` e `dialog-delete` em Zona de perigo
"Layout moderno"         não existe, nem as seções de assunto de antes ("Tarefas · lista, nova tarefa e página da tarefa" e as outras)
nome da página           o das listas acima vale para todos os estados dela: `tasks`, `task-new`, `task-detail`, `organizations-list`; o estado mantém o nome que tinha
um frame por página e estado   nenhum nome se repete numa página de telas
frames de estado         todos os que o arquivo já tinha (loading, invalid, submitting, diálogos, menus, 404, erro) existem no layout novo
node ids                 mover um frame de seção não muda o node id dele; os do `report.md` continuam valendo
"Conventions" (`154:7`)  descreve a montagem nova e a organização por funcionalidade e fluxo
```

### Primeiros passos em wizard horizontal

Os frames `getting-started / *`, no computador e no celular, mostram a trilha do `spec.md`, Premissas, Primeiros passos: horizontal, acima do formulário. O componente da trilha fica na página Componentes, com os três estados de etapa (feita, atual, a fazer).

```
getting-started / organization / 1440    (✓) Email confirmado ── (2) Organização ── (3) Convites ── (4) Primeira tarefa      a etapa 2 é a atual
getting-started / invitations / 390      a mesma linha de marcadores; se os nomes não couberem, só o da etapa atual
```

### Foto e logo pelo botão do avatar

Nas áreas da conta e da organização, o cabeçalho mostra o avatar de 64px ao lado do nome; nos frames `account-profile / *` e `organization-general / *`, o botão de câmera fica sobre o canto inferior direito dele, e não há card Foto nem Logo (`spec.md`, Premissas, Configurações em cards e zona de perigo; Q-01-005 e Q-01-006). O menu aberto está em três frames:

```text
Telas no computador › Conta › Perfil e foto            account-profile / photo-menu / 1440
Telas no computador › Organizações › Geral e logo      organization-general / logo-menu / 1440
Telas no celular    › Conta › Perfil e foto            account-profile / photo-menu / 390

cabeçalho, com imagem:   [ avatar 64px (◉ câmera no canto) ]  Ana Souza
                                                             ana@example.com
menu de "Alterar foto":  Trocar foto · Remover
```

Os node ids dos três frames e das variantes do cabeçalho ficam no `report.md` da task, seção do passo 14.

## Consome

Nada de outra task.
