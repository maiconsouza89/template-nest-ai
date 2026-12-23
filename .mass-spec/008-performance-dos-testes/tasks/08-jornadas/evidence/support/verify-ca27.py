#!/usr/bin/env python3
"""Verifier, CA-27: reads the four attempts of the CI run of the pull request."""
import json, statistics, subprocess, sys
from datetime import datetime

RUN = '51313395649'
SHA = 'ea7e079f7c20b3a514705085327dae57e76a9bac'
STALLED = 3

def gh(path):
    out = subprocess.run(['gh', 'api', path], capture_output=True, text=True, check=True)
    return json.loads(out.stdout)

at = datetime.fromisoformat
secs = lambda a, b: int((at(b) - at(a)).total_seconds())
base = f'repos/{{owner}}/{{repo}}/actions/runs/{RUN}/attempts'
total, ok = {}, True
for n in range(1, 5):
    run = gh(f'{base}/{n}')
    jobs = [j for j in gh(f'{base}/{n}/jobs?per_page=50')['jobs'] if j['conclusion'] != 'skipped']
    by = {j['name']: j for j in jobs}
    time = lambda name: secs(by[name]['started_at'], by[name]['completed_at'])
    total[n] = secs(run['run_started_at'], run['updated_at'])
    slowest = max(by, key=time)
    queue = max(secs(j['created_at'], j['started_at']) for j in jobs)
    ok &= run['head_sha'] == SHA and run['conclusion'] == 'success' and by['Test (journey)']['conclusion'] == 'success'
    print(f"attempt {n}: {run['head_sha'][:8]} {run['conclusion']} {total[n]} s | Test (journey) {by['Test (journey)']['conclusion']} {time('Test (journey)')} s"
          f" | slowest: {slowest} {time(slowest)} s | longest wait for a runner {queue} s")
    if n == STALLED:
        step = next(s for s in by[slowest]['steps'] if s['name'].startswith('Install the browser'))
        print(f"  {slowest}, step \"{step['name']}\": {secs(step['started_at'], step['completed_at'])} s")

valid = statistics.median(v for n, v in total.items() if n != STALLED)
print(f'median of attempts 1, 2 and 4: {valid} s')
print(f'median of the four: {statistics.median(total.values())} s')
print(f'median of attempts 1, 2 and 3, the stalled one in: {statistics.median([total[1], total[2], total[3]])} s')
rules = [c['context'] for r in gh('repos/{owner}/{repo}/rules/branches/main') if r['type'] == 'required_status_checks'
         for c in r['parameters']['required_status_checks']]
print('required on main:', rules)
sys.exit(not (ok and valid <= 300 and statistics.median(total.values()) <= 300 and rules == ['CI passed']))
