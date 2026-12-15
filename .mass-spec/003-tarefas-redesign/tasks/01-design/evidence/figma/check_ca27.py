"""CA-27: confere o inventário lido do Figma contra o spec.md e o contract.md da 01-design.

Uso: python3 -I check_ca27.py inventory.json
Sai com 0 só se toda conferência passar; imprime uma linha por conferência.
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


def texts(name):
    return [t.strip() for t in frames[name]["texts"].replace("\n", " | ").split(" | ")]


def has(name, *needles):
    ts = texts(name)
    missing = [n for n in needles if n not in ts]
    return not missing, "faltam: " + ", ".join(missing)


# Quadros do contrato, com a grafia do "Conventions" (quadro da rota sem estado; tema escuro sem quadro duplicado).
expected_desktop = [
    "tasks / 1440", "tasks / loading / 1440", "tasks / empty / 1440", "tasks / search / 1440",
    "tasks / search-empty / 1440", "tasks / sort-menu / 1440", "tasks / loading-more / 1440",
    "new-task / 1440", "new-task / assignee-open / 1440", "new-task / date-picker-open / 1440",
    "new-task / invalid / 1440", "new-task / submitting / 1440", "new-task / failed / 1440",
    "new-task / no-javascript / 1440",
    "task / 1440", "task / overdue / 1440", "task / no-optionals / 1440", "task / saved / 1440",
    "task / edit / 1440", "task / edit-invalid / 1440", "task / delete-dialog / 1440", "task / not-found / 1440",
]
expected_mobile = [
    "tasks / 390", "tasks / empty / 390", "new-task / 390", "new-task / date-picker-open / 390",
    "task / 390", "task / edit / 390", "task / delete-dialog / 390",
]
got_desktop = [f["name"] for f in inv["frames"] if f["page"] == "desktop"]
got_mobile = [f["name"] for f in inv["frames"] if f["page"] == "mobile"]
check("contrato: os 22 quadros de 1440, nem mais nem menos", sorted(got_desktop) == sorted(expected_desktop),
      f"sobram {set(got_desktop) - set(expected_desktop)}, faltam {set(expected_desktop) - set(got_desktop)}")
check("contrato: os 7 quadros de 390, nem mais nem menos", sorted(got_mobile) == sorted(expected_mobile),
      f"sobram {set(got_mobile) - set(expected_mobile)}, faltam {set(expected_mobile) - set(got_mobile)}")

# Conventions: larguras, altura mínima, instâncias sem desanexar, variáveis, nenhum modo fixado no quadro.
for f in inv["frames"]:
    w, minh = (1440, 900) if f["page"] == "desktop" else (390, 844)
    check(f"Conventions: {f['name']} tem {w}px e altura >= {minh}px", f["w"] == w and f["h"] >= minh, f"{f['w']}x{f['h']}")
    check(f"Conventions: {f['name']} sem quadro desanexado, sem cor ou espaço solto, sem modo fixado",
          f["detached"] == 0 and f["unbound"] == 0 and f["deepUnboundPaints"] == 0 and f["explicitModes"] == 0)

# Cenários CA-08 a CA-26, cada um com o quadro do computador que o mostra.
ok, d = has("tasks / 1440", "Título", "Status", "Responsável", "Prazo", "Autor", "Escrever o relatório", "A fazer", "B", "bia@example.com", "24/12/2026", "ana@example.com")
check("CA-08 tasks / 1440: as cinco colunas e a linha de Escrever o relatório", ok, d)
ok, d = has("tasks / 1440", "Todas 25", "A fazer 12", "Em andamento 8", "Concluída 5")
check("CA-09 tasks / 1440: as abas com a contagem", ok, d)
ok, d = has("tasks / search / 1440", "relat", "Todas 2", "A fazer 1", "Em andamento 0", "Concluída 1", "Escrever o relatório", "Revisar relatório")
check("CA-10 tasks / search / 1440: a busca relat e as abas com a contagem da busca", ok and "Pagar contas" not in texts("tasks / search / 1440"), d)
ok, d = has("tasks / search-empty / 1440", "Nenhuma tarefa encontrada", "Limpar busca")
check("CA-11 tasks / search-empty / 1440: Nenhuma tarefa encontrada e Limpar busca", ok, d)
ok, d = has("tasks / empty / 1440", "Nenhuma tarefa ainda", "Nova tarefa")
check("CA-12 tasks / empty / 1440: Nenhuma tarefa ainda, Nova tarefa e sem tabela",
      ok and frames["tasks / empty / 1440"]["tableNodes"] == 0 and "Título" not in texts("tasks / empty / 1440"), d)
sm = frames["tasks / sort-menu / 1440"]
due = [x for x in sm["dueOrder"] if x != "—"]
key = lambda s: (int(s[6:10]), int(s[3:5]), int(s[0:2]), s[11:])
check("CA-13 tasks / sort-menu / 1440: menu aberto com as três ordens, Prazo mais próximo escolhida, prazos em ordem e os sem prazo no fim",
      sm["sortMenu"]["items"] == ["Mais recentes", "Mais antigas", "Prazo mais próximo"] and sm["sortMenu"]["selected"] == "Prazo mais próximo"
      and due == sorted(due, key=key) and sm["dueOrder"][len(due):] == ["—"] * (len(sm["dueOrder"]) - len(due)))
lm = frames["tasks / loading-more / 1440"]
check("CA-14 tasks / loading-more / 1440: Carregar mais enviando, abaixo das linhas carregadas",
      "Button state=loading: Carregar mais" in lm["states"] and lm["rows"] == 20)
check("CA-15 tasks / 1440 e task / overdue / 1440: Vencido só no prazo vencido de tarefa não Concluída, em destructive",
      "Vencido" in texts("tasks / 1440") and frames["tasks / 1440"]["overdueMismatches"] == 0
      and frames["tasks / sort-menu / 1440"]["overdueMismatches"] == 0 and has("task / overdue / 1440", "19/12/2026", "Vencido")[0]
      and inv["overdueTextVariable"] == "destructive")
m = frames["tasks / 390"]
check("CA-16 tasks / 390: sem tabela, item em duas linhas com link, status, responsável e prazo",
      m["tableNodes"] == 0 and m["item"] == ["div:Escrever o relatório/A fazer", "div:B/bia@example.com/24/12/2026"])
dp = frames["new-task / date-picker-open / 1440"]
check("CA-17 new-task / date-picker-open / 1440: Calendar aberto no Popover sob o campo de data, 24 escolhido, campo de hora ao lado",
      dp["popover"] == "PopoverContent > Calendar" and "CalendarDay state=selected: 24" in dp["states"]
      and has("new-task / date-picker-open / 1440", "Prazo", "24/12/2026", "Hora", "dezembro de 2026")[0])
check("CA-18 task / edit / 1440: prazo com data e hora 09:00 (TimeInput preenchido)",
      has("task / edit / 1440", "24/12/2026", "Hora", "09:00")[0] and "filled=true, state=default" in inv["components"]["sets"]["TimeInput"])
sc = frames["new-task / assignee-open / 1440"]["selectContent"]
check("CA-19 new-task / assignee-open / 1440: Sem responsável, ana e bia, Sem responsável escolhida",
      sc["items"] == ["Sem responsável", "ana@example.com", "bia@example.com"] and sc["selected"] == "Sem responsável")
check("CA-20 new-task / no-javascript / 1440: o aviso sem JavaScript",
      has("new-task / no-javascript / 1440", "Para criar uma tarefa, ligue o JavaScript do navegador.")[0])
ok, d = has("task / 1440", "Escrever o relatório", "Em andamento", "bia@example.com", "24/12/2026 09:00", "Até sexta", "ana@example.com", "Editar", "Excluir")
check("CA-21 task / 1440: leitura com os campos e Editar e Excluir, sem formulário", ok and "Salvar" not in texts("task / 1440"), d)
check("CA-22 task / saved / 1440 e task / edit / 1440: Tarefa salva com Concluída e bia; edição com Salvar e Cancelar",
      has("task / saved / 1440", "Tarefa salva", "Concluída", "bia@example.com")[0] and frames["task / saved / 1440"]["notice"] == "Alert variant=default"
      and has("task / edit / 1440", "Salvar", "Cancelar")[0])
check("CA-23 task / edit / 1440: Cancelar na edição", has("task / edit / 1440", "Cancelar")[0])
check("CA-24 task / no-optionals / 1440 e o Select: Sem responsável",
      has("task / no-optionals / 1440", "Sem responsável")[0] and "Sem responsável" in sc["items"])
dd = frames["task / delete-dialog / 1440"]["dialog"]
check("CA-25 task / delete-dialog / 1440: o diálogo com Excluir e Cancelar",
      dd["texts"][0] == "Excluir a tarefa Escrever o relatório?" and "Excluir" in dd["texts"] and "Cancelar" in dd["texts"])
low = {f"{mode} {pair}": v for mode, pairs in inv["contrast"].items() for pair, v in pairs.items() if v < 4.5}
check("CA-26 quadros da lista (1440 e 390), do seletor de data aberto e do diálogo aberto; contraste >= 4.5 nos temas Claro e Escuro",
      all(n in frames for n in ["tasks / 1440", "tasks / 390", "new-task / date-picker-open / 1440", "task / delete-dialog / 1440"]) and not low,
      f"abaixo de 4.5: {low}")

# Estados da Q19 da spec 002 por tipo de página, no computador, e o padrão de cada página no celular.
q19 = {
    "lista": ["tasks / 1440", "tasks / loading / 1440", "tasks / empty / 1440", "tasks / search-empty / 1440", "tasks / loading-more / 1440"],
    "formulário": ["new-task / 1440", "new-task / invalid / 1440", "new-task / submitting / 1440", "new-task / failed / 1440"],
    "detalhe": ["task / 1440", "task / no-optionals / 1440", "task / delete-dialog / 1440", "task / not-found / 1440"],
}
for kind, names in q19.items():
    check(f"Q19 {kind}: {', '.join(names)}", all(n in frames for n in names))
check("Q19 lista carregando: Skeleton no lugar das linhas", frames["tasks / loading / 1440"].get("skeleton") is True)
check("Q19 formulário enviando: botão em loading", "Button state=loading: Criar tarefa" in frames["new-task / submitting / 1440"]["states"])
check("Q19 formulário inválido: FormAlert destructive e Escolha um membro da organização no campo",
      frames["new-task / invalid / 1440"]["formAlert"] == "Alert variant=destructive"
      and has("new-task / invalid / 1440", "Escolha um membro da organização")[0])
check("Q19 formulário erro do servidor: FormAlert destructive", frames["new-task / failed / 1440"]["formAlert"] == "Alert variant=destructive")
check("Q19 detalhe não encontrada: Tarefa não encontrada", has("task / not-found / 1440", "Tarefa não encontrada")[0])
check("celular: o quadro padrão da lista, do formulário e da página da tarefa",
      all(n in frames for n in ["tasks / 390", "new-task / 390", "task / 390"]))
check("celular: o diálogo em stacked=true com 320px (Conventions)",
      frames["task / delete-dialog / 390"]["dialog"]["component"].endswith("stacked=true") and frames["task / delete-dialog / 390"]["dialog"]["width"] == 320)

# Componentes novos.
sets = inv["components"]["sets"]
check("componentes: DatePickerTrigger vazio e preenchido x padrão, foco e inválido",
      sorted(sets["DatePickerTrigger"]) == sorted(f"filled={f}, state={s}" for f in ("false", "true") for s in ("default", "focus", "invalid")))
check("componentes: TimeInput vazio e preenchido", {"filled=false, state=default", "filled=true, state=default"} <= set(sets["TimeInput"]))
check("componentes: Calendar, PopoverContent e DatePicker aberto", {"Calendar", "PopoverContent"} <= set(inv["components"]["single"]) and "open=true" in sets["DatePicker"])

# Textos de status e datas.
all_texts = {t for f in inv["frames"] for t in texts(f["name"])}
check("textos: status A fazer, Em andamento e Concluída; nenhum status em inglês",
      {"A fazer", "Em andamento", "Concluída"} <= all_texts and not ({"todo", "doing", "done", "To do", "Done"} & all_texts))

print()
print(f"{len(failures)} falha(s)")
sys.exit(1 if failures else 0)
