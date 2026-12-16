"""CA-04 and CA-08, Limites ("seguir os frames aprovados no Figma"): the text
of each email template of the API, filled with "Acme" and "ana@example.com",
against the texts of its approved frame on the page E-mails (331:214 and
331:254, from the inventory the 01-design verifier read, which the live read
of this round confirms by id and screenshot). Prints each text of the frame
and whether the template has it; exits 0 only when all are there.

Usage: python3 -I check_email_texts.py ownership-transferred|member-removed
"""

import html
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[3]
inventory = json.loads(
    (HERE.parents[1] / "tasks/01-design/evidence/figma/inventory-round-02.json").read_text()
)
which = sys.argv[1]
template = {
    "ownership-transferred": "organization-ownership-transferred.html",
    "member-removed": "organization-member-removed.html",
}[which]
source = (REPO / "apps/api/src/mail/templates" / template).read_text()
filled = (
    source.replace("{{ organizationName }}", "Acme")
    .replace("{{ transferredBy }}", "ana@example.com")
    .replace("{{ removedBy }}", "ana@example.com")
)
rendered = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", filled)).split())
print(f"template {template}: {rendered}")

frame = next(e for e in inventory["emails"] if e["name"] == which)
missing = 0
for entry in frame["texts"]:
    kind, text = entry.split(": ", 1)
    if kind in ("Wordmark", "footer-text"):
        continue  # the layout of every email, not this template
    found = text in rendered
    missing += not found
    print(("ok   " if found else "FAIL ") + f"frame {frame['id']} {kind}: {text}")
print(f"{missing} text(s) of the frame missing from the template")
sys.exit(1 if missing else 0)
