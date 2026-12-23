#!/usr/bin/env python3
"""Verificador da integração: lê as execuções do CI pelo `gh`, da raiz do repositório.

Uso: ci.py CA-01|CA-02|CA-03|CA-04|CA-05|CA-22|CA-27
"""
import json, re, statistics, subprocess, sys
from datetime import datetime

ENTREGA = ('51194796707', (1, 2, 3))        # PR #106, 01-shards, 604 testes
FINAL = ('51313395649', (1, 2, 3, 4))       # PR #115, com as oito entregas
SHA_FINAL = 'ea7e079f7c20b3a514705085327dae57e76a9bac'
SHARDS = [f'Test (e2e web {i}/4)' for i in range(1, 5)]
fail = []


def sh(*args):
    return subprocess.run(args, capture_output=True, text=True, check=True).stdout


def check(ok, text):
    print(('ok     ' if ok else 'FALHA  ') + text)
    if not ok:
        fail.append(text)


def jobs(run, attempt):
    data = json.loads(sh('gh', 'api', f'repos/{{owner}}/{{repo}}/actions/runs/{run}/attempts/{attempt}/jobs?per_page=50'))
    return {j['name']: j for j in data['jobs'] if j['conclusion'] != 'skipped'}


def logs(run, attempt):
    """O log de cada job, sem cores nem datas."""
    found = {}
    for line in sh('gh', 'run', 'view', run, '--attempt', str(attempt), '--log').splitlines():
        cells = line.split('\t', 2)
        if len(cells) == 3:
            text = re.sub(r'\x1b\[[0-9;]*m|\^\[\[[0-9;]*m', '', cells[2])
            found.setdefault(cells[0], []).append(re.sub(r'^\S+Z ', '', text))
    return {name: '\n'.join(lines) for name, lines in found.items()}


secs = lambda a, b: int((datetime.fromisoformat(b) - datetime.fromisoformat(a)).total_seconds())


def same_code():
    """O código do commit medido é o do HEAD: só `.mass-spec/` mudou depois."""
    changed = sh('git', 'diff', '--name-only', SHA_FINAL, 'HEAD', '--', '.', ':!.mass-spec').split()
    check(not changed, f'o código de {SHA_FINAL[:8]} é igual ao do HEAD {sh("git", "rev-parse", "--short", "HEAD").strip()}, fora de .mass-spec/')


def times(run, attempts):
    out = {}
    for n in attempts:
        r = json.loads(sh('gh', 'api', f'repos/{{owner}}/{{repo}}/actions/runs/{run}/attempts/{n}'))
        by = jobs(run, n)
        took = {name: secs(j['started_at'], j['completed_at']) for name, j in by.items()}
        slow = max(took, key=took.get)
        wait = max(secs(j['created_at'], j['started_at']) for j in by.values() if j['name'] != 'CI passed')
        browser = max(((secs(s['started_at'], s['completed_at']), name) for name, j in by.items() for s in j['steps']
                       if s['name'].startswith('Install the browser') and s['conclusion'] == 'success'), default=(0, ''))
        total = secs(r['run_started_at'], r['updated_at'])
        out[n] = (total, r['conclusion'], browser[0])
        journey = f" | Test (journey) {by['Test (journey)']['conclusion']} {took['Test (journey)']} s" if 'Test (journey)' in by else ''
        print(f"{run} tentativa {n}: {r['head_sha'][:8]} {r['conclusion']} {total} s | mais lento: {slow} {took[slow]} s"
              f" | maior espera por executor {wait} s | instalar o navegador: até {browser[0]} s ({browser[1]}){journey}")
    return out


def ca01():
    same_code()
    listed = sh('bash', '-c', 'cd apps/web && pnpm exec playwright test --list')
    total = int(re.search(r'Total: (\d+)', listed)[1])
    names = sorted(line for line in listed.splitlines() if '›' in line)
    parts = []
    for i in range(1, 5):
        parts += [line for line in sh('bash', '-c', f'cd apps/web && pnpm exec playwright test --list --shard={i}/4').splitlines() if '›' in line]
    check(sorted(parts) == names, f'as quatro partes listam os {total} testes da suíte, cada um uma vez')
    for n in FINAL[1]:
        by, text = jobs(FINAL[0], n), logs(FINAL[0], n)
        ran = []
        for i, name in enumerate(SHARDS, 1):
            m = re.search(rf'Running (\d+) tests? using 1 worker, shard {i} of 4', text[name])
            passed = re.search(r'^\s+(\d+) passed', text[name], re.M)
            odd = re.search(r'^\s+\d+ (flaky|failed|skipped|did not run)', text[name], re.M)
            if by[name]['conclusion'] != 'success' or not m or not passed or m[1] != passed[1] or odd:
                check(False, f'tentativa {n}: {name}')
            else:
                ran.append(int(m[1]))
        check(sum(ran) == total, f"tentativa {n}: {' + '.join(map(str, ran))} = {sum(ran)}, 1 worker em cada parte, nenhum instável nem pulado; a suíte tem {total}")


def ca02():
    same_code()
    for run, attempts in (FINAL, ENTREGA):
        n = attempts[-1]
        by, text = jobs(run, n), logs(run, n)
        api = by['Test (e2e api)']
        step = next(s for s in api['steps'] if s['name'].startswith('Install the browser'))
        tests = re.search(r'Tests\s+(\d+) passed', text['Test (e2e api)'])
        check(api['conclusion'] == 'success' and tests is not None, f'{run}: Test (e2e api) passa, {tests and tests[1]} testes')
        check(step['conclusion'] == 'skipped' and 'playwright install' not in text['Test (e2e api)'], f"{run}: o passo do navegador nele: {step['conclusion']}")
        check(all('api:test:e2e' not in text[s] and re.search(r'Packages in scope: web$', text[s], re.M) for s in SHARDS), f'{run}: as quatro partes do web só têm o pacote web no escopo')


def ca03():
    run = '51194884626'
    by, text = jobs(run, 1), logs(run, 1)
    for name, job in sorted(by.items()):
        m = re.search(r'^\s+(\d+ passed.*)$', text.get(name, ''), re.M)
        print(f"  {name}: {job['conclusion']}{' | ' + m[1] if m and 'web' in name else ''}")
    check(sorted(n for n, j in by.items() if j['conclusion'] == 'failure') == ['CI passed', 'Test (e2e web 4/4)'], 'só a parte do teste que falha e CI passed falham')
    check(all(re.search(r'^\s+\d+ passed', text[s], re.M) for s in SHARDS), 'as quatro partes terminam e mostram o resultado')
    ci = open('.github/workflows/ci.yml').read()
    check('fail-fast: false' in ci and 'needs: [changes, checks, docs, test, image]' in ci, 'no HEAD: fail-fast desligado na matriz, e CI passed depende de test')


def ca04():
    run = '51194889537'
    by, text = jobs(run, 1), logs(run, 1)
    print('arquivos do PR #108:', sh('gh', 'pr', 'diff', '108', '--name-only').split())
    tests = re.search(r'Tests\s+(\d+) passed', text['Test (e2e api)'])
    check(tests is not None, f'os e2e da API rodam: {tests and tests[1]}')
    check(all('No tasks were executed' in text[s] and not re.search(r'Running \d+ tests', text[s]) for s in SHARDS), 'nenhum e2e do web é executado nas quatro partes')
    check(by['CI passed']['conclusion'] == 'success', 'CI passed passa')


def median(label, values, goal):
    m = statistics.median(values)
    print(f'mediana, {label}: {m:g} s ({int(m // 60)} min {m % 60:g} s); meta {goal} s')
    return m <= goal


def ca05():
    t = times(*ENTREGA)
    check(all(c == 'success' for _, c, _ in t.values()) and median('01-shards', [v for v, *_ in t.values()], 360), 'a mediana cabe em 6 min')


def five():
    """A spec conta "a mediana de 3 execuções do mesmo commit" e só exclui a fila de jobs: decidem as três
    primeiras tentativas, sem trocar nenhuma depois de ver os tempos. As outras contas são só informação."""
    same_code()
    t = times(*FINAL)
    check(all(c == 'success' for _, c, _ in t.values()), 'as quatro tentativas passam')
    check(median('das três primeiras tentativas', [t[n][0] for n in (1, 2, 3)], 300), 'a mediana das 3 execuções cabe em 5 min')
    print('\npara constar, sem decidir o resultado:')
    median('das quatro tentativas', [v for v, *_ in t.values()], 300)
    median('das tentativas 1, 2 e 4 (na 3, a instalação do navegador parou)', [t[n][0] for n in (1, 2, 4)], 300)
    again = [v for v, *_ in times('51324320609', (1,)).values()]   # 9bb96328, com o mesmo código
    median('das cinco medidas do código integrado', [v for v, *_ in t.values()] + again, 300)
    return [v for v, *_ in t.values()] + again


def ca22():
    all_times = five()
    print('\nas outras execuções com as quatro limpezas, antes das jornadas, também para constar:')
    for label, run, attempts in (('81d9eb8d', '51290722716', (1, 2, 3)), ('331fd730', '51299120879', (1, 2, 3)), ('7d99f61a', '51308554529', (1,))):
        t = [v for v, *_ in times(run, attempts).values()]
        all_times += t
        median(label, t, 300)
    median(f'todas as {len(all_times)} medidas juntas', all_times, 300)
    print()


def ca27():
    five()
    print()
    rules = [c['context'] for r in json.loads(sh('gh', 'api', 'repos/{owner}/{repo}/rules/branches/main')) if r['type'] == 'required_status_checks'
             for c in r['parameters']['required_status_checks']]
    check(rules == ['CI passed'], f'exigido na main: {rules}')
    for n in FINAL[1]:
        check(jobs(FINAL[0], n)['Test (journey)']['conclusion'] == 'success', f'tentativa {n}: Test (journey) passa')
    ci = open('.github/workflows/ci.yml').read()
    check('- layer: journey\n            task: test:journey' in ci and 'needs: [changes, checks, docs, test, image]' in ci,
          'a jornada é uma entrada da matriz de `test`, de que CI passed depende')


{'CA-01': ca01, 'CA-02': ca02, 'CA-03': ca03, 'CA-04': ca04, 'CA-05': ca05, 'CA-22': ca22, 'CA-27': ca27}[sys.argv[1]]()
print('RESULTADO:', 'FALHOU' if fail else 'ok')
sys.exit(bool(fail))
