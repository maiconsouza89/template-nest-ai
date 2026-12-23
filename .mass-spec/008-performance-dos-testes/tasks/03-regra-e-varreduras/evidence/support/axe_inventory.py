#!/usr/bin/env python3
"""The inventory of the readings of axe that `axe_inventory.sh` recorded.

  axe_inventory.py table <folder>            the table, in Markdown
  axe_inventory.py removed <before> <after>  the readings that left, in Markdown
  axe_inventory.py compare <before> <after>  the same combinations, each once;
                                             exits with 1 when not

A folder may be a `.jsonl.gz` with its lines.

A combination is the page, the state, the theme and the width. The state is
what is open, checked, wrong or under the pointer, and the content: a hash of
the kinds of elements in sight outside the sidebar, without their text. Two
lists of tasks with other titles are the same content; a name and "Sem nome",
which has other colors, are not. The sidebar, which is on every page, only
counts as open or collapsed.
"""

import collections
import gzip
import hashlib
import json
import pathlib
import re
import sys

UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
SECRET = re.compile(r"\b(token|invitation|cursor)=[^&]+")
ROLES = {
    "dialog": "diálogo",
    "alertdialog": "diálogo de confirmação",
    "menu": "menu",
    "listbox": "lista",
    "grid": "calendário",
    "tooltip": "tooltip",
}
# What names a content, when the page has it: a class or an attribute.
MARKS = [
    ("data-slot=empty ", "vazio"),
    ("data-slot=avatar-image", "com foto ou logo"),
    ("data-slot=person-name truncate text-2xl leading-8 font-semibold text-muted-foreground", "sem nome"),
    ("data-slot=table ", "com tabela"),
    ("data-slot=skeleton", "carregando"),
]


def read(folder):
    rows = []
    files = pathlib.Path(folder)
    if files.is_file():
        rows = [json.loads(line) for line in gzip.open(files, "rt")]
    for file in sorted(files.glob("*.jsonl")):
        rows += [json.loads(line) for line in file.read_text().splitlines()]
    if not rows:
        sys.exit(f"no reading in {folder}")
    return sorted(rows, key=lambda row: (row["file"], row["line"], row["title"], row["call"]))


def short(text, size=70):
    text = text.replace("|", "\\|")
    return text if len(text) <= size else f"{text[: size - 1]}…"


def content(row):
    return hashlib.sha256("\n".join(row["kinds"]).encode()).hexdigest()[:6]


def state(row):
    parts = []
    if row["search"]:
        parts.append(f"`{SECRET.sub(lambda m: m[1] + '=…', UUID.sub(':id', row['search']))}`")
    parts += [f"título \"{short(title)}\"" for title in row["heading"]]
    for opened in row["open"]:
        role, _, name = opened.partition(" ")
        parts.append(f"{ROLES[role]} \"{short(name)}\"" if name else ROLES[role])
    parts += [f"\"{name}\" marcado" for name in row["checked"]]
    if row["sidebar"] == "collapsed":
        parts.append("menu lateral recolhido")
    parts += [f"alerta \"{short(text)}\"" for text in row["alerts"]]
    parts += [f"erro de campo \"{short(text)}\"" for text in row["fieldErrors"]]
    parts += [f"toast \"{short(text)}\"" for text in row["toasts"]]
    if row["hover"]:
        parts.append(f"ponteiro sobre \"{short(row['hover'], 40)}\"")
    if row.get("injected"):
        parts.append("com o contraste quebrado pelo teste")
    kinds = "\n".join(f"{kind} " for kind in row["kinds"])
    parts += [name for mark, name in MARKS if mark in kinds]
    return "; ".join(parts)


def key(row):
    return (UUID.sub(":id", row["path"]), state(row), content(row), row["theme"], row["width"])


def groups(rows):
    found = collections.defaultdict(list)
    for row in rows:
        found[key(row)].append(row)
    return found


def table(rows):
    found = groups(rows)
    repeated = sum(len(calls) > 1 for calls in found.values())
    files = {row["file"] for row in rows}
    print(f"- Leituras do axe: {len(rows)}, em {len(files)} arquivos")
    print(f"- Combinações: {len(found)}")
    print(f"- Combinações lidas mais de uma vez: {repeated}, com {len(rows) - len(found)} leituras a mais")
    sizes = collections.Counter((row[3], row[4]) for row in found)
    print("- Por tema e largura: " + "; ".join(f"{theme} a {width}px, {total}" for (theme, width), total in sorted(sizes.items())))
    print("\n| Página | Estado | Tema | Largura | Arquivo dono | Teste | Leitura | Conteúdo | Repetida |")
    print("|---|---|---|---|---|---|---|---|---|")
    for (path, said, hashed, theme, width), calls in sorted(found.items()):
        for row in calls:
            mark = f"sim ({len(calls)})" if len(calls) > 1 else ""
            title = row["title"].replace("|", "\\|")
            print(f"| `{path}` | {said} | {theme} | {width} | {row['file']} | {title} | {row['call']}ª | {hashed} | {mark} |")


def compare(before, after):
    # Not a sweep: the CA-14 breaks a contrast and expects axe to fail it.
    broken = [row for row in after if row.get("injected")]
    after = [row for row in after if not row.get("injected")]
    old, new = groups(before), groups(after)
    ok = True
    for name, missing in (("lost", old.keys() - new.keys()), ("new", new.keys() - old.keys())):
        for combination in sorted(missing):
            ok = False
            call = (old.get(combination) or new.get(combination))[0]
            print(f"{name}: {combination} {call['file']}: {call['title']} #{call['call']}")
    for combination, calls in sorted(new.items()):
        if len(calls) > 1:
            ok = False
            print(f"repeated: {combination} in {[(row['file'], row['title']) for row in calls]}")
    # Of every element, the sidebar included: axe still reads each kind in
    # each theme and width.
    def kinds(rows):
        return {(row["theme"], row["width"], kind) for row in rows for kind in row["kinds"] + row["sidebarKinds"]}
    for theme, width, kind in sorted(kinds(before) - kinds(after)):
        ok = False
        print(f"element no longer read, {theme} {width}: {kind}")
    print(f"before: {len(before)} readings, {len(old)} combinations; after: {len(after)} readings, {len(new)} combinations; {'same combinations, each read once' if ok else 'DIFFERENT'}")
    print(f"apart, with a contrast broken on purpose: {len(broken)}")
    return ok


def removed(before, after):
    """Each reading that left, with the one that stays in its place."""
    new = groups(after)
    print("| Página | Estado | Tema | Largura | Leitura retirada | Dona que ficou |")
    print("|---|---|---|---|---|---|")
    def said(row):
        return f"{row['file']}: \"{row['title']}\"".replace("|", "\\|")
    for combination, calls in sorted(groups(before).items()):
        path, told, _, theme, width = combination
        owner = new[combination][0]
        # By the file when the title of the test changed.
        same = [row for row in calls if row["file"] == owner["file"]]
        kept = next((row for row in same if row["title"] == owner["title"]), same[0])
        for row in calls:
            if row is not kept:
                print(f"| `{path}` | {told} | {theme} | {width} | {said(row)}, {row['call']}ª | {said(owner)} |")


if __name__ == "__main__":
    command, *folders = sys.argv[1:]
    if command == "table":
        table(read(folders[0]))
    elif command == "removed":
        removed(read(folders[0]), read(folders[1]))
    elif not compare(read(folders[0]), read(folders[1])):
        sys.exit(1)
