#!/bin/bash
# The duration of the three attempts of the CI of the commit under review, and their median.
set -euo pipefail
for n in 1 2 3; do
  gh run view 51290722716 --attempt $n --json headSha,event,conclusion,startedAt,updatedAt,jobs --jq '
    "\(.headSha[0:8]) \(.event) \(.conclusion) \((.updatedAt|fromdate)-(.startedAt|fromdate)) s | " +
    ([.jobs[] | select(.conclusion != "skipped") | "\(.name) \(.conclusion) \((.completedAt|fromdate)-(.startedAt|fromdate))s"] | join("; "))'
done | tee /dev/stderr | awk '$3 == "success" {print $4}' | sort -n | sed -n 2p |
  { read -r median; echo "median: $median s, goal: 300 s"; [ "$median" -le 300 ]; }
