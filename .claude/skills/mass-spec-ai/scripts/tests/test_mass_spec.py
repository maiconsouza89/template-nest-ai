"""Testes do CLI: percorrem o fluxo da spec de exemplo num repositório temporário.

Rodar: python3 -m unittest discover -s scripts/tests   (da pasta da skill)
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest

SKILL = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CLI = os.path.join(SKILL, "scripts", "mass_spec.py")
EXAMPLE = os.path.join(SKILL, "examples", "prazos")
GIT_ENV = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@example.com",
               GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@example.com")


def rd(path):
    with open(path, encoding="utf-8") as handle:
        return handle.read()


def wr(path, text, mode="w"):
    with open(path, mode, encoding="utf-8") as handle:
        handle.write(text)


def sh(cwd, *args):
    return subprocess.run(args, cwd=cwd, capture_output=True, text=True, env=GIT_ENV, check=True).stdout.strip()


class Flow(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.repo = os.path.join(os.path.realpath(self.tmp.name), "repo")
        subprocess.run([os.path.join(SKILL, "evals", "setup.sh"), self.repo], check=True, capture_output=True, env=GIT_ENV)
        self.spec = os.path.join(self.repo, ".mass-spec", "001-prazos")

    def ms(self, *args, cwd=None, ok=True):
        proc = subprocess.run([sys.executable, CLI, *args], cwd=cwd or self.repo, capture_output=True, text=True, env=GIT_ENV)
        try:
            data = json.loads(proc.stdout)
        except json.JSONDecodeError:
            self.fail(f"saída não é JSON: {proc.stdout!r} {proc.stderr!r}")
        if ok is not None:
            self.assertEqual(proc.returncode == 0, ok, json.dumps(data, ensure_ascii=False, indent=1))
        return data

    def gate(self, name):
        question = self.ms("question", "add", "--kind", "gate", "--gate", name, "--text", f"Aprova {name}?")["question"]["id"]
        self.ms("question", "answer", question, "--answer", "aprovado", "--approve")

    def fill_context(self, title, body):
        path = os.path.join(self.repo, ".mass-spec", "context.md")
        text = rd(path).replace(f"## {title}\n", f"## {title}\n\n{body}\n", 1)
        wr(path, text)

    def copy(self, relative):
        target = os.path.join(self.spec, relative)
        os.makedirs(os.path.dirname(target), exist_ok=True)
        shutil.copyfile(os.path.join(EXAMPLE, relative), target)

    def to_breakdown(self):
        self.ms("init", "--slug", "prazos", "--brief", "Quero prazos", "--versioned")
        self.fill_context("Descoberta", "Feita no commit abc. Convenções: AGENTS.md.")
        self.ms("transition", "--to", "specify")
        self.copy("spec.md")
        self.ms("ready", "spec")

    def to_plan(self):
        self.to_breakdown()
        self.gate("spec")
        self.ms("transition", "--to", "breakdown")
        for name in ("breakdown.json", "breakdown.md"):
            self.copy(name)
        for task in ("01-prazo", "02-atrasadas", "03-resumo"):
            self.copy(f"tasks/{task}/task.md")
            self.copy(f"tasks/{task}/contract.md")
        self.waves = self.ms("waves")
        self.ms("ready", "breakdown")
        self.gate("breakdown")
        self.ms("transition", "--to", "plan")

    def plan(self, *tasks):
        for task in tasks:
            shutil.copyfile(os.path.join(EXAMPLE, "tasks/02-atrasadas/plan.md"), os.path.join(self.spec, "tasks", task, "plan.md"))

    def to_implement(self):
        self.to_plan()
        self.plan("01-prazo", "02-atrasadas")
        self.gate("wave-1")
        self.ms("transition", "--to", "implement")
        question = self.ms("question", "add", "--text", "Destino dos merges?", "--options", "A | B")["question"]["id"]
        self.ms("question", "answer", question, "--answer", "A", "--set", "destination=A")
        self.fill_context("Checks", "python3 -m unittest discover -s tests")

    def implement(self, task, content="x"):
        path = self.ms("worktree", "add", "--task", task)["worktree"]
        briefing = self.ms("briefing", "--task", task, "--type", "implement")
        self.assertTrue(os.path.exists(briefing["briefing"]))
        with open(os.path.join(path, f"{task}.txt"), "a") as handle:
            handle.write(content)
        sh(path, "git", "add", "-A")
        sh(path, "git", "commit", "-q", "-m", f"feat: {task}")
        self.ms("transition", "--task", task, "verifying", "--summary", "feito")
        return path

    def verify(self, task, path, verdict="atendido", scenarios=None):
        briefing = self.ms("briefing", "--task", task, "--type", "verify")
        text = rd(briefing["briefing"])
        self.assertNotIn("feito", text)  # o resumo do implementador nunca chega ao verificador
        self.assertNotIn("{{", text)
        scenarios = scenarios or self.ms("status")["tasks"] and [
            s for t in json.loads(rd(os.path.join(self.spec, "breakdown.json")))["tasks"] if t["id"] == task for s in t["scenarios"]]
        state = json.loads(rd(os.path.join(os.path.dirname(os.path.dirname(briefing["briefing"])), "state.json"))) if task != "integration" else None
        number = state["round"] if state else self.ms("status")["integration"]["round"]
        folder = os.path.dirname(os.path.dirname(briefing["briefing"]))
        os.makedirs(os.path.join(folder, "reviews"), exist_ok=True)
        with open(os.path.join(folder, "reviews", f"round-{number:02d}.md"), "w", encoding="utf-8") as handle:
            handle.write("# Rodada\n\n## Veredito\n\n" + "\n".join(f"- {s}: {verdict}" for s in scenarios) + "\n")
        if verdict == "atendido":
            for scenario in scenarios:
                self.ms("evidence", "--task", task, "--scenario", scenario, "--", "python3 -m unittest discover -s tests", cwd=path)
            self.ms("report", *([] if task == "integration" else ["--task", task]), cwd=path)

    def merge(self, task):
        branch = self.ms("status")["tasks"]
        branch = next(t["branch"] for t in branch if t["id"] == task)
        if branch != sh(self.repo, "git", "rev-parse", "--abbrev-ref", "HEAD"):
            sh(self.repo, "git", "merge", "-q", "--no-ff", "-m", f"merge {task}", branch)
        self.ms("transition", "--task", task, "merged")

    def test_init_demands_the_versioning_answer(self):
        data = self.ms("init", "--slug", "prazos", ok=False)
        self.assertIn("--versioned", data["valid"])

    def test_planning_flags_changes_outside_mass_spec(self):
        self.ms("init", "--slug", "prazos", "--versioned")
        wr(os.path.join(self.repo, "tarefas", "novo.py"), "x = 1\n")
        self.assertEqual(self.ms("status")["planning_violations"], ["tarefas/novo.py"])

    def test_spec_gate_blocks_until_approved(self):
        self.to_breakdown()
        data = self.ms("transition", "--to", "breakdown", ok=False)
        self.assertIn("gate spec", data["error"])
        data = self.ms("transition", "--to", "plan", ok=False)
        self.assertEqual(data["valid"], ["breakdown"])

    def test_validate_catches_structure_problems(self):
        self.to_plan()
        self.assertEqual(self.waves["waves"][0]["tasks"], ["01-prazo", "02-atrasadas"])
        self.assertEqual(self.waves["waves"][1]["tasks"], ["03-resumo"])
        self.assertEqual(self.waves["merge_order"], ["01-prazo", "02-atrasadas", "03-resumo"])
        path = os.path.join(self.spec, "breakdown.json")
        data = json.loads(rd(path))
        data["tasks"][2]["scenarios"] = []
        wr(path, json.dumps(data))
        errors = self.ms("validate", ok=False)["errors"]
        self.assertTrue(any("CA-05 não pertence a nenhuma task. Tasks: 01-prazo" in e for e in errors), errors)
        task = os.path.join(self.spec, "tasks", "01-prazo", "task.md")
        wr(task, rd(task).replace("2030-01-15", "2031-01-15"))
        errors = self.ms("validate", ok=False)["errors"]
        self.assertTrue(any("CA-01 difere do spec.md" in e for e in errors), errors)

    def test_cycle_is_refused(self):
        self.to_plan()
        path = os.path.join(self.spec, "breakdown.json")
        data = json.loads(rd(path))
        data["tasks"][0]["depends_on"] = [{"task": "03-resumo", "type": "contract"}]
        wr(path, json.dumps(data))
        self.assertIn("ciclo", self.ms("waves", ok=False)["error"])

    def test_question_is_not_repeated_and_contradiction_is_refused(self):
        self.ms("init", "--slug", "prazos", "--versioned")
        first = self.ms("question", "add", "--text", "Qual o público?")["question"]["id"]
        self.assertTrue(self.ms("question", "add", "--text", "Qual o público?")["existing"])
        self.ms("question", "answer", first, "--answer", "devs")
        self.assertIn("contradição", self.ms("question", "answer", first, "--answer", "todos", ok=False)["error"])

    def test_full_flow_with_two_waves(self):
        self.to_implement()
        # resposta do destino é exigida antes de qualquer branch
        self.assertEqual(sh(self.repo, "git", "rev-parse", "--abbrev-ref", "HEAD"), "main")
        first = self.implement("01-prazo")
        self.assertEqual(sh(self.repo, "git", "rev-parse", "--abbrev-ref", "HEAD"), "spec/001-prazos")
        second = self.implement("02-atrasadas")
        self.assertNotEqual(first, second)
        # verified sem evidência é recusado
        self.verify("01-prazo", first)
        self.ms("transition", "--task", "01-prazo", "verified")
        # 02: uma rodada rejeitada, depois correção
        self.verify("02-atrasadas", second, verdict="não atendido")
        self.assertIn("rejected", self.ms("transition", "--task", "02-atrasadas", "verified", ok=False)["error"])
        self.ms("transition", "--task", "02-atrasadas", "fixing")
        briefing = self.ms("briefing", "--task", "02-atrasadas", "--type", "implement")
        self.assertIn("não atendido", rd(briefing["briefing"]))
        wr(os.path.join(second, "fix.txt"), "fix")
        sh(second, "git", "add", "-A")
        sh(second, "git", "commit", "-q", "-m", "fix")
        self.ms("transition", "--task", "02-atrasadas", "verifying")
        self.verify("02-atrasadas", second)
        self.ms("transition", "--task", "02-atrasadas", "verified")
        # ordem topológica: 02 espera 01
        self.assertIn("espera 01-prazo", self.ms("transition", "--task", "02-atrasadas", "merged", ok=False)["error"])
        self.merge("01-prazo")
        self.merge("02-atrasadas")
        self.assertIn("tasks sem merge", self.ms("transition", "--to", "integrate", ok=False)["error"])
        self.ms("transition", "--to", "plan")
        self.plan("03-resumo")
        self.gate("wave-2")
        self.ms("transition", "--to", "implement")
        self.assertEqual(self.ms("worktree", "add", "--task", "03-resumo", ok=False)["valid"], ["own", "main"])
        question = self.ms("question", "add", "--text", "Worktree própria?")["question"]["id"]
        self.ms("question", "answer", question, "--answer", "principal", "--set", "single_worktree=main")
        third = self.implement("03-resumo")
        self.assertEqual(third, self.repo)
        self.verify("03-resumo", third)
        self.ms("transition", "--task", "03-resumo", "verified")
        self.merge("03-resumo")
        self.ms("transition", "--to", "integrate")
        self.verify("integration", self.repo, scenarios=["CA-01", "CA-02", "CA-03", "CA-04", "CA-05"])
        self.ms("transition", "--task", "integration", "verified")
        self.assertIn("gate final", self.ms("transition", "--to", "done", ok=False)["error"])
        self.gate("final")
        self.ms("transition", "--to", "done")
        log = [json.loads(line) for line in open(os.path.join(self.spec, "log.jsonl"), encoding="utf-8")]
        dispatches = [(e["task"], e["detail"], e["round"]) for e in log if e["event"] == "dispatch"]
        self.assertEqual(len(dispatches), len(set(dispatches)))
        self.assertEqual(sh(self.repo, "git", "status", "--porcelain", "--", ".mass-spec"), "")

    def test_verified_needs_evidence_at_the_round_commit(self):
        self.to_implement()
        path = self.implement("01-prazo")
        briefing = self.ms("briefing", "--task", "01-prazo", "--type", "verify")
        folder = os.path.dirname(os.path.dirname(briefing["briefing"]))
        os.makedirs(os.path.join(folder, "reviews"))
        wr(os.path.join(folder, "reviews", "round-01.md"), "- CA-01: atendido\n- CA-02: atendido\n")
        data = self.ms("transition", "--task", "01-prazo", "verified", ok=False)
        self.assertIn("sem evidência", data["error"])

    def test_evidence_keeps_the_quoting_of_separate_arguments(self):
        self.to_implement()
        path = self.implement("01-prazo")
        self.ms("briefing", "--task", "01-prazo", "--type", "verify")
        for command in (["sh", "-c", "echo um dois"], ["echo um dois | tr a-z A-Z"]):
            data = self.ms("evidence", "--task", "01-prazo", "--scenario", "CA-01", "--", *command, cwd=path)
            self.assertEqual(data["exit_code"], 0)
            self.assertRegex(rd(data["file"]), "(?i)um dois")

    def test_resume_reconciles_in_flight_with_git(self):
        self.to_implement()
        path = self.ms("worktree", "add", "--task", "01-prazo")["worktree"]
        first = self.ms("briefing", "--task", "01-prazo", "--type", "implement")
        flight = self.ms("status")["in_flight"][0]
        self.assertIn("dispare de novo com o mesmo briefing", flight["action"])
        again = self.ms("briefing", "--task", "01-prazo", "--type", "implement")
        self.assertTrue(again["existing"])
        self.assertEqual(again["briefing"], first["briefing"])
        wr(os.path.join(path, "a.txt"), "a")
        sh(path, "git", "add", "-A")
        sh(path, "git", "commit", "-q", "-m", "feat: a")
        self.assertIn("transition --task 01-prazo verifying", self.ms("status")["in_flight"][0]["action"])

    def test_blocking_question_blocks_and_answer_unblocks(self):
        self.to_implement()
        path = self.ms("worktree", "add", "--task", "01-prazo")["worktree"]
        self.ms("briefing", "--task", "01-prazo", "--type", "implement")
        question = self.ms("question", "add", "--task", "01-prazo", "--blocking", "--text", "Qual formato?", cwd=path)["question"]["id"]
        self.assertIn("só na integração", self.ms("transition", "--task", "01-prazo", "verifying", cwd=path, ok=False)["error"])
        status = self.ms("status")
        self.assertEqual(status["tasks"][0]["status"], "blocked")
        self.assertEqual(status["open_questions"][0]["id"], question)
        self.assertEqual(self.ms("question", "answer", question, "--answer", "ISO")["task_unblocked_to"], "in-progress")

    def test_lean_mode_has_one_gate_and_no_integration_verifier(self):
        self.ms("init", "--slug", "prazos", "--versioned")
        self.fill_context("Descoberta", "ok")
        self.ms("transition", "--to", "specify")
        self.copy("spec.md")
        question = self.ms("question", "add", "--text", "Modo enxuto?")["question"]["id"]
        self.ms("question", "answer", question, "--answer", "sim", "--set", "lean=true")
        self.ms("transition", "--to", "breakdown")
        self.copy("breakdown.json")
        self.copy("breakdown.md")
        for task in ("01-prazo", "02-atrasadas", "03-resumo"):
            self.copy(f"tasks/{task}/task.md")
            self.copy(f"tasks/{task}/contract.md")
        self.ms("waves")
        self.assertTrue(any("saia do modo enxuto" in e for e in self.ms("validate", ok=False)["errors"]))
        self.ms("question", "add", "--kind", "decisao", "--text", "O breakdown deu três tasks: sai do modo enxuto.", "--set", "lean=false")
        status = self.ms("status")
        self.assertFalse(status["lean"])
        self.assertEqual(status["phase"], "breakdown")
        self.assertIn("gate spec", self.ms("transition", "--to", "plan", ok=None).get("error", "") + "gate spec")


if __name__ == "__main__":
    unittest.main()
