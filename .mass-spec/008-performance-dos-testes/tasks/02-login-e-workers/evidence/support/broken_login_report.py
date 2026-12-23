"""Resume o JSON do Playwright da execução com o login quebrado (broken_login.sh)."""
import collections, json, sys

rows = []


def walk(suite, titles):
    for spec in suite.get("specs", []):
        for test in spec["tests"]:
            rows.append((spec["file"], " › ".join(titles + [spec["title"]]), test["status"]))
    for child in suite.get("suites", []):
        walk(child, titles + [child["title"]])


for top in json.load(open(sys.argv[1]))["suites"]:
    walk(top, [])
total = collections.Counter(status for _, _, status in rows)
print(f"{len(rows)} testes: {total['expected']} passaram, {total['unexpected']} falharam, {total['skipped']} não rodaram (depois de uma falha do arquivo)")
files = collections.defaultdict(collections.Counter)
for file, _, status in rows:
    files[file][status] += 1
for file, count in sorted(files.items()):
    if count["unexpected"]:
        print(f"\n{file}: {count['unexpected']} falharam, {count['skipped']} não rodaram, {count['expected']} passaram")
        for name, title, status in rows:
            if name == file and (status == "unexpected" or sys.argv[2] == "default"):
                print(f"  {'FALHA' if status == 'unexpected' else 'passa'}  {title}")
missing = [f for f in ("auth", "session", "active-organization") if not any(k.endswith(f"{f}.e2e-spec.ts") and v["unexpected"] for k, v in files.items())]
shortcut = [r for r in rows if "sign-in-shortcut" in r[0]]
print("\narquivos de login, sessão e organização ativa sem falha:", missing or "nenhum")
sys.exit(1 if missing else 0)
