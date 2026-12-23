"""Roda um comando do e2e do web e observa as portas dele, por fora do teste.

Uso: python3 e2e_ports.py <pasta> <primeira porta web> <primeira porta API> <workers> -- <comando>

Amostra o `ss` e o `/proc` a cada 0,5 s enquanto o comando roda e, no fim, mostra:
as portas escutadas das faixas 39xx e 49xx pelos processos deste comando; de cada
servidor do web, a API falsa a que ele se conectou; de cada worker do Playwright
(o processo dele), as portas a que ele e o navegador dele se conectaram.
Sai com 0 só se o comando passou, cada par ficou isolado e as portas ficaram livres.
"""
import collections, os, re, subprocess, sys, tempfile, time

cwd, web, api, workers = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
command = sys.argv[sys.argv.index("--") + 1:]
expected = {web + i for i in range(workers)} | {api + i for i in range(workers)}
in_range = lambda port: 3900 <= port <= 3999 or 4900 <= port <= 4999


def listening():
    out = subprocess.run(["ss", "-ltnH"], capture_output=True, text=True).stdout
    return {p for p in (int(l.split()[3].rsplit(":", 1)[1]) for l in out.splitlines()) if in_range(p)}


def ancestors(pid):
    chain = []
    while pid > 1:
        chain.append(pid)
        try:
            pid = int(open(f"/proc/{pid}/stat").read().rsplit(")", 1)[1].split()[1])
        except (OSError, IndexError):
            break
    return chain


def worker_of(chain):
    """O processo do worker acima de `chain[0]`: o node do Playwright iniciado por outro node do Playwright."""
    def is_playwright(pid):
        try:
            line = open(f"/proc/{pid}/cmdline", "rb").read()
        except OSError:
            return False
        # O primeiro argumento é o node: nem o Chromium, nem o pnpm, nem o `sh -c playwright test`,
        # que é o pai do processo principal (ele consulta todos os servidores até responderem).
        return b"playwright" in line and line.split(b"\0")[0].endswith(b"node")
    for pid, parent in zip(chain, chain[1:]):
        if is_playwright(pid) and is_playwright(parent):
            return pid
    return None


busy = listening() & expected
print("portas da faixa ocupadas antes:", sorted(busy) or "nenhuma")
if busy:
    sys.exit(3)
log = tempfile.TemporaryFile("w+")
start = time.time()
proc = subprocess.Popen(command, cwd=cwd, stdout=log, stderr=subprocess.STDOUT, text=True)
mine, server_to_api, worker_to = set(), collections.defaultdict(set), collections.defaultdict(set)
while proc.poll() is None:
    owner = {}
    for line in subprocess.run(["ss", "-ltnpH"], capture_output=True, text=True).stdout.splitlines():
        port = int(line.split()[3].rsplit(":", 1)[1])
        for pid in map(int, re.findall(r"pid=(\d+)", line)):
            if in_range(port) and proc.pid in ancestors(pid):
                mine.add(port)
                owner[pid] = port
    for line in subprocess.run(["ss", "-tnpH", "state", "established"], capture_output=True, text=True).stdout.splitlines():
        peer = int(line.split()[3].rsplit(":", 1)[1])
        if not in_range(peer):
            continue
        for pid in map(int, re.findall(r"pid=(\d+)", line)):
            chain = ancestors(pid)
            if proc.pid not in chain:
                continue
            if pid in owner:
                server_to_api[owner[pid]].add(peer)
            else:
                index = worker_of(chain)
                if index is not None:
                    worker_to[index].add(peer)
    time.sleep(0.5)
seconds = time.time() - start
log.seek(0)
text = re.sub(r"\x1b\[[0-9;]*[A-Za-z]", "", log.read())
lines = text.splitlines()
print(f"comando: {' '.join(command)}")
for line in lines:
    if re.search(r"Running \d+ tests|^\s+\d+ (passed|failed|flaky|skipped|did not run|interrupted)|^\s+[✘x] ", line):
        print(line.rstrip())
print(f"código de saída: {proc.returncode}; {seconds / 60:.1f} min")
print("portas escutadas pelo comando:", sorted(mine))
ok = proc.returncode == 0 and mine == expected
for i in range(workers):
    # O servidor do web também chama a si mesmo: a própria porta não conta.
    apis = server_to_api[web + i] - {web + i}
    print(f"web {web + i} -> API falsa {sorted(apis)}")
    ok = ok and apis == {api + i}
pairs = sorted(sorted(ports) for ports in worker_to.values())
for pid, ports in sorted(worker_to.items(), key=lambda item: sorted(item[1])):
    print(f"worker de pid {pid} (e o navegador dele) -> {sorted(ports)}")
ok = ok and pairs == [[web + i, api + i] for i in range(workers)]
time.sleep(2)
left = listening() & expected
print("portas da faixa ocupadas no fim:", sorted(left) or "nenhuma")
ok = ok and not left
if proc.returncode:
    print("\n".join(lines[-80:]))
print("RESULTADO:", "ok" if ok else "FALHOU")
sys.exit(0 if ok else 1)
