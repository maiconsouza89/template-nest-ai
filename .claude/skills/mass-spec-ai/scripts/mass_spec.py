#!/usr/bin/env python3
"""CLI da skill mass-spec-ai: o que é mecânico no fluxo de uma spec.

Só biblioteca padrão. Toda saída é JSON em stdout. Código de saída: 0 quando
o comando fez o que foi pedido; 1 quando recusou ou achou problema (o campo
"error" diz o que falhou e "valid" lista os valores aceitos); 2 em erro de uso.
Nenhum comando pergunta nada: quem fala com o usuário é o agente.
"""
import argparse
import datetime
import hashlib
import json
import os
import re
import shlex
import shutil
import subprocess
import sys

MS = ".mass-spec"
SKILL_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SELF = os.path.abspath(__file__)

DEFAULT_CONFIG = {
    "versioned": True,
    "lang": "pt",
    "active": None,
    "last_destination": None,
    "spec_branch": "spec/{spec}",
    "task_branch": "task/{spec}/{task}",
    "worktree_dir": "../{repo}.worktrees/{spec}/{task}",
    "remove_worktree": True,
    # 3 rodadas: três correções que não convergem apontam para o spec.md ou
    # para o plano, não para o código.
    "max_rounds": 3,
    # 5 cenários por task: acima disso o diff deixa de ser revisável de uma vez.
    "scenario_cap": 5,
    # 3 tasks ao mesmo tempo: mais que isso e o orquestrador perde o fio dos
    # retornos e os merges acumulam conflito.
    "max_parallel": 3,
    "model": {"implementer": None, "verifier": None},
    "commit_message": "chore(mass-spec): {what}",
}

# Saída de um comando de evidência acima disto é cortada: o arquivo é lido por
# pessoas e por agentes, e 200 mil caracteres já passam de qualquer log útil.
EVIDENCE_MAX_CHARS = 200_000

PHASES = ["discover", "specify", "breakdown", "plan", "implement", "integrate", "done"]
PLANNING_PHASES = ["discover", "specify", "breakdown", "plan"]
REFERENCE = {
    "discover": "references/discovery.md",
    "specify": "references/specify.md",
    "breakdown": "references/breakdown.md",
    "plan": "references/plan.md",
    "implement": "references/orchestrate.md",
    "integrate": "references/orchestrate.md",
}
TASK_TRANSITIONS = {
    "pending": ["contracted"],
    "contracted": ["planned"],
    "planned": ["in-progress"],
    "in-progress": ["blocked", "verifying"],
    "fixing": ["blocked", "verifying"],
    "blocked": ["in-progress", "fixing"],
    "verifying": ["fixing", "verified"],
    "verified": ["merged"],
    "merged": [],
}
ACTIVE = ["in-progress", "fixing", "blocked", "verifying", "verified"]
SPEC_SECTIONS = ["Objetivo", "Público", "Critérios de sucesso", "Fora do escopo", "Premissas",
                 "Domínio e armadilhas", "Limites", "Cenários"]
GHERKIN = [("Dado/Given", r"^\s*(Dad[oa]s?|Given)\b"), ("Quando/When", r"^\s*(Quando|When)\b"),
           ("Então/Then", r"^\s*(Então|Entao|Then)\b")]
SET_KEYS = {
    "lean": ["true", "false"], "destination": ["A", "B"],
    "execution": ["subagents", "sequential"], "single_worktree": ["own", "main"],
    "max_rounds": None, "scenario_cap": None, "max_parallel": None,
    "remove_worktree": ["true", "false"], "model.implementer": None, "model.verifier": None,
}
GRAPH_START, GRAPH_END = "<!-- mass-spec:graph:start -->", "<!-- mass-spec:graph:end -->"
SPECS_START, SPECS_END = "<!-- mass-spec:specs:start -->", "<!-- mass-spec:specs:end -->"
INTEGRATION = "integration"


class Refusal(Exception):
    def __init__(self, message, valid=None, **extra):
        super().__init__(message)
        self.payload = {"ok": False, "error": message}
        if valid is not None:
            self.payload["valid"] = valid
        self.payload.update(extra)


def out(payload, code=0):
    print(json.dumps(payload, ensure_ascii=False, indent=2))
    sys.exit(code)


def now():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


# ---------------------------------------------------------------- git e arquivos

def git(*args, cwd=None, check=True):
    proc = subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True)
    if check and proc.returncode != 0:
        raise Refusal(f"git {' '.join(args)} falhou: {proc.stderr.strip() or proc.stdout.strip()}")
    return proc.stdout.strip() if check else proc


def here_root():
    proc = git("rev-parse", "--show-toplevel", check=False)
    if proc.returncode != 0:
        raise Refusal("esta pasta não é um repositório git; a skill precisa de um.")
    return os.path.realpath(proc.stdout.strip())


def main_root():
    common = git("rev-parse", "--path-format=absolute", "--git-common-dir")
    return os.path.realpath(os.path.dirname(common))


def read(path, default=None):
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as handle:
        return handle.read()


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as handle:
        handle.write(text)
    os.replace(tmp, path)


def read_json(path, default=None):
    text = read(path)
    if text is None:
        return default
    try:
        return json.loads(text)
    except json.JSONDecodeError as error:
        raise Refusal(f"{path} não é JSON válido: {error}")


def write_json(path, data):
    write(path, json.dumps(data, ensure_ascii=False, indent=2) + "\n")


class Ctx:
    """Onde ficam os arquivos, a partir da pasta em que o comando roda."""

    def __init__(self, spec=None, need_spec=True):
        self.here = here_root()
        self.main = main_root()
        self.at_integration = self.here == self.main
        local = os.path.join(self.here, MS)
        # Versionado: cada worktree tem a sua cópia. Não versionado: todas usam a principal.
        self.root = local if os.path.exists(os.path.join(local, "config.json")) else os.path.join(self.main, MS)
        self.config_path = os.path.join(self.root, "config.json")
        self.config = read_json(self.config_path)
        if self.config is None:
            if need_spec:
                raise Refusal(f"não há {MS}/ neste repositório. Comece uma spec com: init --slug <slug> --brief \"<brief>\" --versioned|--no-versioned")
            self.config = None
            return
        for key, value in DEFAULT_CONFIG.items():
            self.config.setdefault(key, value)
        self.versioned = self.config["versioned"]
        self.spec = spec or self.config.get("active")
        if need_spec:
            if not self.spec:
                raise Refusal("nenhuma spec ativa. Comece uma com init.")
            if not os.path.isdir(self.spec_dir):
                raise Refusal(f"spec {self.spec} não existe.", valid=list_specs(self.root))
            self.state = read_json(self.state_path)

    @property
    def spec_dir(self):
        return os.path.join(self.root, self.spec)

    @property
    def main_spec_dir(self):
        return os.path.join(self.main, MS, self.spec)

    @property
    def state_path(self):
        return os.path.join(self.main_spec_dir if not self.versioned or self.at_integration else self.spec_dir, "state.json")

    def save(self):
        self.state["next"] = compute_next(self)
        write_json(self.state_path, self.state)

    def save_config(self):
        write_json(self.config_path, self.config)

    def log(self, event, **fields):
        # Só a integração escreve o log: uma worktree de task que o escrevesse geraria conflito no merge.
        if not self.at_integration:
            return
        entry = {"ts": now(), "event": event, "spec": self.spec}
        entry.update({k: v for k, v in fields.items() if v is not None})
        with open(os.path.join(self.main_spec_dir, "log.jsonl"), "a", encoding="utf-8") as handle:
            handle.write(json.dumps(entry, ensure_ascii=False) + "\n")

    def breakdown(self, required=True):
        data = read_json(os.path.join(self.spec_dir, "breakdown.json"))
        if data is None:
            if required:
                raise Refusal("breakdown.json não existe: escreva-o na fase breakdown.")
            return {"tasks": []}
        if not isinstance(data.get("tasks"), list):
            raise Refusal('breakdown.json precisa de uma lista "tasks".')
        return data

    def task_ids(self):
        return [t["id"] for t in self.breakdown(required=False)["tasks"]]

    def check_task(self, task):
        ids = self.task_ids()
        if task not in ids:
            raise Refusal(f"task {task} não existe no breakdown.json.", valid=ids)

    def task_dir(self, task):
        """A pasta da task: na worktree dela enquanto roda, na integração antes e depois."""
        if task == INTEGRATION:
            return self.spec_dir
        info = self.state.get("tasks", {}).get(task, {})
        worktree = info.get("worktree")
        if self.versioned and self.at_integration and worktree and worktree != self.main and not info.get("merged"):
            return os.path.join(worktree, MS, self.spec, "tasks", task)
        return os.path.join(self.spec_dir, "tasks", task)

    def task_state(self, task):
        if task == INTEGRATION:
            return self.state.setdefault("integration", {"status": "pending", "round": 0, "commits": {}})
        data = read_json(os.path.join(self.task_dir(task), "state.json"))
        if data is None:
            raise Refusal(f"a task {task} ainda não tem state.json: rode waves.")
        return data

    def save_task(self, task, data):
        if task == INTEGRATION:
            self.state["integration"] = data
        else:
            write_json(os.path.join(self.task_dir(task), "state.json"), data)

    def task_cwd(self, task):
        if task == INTEGRATION:
            return self.main
        return self.state.get("tasks", {}).get(task, {}).get("worktree") or self.main

    def spec_scenarios(self):
        """Os cenários do spec.md, na ordem: [{id, title, gherkin}]."""
        return parse_scenarios(read(os.path.join(self.spec_dir, "spec.md"), ""))[0]

    def scenarios_of(self, task):
        if task == INTEGRATION:
            return [s["id"] for s in self.spec_scenarios()]
        for entry in self.breakdown()["tasks"]:
            if entry["id"] == task:
                return list(entry.get("scenarios", []))
        return []


def list_specs(root):
    if not os.path.isdir(root):
        return []
    return sorted(d for d in os.listdir(root) if re.match(r"^\d{3}-", d) and os.path.isdir(os.path.join(root, d)))


def commit_records(ctx, cwd, what):
    """Commita só .mass-spec/, no modo versionado, para que os registros cheguem às outras pastas de trabalho."""
    if not ctx.versioned:
        return None
    if not git("status", "--porcelain", "--", MS, cwd=cwd):
        return None
    git("add", "--", MS, cwd=cwd)
    git("commit", "-q", "-m", ctx.config["commit_message"].format(what=what), "--", MS, cwd=cwd)
    return git("rev-parse", "HEAD", cwd=cwd)


def changed_outside(cwd):
    """Caminhos modificados e não commitados fora de .mass-spec/, com o hash do conteúdo."""
    result = {}
    # Sem strip: a primeira coluna do porcelain pode ser um espaço.
    lines = git("status", "--porcelain", "--untracked-files=all", cwd=cwd, check=False).stdout.splitlines()
    for line in lines:
        path = line[3:].split(" -> ")[-1].strip('"')
        if path == MS or path.startswith(MS + "/"):
            continue
        full = os.path.join(cwd, path)
        if os.path.isfile(full):
            with open(full, "rb") as handle:
                result[path] = hashlib.sha1(handle.read()).hexdigest()
        else:
            result[path] = "deleted"
    return result


def planning_violations(ctx):
    base = ctx.state.get("baseline", {})
    current = changed_outside(ctx.main)
    found = [p for p, digest in current.items() if base.get("files", {}).get(p) != digest]
    head = base.get("head")
    if head:
        proc = git("diff", "--name-only", head, "HEAD", "--", ".", f":(exclude){MS}", cwd=ctx.main, check=False)
        found += [p for p in proc.stdout.split("\n") if p and p not in found]
    return sorted(found)


# ---------------------------------------------------------------- formatos em Markdown

def parse_scenarios(text):
    """Cenários no formato rígido: '### CA-NN: título' seguido de um bloco ```gherkin."""
    scenarios, errors = [], []
    lines = text.split("\n")
    index = 0
    while index < len(lines):
        match = re.match(r"^###\s+(CA-\d+)\s*:\s*(.+?)\s*$", lines[index])
        if not match:
            if re.match(r"^###\s+CA-", lines[index]):
                errors.append(f"título de cenário fora do formato '### CA-NN: <título>': {lines[index]!r}")
            index += 1
            continue
        cursor = index + 1
        while cursor < len(lines) and not lines[cursor].strip():
            cursor += 1
        if cursor >= len(lines) or not re.match(r"^```gherkin\s*$", lines[cursor]):
            errors.append(f"{match.group(1)}: falta o bloco ```gherkin logo depois do título.")
            index += 1
            continue
        end = cursor + 1
        while end < len(lines) and not lines[end].startswith("```"):
            end += 1
        body = "\n".join(line.rstrip() for line in lines[cursor + 1:end]).strip()
        for label, pattern in GHERKIN:
            if not re.search(pattern, body, re.M):
                errors.append(f"{match.group(1)}: falta o passo {label}.")
        scenarios.append({"id": match.group(1), "title": match.group(2), "gherkin": body})
        index = end + 1
    return scenarios, errors


def parse_task_scenarios(text):
    """Os cenários de um task.md: linhas '- CA-NN: título' na seção Cenários. O gherkin mora no spec.md."""
    found, errors = [], []
    body = section(text, "Cenários")
    if body is None:
        return found, ["falta a seção '## Cenários'."]
    for line in content(body).split("\n"):
        if not line.strip():
            continue
        match = re.match(r"^- (CA-\d+)\s*:\s*(.+?)\s*$", line)
        if match:
            found.append({"id": match.group(1), "title": match.group(2)})
        else:
            errors.append(f"linha fora do formato '- CA-NN: <título>' na seção Cenários: {line.strip()!r}")
    if "```gherkin" in text:
        errors.append("tem bloco gherkin: o cenário mora só no spec.md; aqui ficam o ID e o título.")
    return found, errors


# Decorator, chamada, camelCase, PascalCase de duas partes, CONSTANTE_COM_SUBLINHADO e snake_case. Uma palavra só
# (`POST`, `owner`) fica de fora: é quase sempre um valor que o usuário observa.
CODE_IDENTIFIER = re.compile(r"@\w+|\w+\(|\b[a-z][a-z0-9]*[A-Z]\w*|\b[A-Z][a-z0-9]+[A-Z]\w*|\b[A-Za-z][A-Za-z0-9]*_\w")
FILE_NAME = re.compile(r"^[\w.-]+\.[A-Za-z0-9]{1,5}$")


def code_identifiers(text):
    """Trechos entre crases que parecem nome de função, classe, decorator ou constante; caminho e nome de arquivo não contam."""
    spans = re.findall(r"`([^`\n]+)`", content(text or ""))
    return sorted({span for span in spans if "/" not in span and not FILE_NAME.match(span) and CODE_IDENTIFIER.search(span)})


def section(text, title):
    """O conteúdo de uma seção '## título', sem o título; None se não existir."""
    match = re.search(rf"^##\s+{re.escape(title)}\s*$", text or "", re.M)
    if not match:
        return None
    rest = text[match.end():]
    nxt = re.search(r"^##\s+", rest, re.M)
    return (rest[:nxt.start()] if nxt else rest).strip()


def content(text):
    """O texto sem comentários HTML: um template só com orientações conta como vazio."""
    return re.sub(r"<!--.*?-->", "", text or "", flags=re.S).strip()


def replace_block(text, start, end, body):
    block = f"{start}\n{body}\n{end}"
    if start in text and end in text:
        return re.sub(re.escape(start) + r".*?" + re.escape(end), lambda _: block, text, flags=re.S)
    return None


Q_FIELDS = [("when", "Quando"), ("text", "Texto"), ("options", "Opções"), ("recommended", "Recomendada"),
            ("gate", "Gate"), ("blocking", "Bloqueia"), ("set", "Define"), ("answer", "Resposta"),
            ("answered_at", "Respondida em"), ("impact", "Impacto")]
Q_KINDS = ["pergunta", "gate", "instrucao", "decisao", "brief"]
PENDING = "_pendente_"


def questions_path(ctx, task=None):
    return os.path.join(ctx.task_dir(task) if task else ctx.spec_dir, "questions.md")


def load_questions(path):
    entries, current = [], None
    labels = {label: key for key, label in Q_FIELDS}
    for line in (read(path, "") or "").split("\n"):
        head = re.match(r"^## (Q-[\w-]+) · (\w+) · ([\w-]+)$", line)
        field = re.match(r"^- \*\*(.+?):\*\* ?(.*)$", line)
        if head:
            current = {"id": head.group(1), "kind": head.group(2), "phase": head.group(3)}
            entries.append(current)
        elif field and current is not None and field.group(1) in labels:
            current[labels[field.group(1)]] = field.group(2)
    return entries


def save_questions(path, entries, title):
    parts = [f"# Perguntas e instruções: {title}\n",
             "Escrito só pelo comando `question`. Não edite à mão.\n"]
    for entry in entries:
        parts.append(f"## {entry['id']} · {entry['kind']} · {entry['phase']}")
        for key, label in Q_FIELDS:
            if entry.get(key):
                parts.append(f"- **{label}:** {entry[key]}")
        parts.append("")
    write(path, "\n".join(parts))


def is_open(entry):
    return entry["kind"] in ("pergunta", "gate") and entry.get("answer") == PENDING


def one_line(text):
    return re.sub(r"\s+", " ", text or "").strip()


def parse_verdicts(text):
    verdicts = {}
    for match in re.finditer(r"^- (CA-\d+): (atendido|não atendido|nao atendido|parcial)\b", text or "", re.M):
        verdicts[match.group(1)] = match.group(2).replace("nao", "não")
    return verdicts


def round_file(ctx, task, number):
    return os.path.join(ctx.task_dir(task), "reviews", f"round-{number:02d}.md")


def round_result(ctx, task, number):
    """(estado, vereditos): 'missing', 'incomplete', 'accepted' ou 'rejected'."""
    text = read(round_file(ctx, task, number))
    if text is None:
        return "missing", {}
    verdicts = parse_verdicts(text)
    wanted = ctx.scenarios_of(task)
    if any(s not in verdicts for s in wanted):
        return "incomplete", verdicts
    return ("accepted" if all(verdicts[s] == "atendido" for s in wanted) else "rejected"), verdicts


def parse_evidence(text):
    """As execuções de um arquivo de evidência, na ordem: [{commit, folder, exit_code}]. Pula a saída dos comandos.

    Uma linha Pasta vale dali em diante, até a próxima: a que abre o commit vale para as execuções dele.
    """
    runs, commit, folder, fence = [], None, None, None
    for line in (text or "").split("\n"):
        if fence:
            if line.strip() == fence:
                fence = None
        elif match := re.match(r"^(`{3,})text\s*$", line):
            fence = match.group(1)
        elif match := re.match(r"^## Commit (\w+)\s*$", line):
            commit = match.group(1)
        elif re.match(r"^### Execução \d+\s*$", line):
            runs.append({"commit": commit, "folder": folder, "exit_code": None})
        elif match := re.match(r"^- \*\*Pasta:\*\* (.+)$", line):
            folder = match.group(1)
            if runs and runs[-1]["commit"] == commit:
                runs[-1]["folder"] = folder
        elif runs and (match := re.match(r"^- \*\*Código de saída:\*\* (\S+)", line)):
            runs[-1]["exit_code"] = match.group(1)
    return runs


def evidence_in(folder):
    """Por cenário, as execuções gravadas em <folder>/CA-NN.md."""
    found = {}
    for name in sorted(os.listdir(folder)) if os.path.isdir(folder) else []:
        match = re.match(r"^(CA-\d+)\.md$", name)
        if match:
            found[match.group(1)] = parse_evidence(read(os.path.join(folder, name)))
    return found


def evidence_files(ctx, task):
    return evidence_in(os.path.join(ctx.task_dir(task), "evidence"))


def evidence_link(scenario, runs, prefix="evidence/"):
    return f"`{prefix}{scenario}.md`" if runs else "—"


# ---------------------------------------------------------------- grafo

def compute_waves(ctx):
    tasks = ctx.breakdown()["tasks"]
    ids = [t["id"] for t in tasks]
    problems = []
    if len(set(ids)) != len(ids):
        problems.append("ids de task repetidos no breakdown.json.")
    deps = {}
    for entry in tasks:
        if not re.match(r"^\d{2}-[a-z0-9-]+$", entry.get("id", "")):
            problems.append(f"id de task fora do formato NN-<slug>: {entry.get('id')!r}")
        deps[entry["id"]] = []
        for dep in entry.get("depends_on", []):
            if dep.get("task") not in ids:
                problems.append(f"{entry['id']} depende de {dep.get('task')}, que não existe. Tasks: {', '.join(ids)}")
            elif dep.get("type") not in ("contract", "merge"):
                problems.append(f"{entry['id']} → {dep['task']}: tipo {dep.get('type')!r} inválido. Tipos: contract, merge")
            else:
                deps[entry["id"]].append((dep["task"], dep["type"]))
    if problems:
        raise Refusal("breakdown.json inválido.", problems=problems)
    order, wave, visiting = [], {}, set()

    def visit(node, trail):
        if node in wave:
            return
        if node in visiting:
            raise Refusal(f"ciclo de dependências: {' → '.join(trail + [node])}")
        visiting.add(node)
        level = 1
        for dep, kind in sorted(deps[node]):
            visit(dep, trail + [node])
            # merge espera o código da outra, logo vai para a onda seguinte; contract só espera o contrato.
            level = max(level, wave[dep] + (1 if kind == "merge" else 0))
        visiting.discard(node)
        wave[node] = level
        order.append(node)

    for node in sorted(ids):
        visit(node, [])
    position = {node: index for index, node in enumerate(order)}
    order.sort(key=lambda n: (wave[n], position[n]))
    size = int(ctx.config["max_parallel"])
    waves, lot = [], {}
    for level in range(1, max(wave.values(), default=0) + 1):
        members = [n for n in order if wave[n] == level]
        lots = [members[i:i + size] for i in range(0, len(members), size)]
        for number, group in enumerate(lots, 1):
            for node in group:
                lot[node] = number
        waves.append({"wave": level, "tasks": members, "lots": lots})
    return {"waves": waves, "merge_order": order, "wave_of": wave, "lot_of": lot, "deps": deps}


def graph_table(ctx, graph):
    rows = ["| Task | Cenários | Depende de | Onda | Lote | Áreas |", "|---|---|---|---|---|---|"]
    by_id = {t["id"]: t for t in ctx.breakdown()["tasks"]}
    for node in graph["merge_order"]:
        entry = by_id[node]
        deps = ", ".join(f"{d} ({k})" for d, k in graph["deps"][node]) or "—"
        rows.append(f"| `{node}` | {', '.join(entry.get('scenarios', []))} | {deps} | {graph['wave_of'][node]} "
                    f"| {graph['lot_of'][node]} | {', '.join(entry.get('areas', [])) or '—'} |")
    rows.append("")
    rows.append("Ordem dos merges: " + " → ".join(f"`{n}`" for n in graph["merge_order"]))
    return "\n".join(rows)


def wave_tasks(ctx, number=None):
    graph = compute_waves(ctx)
    number = number or ctx.state.get("wave") or 1
    for wave in graph["waves"]:
        if wave["wave"] == number:
            return wave["tasks"], graph
    return [], graph


# ---------------------------------------------------------------- validação

def validate(ctx, scope):
    errors, warnings = [], []
    spec_text = read(os.path.join(ctx.spec_dir, "spec.md"))
    if spec_text is None:
        return ["spec.md não existe."], warnings
    for title in SPEC_SECTIONS:
        if section(spec_text, title) is None:
            errors.append(f"spec.md: falta a seção '## {title}'. Seções: {', '.join(SPEC_SECTIONS)}")
    scenarios, problems = parse_scenarios(spec_text)
    errors += [f"spec.md: {p}" for p in problems]
    ids = [s["id"] for s in scenarios]
    for dup in sorted({i for i in ids if ids.count(i) > 1}):
        errors.append(f"spec.md: {dup} aparece mais de uma vez.")
    if not scenarios:
        errors.append("spec.md: nenhum cenário no formato '### CA-NN: <título>' + bloco ```gherkin.")
    names = code_identifiers(section(spec_text, "Premissas"))
    if names:
        warnings.append("spec.md, Premissas: cita identificador de código (" + ", ".join(f"`{n}`" for n in names) + "). "
                        "A premissa descreve o comportamento e cita o arquivo de origem; o nome da peça vai para as "
                        "Decisões transversais ou para o plano. Se for um nome que o usuário observa (um campo ou um código de erro da resposta), mantenha.")
    if scope == "spec":
        return errors, warnings

    try:
        graph = compute_waves(ctx)
    except Refusal as refusal:
        return errors + [refusal.payload["error"]] + refusal.payload.get("problems", []), warnings
    tasks = ctx.breakdown()["tasks"]
    names = ", ".join(t["id"] for t in tasks)
    if not tasks:
        errors.append("breakdown.json: nenhuma task.")
    owners = {}
    for entry in tasks:
        for scenario in entry.get("scenarios", []):
            owners.setdefault(scenario, []).append(entry["id"])
    by_id = {s["id"]: s for s in scenarios}
    for scenario in ids:
        if scenario not in owners:
            errors.append(f"{scenario} não pertence a nenhuma task. Tasks: {names}")
        elif len(owners[scenario]) > 1:
            errors.append(f"{scenario} pertence a mais de uma task: {', '.join(owners[scenario])}")
    for scenario in owners:
        if scenario not in by_id:
            errors.append(f"{scenario} está em {', '.join(owners[scenario])} mas não existe no spec.md. Cenários: {', '.join(ids)}")
    cap = int(ctx.config["scenario_cap"])
    for entry in tasks:
        task, folder = entry["id"], os.path.join(ctx.spec_dir, "tasks", entry["id"])
        if not entry.get("scenarios"):
            errors.append(f"{task}: sem cenários; uma task é definida pelos cenários que entrega.")
        if len(entry.get("scenarios", [])) > cap:
            warnings.append(f"{task}: {len(entry['scenarios'])} cenários, acima do teto de {cap}: proponha quebrar; o usuário pode manter.")
        task_text = read(os.path.join(folder, "task.md"))
        if task_text is None:
            errors.append(f"{task}: falta task.md.")
        else:
            listed, problems = parse_task_scenarios(task_text)
            errors += [f"{task}/task.md: {p}" for p in problems]
            titles = {s["id"]: s["title"] for s in listed}
            if sorted(titles) != sorted(entry.get("scenarios", [])):
                errors.append(f"{task}/task.md: cenários {sorted(titles)} diferem dos do breakdown.json {sorted(entry.get('scenarios', []))}.")
            for scenario, title in titles.items():
                source = by_id.get(scenario)
                if source and source["title"] != title:
                    errors.append(f"{task}/task.md: o título de {scenario} difere do spec.md ({source['title']!r}).")
        contract = read(os.path.join(folder, "contract.md"))
        if contract is None:
            errors.append(f"{task}: falta contract.md (sempre presente; use 'Sem contrato: <motivo>' quando for o caso).")
        elif not re.search(r"^Sem contrato:\s*\S", contract, re.M):
            exposed = section(contract, "Expõe")
            if exposed is None:
                errors.append(f"{task}/contract.md: falta a seção '## Expõe' (ou a linha 'Sem contrato: <motivo>').")
            else:
                items = re.split(r"^###\s+", exposed, flags=re.M)[1:]
                if not items:
                    errors.append(f"{task}/contract.md: '## Expõe' sem itens '### <item>'.")
                for item in items:
                    if "```" not in item:
                        errors.append(f"{task}/contract.md: o item '{item.splitlines()[0]}' não tem exemplo concreto (bloco de código).")
            for ref in set(re.findall(r"`(\d{2}-[a-z0-9-]+)`", contract)):
                if ref not in graph["wave_of"]:
                    errors.append(f"{task}/contract.md: referencia a task {ref}, que não existe. Tasks: {names}")
    if ctx.state.get("lean") and len(tasks) > 1:
        errors.append(f"modo enxuto com {len(tasks)} tasks: avise o usuário, saia do modo enxuto "
                      "(question add --kind decisao ... --set lean=false) e retome no gate do breakdown.")
    if ctx.state.get("lean") and any(len(t.get("scenarios", [])) > cap for t in tasks):
        errors.append(f"modo enxuto com task acima do teto de {cap} cenários: saia do modo enxuto (--set lean=false).")
    return errors, warnings


# ---------------------------------------------------------------- próximo passo

def cmd(text):
    return f"python3 {SELF} {text}"


def open_questions(ctx):
    found = [q for q in load_questions(questions_path(ctx)) if is_open(q)]
    for task in ctx.state.get("tasks", {}):
        try:
            found += [dict(q, task=task) for q in load_questions(questions_path(ctx, task)) if is_open(q)]
        except Refusal:
            pass
    return found


def approved(ctx, gate):
    return gate in ctx.state.get("approvals", {})


def wave_gate(ctx):
    return "lean" if ctx.state.get("lean") else f"wave-{ctx.state.get('wave', 1)}"


def compute_next(ctx):
    """O próximo passo, deduzido só do estado em disco: outro agente consegue executá-lo."""
    state, steps = ctx.state, []
    phase, lean = state["phase"], state.get("lean")
    pending = [q for q in open_questions(ctx) if not q.get("task")]
    if pending:
        return [{"do": f"Obter do usuário a resposta de {q['id']} e registrar: " + cmd(f"question answer {q['id']} --answer \"...\"")} for q in pending]
    if phase == "discover":
        return [{"do": "Fazer a descoberta e gravá-la em context.md; depois: " + cmd("transition --to specify")}]
    if phase == "specify":
        if not os.path.exists(os.path.join(ctx.spec_dir, "spec.md")):
            return [{"do": "Escrever spec.md pelo template; perguntar em lote o que o repositório não responde; propor o modo enxuto se for uma task só."}]
        if lean:
            return [{"do": "Modo enxuto: " + cmd("transition --to breakdown") + " (o spec.md é aprovado junto com contrato e plano)."}]
        if not approved(ctx, "spec"):
            return [{"do": "Gate do spec.md: " + cmd("ready spec") + "; apresentar ao usuário; registrar com question add --kind gate --gate spec e question answer --approve."}]
        return [{"do": cmd("transition --to breakdown")}]
    if phase == "breakdown":
        if not os.path.exists(os.path.join(ctx.spec_dir, "breakdown.json")):
            return [{"do": "Escrever breakdown.json, breakdown.md e, por task, task.md e contract.md; depois " + cmd("waves")}]
        if lean:
            return [{"do": cmd("ready breakdown") + " e, passando, " + cmd("transition --to plan") + " (sem gate próprio no modo enxuto)."}]
        if not approved(ctx, "breakdown"):
            return [{"do": "Gate do breakdown: " + cmd("ready breakdown") + "; apresentar ao usuário; registrar com --gate breakdown e --approve."}]
        return [{"do": cmd("transition --to plan")}]
    if phase == "plan":
        gate = wave_gate(ctx)
        if not approved(ctx, gate):
            what = "spec.md, contrato e plano, juntos" if lean else f"contratos e planos da onda {state.get('wave', 1)}"
            return [{"do": f"Escrever o plan.md de cada task da onda; {cmd('ready wave')}; gate de {what}: registrar com --gate {gate} e --approve."}]
        return [{"do": cmd("transition --to implement")}]
    if phase == "implement":
        if not state.get("destination"):
            hint = ctx.config.get("last_destination")
            return [{"do": "Perguntar o destino dos merges (A: branch da spec; B: direto na branch principal)"
                           + (f"; sugerir {hint}, a última escolha" if hint else "")
                           + "; registrar com question answer --set destination=A|B."}]
        tasks, graph = wave_tasks(ctx)
        flights = {(f["task"], f["type"]) for f in state.get("in_flight", [])}
        sequential = state.get("execution") == "sequential"
        active = 0
        statuses = {t: ctx.task_state(t) for t in tasks}
        for task in tasks:
            if statuses[task]["status"] in ACTIVE and statuses[task]["status"] != "verified":
                active += 1
        for task in tasks:
            status = statuses[task]["status"]
            rnd = statuses[task].get("round", 0)
            if status == "planned":
                if active >= int(ctx.config["max_parallel"]) or (sequential and active):
                    continue
                active += 1
                if not state.get("tasks", {}).get(task, {}).get("worktree"):
                    steps.append({"task": task, "do": cmd(f"worktree add --task {task}")})
                else:
                    steps.append({"task": task, "do": cmd(f"briefing --task {task} --type implement") + " e disparar o implementador com o briefing."})
            elif status in ("in-progress", "fixing"):
                if (task, "implement") in flights:
                    steps.append({"task": task, "do": f"Implementador da rodada {rnd} disparado. Se não houver retorno, siga 'reconcile' do status. Com o commit da rodada: " + cmd(f"transition --task {task} verifying --summary \"...\"")})
                else:
                    steps.append({"task": task, "do": cmd(f"briefing --task {task} --type implement") + " e disparar o implementador" + (" de correção com os achados." if status == "fixing" else ".")})
            elif status == "blocked":
                steps.append({"task": task, "do": "Responder a dúvida do implementador pelo spec.md, limites, decisões transversais, histórico ou contrato; se não bastarem, perguntar ao usuário. Registrar com question answer; a task volta ao status anterior e o mesmo briefing é disparado de novo."})
            elif status == "verifying":
                if (task, "verify") in flights:
                    steps.append({"task": task, "do": f"Verificador da rodada {rnd} disparado. Com o round-{rnd:02d}.md escrito: aceito → " + cmd(f"transition --task {task} verified") + "; rejeitado → " + cmd(f"transition --task {task} fixing")})
                elif sequential:
                    steps.append({"task": task, "do": cmd(f"briefing --task {task} --type verify") + "; entregar ao usuário o caminho do briefing para ele abrir uma sessão nova que o execute. Esta sessão não verifica."})
                else:
                    steps.append({"task": task, "do": cmd(f"briefing --task {task} --type verify") + " e disparar um verificador novo."})
            elif status == "verified":
                waiting = [d for d, _ in graph["deps"][task] if not state.get("tasks", {}).get(d, {}).get("merged")]
                earlier = [t for t in tasks[:tasks.index(task)] if not state.get("tasks", {}).get(t, {}).get("merged")]
                if waiting or earlier:
                    steps.append({"task": task, "do": f"Verificada; o merge espera {', '.join(waiting or earlier)} (ordem dos merges)."})
                elif state["tasks"][task].get("branch") == state.get("integration_branch"):
                    steps.append({"task": task, "do": "A task rodou na própria branch de integração: não há merge. Rode os cenários dela e os checks como regressão; depois " + cmd(f"transition --task {task} merged")})
                else:
                    steps.append({"task": task, "do": f"Fazer o merge de {state['tasks'][task].get('branch')} em {state.get('integration_branch')} seguindo o plano de integração do breakdown.md; depois " + cmd(f"transition --task {task} merged")})
        if steps:
            return steps
        if all(state.get("tasks", {}).get(t, {}).get("merged") for t in tasks):
            more = any(w["wave"] > state.get("wave", 1) for w in graph["waves"])
            return [{"do": cmd("transition --to plan") + " (próxima onda)." if more else cmd("transition --to integrate")}]
        return [{"do": "Nenhum passo deduzido: confira o status das tasks da onda."}]
    if phase == "integrate":
        if lean:
            if not os.path.exists(os.path.join(ctx.spec_dir, "report.md")):
                return [{"do": "Falta o report.md da spec, que no modo enxuto o verificador da task gera: " + cmd("report")}]
        else:
            unit = state.get("integration", {"status": "pending", "round": 0})
            flights = {(f["task"], f["type"]) for f in state.get("in_flight", [])}
            if unit["status"] == "pending":
                return [{"do": "Rodar documentação e changelog do fluxo de entrega do repositório na integração e commitar; depois " + cmd(f"briefing --task {INTEGRATION} --type verify") + " e disparar o verificador de integração."}]
            if unit["status"] == "verifying":
                if (INTEGRATION, "verify") in flights:
                    return [{"do": "Verificador de integração disparado. Com o round escrito: aceito → " + cmd(f"transition --task {INTEGRATION} verified") + "; rejeitado → " + cmd(f"transition --task {INTEGRATION} fixing")}]
                return [{"do": cmd(f"briefing --task {INTEGRATION} --type verify") + " e disparar um verificador de integração novo."}]
            if unit["status"] == "fixing":
                if (INTEGRATION, "implement") in flights:
                    return [{"do": "Correção na integração disparada. Com o commit: " + cmd(f"transition --task {INTEGRATION} verifying")}]
                return [{"do": cmd(f"briefing --task {INTEGRATION} --type implement") + " e disparar um implementador de correção na integração."}]
        if not approved(ctx, "final"):
            return [{"do": "Gate final: " + cmd("ready final") + "; apresentar o report.md da spec (o que revisar, lições) ao usuário; registrar com --gate final e --approve."}]
        return [{"do": cmd("transition --to done")}]
    return [{"do": "Spec entregue. A pasta dela fica congelada."}]


# ---------------------------------------------------------------- comandos

def refresh_context(ctx):
    path = os.path.join(ctx.main, MS, "context.md")
    rows = [f"**Spec ativa:** `{ctx.config.get('active') or '—'}`", "", "| Spec | Fase |", "|---|---|"]
    for name in list_specs(os.path.join(ctx.main, MS)):
        state = read_json(os.path.join(ctx.main, MS, name, "state.json"), {})
        rows.append(f"| `{name}` | {state.get('phase', '?')} |")
    body = "\n".join(rows)
    text = read(path)
    if text is None:
        template = read(os.path.join(SKILL_DIR, "templates", "context.md"), f"# Contexto\n\n{SPECS_START}\n{SPECS_END}\n")
        text = template
    updated = replace_block(text, SPECS_START, SPECS_END, body)
    write(path, updated if updated is not None else f"{SPECS_START}\n{body}\n{SPECS_END}\n\n{text}")


def cmd_init(args):
    here, main = here_root(), main_root()
    if here != main:
        raise Refusal(f"init roda na worktree principal ({main}), não numa worktree de task.")
    if not re.match(r"^[a-z0-9]+(-[a-z0-9]+)*$", args.slug):
        raise Refusal(f"slug {args.slug!r} inválido: use minúsculas, dígitos e hífens.")
    root = os.path.join(main, MS)
    config = read_json(os.path.join(root, "config.json"))
    created = config is None
    if created:
        if args.versioned is None:
            raise Refusal(f"primeira spec deste repositório: pergunte ao usuário se {MS}/ é versionada (recomendado: sim) e passe --versioned ou --no-versioned.",
                          valid=["--versioned", "--no-versioned"])
        config = json.loads(json.dumps(DEFAULT_CONFIG))
        config["versioned"] = args.versioned
        config["lang"] = args.lang
        if not args.versioned:
            ignore = os.path.join(main, ".gitignore")
            current = read(ignore, "")
            if MS + "/" not in current.split("\n"):
                write(ignore, current + ("" if current.endswith("\n") or not current else "\n") + MS + "/\n")
    number = max([int(n[:3]) for n in list_specs(root)] or [0]) + 1
    spec = f"{number:03d}-{args.slug}"
    config["active"] = spec
    write_json(os.path.join(root, "config.json"), config)
    worktree_ok = git("worktree", "list", cwd=main, check=False).returncode == 0
    state = {
        "spec": spec, "title": args.title or args.slug, "phase": "discover", "wave": 0, "lean": False,
        "destination": None, "integration_branch": None, "execution": "subagents" if worktree_ok else "sequential",
        "single_worktree": None, "approvals": {}, "tasks": {}, "in_flight": [],
        "start": git("rev-parse", "HEAD", cwd=main, check=False).stdout.strip() or None,
        "baseline": {"head": git("rev-parse", "HEAD", cwd=main, check=False).stdout.strip() or None,
                     "files": changed_outside(main)},
    }
    write_json(os.path.join(root, spec, "state.json"), state)
    ctx = Ctx(spec)
    entries = []
    if args.brief:
        entries.append({"id": "Q-001", "kind": "brief", "phase": "discover", "when": now(), "text": one_line(args.brief)})
    if created:
        # A pergunta vem antes de existir questions.md; o init a registra já respondida.
        entries.append({"id": f"Q-{len(entries) + 1:03d}", "kind": "pergunta", "phase": "discover", "when": now(),
                        "text": f"{MS}/ é versionada no git?", "options": "sim | não", "recommended": "sim",
                        "answer": "sim" if args.versioned else "não", "answered_at": now(), "impact": "config.json"})
    save_questions(questions_path(ctx), entries, spec)
    ctx.log("init", detail=args.slug)
    refresh_context(ctx)
    ctx.save()
    out({"ok": True, "spec": spec, "config_created": created, "versioned": config["versioned"],
         "python": sys.version.split()[0], "git_worktree": worktree_ok,
         "note": None if worktree_ok else "git sem worktree: as ondas rodam em sequência na worktree principal.",
         "next": ctx.state["next"], "reference": os.path.join(SKILL_DIR, REFERENCE["discover"])})


def reconcile(ctx):
    """Compara cada ação em in_flight com o git e diz o que fazer, sem repetir nada às cegas."""
    results, divergences = [], []
    merge_head = git("rev-parse", "-q", "--verify", "MERGE_HEAD", cwd=ctx.main, check=False)
    if merge_head.returncode == 0:
        divergences.append("há um merge em andamento na integração: leve o estado do merge ao usuário (git status).")
    for task, info in ctx.state.get("tasks", {}).items():
        if info.get("worktree") and not info.get("merged") and not os.path.isdir(info["worktree"]):
            divergences.append(f"a worktree registrada de {task} não existe mais: {info['worktree']}")
    for flight in ctx.state.get("in_flight", []):
        task, kind, rnd = flight["task"], flight["type"], flight["round"]
        item = dict(flight)
        cwd = ctx.task_cwd(task)
        if not os.path.isdir(cwd):
            item["action"] = "worktree ausente: divergência para o usuário."
            results.append(item)
            continue
        if kind == "implement":
            head = git("rev-parse", "HEAD", cwd=cwd)
            dirty = bool(changed_outside(cwd))
            status = ctx.task_state(task)["status"]
            item["git"] = {"head": head, "new_commit": head != flight["head"], "uncommitted": dirty}
            if status == "blocked":
                item["action"] = "implementador travado: responda a dúvida aberta da task (question list --task ... --open)."
            elif head != flight["head"] and not dirty:
                item["action"] = "o commit da rodada existe: grave o retorno com " + cmd(f"transition --task {task} verifying")
            else:
                item["action"] = f"sem commit da rodada: dispare de novo com o mesmo briefing ({flight['briefing']})."
        else:
            result, _ = round_result(ctx, task, rnd)
            item["round_file"] = result
            if result == "accepted":
                item["action"] = "veredito: aceito. " + cmd(f"transition --task {task} verified")
            elif result == "rejected":
                item["action"] = "veredito: rejeitado. " + cmd(f"transition --task {task} fixing")
            else:
                item["action"] = f"sem veredito completo: dispare de novo o verificador com o mesmo briefing ({flight['briefing']})."
        results.append(item)
    return results, divergences


def cmd_status(args):
    ctx = Ctx(args.spec)
    state = ctx.state
    flights, divergences = reconcile(ctx)
    tasks = []
    graph = None
    if os.path.exists(os.path.join(ctx.spec_dir, "breakdown.json")):
        try:
            graph = compute_waves(ctx)
        except Refusal as refusal:
            divergences.append(refusal.payload["error"])
    if graph:
        for task in graph["merge_order"]:
            try:
                data = ctx.task_state(task)
            except Refusal:
                data = {"status": "sem state.json (rode waves)"}
            info = state.get("tasks", {}).get(task, {})
            tasks.append({"id": task, "status": "merged" if info.get("merged") else data.get("status"),
                          "round": data.get("round", 0), "wave": graph["wave_of"][task], "lot": graph["lot_of"][task],
                          "worktree": info.get("worktree"), "branch": info.get("branch"),
                          "last_return": data.get("last_return")})
    violations = planning_violations(ctx) if state["phase"] in PLANNING_PHASES else []
    if ctx.at_integration:
        ctx.save()
    payload = {
        "ok": True, "spec": ctx.spec, "phase": state["phase"], "wave": state.get("wave"),
        "lean": state.get("lean"), "destination": state.get("destination"),
        "suggested_destination": ctx.config.get("last_destination"),
        "integration_branch": state.get("integration_branch"), "execution": state.get("execution"),
        "single_worktree": state.get("single_worktree"), "approvals": sorted(state.get("approvals", {})),
        "models": ctx.config.get("model"), "tasks": tasks, "integration": state.get("integration"),
        "in_flight": flights, "divergences": divergences,
        "open_questions": [{"id": q["id"], "task": q.get("task"), "text": q.get("text")} for q in open_questions(ctx)],
        "planning_violations": violations,
        "next": state.get("next") if ctx.at_integration else compute_next(ctx),
        "reference": os.path.join(SKILL_DIR, REFERENCE[state["phase"]]) if state["phase"] in REFERENCE else None,
        "spec_dir": ctx.spec_dir,
    }
    if violations:
        payload["warning"] = "de discover até plan nada muda fora de .mass-spec/: estes arquivos mudaram depois do início da spec."
    out(payload)


def apply_sets(ctx, pairs):
    applied = {}
    for pair in pairs or []:
        key, _, value = pair.partition("=")
        if key not in SET_KEYS:
            raise Refusal(f"--set {key}: chave desconhecida.", valid=sorted(SET_KEYS))
        allowed = SET_KEYS[key]
        if allowed and value not in allowed:
            raise Refusal(f"--set {key}={value}: valor inválido.", valid=allowed)
        if key in ("max_rounds", "scenario_cap", "max_parallel"):
            if not value.isdigit() or int(value) < 1:
                raise Refusal(f"--set {key}={value}: precisa ser um inteiro a partir de 1.")
            ctx.config[key] = int(value)
        elif key == "remove_worktree":
            ctx.config[key] = value == "true"
        elif key.startswith("model."):
            ctx.config["model"][key.split(".")[1]] = value or None
        elif key == "lean":
            lean = value == "true"
            if ctx.state.get("lean") and not lean:
                # Sair do modo enxuto: o que já foi aprovado continua valendo e o fluxo retoma no gate do breakdown.
                if "lean" in ctx.state["approvals"]:
                    ctx.state["approvals"]["spec"] = ctx.state["approvals"].pop("lean")
                if ctx.state["phase"] in ("plan", "implement"):
                    ctx.state["phase"] = "breakdown"
            ctx.state["lean"] = lean
        elif key == "destination":
            if ctx.state.get("integration_branch"):
                raise Refusal("o destino dos merges já foi usado para criar branches; não muda mais nesta spec.")
            ctx.state["destination"] = value
            ctx.config["last_destination"] = value
        else:
            ctx.state[key] = value
        applied[key] = value
    return applied


def cmd_question(args):
    ctx = Ctx(args.spec)
    task = getattr(args, "task", None)
    if args.action == "list":
        if task:
            ctx.check_task(task)
        entries = load_questions(questions_path(ctx, task))
        if args.open:
            entries = [q for q in entries if is_open(q)]
        out({"ok": True, "questions": entries})
    if args.action == "add":
        if task:
            ctx.check_task(task)
        elif not ctx.at_integration:
            raise Refusal("numa worktree de task, toda pergunta leva --task <id>.")
        if args.kind == "gate" and not args.gate:
            raise Refusal("uma pergunta de gate leva --gate.", valid=["spec", "breakdown", "lean", "wave-N", "final"])
        if args.set and args.kind not in ("instrucao", "decisao"):
            raise Refusal("--set no add só vale para instrucao e decisao; numa pergunta, o --set vai no answer.")
        if args.set and not ctx.at_integration:
            raise Refusal("--set só roda na integração.")
        path = questions_path(ctx, task)
        entries = load_questions(path)
        text = one_line(args.text)
        for entry in entries:
            if entry.get("text") == text and entry["kind"] == args.kind:
                out({"ok": True, "existing": True, "question": entry,
                     "note": "esta entrada já existe: pergunta respondida não se repete."})
        prefix = f"Q-{task[:2]}-" if task else "Q-"
        entry = {"id": f"{prefix}{len(entries) + 1:03d}", "kind": args.kind, "phase": ctx.state["phase"],
                 "when": now(), "text": text}
        if args.options:
            entry["options"] = one_line(args.options)
        if args.recommended:
            entry["recommended"] = one_line(args.recommended)
        if args.gate:
            entry["gate"] = args.gate
        if args.impact:
            entry["impact"] = one_line(args.impact)
        if args.kind in ("pergunta", "gate"):
            entry["answer"] = PENDING
        if args.blocking:
            entry["blocking"] = "sim"
        if args.set:
            entry["set"] = ", ".join(args.set)
            apply_sets(ctx, args.set)
            ctx.save_config()
        entries.append(entry)
        save_questions(path, entries, f"{ctx.spec}" + (f" / {task}" if task else ""))
        if args.blocking and task:
            data = ctx.task_state(task)
            if data["status"] in ("in-progress", "fixing"):
                data["blocked_from"] = data["status"]
                data["status"] = "blocked"
                ctx.save_task(task, data)
        ctx.log("decision" if args.kind == "decisao" else "question", task=task, detail=f"{entry['id']} ({args.kind})")
        if ctx.at_integration:
            ctx.save()
        out({"ok": True, "question": entry})
    # answer
    match = re.match(r"^Q-(\d{2})-\d+$", args.id)
    task = None
    if match:
        task = next((t for t in ctx.task_ids() if t.startswith(match.group(1) + "-")), None)
    path = questions_path(ctx, task)
    entries = load_questions(path)
    entry = next((q for q in entries if q["id"] == args.id), None)
    if entry is None:
        raise Refusal(f"{args.id} não existe.", valid=[q["id"] for q in entries])
    if entry["kind"] not in ("pergunta", "gate"):
        raise Refusal(f"{args.id} é do tipo {entry['kind']} e não tem resposta.")
    if not ctx.at_integration:
        raise Refusal("respostas são registradas pelo orquestrador, na integração.")
    answer = one_line(args.answer)
    if entry.get("answer") not in (None, PENDING) and entry["answer"] != answer and not args.replace:
        raise Refusal(f"{args.id} já tem a resposta {entry['answer']!r}, diferente desta. Aponte a contradição ao usuário; se ele confirmar a nova, repita com --replace.")
    if args.approve and entry["kind"] != "gate":
        raise Refusal(f"--approve só vale para pergunta de gate; {args.id} é {entry['kind']}.")
    entry["answer"] = answer
    entry["answered_at"] = now()
    if args.impact:
        entry["impact"] = one_line(args.impact)
    applied = apply_sets(ctx, args.set)
    if applied:
        entry["set"] = ", ".join(args.set)
        ctx.save_config()
    if args.approve:
        ctx.state.setdefault("approvals", {})[entry["gate"]] = {"question": entry["id"], "at": now()}
        ctx.log("approve", detail=entry["gate"])
    save_questions(path, entries, f"{ctx.spec}" + (f" / {task}" if task else ""))
    unblocked = None
    if task:
        data = ctx.task_state(task)
        still = [q for q in entries if is_open(q) and q.get("blocking")]
        if data["status"] == "blocked" and not still:
            data["status"] = data.pop("blocked_from", "in-progress")
            ctx.save_task(task, data)
            unblocked = data["status"]
    ctx.log("answer", task=task, detail=f"{entry['id']}" + (f" set {entry.get('set')}" if applied else ""))
    ctx.save()
    out({"ok": True, "question": entry, "applied": applied, "approved": entry.get("gate") if args.approve else None,
         "task_unblocked_to": unblocked, "next": ctx.state["next"]})


def run_ready(ctx, what):
    problems, warnings = [], []
    state = ctx.state
    if what == "spec":
        problems, warnings = validate(ctx, "spec")
    if what in ("breakdown", "wave", "dispatch"):
        problems, warnings = validate(ctx, "all")
        if not problems:
            graph = compute_waves(ctx)
            text = read(os.path.join(ctx.spec_dir, "breakdown.md"))
            if text is None:
                problems.append("falta breakdown.md.")
            elif replace_block(text, GRAPH_START, GRAPH_END, graph_table(ctx, graph)) != text:
                problems.append("a tabela do grafo no breakdown.md está desatualizada ou sem os marcadores: rode waves.")
            for title in ("Decisões transversais", "Plano de integração", "Evidências previstas"):
                if text is not None and section(text, title) is None:
                    problems.append(f"breakdown.md: falta a seção '## {title}'.")
    context = read(os.path.join(ctx.main, MS, "context.md"), "")
    if what in ("wave", "dispatch") and not content(section(context, "Convenções")):
        warnings.append("context.md: a seção '## Convenções' está vazia ou não existe: as convenções gerais de cada área "
                        "moram lá, uma vez; o plan.md cita só as da task.")
    if what in ("wave", "dispatch") and not problems:
        tasks, _ = wave_tasks(ctx, max(state.get("wave", 1), 1))
        for task in tasks:
            plan = read(os.path.join(ctx.spec_dir, "tasks", task, "plan.md"))
            if plan is None and not state.get("tasks", {}).get(task, {}).get("worktree"):
                problems.append(f"{task}: falta plan.md.")
            elif plan is not None:
                for title in ("Passos", "Convenções", "Ações ⚠️ previstas"):
                    if section(plan, title) is None:
                        problems.append(f"{task}/plan.md: falta a seção '## {title}'.")

    if what == "dispatch" and not problems:
        gate = wave_gate(ctx)
        if not approved(ctx, gate):
            problems.append(f"o gate {gate} não está aprovado.")
        if not state.get("destination"):
            problems.append("o destino dos merges não está definido (--set destination=A|B).")
        if not content(section(context, "Checks")):
            problems.append("context.md: a seção '## Checks' está vazia: descubra os checks do repositório antes de disparar.")
    if what == "final":
        for task in ctx.task_ids():
            if not state.get("tasks", {}).get(task, {}).get("merged"):
                problems.append(f"{task} não está merged.")
        if state.get("in_flight"):
            problems.append("há ações em in_flight.")
        if not state.get("lean") and state.get("integration", {}).get("status") != "verified":
            problems.append("o verificador de integração ainda não aceitou.")
        report = read(os.path.join(ctx.spec_dir, "report.md"))
        if report is None:
            problems.append("falta o report.md da spec.")
        else:
            for scenario in ctx.scenarios_of(INTEGRATION):
                if scenario not in report:
                    problems.append(f"o report.md da spec não cita {scenario}.")
            for title in ("O que revisar", "Lições"):
                if section(report, title) is None:
                    problems.append(f"report.md: falta a seção '## {title}'.")
        if open_questions(ctx):
            problems.append("há perguntas sem resposta.")
    if state["phase"] in PLANNING_PHASES:
        for path in planning_violations(ctx):
            problems.append(f"mudou fora de {MS}/ durante o planejamento: {path}")
    return problems, warnings


def cmd_validate(args):
    ctx = Ctx(args.spec)
    scope = args.scope or ("spec" if ctx.state["phase"] in ("discover", "specify") else "all")
    errors, warnings = validate(ctx, scope)
    out({"ok": not errors, "scope": scope, "errors": errors, "warnings": warnings}, 1 if errors else 0)


def cmd_ready(args):
    ctx = Ctx(args.spec)
    problems, warnings = run_ready(ctx, args.what)
    out({"ok": not problems, "ready": args.what, "problems": problems, "warnings": warnings}, 1 if problems else 0)


def cmd_waves(args):
    ctx = Ctx(args.spec)
    graph = compute_waves(ctx)
    created = []
    for task in graph["merge_order"]:
        path = os.path.join(ctx.spec_dir, "tasks", task, "state.json")
        if not os.path.exists(path) and not ctx.state.get("tasks", {}).get(task, {}).get("worktree"):
            write_json(path, {"task": task, "status": "pending", "round": 0, "commits": {}, "proposals": []})
            created.append(task)
    table = graph_table(ctx, graph)
    path = os.path.join(ctx.spec_dir, "breakdown.md")
    text = read(path)
    written = False
    if text is not None:
        updated = replace_block(text, GRAPH_START, GRAPH_END, table)
        if updated is None:
            raise Refusal(f"breakdown.md não tem os marcadores {GRAPH_START} e {GRAPH_END}: copie-os do template, na seção Grafo.")
        write(path, updated)
        written = True
    overlaps = []
    areas = {t["id"]: set(t.get("areas", [])) for t in ctx.breakdown()["tasks"]}
    for wave in graph["waves"]:
        for i, first in enumerate(wave["tasks"]):
            for second in wave["tasks"][i + 1:]:
                shared = sorted(areas[first] & areas[second])
                if shared:
                    overlaps.append({"wave": wave["wave"], "tasks": [first, second], "areas": shared})
    ctx.save()
    out({"ok": True, "waves": graph["waves"], "merge_order": graph["merge_order"], "table_written": written,
         "task_states_created": created, "same_wave_shared_areas": overlaps,
         "note": None if written else "breakdown.md ainda não existe: a tabela será gravada quando ele existir; rode waves de novo."})


def all_tasks_at(ctx, tasks, status):
    return all(ctx.task_state(t)["status"] == status for t in tasks)


def cmd_transition(args):
    ctx = Ctx(args.spec)
    if not ctx.at_integration:
        raise Refusal("transition roda só na integração (worktree principal); numa worktree de task, o implementador usa question add --blocking.")
    state = ctx.state
    if args.to_spec:
        target, phase = args.to_spec, state["phase"]
        allowed = {"discover": ["specify"], "specify": ["breakdown"], "breakdown": ["plan"], "plan": ["implement"],
                   "implement": ["plan", "integrate"], "integrate": ["done"], "done": []}[phase]
        if target not in allowed:
            raise Refusal(f"transição {phase} → {target} inválida. De {phase}: {', '.join(allowed) or 'nenhuma'}", valid=allowed)
        lean = state.get("lean")
        if target == "specify":
            if not content(section(read(os.path.join(ctx.main, MS, "context.md"), ""), "Descoberta")):
                raise Refusal("context.md: a seção '## Descoberta' está vazia: grave a descoberta antes de seguir.")
        elif target == "breakdown":
            problems, _ = run_ready(ctx, "spec")
            if problems:
                raise Refusal("o spec.md não está pronto.", problems=problems)
            if not lean and not approved(ctx, "spec"):
                raise Refusal("o gate spec não está aprovado (question add --kind gate --gate spec; question answer --approve).")
        elif target == "plan" and phase == "breakdown":
            problems, _ = run_ready(ctx, "breakdown")
            if problems:
                raise Refusal("o breakdown não está pronto.", problems=problems)
            if not lean and not approved(ctx, "breakdown"):
                raise Refusal("o gate breakdown não está aprovado.")
            for task in ctx.task_ids():
                data = ctx.task_state(task)
                if data["status"] == "pending":
                    data["status"] = "contracted"
                    ctx.save_task(task, data)
            state["wave"] = 1
        elif target == "plan":
            tasks, graph = wave_tasks(ctx)
            if not all(state["tasks"].get(t, {}).get("merged") for t in tasks):
                raise Refusal(f"a onda {state['wave']} ainda tem task sem merge.")
            if state["wave"] >= len(graph["waves"]):
                raise Refusal("não há outra onda: a próxima fase é integrate.", valid=["integrate"])
            state["wave"] += 1
            # O código da onda anterior já está na integração: o planejamento da próxima parte daqui.
            state["baseline"] = {"head": git("rev-parse", "HEAD", cwd=ctx.main), "files": changed_outside(ctx.main)}
        elif target == "implement":
            problems, _ = run_ready(ctx, "wave")
            if problems:
                raise Refusal("a onda não está pronta.", problems=problems)
            gate = wave_gate(ctx)
            if not approved(ctx, gate):
                raise Refusal(f"o gate {gate} não está aprovado.")
            for task in wave_tasks(ctx)[0]:
                data = ctx.task_state(task)
                if data["status"] == "contracted":
                    data["status"] = "planned"
                    ctx.save_task(task, data)
        elif target == "integrate":
            missing = [t for t in ctx.task_ids() if not state["tasks"].get(t, {}).get("merged")]
            if missing:
                raise Refusal(f"tasks sem merge: {', '.join(missing)}")
            state["integration"] = {"status": "pending", "round": 0, "commits": {}}
        elif target == "done":
            problems, _ = run_ready(ctx, "final")
            if problems:
                raise Refusal("a entrega não está pronta.", problems=problems)
            if not approved(ctx, "final"):
                raise Refusal("o gate final não está aprovado.")
        state["phase"] = target
        ctx.log("transition", detail=f"spec {phase} → {target}" + (f" (onda {state['wave']})" if target in ("plan", "implement") else ""))
        ctx.save()
        refresh_context(ctx)
        if target not in PLANNING_PHASES and state.get("integration_branch"):
            commit_records(ctx, ctx.main, f"{ctx.spec} {target}")
        out({"ok": True, "phase": target, "wave": state.get("wave"), "next": state["next"],
             "reference": os.path.join(SKILL_DIR, REFERENCE[target]) if target in REFERENCE else None})

    task, target = args.task, args.status
    if task != INTEGRATION:
        ctx.check_task(task)
    data = ctx.task_state(task)
    status = "merged" if state.get("tasks", {}).get(task, {}).get("merged") else data["status"]
    allowed = TASK_TRANSITIONS.get(status, []) if task != INTEGRATION else {
        "pending": [], "verifying": ["fixing", "verified"], "fixing": ["verifying"], "verified": []}[status]
    if target not in allowed:
        hint = ""
        if target == "in-progress" and status == "planned":
            hint = " Quem leva planned → in-progress é o comando briefing, ao disparar."
        raise Refusal(f"transição {status} → {target} inválida. De {status}: {', '.join(allowed) or 'nenhuma'}.{hint}", valid=allowed)
    cwd = ctx.task_cwd(task)
    rnd = data.get("round", 0)
    flights = state.setdefault("in_flight", [])

    def land(kind):
        state["in_flight"] = [f for f in flights if not (f["task"] == task and f["type"] == kind)]

    if target in ("contracted", "planned"):
        raise Refusal(f"{target} é aplicado pela transição da spec (transition --to plan|implement), depois do gate.")
    if target == "blocked":
        raise Refusal("blocked é marcado por question add --task <id> --blocking.")
    if target in ("in-progress", "fixing") and status == "blocked":
        raise Refusal("a task destrava quando a dúvida é respondida: question answer <id>.")
    if target == "verifying":
        flight = next((f for f in flights if f["task"] == task and f["type"] == "implement"), None)
        commit = args.commit or git("rev-parse", "HEAD", cwd=cwd)
        if changed_outside(cwd):
            raise Refusal(f"há mudanças não commitadas em {cwd}: a rodada termina em commit.", files=sorted(changed_outside(cwd)))
        if flight and commit == flight["head"]:
            raise Refusal("não há commit novo desde o disparo: a rodada termina em commit.")
        data.setdefault("commits", {})[str(rnd)] = commit
        data["last_return"] = one_line(args.summary) if args.summary else data.get("last_return")
        land("implement")
        ctx.log("return", task=task, round=rnd, commit=commit, detail="implement")
    elif target == "fixing":
        result, verdicts = round_result(ctx, task, rnd)
        if result != "rejected":
            raise Refusal(f"o round-{rnd:02d}.md está {result}; fixing exige um veredito rejeitado e completo.",
                          valid=["missing: redispare o verificador", "accepted: transition verified"])
        if rnd >= int(ctx.config["max_rounds"]) and not args.decision:
            raise Refusal(f"limite de {ctx.config['max_rounds']} rodadas atingido: leve os achados ao usuário (seguir corrigindo, mudar o cenário ou aceitar como está) "
                          "e, se ele mandar seguir, repita com --decision <id da pergunta respondida>.")
        if args.decision:
            require_answered(ctx, task, args.decision)
        land("verify")
        ctx.log("return", task=task, round=rnd, commit=data.get("commits", {}).get(str(rnd)), detail="verify rejected: " + ", ".join(k for k, v in verdicts.items() if v != "atendido"))
        data["round"] = rnd + 1
    elif target == "verified":
        result, verdicts = round_result(ctx, task, rnd)
        commit = data.get("commits", {}).get(str(rnd))
        if args.accepted:
            require_answered(ctx, task, args.accepted)
            data["accepted_by"] = args.accepted
            if not os.path.exists(os.path.join(ctx.task_dir(task), "report.md")):
                write_report(ctx, task)
        else:
            if result != "accepted":
                raise Refusal(f"o round-{rnd:02d}.md está {result}; verified exige todos os cenários atendidos "
                              "(ou a aceitação do usuário: --accepted <id da pergunta respondida>).", verdicts=verdicts)
            evidence = evidence_files(ctx, task)
            missing = []
            for scenario in ctx.scenarios_of(task):
                good = [e for e in evidence.get(scenario, []) if e["commit"] == commit and e["exit_code"] in ("0", "anexo")]
                if not good:
                    missing.append(scenario)
            if missing:
                raise Refusal(f"cenário sem evidência é não atendido: falta evidência executada no commit {commit} para {', '.join(missing)} "
                              "(comando evidence, com saída 0). Redispare o verificador com o mesmo briefing.", evidence=evidence)
            if not os.path.exists(os.path.join(ctx.task_dir(task), "report.md")):
                raise Refusal("falta o report.md: redispare o verificador com o mesmo briefing.")
        land("verify")
        ctx.log("return", task=task, round=rnd, commit=commit, detail="verify accepted" + (f" by user {args.accepted}" if args.accepted else ""))
    elif target == "merged":
        info = state["tasks"].get(task, {})
        waiting = [d for d, _ in compute_waves(ctx)["deps"][task] if not state["tasks"].get(d, {}).get("merged")]
        if waiting:
            raise Refusal(f"a ordem dos merges é topológica: {task} espera {', '.join(waiting)}.")
        branch, target_branch = info.get("branch"), state.get("integration_branch")
        if git("merge-base", "--is-ancestor", branch, target_branch, cwd=ctx.main, check=False).returncode != 0:
            raise Refusal(f"{branch} ainda não está em {target_branch}: faça o merge antes.")
        info["merged"] = True
        merged_dir = os.path.join(ctx.spec_dir, "tasks", task)
        if not os.path.exists(os.path.join(merged_dir, "report.md")):
            info["merged"] = False
            raise Refusal(f"o report.md de {task} não chegou à integração: confira se a branch da task tem o commit dos registros.")
        data = read_json(os.path.join(merged_dir, "state.json"))
        ctx.log("merge", task=task, commit=git("rev-parse", "HEAD", cwd=ctx.main), detail=f"{branch} → {target_branch}")
    data["status"] = target
    ctx.save_task(task, data)
    ctx.save()
    if target == "verified":
        commit_records(ctx, cwd, f"record {task} verification")
    if target == "merged":
        commit_records(ctx, ctx.main, f"record {task} merge")
    out({"ok": True, "task": task, "status": target, "round": data.get("round", 0), "next": state["next"]})


def require_answered(ctx, task, question_id):
    entries = load_questions(questions_path(ctx)) + (load_questions(questions_path(ctx, task)) if task != INTEGRATION else [])
    entry = next((q for q in entries if q["id"] == question_id), None)
    if entry is None or entry.get("answer") in (None, PENDING):
        raise Refusal(f"{question_id} não é uma pergunta respondida: registre a decisão do usuário antes (question add; question answer).")


def cmd_worktree(args):
    ctx = Ctx(args.spec)
    if not ctx.at_integration:
        raise Refusal("worktree roda só na worktree principal.")
    state, task = ctx.state, args.task
    ctx.check_task(task)
    info = state.setdefault("tasks", {}).setdefault(task, {})
    names = {"spec": ctx.spec, "task": task, "repo": os.path.basename(ctx.main)}
    if args.action == "remove":
        if not info.get("merged"):
            raise Refusal(f"{task} ainda não está merged: a worktree só sai depois do merge.")
        path = info.get("worktree")
        if path and path != ctx.main and os.path.isdir(path):
            git("worktree", "remove", "--force", path, cwd=ctx.main)
        if info.get("branch") and info["branch"] != state.get("integration_branch"):
            git("branch", "-d", info["branch"], cwd=ctx.main, check=False)
        ctx.log("worktree", task=task, detail="remove")
        ctx.save()
        out({"ok": True, "removed": path})
    if state["phase"] != "implement":
        raise Refusal(f"worktrees são criadas na fase implement; a spec está em {state['phase']}.")
    problems, _ = run_ready(ctx, "dispatch")
    if problems:
        raise Refusal("a onda não está pronta para disparar.", problems=problems)
    tasks, _ = wave_tasks(ctx)
    if task not in tasks:
        raise Refusal(f"{task} não é da onda {state['wave']}.", valid=tasks)
    if info.get("worktree"):
        out({"ok": True, "existing": True, **info})
    in_main = False
    if state.get("execution") == "sequential":
        in_main = True
    elif len(tasks) == 1:
        if not state.get("single_worktree"):
            raise Refusal("onda de uma task só: pergunte ao usuário se ela roda numa worktree própria ou na worktree principal "
                          "(sugira a principal) e registre com question answer --set single_worktree=own|main.", valid=["own", "main"])
        in_main = state["single_worktree"] == "main"
    if not state.get("integration_branch"):
        current = git("rev-parse", "--abbrev-ref", "HEAD", cwd=ctx.main)
        if state["destination"] == "A":
            branch = ctx.config["spec_branch"].format(**names)
            if current != branch:
                exists = git("rev-parse", "-q", "--verify", f"refs/heads/{branch}", cwd=ctx.main, check=False).returncode == 0
                git("switch", *([] if exists else ["-c"]), branch, cwd=ctx.main)
            state["integration_branch"] = branch
        else:
            state["integration_branch"] = current
        ctx.save()
    commit_records(ctx, ctx.main, f"plan {ctx.spec} wave {state['wave']}")
    base = git("rev-parse", "HEAD", cwd=ctx.main)
    branch = ctx.config["task_branch"].format(**names)
    if in_main:
        path = ctx.main
        if state["destination"] == "A":
            branch = state["integration_branch"]
        else:
            git("switch", "-c", branch, cwd=ctx.main)
    else:
        path = os.path.realpath(os.path.join(ctx.main, ctx.config["worktree_dir"].format(**names)))
        has_branch = git("rev-parse", "-q", "--verify", f"refs/heads/{branch}", cwd=ctx.main, check=False).returncode == 0
        if os.path.isdir(path) and has_branch:
            base = git("merge-base", branch, state["integration_branch"], cwd=ctx.main)
        else:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            git("worktree", "add", "-q", *(["-b"] if not has_branch else []), *([branch, path] if not has_branch else [path, branch]), cwd=ctx.main)
    info.update({"worktree": path, "branch": branch, "base": base, "merged": False})
    ctx.log("worktree", task=task, commit=base, detail=f"add {path} ({branch})")
    ctx.save()
    out({"ok": True, **info, "integration_branch": state["integration_branch"], "next": state["next"]})


def reading_list(ctx, task, kind, scenarios):
    """O que o subagente lê antes de começar: as pastas, e depois arquivo e seção de cada fonte. O briefing aponta, não copia."""
    verify = kind == "verify"
    folders = [f"- Pasta da spec: `{ctx.spec_dir}`", f"- Contexto do repositório: `{os.path.join(ctx.main, MS, 'context.md')}`"]
    shared = ["`spec.md`, seção **Limites**" + ("." if verify else " e seção **Domínio e armadilhas**."),
              "`breakdown.md`, seção **Decisões transversais**.",
              "`context.md`: seção **Checks**" + ("" if verify else ", seção **Passos de qualidade**") +
              " e, na seção **Convenções**, as áreas que a unidade toca."]
    if task == INTEGRATION:
        items = ["`spec.md`, seção **Cenários**: todos. A unidade é a integração inteira.",
                 "`tasks/<task>/contract.md`, na pasta da spec: os contratos que os cenários exercitam.",
                 "`tasks/<task>/plan.md`, na pasta da spec, seções **Convenções** e **Ações ⚠️ previstas** de cada task. "
                 "A integração não tem plano próprio" + ("." if verify else ": a correção segue os achados.")]
    else:
        folders.insert(1, f"- Pasta da task: `{ctx.task_dir(task)}`")
        titles = {s["id"]: s["title"] for s in ctx.spec_scenarios()}
        named = "; ".join(f"{s} ({titles.get(s, '?')})" for s in scenarios)
        items = ["`task.md`, na pasta da task: a entrega, as dependências e os limites.",
                 f"`spec.md`, seção **Cenários**, só os desta task: {named}.",
                 "`contract.md`, na pasta da task: o que ela expõe e consome. O contrato de outra task citado ali "
                 "está em `tasks/<task>/contract.md`, na pasta da spec.",
                 "`plan.md`, na pasta da task" + (": seções **Convenções** e **Ações ⚠️ previstas**." if verify else ", inteiro.")]
    numbered = [f"{n}. {item}" for n, item in enumerate(items + shared, 1)]
    return "\n".join(folders + ["", "`spec.md` e `breakdown.md` ficam na pasta da spec.", ""] + numbered)


def fill(template, values):
    return re.sub(r"\{\{(\w+)\}\}", lambda m: str(values.get(m.group(1), "")), template)


def cmd_briefing(args):
    ctx = Ctx(args.spec)
    if not ctx.at_integration:
        raise Refusal("briefing roda só na integração.")
    state, task, kind = ctx.state, args.task, args.type
    integration = task == INTEGRATION
    if integration:
        if state["phase"] != "integrate" or state.get("lean"):
            raise Refusal("o briefing de integração existe só na fase integrate, fora do modo enxuto.")
    else:
        ctx.check_task(task)
        if state["phase"] != "implement":
            raise Refusal(f"briefings de task são gerados na fase implement; a spec está em {state['phase']}.")
        if not state.get("tasks", {}).get(task, {}).get("worktree"):
            raise Refusal(f"{task} ainda não tem pasta de trabalho: " + cmd(f"worktree add --task {task}"))
    data = ctx.task_state(task)
    status = data["status"]
    wanted = {"implement": ["planned", "in-progress", "fixing"], "verify": ["verifying"] + (["pending"] if integration else [])}[kind]
    if integration and kind == "implement":
        wanted = ["fixing"]
    if status not in wanted:
        raise Refusal(f"briefing {kind} exige a task em {' ou '.join(wanted)}; {task} está em {status}.", valid=wanted)
    cwd = ctx.task_cwd(task)
    flights = state.setdefault("in_flight", [])
    if status == "planned":
        active = sum(1 for t in wave_tasks(ctx)[0] if t != task and ctx.task_state(t)["status"] in ("in-progress", "fixing", "blocked", "verifying"))
        if active >= int(ctx.config["max_parallel"]):
            raise Refusal(f"o lote já tem {active} tasks rodando (max_parallel={ctx.config['max_parallel']}): espere uma terminar.")
        data["status"], data["round"] = "in-progress", 1
    if integration and status == "pending":
        data["status"], data["round"] = "verifying", 1
        data["commits"]["1"] = git("rev-parse", "HEAD", cwd=cwd)
    rnd = data["round"]
    folder = ctx.task_dir(task)
    path = os.path.join(folder, "briefings", f"{kind}-round-{rnd:02d}.md")
    existing = next((f for f in flights if f["task"] == task and f["type"] == kind and f["round"] == rnd), None)
    if existing and os.path.exists(path):
        ctx.log("redispatch", task=task, round=rnd, detail=kind)
        out({"ok": True, "existing": True, "briefing": path, "cwd": cwd, "model": ctx.config["model"].get("implementer" if kind == "implement" else "verifier"),
             "note": "mesma rodada: o briefing não muda; dispare de novo com ele."})
    commit = data.get("commits", {}).get(str(rnd))
    base = state["tasks"][task]["base"] if not integration else state.get("start")
    decisions = [q for q in load_questions(questions_path(ctx)) + ([] if integration else load_questions(questions_path(ctx, task)))
                 if q["kind"] in ("decisao", "instrucao") or (q.get("answer") not in (None, PENDING) and q["kind"] == "pergunta" and q["phase"] in ("implement", "integrate"))]
    lean = bool(state.get("lean"))
    scenarios = ctx.scenarios_of(task)
    values = {
        "spec": ctx.spec, "task": task, "round": f"{rnd:02d}", "cwd": cwd, "task_dir": folder,
        "cli": f"python3 {SELF}", "commit": commit or "", "base": base or "",
        "reading": reading_list(ctx, task, kind, scenarios),
        "sources_commit": git("rev-parse", "HEAD", cwd=ctx.main),
        "findings": (f"Leia `{round_file(ctx, task, rnd - 1)}`: a seção **Achados** é o que esta rodada corrige."
                     if kind == "implement" and (rnd > 1 or integration) else "Primeira rodada: não há achados."),
        "decisions": "\n".join(f"- {q['id']} ({q['kind']}): {q.get('text', '')}" + (f" → {q['answer']}" if q.get("answer") else "") for q in decisions) or "Nenhuma.",
        "scenarios": ", ".join(scenarios),
        "verdict_lines": "\n".join(f"- {s}: atendido | não atendido | parcial" for s in scenarios),
        "round_file": round_file(ctx, task, rnd),
        "docs_rule": ("Rode também os passos de documentação e changelog do fluxo de entrega do repositório, nesta rodada."
                      if lean else "Deixe documentação geral e changelog como estão: rodam uma vez, depois dos merges."),
        "report_cmd": f"python3 {SELF} report" + ("" if integration else f" --task {task}"),
        "spec_report_rule": ("Esta é a única task da spec: gere também o relatório da spec com "
                             f"`python3 {SELF} report` e preencha **O que revisar** e **Lições**."
                             if lean and not integration else
                             "Preencha também **O que revisar** e **Lições**." if integration else ""),
        "docs_check": ("- Documentação e changelog que o fluxo de entrega do repositório pede foram atualizados."
                       if lean or integration else ""),
    }
    template = read(os.path.join(SKILL_DIR, "templates", "briefings", f"{kind}.md"))
    if template is None:
        raise Refusal(f"falta o template templates/briefings/{kind}.md na skill.")
    write(path, fill(template, values))
    head = git("rev-parse", "HEAD", cwd=cwd)
    state["in_flight"] = [f for f in flights if not (f["task"] == task and f["type"] == kind)]
    state["in_flight"].append({"type": kind, "task": task, "round": rnd, "head": head, "briefing": path, "at": now()})
    ctx.save_task(task, data)
    ctx.log("dispatch", task=task, round=rnd, commit=head, detail=kind)
    ctx.save()
    out({"ok": True, "briefing": path, "cwd": cwd, "round": rnd,
         "model": ctx.config["model"].get("implementer" if kind == "implement" else "verifier"),
         "dispatch": f"Dispare um subagente novo, com a pasta de trabalho {cwd}, cuja instrução inteira é: 'Leia e execute {path}'."
                     if state.get("execution") != "sequential" else
                     (f"Sem subagentes: execute você mesmo {path}." if kind == "implement" else
                      f"Sem subagentes: peça ao usuário que abra uma sessão nova em {cwd} com a instrução 'Leia e execute {path}'. Esta sessão não verifica.")})


def cmd_evidence(args):
    ctx = Ctx(args.spec)
    task = args.task
    if task != INTEGRATION:
        ctx.check_task(task)
    scenarios = ctx.scenarios_of(task)
    if args.scenario not in scenarios:
        raise Refusal(f"{args.scenario} não pertence a {task}.", valid=scenarios)
    cwd = os.getcwd()
    dirty = changed_outside(here_root())
    if dirty:
        raise Refusal("evidência é presa a um commit, e há mudanças não commitadas fora de .mass-spec/.", files=sorted(dirty))
    commit = git("rev-parse", "HEAD")
    folder = os.path.join(ctx.task_dir(task), "evidence")
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, f"{args.scenario}.md")
    text = read(path) or f"# Evidência {args.scenario}\n"
    runs = parse_evidence(text)
    number = len(runs) + 1
    lines = []
    # Commit e pasta abrem a rodada uma vez; cada execução do mesmo commit entra embaixo.
    new_round = not runs or runs[-1]["commit"] != commit
    if new_round:
        lines += ["", f"## Commit {commit}", "", f"- **Pasta:** {cwd}"]
    lines += ["", f"### Execução {number}", "", f"- **Data:** {now()}"]
    if not new_round and runs[-1]["folder"] != cwd:
        lines.append(f"- **Pasta:** {cwd}")
    output = []
    if args.attach:
        if not os.path.isfile(args.attach):
            raise Refusal(f"arquivo {args.attach} não existe.")
        copied = f"{args.scenario}-{number:02d}-{os.path.basename(args.attach)}"
        shutil.copyfile(args.attach, os.path.join(folder, copied))
        lines += [f"- **Anexo:** {copied}", "- **Código de saída:** anexo"]
        code = "anexo"
    else:
        if not args.cmdline:
            raise Refusal("passe o comando depois de --, ou --attach <arquivo>.")
        # Um argumento só é uma linha de shell; vários são um comando já separado, e as aspas de cada um se preservam.
        command = args.cmdline[0] if len(args.cmdline) == 1 else shlex.join(args.cmdline)
        proc = subprocess.run(command, shell=True, capture_output=True, text=True, cwd=cwd)
        printed = (proc.stdout + proc.stderr)
        if len(printed) > EVIDENCE_MAX_CHARS:
            printed = printed[:EVIDENCE_MAX_CHARS] + "\n[saída cortada]"
        code = proc.returncode
        # A cerca é mais longa que qualquer sequência de crases da saída: a leitura do arquivo não confunde saída com campo.
        fence = "`" * max(3, 1 + max((len(m) for m in re.findall(r"`+", printed)), default=0))
        lines += [f"- **Comando:** `{command}`", f"- **Código de saída:** {code}"]
        output = ["", f"{fence}text", printed.rstrip(), fence]
    if args.note:
        lines.append(f"- **Nota:** {one_line(args.note)}")
    lines += output
    write(path, text.rstrip("\n") + "\n" + "\n".join(lines) + "\n")
    out({"ok": True, "file": path, "run": number, "commit": commit, "exit_code": code,
         "passed": code in (0, "anexo")})


def write_report(ctx, task):
    data = ctx.task_state(task)
    rnd = data.get("round", 0)
    _, verdicts = round_result(ctx, task, rnd)
    evidence = evidence_files(ctx, task)
    spec_scenarios = {s["id"]: s for s in ctx.spec_scenarios()}
    rows = ["| Cenário | Título | Teste que o cobre | Resultado | Evidência |", "|---|---|---|---|---|"]
    for scenario in ctx.scenarios_of(task):
        files = evidence_link(scenario, evidence.get(scenario))
        result = verdicts.get(scenario, "—")
        if data.get("accepted_by") and result != "atendido":
            result += f" (aceito pelo usuário, {data['accepted_by']})"
        rows.append(f"| {scenario} | {spec_scenarios.get(scenario, {}).get('title', '')} | _preencher_ | {result} | {files} |")
    template = read(os.path.join(SKILL_DIR, "templates", "report-task.md"), "# Relatório {{task}}\n\n{{matrix}}\n")
    path = os.path.join(ctx.task_dir(task), "report.md")
    write(path, fill(template, {"task": task, "spec": ctx.spec, "matrix": "\n".join(rows), "round": rnd,
                                "commit": data.get("commits", {}).get(str(rnd), "")}))
    return path


def cmd_report(args):
    ctx = Ctx(args.spec)
    if args.task:
        if args.task != INTEGRATION:
            ctx.check_task(args.task)
        path = os.path.join(ctx.task_dir(args.task), "report.md")
        if args.task == INTEGRATION:
            args.task = None
        elif os.path.exists(path) and not args.force:
            raise Refusal(f"{path} já existe; --force para gerar de novo o esqueleto.")
        else:
            out({"ok": True, "report": write_report(ctx, args.task), "fill": ["Teste que o cobre", "seções abaixo da matriz"]})
    path = os.path.join(ctx.spec_dir, "report.md")
    if os.path.exists(path) and not args.force:
        raise Refusal(f"{path} já existe; --force para gerar de novo o esqueleto.")
    graph = compute_waves(ctx)
    owner = {s: t["id"] for t in ctx.breakdown()["tasks"] for s in t.get("scenarios", [])}
    lean = ctx.state.get("lean")
    spec_evidence = evidence_files(ctx, INTEGRATION)
    # O teste que cobre o cenário e a rodada da task moram no relatório da task; aqui fica o resultado na integração.
    rows = ["| Cenário | Task | Resultado | Evidência |", "|---|---|---|---|"]
    task_evidence = {}
    for scenario in ctx.scenarios_of(INTEGRATION):
        task = owner.get(scenario)
        if lean and task:
            if task not in task_evidence:
                task_evidence[task] = evidence_files(ctx, task)
            files = evidence_link(scenario, task_evidence[task].get(scenario), f"tasks/{task}/evidence/")
        else:
            files = evidence_link(scenario, spec_evidence.get(scenario))
        link = f"[`{task}`](tasks/{task}/report.md)" if task else "—"
        rows.append(f"| {scenario} | {link} | _preencher_ | {files} |")
    questions = load_questions(questions_path(ctx))
    for task in graph["merge_order"]:
        questions += [dict(q, task=task) for q in load_questions(questions_path(ctx, task))]
    decisions = [f"- {q['id']}" + (f" ({q['task']})" if q.get("task") else "") + f": {q.get('text', '')}" for q in questions if q["kind"] == "decisao"]
    accepted = [f"- `{t}`: aceita pelo usuário em {ctx.task_state(t).get('accepted_by')}" for t in graph["merge_order"] if ctx.task_state(t).get("accepted_by")]
    lessons = []
    for task in graph["merge_order"]:
        rounds = ctx.task_state(task).get("round", 1)
        if rounds > 1:
            lessons.append(f"- `{task}` precisou de {rounds} rodadas.")
    for q in questions:
        if q.get("blocking"):
            lessons.append(f"- Bloqueio {q['id']} ({q.get('task', 'spec')}): {q.get('text', '')}")
        if q.get("impact") and "spec.md" in q["impact"] and q["phase"] in ("implement", "integrate"):
            lessons.append(f"- Mudança de cenário na entrega, {q['id']}: {q.get('text', '')}")
    template = read(os.path.join(SKILL_DIR, "templates", "report-spec.md"), "# Relatório {{spec}}\n\n{{matrix}}\n")
    write(path, fill(template, {"spec": ctx.spec, "matrix": "\n".join(rows),
                                "decisions": "\n".join(decisions) or "Nenhuma decisão do orquestrador.",
                                "accepted": "\n".join(accepted) or "Nenhum desvio aceito.",
                                "lessons": "\n".join(lessons) or "_Nenhum bloqueio, rodada extra ou mudança de cenário no log._"}))
    out({"ok": True, "report": path, "fill": ["Resultado", "O que revisar: caminhos críticos", "Lições"]})


# ---------------------------------------------------------------- argumentos

FORMATS = """
Arquivos escritos por este CLI (não edite à mão):
  .mass-spec/config.json         versioned, lang, active, last_destination, spec_branch, task_branch,
                                 worktree_dir, remove_worktree, max_rounds (3), scenario_cap (5),
                                 max_parallel (3), model.implementer, model.verifier, commit_message
  <spec>/state.json              phase, wave, lean, destination, integration_branch, execution,
                                 single_worktree, start, approvals{gate: {question, at}}, tasks{id: {worktree,
                                 branch, base, merged}}, integration{status, round, commits}, in_flight[
                                 {type, task, round, head, briefing, at}], baseline{head, files}, next[]
  <spec>/tasks/<id>/state.json   status, round, commits{rodada: sha}, last_return, blocked_from, accepted_by
  <spec>/log.jsonl               uma linha por evento: ts, event, spec, task, round, commit, detail
  <spec>/questions.md            '## Q-NNN · tipo · fase' + campos '- **Campo:** valor'
  <spec>/[tasks/<id>/]evidence/CA-NN.md   um arquivo por cenário: '## Commit <sha>' abre cada rodada,
                                 '### Execução N' cada comando rodado, com data, comando, código de saída e saída
  <spec>/[tasks/<id>/]briefings/ um índice por disparo: papel, regras, o que ler (caminho e seção) e o da rodada
O agente escreve o breakdown.json; o formato está em references/state.md.
"""


def build_parser():
    parser = argparse.ArgumentParser(prog="mass_spec.py", description=__doc__, epilog=FORMATS,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)

    def add(name, func, help_text):
        p = sub.add_parser(name, help=help_text, description=help_text, epilog=FORMATS,
                           formatter_class=argparse.RawDescriptionHelpFormatter)
        p.add_argument("--spec", help="pasta da spec (NNN-slug); padrão: a ativa")
        p.set_defaults(func=func)
        return p

    p = add("init", cmd_init, "Cria .mass-spec/ (na primeira vez) e uma spec nova, que passa a ser a ativa.")
    p.add_argument("--slug", required=True)
    p.add_argument("--title")
    p.add_argument("--brief", help="o brief do usuário, gravado no questions.md")
    p.add_argument("--lang", default="pt")
    p.add_argument("--versioned", dest="versioned", action="store_true", default=None)
    p.add_argument("--no-versioned", dest="versioned", action="store_false")

    add("status", cmd_status, "Spec ativa, fase, next, in_flight reconciliado com o git e divergências. Primeiro comando de toda retomada.")

    p = add("transition", cmd_transition, "Muda a fase da spec (--to FASE) ou o status de uma task (--task ID STATUS). Recusa o que o estado não permite.")
    p.add_argument("--to", dest="to_spec", choices=PHASES, help="nova fase da spec")
    p.add_argument("--task", help=f"id da task, ou '{INTEGRATION}' para o loop de integração")
    p.add_argument("status", nargs="?", help="novo status da task: verifying, fixing, verified, merged")
    p.add_argument("--commit", help="commit da rodada (padrão: HEAD da pasta de trabalho)")
    p.add_argument("--summary", help="resumo curto do retorno do subagente")
    p.add_argument("--decision", help="pergunta respondida em que o usuário mandou seguir corrigindo além do limite")
    p.add_argument("--accepted", help="pergunta respondida em que o usuário aceitou a task como está")

    p = add("question", cmd_question, "Registra perguntas, respostas, gates, instruções do usuário e decisões do orquestrador no questions.md.")
    qsub = p.add_subparsers(dest="action", required=True)
    q = qsub.add_parser("add")
    q.add_argument("--text", required=True)
    q.add_argument("--kind", default="pergunta", choices=[k for k in Q_KINDS if k != "brief"])
    q.add_argument("--task")
    q.add_argument("--options")
    q.add_argument("--recommended")
    q.add_argument("--gate", help="spec, breakdown, lean, wave-N ou final")
    q.add_argument("--impact", help="artefato que muda")
    q.add_argument("--blocking", action="store_true", help="dúvida do implementador: marca a task como blocked")
    q.add_argument("--set", action="append", help="chave=valor; em instrucao e decisao. Chaves: " + ", ".join(sorted(SET_KEYS)))
    q = qsub.add_parser("answer")
    q.add_argument("id")
    q.add_argument("--answer", required=True)
    q.add_argument("--approve", action="store_true", help="a resposta aprova o gate da pergunta")
    q.add_argument("--set", action="append", help="chave=valor que a resposta define. Chaves: " + ", ".join(sorted(SET_KEYS)))
    q.add_argument("--impact")
    q.add_argument("--replace", action="store_true", help="troca uma resposta anterior, confirmada pelo usuário")
    q = qsub.add_parser("list")
    q.add_argument("--task")
    q.add_argument("--open", action="store_true")

    p = add("validate", cmd_validate, "Confere a estrutura: seções e cenários do spec.md, um dono por cenário, cópias no task.md, grafo, contratos.")
    p.add_argument("--scope", choices=["spec", "all"])
    p = add("ready", cmd_ready, "Confere se está tudo pronto para um gate ou para disparar a onda.")
    p.add_argument("what", choices=["spec", "breakdown", "wave", "dispatch", "final"])
    add("waves", cmd_waves, "Calcula ondas, lotes e ordem dos merges do breakdown.json, cria o state.json das tasks e grava a tabela no breakdown.md.")
    p = add("worktree", cmd_worktree, "Cria (add) ou remove (remove, depois do merge) a pasta de trabalho e a branch de uma task. No primeiro add, prepara a branch de integração e commita .mass-spec/.")
    p.add_argument("action", choices=["add", "remove"])
    p.add_argument("--task", required=True)
    p = add("briefing", cmd_briefing, "Gera o briefing de uma rodada e registra o disparo em in_flight. O de implement leva a task de planned a in-progress.")
    p.add_argument("--task", required=True, help=f"id da task ou '{INTEGRATION}'")
    p.add_argument("--type", required=True, choices=["implement", "verify"])
    p = add("evidence", cmd_evidence, "Roda um comando na pasta corrente e grava comando, commit, data, código de saída e saída em evidence/.")
    p.add_argument("--task", required=True, help=f"id da task ou '{INTEGRATION}'")
    p.add_argument("--scenario", required=True)
    p.add_argument("--attach", help="anexa um arquivo (captura de tela) em vez de rodar um comando")
    p.add_argument("--note")
    p.add_argument("cmdline", nargs=argparse.REMAINDER, metavar="-- COMANDO", help="o comando a rodar, depois de --: uma linha de shell entre aspas, ou o comando e seus argumentos")
    p = add("report", cmd_report, "Gera o esqueleto do report.md de uma task (--task) ou da spec.")
    p.add_argument("--task")
    p.add_argument("--force", action="store_true")
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    if args.command == "evidence" and args.cmdline[:1] == ["--"]:
        args.cmdline = args.cmdline[1:]
    try:
        if args.command == "transition":
            if bool(args.to_spec) == bool(args.task):
                raise Refusal("passe --to <fase> para a spec, ou --task <id> <status> para uma task.", valid=PHASES)
            if args.task and not args.status:
                raise Refusal("falta o status da task.", valid=sorted(TASK_TRANSITIONS))
        args.func(args)
    except Refusal as refusal:
        out(refusal.payload, 1)


if __name__ == "__main__":
    main()
