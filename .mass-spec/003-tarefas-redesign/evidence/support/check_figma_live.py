"""CA-27 at the integration: the frames of the Figma, read live on 2026-12-15,
are the same as the inventory the 01-design verifier checked (ids and names),
and they cover the frames of the contract of 01-design, in the naming of the
"Conventions" frame (the route frame without "default", dark by the mode of
the page, as round 02 of 01-design recorded).

Usage: python3 -I check_figma_live.py <spec folder>
"""

import json
import re
import sys
from pathlib import Path

spec = Path(sys.argv[1])
support = spec / "evidence" / "support"
inventory = json.loads(
    (spec / "tasks" / "01-design" / "evidence" / "figma" / "inventory.json").read_text()
)

desktop_xml = (support / "figma-live-362-1080.xml").read_text()
live = dict(re.findall(r'^  <frame id="([^"]+)" name="([^"]+)"', desktop_xml, re.M))
for line in (support / "figma-live-368-5302-frames.txt").read_text().splitlines():
    if line and not line.startswith("#"):
        node, name = line.split("\t")
        live[node] = name

inv = {f["id"]: f["name"] for f in inventory["frames"]}
failures = 0


def check(label, ok):
    global failures
    print(("ok   " if ok else "FAIL ") + label)
    failures += not ok


check(f"the live read has {len(live)} frames, the inventory {len(inv)}", len(live) == len(inv))
for node, name in sorted(inv.items()):
    check(f"{node} '{name}' is in the file, with the same name", live.get(node) == name)

# The frames of the contract of 01-design, in the naming of "Conventions".
contract = [
    "tasks / 1440", "tasks / loading / 1440", "tasks / empty / 1440",
    "tasks / search / 1440", "tasks / search-empty / 1440",
    "tasks / sort-menu / 1440", "tasks / loading-more / 1440",
    "new-task / 1440", "new-task / assignee-open / 1440",
    "new-task / date-picker-open / 1440", "new-task / invalid / 1440",
    "new-task / submitting / 1440", "new-task / failed / 1440",
    "new-task / no-javascript / 1440",
    "task / 1440", "task / overdue / 1440", "task / no-optionals / 1440",
    "task / saved / 1440", "task / edit / 1440", "task / edit-invalid / 1440",
    "task / delete-dialog / 1440", "task / not-found / 1440",
    "tasks / 390", "tasks / empty / 390", "new-task / 390",
    "new-task / date-picker-open / 390", "task / 390", "task / edit / 390",
    "task / delete-dialog / 390",
]
names = set(live.values())
for name in contract:
    check(f"the contract frame '{name}' exists", name in names)

print(f"{failures} failures")
sys.exit(1 if failures else 0)
