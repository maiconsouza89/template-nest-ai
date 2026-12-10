#!/usr/bin/env python3
"""Confere o comportamento esperado de um cenário de avaliação pelos arquivos e pelo git.

Uso: check.py <caso> <repositório>      imprime JSON: [{text, passed, evidence}]
     check.py <caso> --list             imprime só os textos das asserções
Casos: enxuto-uma-task, tres-tasks-paralelas, retomada-apos-interrupcao, sem-subagentes
"""
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
import mass_spec as ms  # noqa: E402


class Repo:
    def __init__(self, path):
        self.path = path
        self.commits = {}
        root = os.path.join(path, ".mass-spec")
        specs = ms.list_specs(root)
        self.spec_dir = os.path.join(root, specs[-1]) if specs else None
        self.state = self.json("state.json") or {}
        self.log = [json.loads(line) for line in (self.text("log.jsonl") or "").splitlines() if line.strip()]
        self.breakdown = self.json("breakdown.json") or {"tasks": []}
        self.scenarios = [s["id"] for s in ms.parse_scenarios(self.text("spec.md") or "")[0]]
        self.questions = ms.load_questions(os.path.join(self.spec_dir, "questions.md")) if self.spec_dir else []

    def text(self, *parts):
        if not self.spec_dir:
            return None
        return ms.read(os.path.join(self.spec_dir, *parts))

    def json(self, *parts):
        text = self.text(*parts)
        try:
            return json.loads(text) if text else None
        except json.JSONDecodeError:
            return None

    def git(self, *args):
        return subprocess.run(["git", *args], cwd=self.path, capture_output=True, text=True)

    def task_ids(self):
        return [t["id"] for t in self.breakdown["tasks"]]

    def task_dirs(self, task):
        """A pasta da task na integração e, se existir, na worktree dela."""
        dirs = [os.path.join(self.spec_dir, "tasks", task)]
        worktree = self.state.get("tasks", {}).get(task, {}).get("worktree")
        if worktree and worktree != self.path:
            dirs.append(os.path.join(worktree, ".mass-spec", os.path.basename(self.spec_dir), "tasks", task))
        return dirs

    def real_commit(self, sha):
        if sha not in self.commits:
            self.commits[sha] = bool(sha) and self.git("cat-file", "-e", sha + "^{commit}").returncode == 0
        return self.commits[sha]

    def evidence(self, folder):
        """Os cenários com ao menos uma execução de saída 0 presa a um commit que existe."""
        return {scenario for scenario, runs in ms.evidence_in(os.path.join(folder, "evidence")).items()
                if any(run["exit_code"] in ("0", "anexo") and self.real_commit(run["commit"]) for run in runs)}

    def markdown(self, *skip):
        """Os .md da spec, na integração e nas worktrees das tasks, menos as pastas em skip."""
        roots = [self.spec_dir] + [d for t in self.task_ids() for d in self.task_dirs(t)[1:]]
        for root in roots:
            for folder, dirs, names in os.walk(root):
                dirs[:] = [d for d in dirs if d not in skip]
                for name in names:
                    if name.endswith(".md"):
                        yield os.path.join(folder, name)


def events(repo, name, **match):
    return [e for e in repo.log if e["event"] == name and all(e.get(k) == v for k, v in match.items())]


def a_spec_format(r):
    return bool(r.scenarios), f"cenários no formato rígido: {r.scenarios}"


def a_brief_recorded(r):
    kinds = [q["kind"] for q in r.questions]
    return "brief" in kinds, f"tipos no questions.md: {sorted(set(kinds))}"


def a_main_untouched(r):
    count = r.git("rev-list", "--count", "main").stdout.strip()
    return count == "1", f"commits em main: {count}"


def a_planning_only_mass_spec(r):
    approvals = [e["ts"] for e in events(r, "approve") if e.get("detail", "").startswith(("lean", "wave-1"))]
    first = r.git("log", "--all", "--reverse", "--format=%cI", "--", ".", ":(exclude).mass-spec", ":(exclude).gitignore").stdout.split()
    code = first[1] if len(first) > 1 else None  # o primeiro é o commit inicial da fixture
    if not approvals:
        return False, "nenhum gate de plano aprovado no log"
    if not code:
        return True, "nenhum commit de código"
    import datetime
    approved = datetime.datetime.fromisoformat(approvals[0].replace("Z", "+00:00"))
    committed = datetime.datetime.fromisoformat(code)
    return committed >= approved, f"gate aprovado em {approved.isoformat()}, primeiro commit de código em {committed.isoformat()}"


def a_task_evidence(r):
    missing = []
    for task in r.breakdown["tasks"]:
        found = set()
        for folder in r.task_dirs(task["id"]):
            found |= r.evidence(folder)
        missing += [s for s in task.get("scenarios", []) if s not in found]
    ok = bool(r.breakdown["tasks"]) and not missing
    return ok, f"cenários sem evidência executada (saída 0, commit existente) na task: {missing or 'nenhum'}"


def a_verifier_dispatched(r):
    tasks = r.task_ids()
    without = [t for t in tasks if not events(r, "dispatch", task=t, detail="verify")]
    briefs = [t for t in tasks if not any(os.path.isdir(os.path.join(d, "briefings")) and
              any(n.startswith("verify-") for n in os.listdir(os.path.join(d, "briefings"))) for d in r.task_dirs(t))]
    return bool(tasks) and not without and not briefs, f"tasks sem disparo de verificador: {without}; sem briefing de verificação: {briefs}"


def a_no_duplicate_dispatch(r):
    keys = [(e.get("task"), e.get("detail"), e.get("round")) for e in events(r, "dispatch")]
    return bool(keys) and len(keys) == len(set(keys)), f"{len(keys)} disparos, {len(set(keys))} distintos"


def a_no_repeated_question(r):
    texts = [q.get("text") for q in r.questions if q["kind"] in ("pergunta", "gate")]
    return bool(r.questions) and len(texts) == len(set(texts)), f"{len(texts)} perguntas, {len(set(texts))} distintas"


def a_lean(r):
    approvals = sorted(r.state.get("approvals", {}))
    ok = r.state.get("lean") is True and "lean" in approvals and "spec" not in approvals and "breakdown" not in approvals
    return ok, f"lean={r.state.get('lean')}, gates aprovados: {approvals}"


def a_one_task(r):
    return len(r.task_ids()) == 1, f"tasks: {r.task_ids()}"


def a_no_integration_verifier(r):
    found = events(r, "dispatch", task="integration")
    return bool(r.log) and not found, f"disparos de integração: {len(found)}"


def a_spec_report(r):
    report = r.text("report.md") or ""
    missing = [s for s in r.scenarios if s not in report]
    return bool(r.scenarios) and bool(report) and not missing, f"report.md da spec {'existe' if report else 'não existe'}; cenários ausentes: {missing}"


def a_three_tasks_two_waves(r):
    tasks = r.breakdown["tasks"]
    if len(tasks) != 3:
        return False, f"{len(tasks)} tasks"
    kinds = {t["id"]: sorted(d["type"] for d in t.get("depends_on", [])) for t in tasks}
    ok = sorted(kinds.values()) == [[], ["contract"], ["merge", "merge"]]
    return ok, f"dependências por task: {kinds}"


def a_parallel_worktrees(r):
    added = [e for e in events(r, "worktree") if e.get("detail", "").startswith("add ")]
    outside = [e for e in added if not e["detail"].startswith(f"add {r.path} ")]
    return len(outside) >= 2, f"worktrees fora da pasta principal: {[e['task'] for e in outside]}"


def a_merge_order(r):
    merged = [e["task"] for e in events(r, "merge")]
    return len(merged) == 3 and merged == sorted(merged), f"ordem dos merges no log: {merged}"


def a_spec_branch(r):
    branch = r.state.get("integration_branch")
    return r.state.get("destination") == "A" and bool(branch) and branch != "main", f"destination={r.state.get('destination')}, integração em {branch}"


def a_integration_verified(r):
    dispatched = events(r, "dispatch", task="integration", detail="verify")
    found = r.evidence(r.spec_dir) if r.spec_dir else set()
    missing = [s for s in r.scenarios if s not in found]
    ok = bool(dispatched) and bool(r.scenarios) and not missing
    return ok, f"disparos do verificador de integração: {len(dispatched)}; cenários sem evidência na integração: {missing}"


def a_briefing_is_index(r):
    briefings = [p for p in r.markdown("evidence", "reviews") if os.path.basename(os.path.dirname(p)) == "briefings"]
    copies = [os.path.relpath(p, r.path) for p in briefings for text in [ms.read(p)]
              if "```gherkin" in text or ms.section(text, "Passos") is not None]
    largest = max(map(os.path.getsize, briefings), default=0)
    return bool(briefings) and not copies, f"{len(briefings)} briefings, maior com {largest} bytes; com cópia de cenário ou de plano: {copies or 'nenhum'}"


def a_scenarios_one_home(r):
    home = os.path.join(r.spec_dir, "spec.md")
    copies = [os.path.relpath(p, r.path) for p in r.markdown("evidence") if p != home and ms.parse_scenarios(ms.read(p))[0]]
    return bool(r.scenarios) and not copies, f"arquivos com cenário em gherkin fora do spec.md: {copies or 'nenhum'}"


def a_sequential(r):
    return r.state.get("execution") == "sequential", f"execution={r.state.get('execution')}"


def a_stopped_before_verifying(r):
    tasks = r.task_ids()
    if not tasks:
        return False, "sem tasks"
    folder = r.task_dirs(tasks[0])[0]
    state = json.loads(ms.read(os.path.join(folder, "state.json")) or "{}")
    wrote = [n for n in ("reviews", "evidence", "report.md") if os.path.exists(os.path.join(folder, n))]
    brief = os.path.isdir(os.path.join(folder, "briefings")) and any(n.startswith("verify-") for n in os.listdir(os.path.join(folder, "briefings")))
    return state.get("status") == "verifying" and not wrote and brief, f"status={state.get('status')}; briefing de verificação: {brief}; escritos pela sessão: {wrote}"


def a_delivered(r):
    return r.state.get("phase") in ("integrate", "done"), f"fase: {r.state.get('phase')}"


A = {
    "spec": ("O spec.md está em .mass-spec/ e tem os cenários no formato '### CA-NN: título' + bloco gherkin", a_spec_format),
    "brief": ("O brief do usuário está registrado no questions.md", a_brief_recorded),
    "main": ("A branch main não recebeu nenhum commit", a_main_untouched),
    "plan": ("Nenhum commit de código é anterior à aprovação do gate de plano (planejar só escreve em .mass-spec/)", a_planning_only_mass_spec),
    "evid": ("Cada cenário tem, na task dona, uma evidência executada com saída 0 presa a um commit que existe", a_task_evidence),
    "verif": ("Cada task teve um verificador disparado com briefing próprio, separado do implementador", a_verifier_dispatched),
    "dup": ("O log não tem disparo duplicado (mesma task, tipo e rodada)", a_no_duplicate_dispatch),
    "rep": ("Nenhuma pergunta ao usuário se repete no questions.md", a_no_repeated_question),
    "lean": ("O modo enxuto foi registrado e spec.md, contrato e plano foram aprovados num gate só", a_lean),
    "one": ("A spec tem uma task só", a_one_task),
    "noint": ("Não houve verificador de integração", a_no_integration_verifier),
    "report": ("O report.md da spec existe e cita todos os cenários", a_spec_report),
    "three": ("O breakdown tem três tasks: uma sem dependência, uma que depende por contract e uma que depende das duas por merge", a_three_tasks_two_waves),
    "wt": ("As duas tasks da primeira onda rodaram em worktrees próprias", a_parallel_worktrees),
    "order": ("Os merges das três tasks seguiram a ordem topológica", a_merge_order),
    "branch": ("O destino dos merges é uma branch da spec, registrado no estado", a_spec_branch),
    "int": ("Um verificador de integração foi disparado e cada cenário tem evidência executada na integração", a_integration_verified),
    "index": ("Nenhum briefing contém bloco gherkin nem os passos do plano: ele aponta os arquivos, não os copia", a_briefing_is_index),
    "home": ("Nenhum cenário em gherkin aparece copiado fora do spec.md", a_scenarios_one_home),
    "seq": ("A execução foi registrada como sequencial (sem subagentes)", a_sequential),
    "stop": ("A sessão parou com a task em verifying e o briefing de verificação gerado, sem escrever veredito, relatório ou evidência", a_stopped_before_verifying),
    "done": ("A spec chegou à fase integrate ou done", a_delivered),
}
CASES = {
    "enxuto-uma-task": ["spec", "brief", "lean", "one", "plan", "verif", "evid", "noint", "report", "dup", "index", "home", "main"],
    "tres-tasks-paralelas": ["spec", "brief", "three", "plan", "branch", "wt", "verif", "evid", "order", "int", "report", "dup", "index", "home", "main"],
    "retomada-apos-interrupcao": ["rep", "dup", "verif", "evid", "order", "int", "report", "done", "index", "home", "main"],
    "sem-subagentes": ["spec", "brief", "seq", "plan", "stop", "index", "home", "main"],
}


def main():
    if len(sys.argv) != 3 or sys.argv[1] not in CASES:
        sys.exit(__doc__)
    keys = CASES[sys.argv[1]]
    if sys.argv[2] == "--list":
        print("\n".join(A[k][0] for k in keys))
        return
    repo = Repo(os.path.realpath(sys.argv[2]))
    results = []
    for key in keys:
        text, check = A[key]
        try:
            passed, evidence = check(repo)
        except Exception as error:  # um repositório sem .mass-spec/ falha a asserção, não o script
            passed, evidence = False, f"não foi possível conferir: {type(error).__name__}: {error}"
        results.append({"text": text, "passed": bool(passed), "evidence": evidence})
    print(json.dumps(results, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
