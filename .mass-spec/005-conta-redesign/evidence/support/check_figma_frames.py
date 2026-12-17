"""CA-41: the frames of the contract of 01-design exist in the live Figma file.

Usage: python3 -I check_figma_frames.py <contract.md> <figma-live-frames.txt>
Compares the names of the frames the contract lists (the lines `name / state / 1440|390`) with the frames read
from the file by get_metadata. The `/ dark` lines of the contract are the Dark mode of the page (round 01 of
01-design, observation 2), not frames. Exits 0 only when every frame of the contract is there, and no other.
"""
import re
import sys

contract = open(sys.argv[1], encoding="utf-8").read()
expected = {m.group(1) for m in re.finditer(r"^(\S[^\n]*? / (?:1440|390))(?: |$)", contract, re.M)}
live = {}
for line in open(sys.argv[2], encoding="utf-8"):
    if line.startswith("#") or not line.strip():
        continue
    node, name = line.rstrip("\n").split("\t")
    live[name] = node
missing = sorted(expected - live.keys())
extra = sorted(live.keys() - expected)
for name in sorted(expected):
    print(("ok   " if name in live else "FAIL ") + name + (f"  ({live[name]})" if name in live else ""))
print(f"contract: {len(expected)} frames; live: {len(live)}; missing: {missing}; extra: {extra}")
sys.exit(1 if missing or extra else 0)
