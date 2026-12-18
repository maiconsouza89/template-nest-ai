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
organization-general / owner / 1440     CA-04, CA-19: breadcrumb "Organizações / Acme Ltda / Geral", abas sublinhadas, cards Logo e Nome
organization-members / owner / 1440     CA-09, CA-14: aba Membros sublinhada, "Convidar" na barra, "Ana Souza" com o selo "Você"
organization-invitations / owner / 1440 a aba Convites com a lista larga
organization-danger / owner / 1440      CA-20: a caixa única com as três ações
organizations-list / default / 1440     a lista de organizações larga, breadcrumb "Organizações"
account-profile / default / 1440        cards Foto, Nome e Email, breadcrumb "Conta / Perfil"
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

A regra é a de `task.md`, Limites (Q-01-001 e Q-01-002). O que ela dá às tasks do web:

```
seções de assunto        as que o arquivo já tem ("Tarefas · …", "Organização · …", "Conta · …", "Upload · …", "Shell · …", "Autenticação · …"); cada frame das listas acima fica na do assunto dele
seções novas             "Paleta de comandos · paleta e atalhos" e "Primeiros passos · etapas e cartão", nas duas páginas de telas, para os frames sem seção de assunto
"Layout moderno"         não existe
nome da página           o das listas acima vale para todos os estados dela: `tasks`, `task-new`, `task-detail`, `organizations-list`; o estado mantém o nome que tinha
um frame por página e estado   nenhum nome se repete numa página de telas; `tasks / with-data / 1440` toma o lugar de `tasks / 1440`, e assim por diante
frames de estado         todos os que as seções de assunto já tinham (loading, invalid, submitting, diálogos, menus, 404, erro) existem no layout novo, com o mesmo conteúdo de estado
"Conventions" (`154:7`)  descreve a montagem nova: Shell Frame, Page Bar, as larguras 1240 e 760, o Auth Split
```

## Consome

Nada de outra task.
