"""CA-36, integration: the frames read live from Figma (get_metadata, read only)
are the ones the 01-design verification checked (inventory-round-02.json) and
the ones its report.md lists, by node id and name, in the two sections and the
two emails. Exits 0 only when every check holds.

Usage: python3 -I check_figma_live.py
"""

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
TASK = HERE.parents[1] / "tasks" / "01-design"
inventory = json.loads((TASK / "evidence/figma/inventory-round-02.json").read_text())
report = (TASK / "report.md").read_text()
FRAME = re.compile(r'<(?:frame|section) id="([^"]+)" name="([^"]+)" x="[^"]+" y="[^"]+" width="([^"]+)"')
failures = []


def check(label, ok, detail=""):
    print(("ok   " if ok else "FAIL ") + label + ("" if ok else f" ({detail})"))
    if not ok:
        failures.append(label)


def live(name):
    found = FRAME.findall((HERE / name).read_text())
    return found[0], {fid: (fname, width) for fid, fname, width in found[1:]}


# The report: "| `name` | `id` |" rows.
reported = dict(
    (fid, fname) for fname, fid in re.findall(r"^\| `([^`]+)` \| `([0-9]+:[0-9]+)` \|", report, re.M)
)
inventoried = {f["id"]: f["name"] for f in inventory["frames"]}

for page, file, width, count in [
    ("desktop", "figma-live-desktop-frames.txt", "1440", 36),
    ("mobile", "figma-live-mobile-frames.txt", "390", 8),
]:
    (section_id, section_name, _), frames = live(file)
    check(f"{page}: section {section_id} is the one of the inventory",
          section_id == inventory["pages"][page]["sectionId"], section_id)
    check(f"{page}: {count} frames in the section", len(frames) == count, str(len(frames)))
    for fid, (fname, fwidth) in sorted(frames.items()):
        check(f"{page}: {fid} '{fname}' is in the inventory with the same name",
              inventoried.get(fid) == fname, str(inventoried.get(fid)))
        check(f"{page}: {fid} '{fname}' is in the report with the same name",
              reported.get(fid) == fname, str(reported.get(fid)))
        check(f"{page}: {fid} is {width} wide and named '/ {width}'",
              fwidth == width and fname.endswith(f"/ {width}"), f"{fwidth} {fname}")

email_frames = dict((fid, fname) for fid, fname, _ in FRAME.findall((HERE / "figma-live-emails.txt").read_text()))
for fid, fname in [("331:214", "ownership-transferred"), ("331:254", "member-removed")]:
    check(f"email: {fid} is '{fname}'", email_frames.get(fid) == fname, str(email_frames.get(fid)))

screens = set(inventoried) - {"331:214", "331:254"}
live_ids = set(live("figma-live-desktop-frames.txt")[1]) | set(live("figma-live-mobile-frames.txt")[1])
check("every frame of the inventory still exists", screens <= live_ids, str(sorted(screens - live_ids)))

print(f"{len(failures)} failure(s)")
sys.exit(1 if failures else 0)
