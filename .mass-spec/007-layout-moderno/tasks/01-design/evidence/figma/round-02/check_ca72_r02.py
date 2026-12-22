"""CA-72, rodada 02: confere a leitura do Figma (desktop.tsv, mobile.tsv, extra.json) contra task.md, contract.md e plan.md da 007/01-design.

Uso: python3 -I check_ca72_r02.py <pasta round-02>
Imprime uma linha por conferência ("ok", "FAIL" ou "obs", que não reprova) e sai com 0 só se nenhuma der FAIL.
"""

import csv
import json
import os
import sys
from collections import Counter

base = sys.argv[1]
failures = []


def check(label, ok, detail=""):
    print(("ok   " if ok else "FAIL ") + label + (f" ({detail})" if detail and not ok else ""))
    if not ok:
        failures.append(label)


def obs(label):
    print("obs  " + label)


def load(name):
    rows, top = [], []
    with open(os.path.join(base, name), encoding="utf-8") as fh:
        for r in csv.reader(fh, delimiter="\t"):
            if r[0] == "id":
                continue
            if len(r) < 6:
                top.append(r)
                continue
            rows.append(dict(id=r[0], name=r[1], sec=r[2], w=int(r[3]), h=int(r[4]), mold=r[5], det=int(r[6]),
                             modes=int(r[7]), unb=int(r[8]), out=int(r[9]), small=r[10] if len(r) > 10 else ""))
    return rows, top


desk, desk_top = load("desktop.tsv")
mob, mob_top = load("mobile.tsv")
extra = json.load(open(os.path.join(base, "extra.json"), encoding="utf-8"))
pages = {"desktop": desk, "mobile": mob}

# Q-01-001 / task.md, Limites: um quadro por página e estado, sem Section "Layout moderno".
for p, rows in pages.items():
    dup = [n for n, c in Counter(r["name"] for r in rows).items() if c > 1]
    check(f"{p}: nenhum nome de quadro se repete na página ({len(rows)} quadros)", not dup, f"repetidos: {dup}")
    secs = sorted({r["sec"] for r in rows})
    check(f"{p}: não há Section 'Layout moderno'", not any("Layout moderno" in s for s in secs), str(secs))
check("desktop: no topo da página só o 'Conventions' fora das Sections", [t[1] for t in desk_top] == ["Conventions"])
check("mobile: no topo da página nada fora das Sections", mob_top == [])
check("contagem: 157 quadros no computador e 62 no celular, como o implementador reporta", (len(desk), len(mob)) == (157, 62))

# Contrato, Onde ficam os frames: as Sections de assunto e as duas novas.
subject = {"Autenticação · criar conta e confirmar o email", "Autenticação · entrar e redefinir a senha",
           "Autenticação · convite", "Shell · menu lateral, Início, 404 e erro",
           "Tarefas · lista, nova tarefa e página da tarefa", "Organização · lista, criação, área e diálogos",
           "Conta · área, cadastro e pessoas", "Upload · foto da conta e logo da organização"}
new = {"Paleta de comandos · paleta e atalhos", "Primeiros passos · etapas e cartão"}
check("desktop: as Sections são as de assunto e as duas novas", {r["sec"] for r in desk} == subject | new)
check("mobile: as Sections de assunto e 'Primeiros passos · etapas e cartão'",
      {r["sec"] for r in mob} == subject | {"Primeiros passos · etapas e cartão"})
obs("mobile: não há Section 'Paleta de comandos · paleta e atalhos' no celular; o contrato não lista quadro de paleta no celular, então ela ficaria vazia")

# Contrato, Expõe: os 39 + 7 quadros, cada um na Section do assunto.
desktop_contract = [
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
mobile_contract = [
    "tasks / with-data / 390", "task-detail / default / 390", "organization-members / owner / 390",
    "account-security / default / 390", "login / default / 390", "getting-started / invitations / 390",
    "shell / menu-open / 390",
]
dn = {r["name"]: r for r in desk}
mn = {r["name"]: r for r in mob}
check("contrato: os 39 quadros do computador existem", all(n in dn for n in desktop_contract),
      str([n for n in desktop_contract if n not in dn]))
check("contrato: os 7 quadros do celular existem", all(n in mn for n in mobile_contract),
      str([n for n in mobile_contract if n not in mn]))
sec_of = {"tasks": "Tarefas", "task-new": "Tarefas", "task-detail": "Tarefas", "organization": "Organização",
          "organizations": "Organização", "account": "Conta", "home": "Shell", "command": "Paleta",
          "login": "Autenticação", "register": "Autenticação", "forgot": "Autenticação", "reset": "Autenticação",
          "verify": "Autenticação", "accept": "Autenticação", "getting": "Primeiros passos", "shell": "Primeiros passos"}
wrong = []
for n in desktop_contract + mobile_contract:
    r = dn.get(n) or mn.get(n)
    key = next(k for k in sorted(sec_of, key=len, reverse=True) if n.startswith(k))
    if r and not r["sec"].startswith(sec_of[key]):
        wrong.append(f"{n} em {r['sec']}")
check("contrato: cada quadro do contrato na Section do assunto dele", not wrong, str(wrong))
check("contrato/Conventions: os 6 quadros Dark são os claros, com o modo Dark (24:1) da coleção Semantic nas duas páginas",
      all(v == {"VariableCollectionId:24:2": "24:1"} for v in extra["pageExplicitModes"].values())
      and not any("dark" in r["name"] for r in desk + mob))

# Q-01-002 / task.md, Limites: todo quadro das duas páginas no layout novo.
outside = {"not-found / default / 1440", "error / default / 1440", "not-found / default / 390", "error / default / 390"}
bad_d = [f"{r['name']} ({r['mold']})" for r in desk if r["name"] not in outside and r["mold"] not in ("ShellFrame", "AuthSplit")]
bad_m = [f"{r['name']} ({r['mold']})" for r in mob if r["name"] not in outside and r["mold"] not in ("SidebarInset(mobile)", "AuthSplit")]
check("desktop: todo quadro com sessão monta o ShellFrame e todo quadro fora do app o AuthSplit", not bad_d, str(bad_d))
check("mobile: todo quadro com sessão monta o SidebarInset do celular (Topbar) e todo quadro fora do app o AuthSplit",
      not bad_m, str(bad_m))
obs("not-found e error (171:289, 342:3269, 172:300, 343:1520) ficam fora dos dois moldes: o spec.md diz que a página de erro e a não encontrada ficam fora do shell e não têm painel")
alive = extra["oldNodeIds"]["alive"]
check("os quadros antigos das specs 003 a 006 e as Sections 'Layout moderno' da rodada 01 foram removidos, salvo 369:832",
      [a["id"] for a in alive] == ["369:832"], str(alive))
r832 = next(r for r in mob if r["id"] == "369:832")
check("369:832 (o antigo 'new-task / 390') foi redesenhado no lugar: task-new / default / 390, com o molde do celular e controles de 44px",
      r832["name"] == "task-new / default / 390" and r832["mold"] == "SidebarInset(mobile)" and r832["small"] == "")

# Cada quadro antigo das specs 003 a 006 tem o quadro novo correspondente (nomes do contrato; estados fundidos).
names = set(dn) | set(mn)
REN = {"new-task": "task-new", "task": "task-detail", "organizations": "organizations-list"}
DEF = {"tasks": "with-data", "organization-general": "owner", "organization-members": "owner",
       "organization-invitations": "owner", "organization-danger": "owner"}
ALIAS = {"tasks / empty": "tasks / first-use", "tasks / search-empty": "tasks / no-results",
         "home / named": "home / default", "user-menu / named": "home / account-menu",
         "user-menu / no-name": "home / account-menu-no-name"}
MERGED = {"task-detail / no-optionals": "task-detail / no-description",
          "organization-members / names": "organization-members / owner"}
missing = []
with open(os.path.join(base, "old-frames-003-006.txt"), encoding="utf-8") as fh:
    for line in fh:
        old, _ = line.strip().split("|")
        parts = old.split(" / ")
        page = REN.get(parts[0], parts[0])
        state = parts[1] if len(parts) == 3 else DEF.get(page, "default")
        key = f"{page} / {state}"
        key = MERGED.get(key, ALIAS.get(key, key))
        if f"{key} / {parts[-1]}" not in names:
            missing.append(old)
check("cada um dos 129 quadros das specs 003 a 006 tem o quadro novo (renomes do contrato e dois estados fundidos)", not missing, str(missing))
for k, v in extra["mergedStates"].items():
    obs(f"estado fundido: {k} virou {v['into']} ({v['id']}), com o mesmo conteúdo")

# Conventions por quadro.
bad = []
for r in desk + mob:
    w = int(r["name"].split(" / ")[-1])
    minh = 844 if w == 390 else 900
    allowed_out = 2 if r["id"] == "464:2077" else 0  # os chips escondidos de propósito pelo CA-26, como na rodada 01
    if not (r["w"] == w and r["h"] >= minh and r["det"] == 0 and r["modes"] == 0 and r["unb"] == 0 and r["out"] <= allowed_out):
        bad.append(f"{r['name']} {r['id']}")
check(f"Conventions: os {len(desk) + len(mob)} quadros com a largura do nome, altura mínima, sem desanexar, sem modo fixado, sem cor, respiro, espaço ou texto solto, sem texto fora do quadro",
      not bad, str(bad))

# Achado 1 da rodada 01.
f1 = extra["round01Findings"]
inv = f1["457:19077 organization-invitations / owner / 1440"]
check("rodada 01, achado 1: 'Convidado por' em 457:19077 com a pessoa (duas letras, nome e email; 'Sem nome' para bia)",
      "AS | Ana Souza | ana@acme.com.br" in inv and "BI | Sem nome | bia@acme.com.br" in inv
      and "CR | Caio Ribeiro | caio@acme.com.br" in inv and "| A | ana@acme.com.br" not in inv)
mm = f1["465:2278 organization-members / owner / 390"]
check("rodada 01, achado 1: itens da aba Membros no celular (465:2278) com a pessoa, 'Você' ao lado da Ana, papel da bia igual ao de 1440",
      "AS | Ana Souza | ana@acme.com.br | Você | Proprietário" in mm and "BI | Sem nome | bia@acme.com.br | Proprietário" in mm
      and f1["457:18050 bia"] == "Proprietário" and "| A | ana@acme.com.br" not in mm)
check("rodada 01, achado 1: avatar da organização quadrado, com o logo, no cabeçalho de 465:2278",
      f1["465:2278 avatars"][0] == "Avatar{size=lg, image=true, shape=square}")

# Cenários: textos e componentes relidos nos quadros do contrato.
st = extra["scenarioTexts"]
check("cenários: os textos e componentes que os cenários citam continuam nos quadros do contrato",
      all(str(v).startswith("ok") for v in list(st["desktop"].values()) + list(st["mobile"].values())))
check("CA-23: na lista de tarefas e na aba Membros do celular, nenhum controle abaixo de 44px",
      next(r for r in mob if r["id"] == "464:2077")["small"] == "" and next(r for r in mob if r["id"] == "465:2278")["small"] == "")

# Conventions (154:7) descreve a montagem nova.
cm = " ".join(extra["conventionsFrame154_7"]["mentions"])
check("Conventions (154:7) descreve ShellFrame, PageBar, as larguras 1240 e 760 e o AuthSplit",
      all(x in cm for x in ("ShellFrame", "PageBar", "1240px", "760px", "AuthSplit")))

# Limites da task: Marca, E-mails e Fundamentos não mudam nesta rodada; Componentes só ganha variante.
op = extra["otherPagesRound02Nodes"]
check("Limites: nenhum nó novo nesta rodada em Capa, Marca, E-mails, Arquivo e Fundamentos; as variáveis shell/ continuam só as duas da Q-005",
      all(op[k] == 0 for k in ("Capa 0:1", "Marca 22:2", "E-mails 22:7", "Arquivo 321:2848", "Fundamentos 22:3"))
      and op["variables"]["shell"] == ["shell/frame", "shell/panel"])
obs("Componentes ganhou uma variante nesta rodada: AppSidebar{active=home, getting-started=none, collapsed=true} (480:39855), para o home / collapsed / 1440; o plano permite variante nova nos que existem")

# Observações (não reprovam).
auth_small = sorted({r["name"] for r in desk + mob if r["mold"] == "AuthSplit" and "Input:36" in r["small"]})
obs(f"campos de 36px nas páginas de conta ({len(auth_small)} quadros, computador e celular): o spec.md, Páginas de conta em duas metades, pede campos de 44px; o implementador levou o desvio ao gate")
shell_m = sorted(r["name"] for r in mob if r["mold"] == "SidebarInset(mobile)" and r["small"])
obs(f"controles abaixo de 44px em quadros com sessão do celular ({', '.join(shell_m)}): o spec.md, Celular, e o Conventions pedem 44px em campos e botões; o CA-23 só cobre a lista e a aba Membros")
opaque = [s["frame"] for s in extra["mobileDialogScrims"] if s["paintOpacity"] == 1 and s["alpha"] == 1]
obs(f"diálogos do celular com o fundo opaco (background a 100%), que esconde a página: {', '.join(opaque)}; no computador e nos recortes do celular a página aparece por trás")
obs("no celular há 'home / menu-open / 390' (480:63227) e 'shell / menu-open / 390' (465:3254, o do contrato, com o cartão): nomes diferentes, sem repetição")

print()
print(f"{len(failures)} falha(s)" if failures else "todas as conferências passaram")
sys.exit(1 if failures else 0)
