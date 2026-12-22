"""CA-72: confere o inventário lido do Figma (inventory.json) contra o spec.md e o contract.md da 007/01-design.

Uso: python3 -I check_ca72.py inventory.json
Imprime uma linha por conferência ("ok", "FAIL" ou "obs", que não reprova) e sai com 0 só se nenhuma der FAIL.
"""

import json
import sys

inv = json.load(open(sys.argv[1], encoding="utf-8"))
frames = {f["name"]: f for f in inv["frames"]}
failures = []


def check(label, ok, detail=""):
    print(("ok   " if ok else "FAIL ") + label + (f" ({detail})" if detail and not ok else ""))
    if not ok:
        failures.append(label)


def obs(label):
    print("obs  " + label)


def t(name):
    return frames[name]["texts"]


def has(name, *texts):
    return all(x in t(name) for x in texts)


def inst(name):
    return " ".join(frames[name]["inst"])


# Contrato (contract.md, Expõe). Os seis "/ dark" não viram quadro: o "Conventions" (154:7) manda o tema escuro
# pelo modo Dark da coleção Semantic na página, sem quadro duplicado, e o contrato diz que vale a grafia dele.
desktop = [
    "tasks / with-data / 1440", "tasks / deleted-author / 1440", "tasks / first-use / 1440",
    "tasks / first-use-member / 1440", "tasks / no-results / 1440", "tasks / toast / 1440",
    "task-new / default / 1440", "task-detail / default / 1440", "task-detail / no-description / 1440",
    "task-detail / long-title / 1280", "task-detail / narrow / 800", "organization-general / owner / 1440",
    "organization-members / owner / 1440", "organization-invitations / owner / 1440",
    "organization-danger / owner / 1440", "organizations-list / default / 1440", "account-profile / default / 1440",
    "account-security / default / 1440", "account-danger / default / 1440", "home / default / 1440",
    "command-palette / empty / 1440", "command-palette / search / 1440", "command-palette / organizations / 1440",
    "command-palette / shortcuts / 1440", "login / default / 1440", "login / error / 1440",
    "login / password-shown / 1440", "register / default / 1440", "register-invitation / default / 1440",
    "forgot-password / default / 1440", "reset-password / default / 1440", "verify-email / default / 1440",
    "accept-invitation / default / 1440", "getting-started / organization / 1440",
    "getting-started / invitations / 1440", "getting-started / invalid-email / 1440",
    "getting-started / task / 1440", "shell / getting-started-1 / 1440", "shell / getting-started-2 / 1440",
]
mobile = [
    "tasks / with-data / 390", "task-detail / default / 390", "organization-members / owner / 390",
    "account-security / default / 390", "login / default / 390", "getting-started / invitations / 390",
    "shell / menu-open / 390",
]
dark = [
    "tasks / with-data / 1440", "task-detail / default / 1440", "organization-members / owner / 1440",
    "account-security / default / 1440", "command-palette / empty / 1440", "login / default / 1440",
]
got_d = [f["name"] for f in inv["frames"] if f["page"] == "desktop"]
got_m = [f["name"] for f in inv["frames"] if f["page"] == "mobile"]
check(f"contrato: os 39 quadros do computador (1440, 1280 e 800), nem mais nem menos (há {len(got_d)})",
      sorted(got_d) == sorted(desktop), f"sobram {set(got_d) - set(desktop)}, faltam {set(desktop) - set(got_d)}")
check(f"contrato: os 7 quadros de 390, nem mais nem menos (há {len(got_m)})",
      sorted(got_m) == sorted(mobile), f"sobram {set(got_m) - set(mobile)}, faltam {set(mobile) - set(got_m)}")
check("contrato: os 6 quadros Dark são os quadros claros correspondentes, que existem",
      all(n in frames for n in dark))
check("Conventions: tema escuro pelo modo Dark da coleção Semantic nas duas páginas, sem quadro '/ dark' e sem modo fixado",
      all(inv["pages"][p]["pageExplicitModes"].get("VariableCollectionId:24:2") == "24:1" for p in ("desktop", "mobile"))
      and not any("dark" in n for n in frames)
      and all(f["explicitModes"] == 0 and f["descModes"] == 0 for f in inv["frames"]))
obs("Conventions: os quadros de rota levam '/ default /' (o contrato pede), embora o Conventions diga que o quadro da rota fica sem o estado")
check("Conventions: a Section nova do celular com o preenchimento ligado a variável", inv["pages"]["mobile"]["sectionFillBound"])

# Conventions por quadro: largura do nome, altura mínima, sem desanexar, sem valor solto.
for f in inv["frames"]:
    w = int(f["name"].split(" / ")[-1])
    minh = 844 if w == 390 else 900
    check(f"Conventions: {f['name']} ({f['id']}) {w}px, altura >= {minh}px, sem desanexar, sem cor, espaço, respiro, raio ou texto solto",
          f["w"] == w and f["h"] >= minh and f["detached"] == 0 and not f["unbound"],
          f"{f['w']}x{f['h']} detached={f['detached']} unbound={f['unbound']}")
check("nenhum texto passa da borda do quadro nem de um ancestral que corta (fora os chips escondidos de propósito no celular)",
      all(not f["clipped"] for f in inv["frames"]))
radius = [f["name"] for f in inv["frames"] if f.get("unboundRadius")]
obs(f"raio 10 sem variável nos círculos da trilha dos primeiros passos ({len(radius)} quadros); o Conventions só pede variável para preenchimento, respiro e espaço")

# Limites da task: Fundamentos só ganha as duas variáveis da Q-005; Marca e E-mails não mudam.
v = inv["variables"]
check("Limites: Fundamentos ganha só shell/frame (claro: sidebar; escuro: background) e shell/panel (claro: background; escuro: card)",
      v["newVariables"] == ["shell/frame", "shell/panel"]
      and (v["shell/frame"]["Light"], v["shell/frame"]["Dark"]) == ("sidebar", "background")
      and (v["shell/panel"]["Light"], v["shell/panel"]["Dark"]) == ("background", "card"))
nn = inv["newNodes"]
check("Limites: Capa, Marca, E-mails e Arquivo sem nó criado; nas telas, nada fora da Section Layout moderno",
      all(nn[k] == 0 for k in ("Capa 0:1", "Marca 22:2", "E-mails 22:7", "Arquivo 321:2848"))
      and nn["Telas no computador 22:5"]["outsideSection"] == 0 and nn["Telas no celular 22:6"]["outsideSection"] == 0)
obs("Fundamentos: os 16 nós novos ficam no quadro Semantic (27:2), as linhas das duas variáveis novas")

# Componentes do contrato.
c = inv["components"]
for name in ("ShellFrame", "PageBar", "TabsTrigger", "StatusChip", "SettingsCard", "DangerZone", "PasswordInput", "Toast",
             "CommandPalette", "GettingStartedCard", "AuthSplit"):
    check(f"componente {name} na página Componentes ({c[name]['id']})", name in c)
check("Tabs: a variante sublinhada tem a linha de 2px em primary embaixo; a não marcada, sem fundo nem linha",
      c["TabsTrigger"]["lineSelected"]["stroke"] == "primary" and c["TabsTrigger"]["lineSelected"]["strokeWeights"] == "0,0,2,0"
      and c["TabsTrigger"]["lineUnselected"]["stroke"] is None and c["TabsTrigger"]["lineUnselected"]["fill"] is None)
check("Password Input: 'Mostrar senha' escondida e 'Esconder senha' com a senha à mostra, e o estado sem JavaScript",
      c["PasswordInput"]["hiddenButton"] == "Mostrar senha" and c["PasswordInput"]["shownButton"] == "Esconder senha"
      and "no-javascript" in c["PasswordInput"]["variants"][0])
check("Status Chip atual e não atual, no computador e no celular (touch)", len(c["StatusChip"]["variants"]) == 4)
check("Getting Started Card com 1 de 3 e 2 de 3", c["GettingStartedCard"]["variants"] == ["done=1", "done=2"])
check("Command Palette com a opção marcada", "selected=true" in c["CommandPalette"]["item"]["variants"])

# Cenários que mostram uma tela.
m = inv["measures"]
W = "tasks / with-data / 1440"
check("CA-01: painel com borda de 1px, raio 12, a 8px da janela (topo, direita, baixo) e encostado no menu lateral de 256px",
      m[W]["SidebarInset (painel)"].startswith("256,8 1176x884 stroke=border 1px") and "raio 12" in m[W]["SidebarInset (painel)"])
check("CA-02: breadcrumb 'Tarefas' atual e 'Nova tarefa' só na barra do topo",
      t(W).startswith("[sidebar] | Tarefas | Nova tarefa | Tarefas da Acme Ltda") and t(W).count("Nova tarefa") == 1
      and "BreadcrumbItem{current=true}" in inst(W))
D = "task-detail / default / 1440"
check("CA-03: 'Tarefas / Revisar contrato do fornecedor de logística', Editar e Excluir na barra, sem 'Voltar às tarefas'",
      t(D).startswith("[sidebar] | Tarefas | / | Revisar contrato do fornecedor de logística | Editar | Excluir")
      and "Voltar às tarefas" not in t(D))
check("CA-04: 'Organizações / Acme Ltda / Membros'",
      t("organization-members / owner / 1440").startswith("[sidebar] | Organizações | / | Acme Ltda | / | Membros"))
check("CA-05: 'Conta / Segurança'", t("account-security / default / 1440").startswith("[sidebar] | Conta | / | Segurança"))
check("CA-06: o título de 200 caracteres numa linha, cortado com reticências, em 1280",
      "ENDING, maxLines=1, 200 caracteres" in m["task-detail / long-title / 1280"]["BreadcrumbItem current label"])
check("CA-07: tabela com mais de 1000px e 'Preparar relatório mensal de vendas com gráficos' inteiro",
      int(m[W]["TaskTable"].split()[1].split("x")[0]) > 1000 and "(cabe, sem reticências)" in m[W]["título 'Preparar relatório mensal de vendas com gráficos'"])
check("CA-08: o formulário de nova tarefa com 760px", m["task-new / default / 1440"]["page"].endswith("760x488")
      and has("task-new / default / 1440", "Tarefas | / | Nova tarefa"))
check("CA-09: aba Membros sublinhada (variant=line, selected=true)",
      "TabsTrigger{variant=line,selected=false,state=default} TabsTrigger{variant=line,selected=true,state=default}" in inst("organization-members / owner / 1440"))
check("CA-10: Todas 12, A fazer 5, Em andamento 4, Concluída 3, com 'Todas' atual",
      "Todas | 12 | A fazer | 5 | Em andamento | 4 | Concluída | 3" in t(W) and "StatusChip{current=true,size=default}" in inst(W))
check("CA-12: Autor só com o avatar 'BL' na linha da tarefa de Bruno Lima",
      "Revisar contrato do fornecedor de logística | Em andamento | AS | Ana Souza | 12/12/2026 10:00 | Vencido | BL |" in t(W))
check("CA-13: a célula Autor de uma conta excluída", "Bruno Lima | 20/12/2026 | Agendar reunião" in t("tasks / deleted-author / 1440")
      and "avatar de conta excluída" in frames["tasks / deleted-author / 1440"]["authorOfRow2"])
check("CA-14: 'Ana Souza' com o selo 'Você'", "Ana Souza | ana@acme.com.br | Você" in t("organization-members / owner / 1440")
      and "YouBadge" in inst("organization-members / owner / 1440"))
check("CA-15: duas colunas, 'Criada por Bruno Lima em 02/12/2026', Status, Responsável, Prazo, Autor e Criada em",
      "Criada por Bruno Lima em 02/12/2026" in t(D) and all(x in t(D) for x in ("Status", "Responsável", "Prazo", "Autor", "Criada em"))
      and m[D]["TaskProperties"].startswith("790,0"))
check("CA-16: 'Sem descrição'", "Sem descrição" in t("task-detail / no-description / 1440"))
check("CA-17: o painel abaixo da descrição em 800", m["task-detail / narrow / 800"]["TaskProperties"].startswith("0,224"))
S = "account-security / default / 1440"
check("CA-18: card 'Senha' com 'Alterar senha' e card 'Sessões ativas' com 'Encerrar as outras'",
      has(S, "Senha | Senha atual", "Alterar senha | Sessões ativas", "Encerrar as outras") and "PasswordCard<SettingsCard>" in inst(S)
      and "SessionsCard<SettingsCard>" in inst(S))
G = "organization-general / owner / 1440"
check("CA-19: cards Logo e Nome, cada um com o botão", "LogoCard<SettingsCard>" in inst(G) and "NameCard<SettingsCard>" in inst(G)
      and has(G, "Trocar logo", "Salvar"))
check("CA-20: as três ações numa caixa com borda destrutiva, uma linha cada, botão à direita",
      "stroke=destructive" in m["organization-danger / owner / 1440"]["DangerZone"]
      and inst("organization-danger / owner / 1440").count("DangerZoneRow") == 3)
check("CA-21: no escuro, moldura com background e painel com card",
      v["shell/frame"]["Dark"] == "background" and v["shell/panel"]["Dark"] == "card" and "fill=shell/frame" in m[W]["ShellFrame"]
      and "fill=shell/panel" in m[W]["SidebarInset (painel)"])
check("CA-22: no claro, moldura com sidebar e painel com background",
      v["shell/frame"]["Light"] == "sidebar" and v["shell/panel"]["Light"] == "background")
TM = m["tasks / with-data / 390"]
check("CA-23: botão do menu, chips, busca, botões e itens com 44px ou mais, na lista e na aba Membros",
      TM["SidebarTrigger"] == "44x44" and TM["StatusChip"].startswith("44") and TM["InputGroup"].endswith("x44")
      and m["organization-members / owner / 390"]["TabsTrigger"].startswith("44") and "44 de altura mínima" in m["organization-members / owner / 390"]["itens"])
check("CA-24: o item da lista em dois andares (título e linha de baixo)", "TaskListItem x6" in inst("tasks / with-data / 390"))
check("CA-25: 'Nova tarefa' flutuante no canto inferior direito", "canto inferior direito" in TM["NewTaskLink"]
      and t("tasks / with-data / 390").endswith("Nova tarefa"))
check("CA-26: chips numa linha que corta, com a borda direita esmaecida", "GRADIENT_LINEAR na borda direita" in TM["TaskStatusChips"])
L = "login / default / 1440"
check("CA-27: painel da marca com o logo e o título; 'Não tem conta? Criar conta' no alto e o formulário 'Entrar'",
      has(L, "Andaime | O que o time precisa fazer, num lugar só.", "Não tem conta? | Criar conta | Entrar") and "AuthSplit{brand=true}" in inst(L))
check("CA-28: no estreito, sem o painel da marca, com o logo e o formulário",
      "AuthSplit{brand=false}" in inst("login / default / 390") and t("login / default / 390").startswith("Andaime"))
for p in ("login", "register", "register-invitation", "forgot-password", "reset-password", "verify-email", "accept-invitation"):
    check(f"CA-29: {p} no molde de duas metades", "AuthSplit{brand=true}" in inst(f"{p} / default / 1440"))
check("CA-30: 'Esqueci a senha' na linha do rótulo Senha, à direita", "mesma linha do rótulo" in m[L]["ForgotPasswordLink"])
check("CA-31: 'Entrar' com 44px e a largura dos campos (380)", m[L]["AuthSubmit"].endswith("380x44") and m[L]["PasswordInput"].endswith("380x44"))
check("CA-32: a senha 'senha-da-ana' à mostra, com o botão 'Esconder senha'",
      "senha-da-ana" in t("login / password-shown / 1440") and "PasswordInput{state=shown,size=lg}" in inst("login / password-shown / 1440"))
check("CA-34: PasswordInput no login, no cadastro, no cadastro a convite, nos dois de redefinir e nos três da Segurança",
      all(inst(f).count("PasswordInput{state=hidden") == n for f, n in (
          ("login / default / 1440", 1), ("register / default / 1440", 1), ("register-invitation / default / 1440", 1),
          ("reset-password / default / 1440", 2), (S, 3))))
F = "tasks / first-use / 1440"
check("CA-36: 'Nenhuma tarefa ainda', 'Criar a primeira tarefa' e 'Convidar o time', sem chips, busca nem ordenação",
      has(F, "Nenhuma tarefa ainda", "Criar a primeira tarefa", "Convidar o time")
      and not any(x in inst(F) for x in ("StatusChip", "InputGroup", "TaskSort")))
check("CA-37: sem 'Convidar o time'", "Criar a primeira tarefa" in t("tasks / first-use-member / 1440")
      and "Convidar o time" not in t("tasks / first-use-member / 1440"))
check("CA-38: o toast 'Tarefa Agendar reunião criada' sobre a página da tarefa, embaixo à direita",
      t("tasks / toast / 1440").endswith("Tarefa Agendar reunião criada") and "Toast{type=success}" in inst("tasks / toast / 1440")
      and "24px da direita e de baixo" in m["tasks / toast / 1440"]["Toast"])
P = "command-palette / empty / 1440"
check("CA-43/CA-45: o campo 'Buscar tarefas, pessoas ou ações…', 'Ir para' e 'Ações' do owner",
      "Buscar tarefas, pessoas ou ações… | Ir para | Início | Tarefas | Membros | Convites | Conta | Ações | Nova tarefa | C | Convidar pessoa | Trocar de organização… | Tema: Claro | Tema: Escuro | Tema: Sistema" in t(P))
check("CA-47: 'contr' e o grupo Tarefas só com 'Revisar contrato do fornecedor de logística'",
      "contr | Tarefas | Revisar contrato do fornecedor de logística | Em andamento | ↑" in t("command-palette / search / 1440"))
check("CA-49: 'Trocar de organização' com 'Acme Ltda' marcada e 'Cliente Beta'",
      "Trocar de organização | Acme Ltda | Cliente Beta" in t("command-palette / organizations / 1440")
      and "Acme Ltda com o ícone de marcado" in frames["command-palette / organizations / 1440"]["activeMark"])
check("CA-54: os atalhos ⌘K/Ctrl+K, C, ? e ⌘B/Ctrl+B, cada um com o que faz",
      "Abrir a paleta de comandos | ⌘K | Ctrl+K | Nova tarefa | C | Mostrar os atalhos | ? | Recolher o menu lateral | ⌘B | Ctrl+B" in t("command-palette / shortcuts / 1440"))
check("CA-55/CA-57: a trilha com 'Email confirmado' feito e 'Nome da organização' com 'Minha organização'",
      has("getting-started / organization / 1440", "Email confirmado", "Nome da organização | Minha organização | Continuar"))
check("CA-59: Emails, Papel, 'Enviar convites', 'Voltar' e 'Pular por agora'",
      has("getting-started / invitations / 1440", "Emails", "Papel | Membro | Enviar convites | Voltar | Pular por agora"))
check("CA-60: 'Confira os emails: carla@' abaixo do campo", "carla@ | Confira os emails: carla@" in t("getting-started / invalid-email / 1440"))
check("CA-63: Título, 'Criar tarefa' e 'Pular por agora'", has("getting-started / task / 1440", "Título", "Criar tarefa", "Pular por agora"))
check("CA-67: o cartão com '1 de 3' e 'Falta: convidar o time'", "Primeiros passos | 1 de 3 | Falta: convidar o time" in t("shell / getting-started-1 / 1440"))
check("Premissas: o cartão com '2 de 3'", "Primeiros passos | 2 de 3" in t("shell / getting-started-2 / 1440"))
check("Premissas: o menu lateral aberto no celular com o cartão", "GettingStartedCard{done=1}" in inst("shell / menu-open / 390"))

# Textos: os do spec.md e os de hoje do web (task.md, Limites). A pessoa, no web de hoje, é o Person
# (apps/web/src/components/identity/person.tsx): avatar de duas letras, o nome em cima e o email embaixo,
# "nunca o email no lugar do nome"; a organização tem o avatar quadrado (organization-avatar.tsx).
inv_t = t("organization-invitations / owner / 1440")
check("Textos de hoje do web: 'Convidado por' com a pessoa (duas letras, nome e email), como o Person do web",
      "| A | ana@acme.com.br |" not in inv_t and "Ana Souza" in inv_t,
      "457:19077 mostra 'A | ana@acme.com.br', 'B | bia@acme.com.br', 'M | mariana…', 'C | caio@acme.com.br': uma letra e o email, sem o nome")
mm = t("organization-members / owner / 390")
check("Textos de hoje do web: os itens da aba Membros no celular com a pessoa (duas letras, nome e email)",
      "Ana Souza" in mm and "| A | ana@acme.com.br |" not in mm,
      "465:2278 mostra 'A | ana@acme.com.br | Você', 'B | bia@acme.com.br'…: uma letra e o email, sem o nome nem 'Sem nome'")
check("Textos de hoje do web: o avatar da organização quadrado na aba Membros no celular, como no computador",
      "shape=square" in inst("organization-members / owner / 390"),
      "465:2278 usa OrganizationAvatar{shape=circle}; 457:18050 usa shape=square")

print()
print(f"{len(failures)} falha(s)" if failures else "todas as conferências passaram")
sys.exit(1 if failures else 0)
