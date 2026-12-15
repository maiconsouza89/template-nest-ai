"""CA-27, rodada 02: confere a leitura do Figma desta rodada (live-round-02.json) contra o
inventário da rodada 01 (inventory.json) e o quadro tasks / loading / 1440 contra o
contrato mudado pela Q-01-001 ("Skeleton no lugar das linhas; abas sem a contagem
enquanto carrega").

Uso: python3 -I check_round02.py inventory.json live-round-02.json
Sai com 0 só se toda conferência passar; imprime uma linha por conferência.
"""

import json
import re
import sys

inv = json.load(open(sys.argv[1], encoding="utf-8"))
live = json.load(open(sys.argv[2], encoding="utf-8"))
failures = []


def check(label, ok, detail=""):
    print(("ok   " if ok else "FAIL ") + label + (f" ({detail})" if detail and not ok else ""))
    if not ok:
        failures.append(label)


def norm(texts):
    # Os números dos dias do Calendar ficaram fora do inventory.json da rodada 01.
    return [t.strip() for t in texts.split(" | ") if not re.fullmatch(r"\d{1,2}", t.strip())]


old = {f["name"]: f for f in inv["frames"]}
new = {f["name"]: f for f in live["frames"]}

check("arquivo: os mesmos 29 quadros, com os mesmos node ids, que a rodada 01",
      {n: f["id"] for n, f in old.items()} == {n: f["id"] for n, f in new.items()} and len(new) == 29,
      f"só na rodada 01: {set(old) - set(new)}; só agora: {set(new) - set(old)}")
for name, f in new.items():
    o = old.get(name)
    if not o:
        continue
    same = (f["w"], f["h"], f["detached"], f["explicit"], f["unbound"], f["deep"]) == (
        o["w"], o["h"], o["detached"], o["explicitModes"], o["unbound"], o["deepUnboundPaints"])
    check(f"arquivo: {name} com o mesmo tamanho, sem desanexar, sem cor ou espaço solto, sem modo fixado", same,
          f"agora {f['w']}x{f['h']} d={f['detached']} m={f['explicit']} u={f['unbound']} p={f['deep']}")
    check(f"arquivo: {name} com os mesmos textos da rodada 01", norm(f["texts"]) == norm(o["texts"]),
          f"diferem: {set(norm(f['texts'])) ^ set(norm(o['texts']))}")
check("arquivo: seção DatePicker com os mesmos componentes e nada desanexado",
      live["components"]["sets"] == inv["components"]["sets"]
      and sorted(live["components"]["single"]) == sorted(inv["components"]["single"])
      and live["components"]["detached"] == 0)

# Contrato (Q-01-001): tasks / loading / 1440, Skeleton no lugar das linhas; abas sem a contagem.
ld = new["tasks / loading / 1440"]
check("contrato: tasks / loading / 1440 com Skeleton no lugar das linhas (6 linhas x 5 colunas, nenhum título, responsável ou prazo de tarefa; o ana@example.com do menu do usuário fica)",
      ld["skeleton"] == 30 and inv["frames"][1]["rows"] == 6
      and not any(re.search(r"\d{2}/\d{2}/\d{4}|bia@example\.com|Sem responsável|relatório|Vencido", t) for t in norm(ld["texts"])),
      f"skeleton={ld['skeleton']}")
tabs = ld["tabs"]
check("contrato: tasks / loading / 1440 com as abas Todas, A fazer, Em andamento e Concluída, sem a contagem",
      len(tabs) == 1 and tabs[0]["texts"] == ["Todas", "A fazer", "Em andamento", "Concluída"]
      and not any(re.search(r"\d", t) for t in tabs[0]["texts"]),
      f"abas: {tabs}")
check("contrato: as abas fora do carregando continuam com a contagem (tasks / 1440, search, search-empty, sort-menu, loading-more)",
      all(all(re.search(r" \d+$", t) for t in new[n]["tabs"][0]["texts"])
          for n in ["tasks / 1440", "tasks / search / 1440", "tasks / search-empty / 1440",
                    "tasks / sort-menu / 1440", "tasks / loading-more / 1440"]))

print()
print(f"{len(failures)} falha(s)")
sys.exit(1 if failures else 0)
