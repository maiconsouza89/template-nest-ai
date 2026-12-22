"""Conferência do passo 13 fora do Figma, só leitura.
Uso: python3 -I compare.py <pasta flows-review> <pasta round-02>
- confere que o hash FNV-1a das linhas "id\\tnome" ordenadas, devolvido por check_step13.js em cada página, é o mesmo
  calculado sobre round-02/desktop.tsv e mobile.tsv (mesma lista de quadros, mesmos nomes, mesmos ids);
- junta observed-sections.json (a árvore de seções lida) com os nomes de round-02 e grava frames.tsv
  (quadro → funcionalidade → fluxo);
- confere cada quadro contra o fluxo esperado, pela regra abaixo, tirada de contract.md (Onde ficam os frames);
- recalcula "trilha acima do formulário" a partir dos irmãos que check_step13.js devolveu.
Imprime "ok", "FAIL" ou "obs" por linha e sai com 1 se houver FAIL."""
import csv, json, os, sys

out, base = sys.argv[1], sys.argv[2]
fails = []
def check(label, ok, detail=""):
    print(("ok   " if ok else "FAIL ") + label + ("" if ok or not detail else f" ({detail})"))
    if not ok: fails.append(label)

def fnv(s):
    h = 0x811C9DC5
    for ch in s:
        h ^= ord(ch); h = (h * 0x01000193) & 0xFFFFFFFF
    return format(h, "x")

# Hashes devolvidos por check_step13.js (output.md)
FIGMA_HASH = {"22:5": ("3bd88946", 157), "22:6": ("34888b5d", 62)}
names = {}
for page, tsv in (("22:5", "desktop.tsv"), ("22:6", "mobile.tsv")):
    rows = [r for r in csv.reader(open(os.path.join(base, tsv), encoding="utf-8"), delimiter="\t") if r[0] != "id" and r[1] != "Conventions"]
    names[page] = {r[0]: r[1] for r in rows}
    h = fnv("\n".join(sorted(f"{i}\t{n}" for i, n in names[page].items())))
    check(f"{page}: mesma lista id → nome de round-02 ({len(rows)} quadros; hash {h})", (h, len(rows)) == FIGMA_HASH[page], f"Figma {FIGMA_HASH[page]}")

FLOW = {
    "login": "Autenticação > Entrar", "register": "Autenticação > Criar conta", "verify-email": "Autenticação > Confirmar o email",
    "forgot-password": "Autenticação > Esqueci a senha", "reset-password": "Autenticação > Redefinir a senha",
    "register-invitation": "Convites > Cadastro a convite", "accept-invitation": "Convites > Aceitar convite",
    "not-found": "Shell > Página não encontrada e erro", "error": "Shell > Página não encontrada e erro",
    "task-new": "Tarefas > Criar tarefa", "organizations-list": "Organizações > Lista", "new-organization": "Organizações > Criar organização",
    "organization-general": "Organizações > Geral e logo", "organization": "Organizações > Geral e logo",
    "organization-members": "Organizações > Membros", "dialog-change-role": "Organizações > Membros", "dialog-remove-member": "Organizações > Membros",
    "organization-invitations": "Organizações > Convites da organização", "dialog-invite": "Organizações > Convites da organização",
    "dialog-cancel-invitation": "Organizações > Convites da organização",
    "organization-danger": "Organizações > Zona de perigo", "dialog-leave": "Organizações > Zona de perigo",
    "dialog-transfer": "Organizações > Zona de perigo", "dialog-delete": "Organizações > Zona de perigo",
    "account-profile": "Conta > Perfil e foto", "account-security": "Conta > Segurança", "account-danger": "Conta > Zona de perigo",
    "getting-started": "Primeiros passos > Etapas", "shell": "Primeiros passos > Cartão no menu lateral",
}
def expected(name):
    page, state = name.split(" / ")[:2]
    if page == "home":
        if state in ("default", "loading", "no-name"): return "Shell > Início"
        if state in ("collapse-sidebar", "collapsed", "with-images", "menu-open"): return "Shell > Menu lateral"
        if state in ("account-menu", "account-menu-no-name", "theme-menu"): return "Shell > Menu da conta e tema"
        if state in ("organization-menu", "no-organization"): return "Shell > Seletor de organização"
    if page == "tasks": return "Tarefas > Criar tarefa" if state == "toast" else "Tarefas > Lista"
    if page == "task-detail":
        if state in ("edit", "edit-invalid", "saved"): return "Tarefas > Editar tarefa"
        if state == "delete-dialog": return "Tarefas > Excluir tarefa"
        return "Tarefas > Ver tarefa"
    if page == "command-palette": return "Paleta de comandos > Atalhos" if state == "shortcuts" else "Paleta de comandos > Paleta"
    return FLOW.get(page, "?")

obs = json.load(open(os.path.join(out, "observed-sections.json"), encoding="utf-8"))
with open(os.path.join(out, "frames.tsv"), "w", encoding="utf-8") as fh:
    fh.write("page\tid\tname\tfeature\tflow\texpected\n")
    for page in ("22:5", "22:6"):
        seen, wrong, unknown = [], [], []
        for key, ids in obs[page].items():
            feat, flow = key.split(" > ")
            for i in ids:
                n = names[page].get(i, "?")
                if n == "?": unknown.append(i)
                e = expected(n)
                if e != key: wrong.append(f"{n} ({i}) em {key}, esperado {e}")
                seen.append(i)
                fh.write(f"{page}\t{i}\t{n}\t{feat}\t{flow}\t{'' if e == key else e}\n")
        check(f"{page}: a árvore lida cobre os mesmos quadros da base, uma vez cada ({len(seen)})", sorted(seen) == sorted(names[page]) and not unknown, str(unknown))
        check(f"{page}: cada quadro no fluxo dele pela lista do contrato", not wrong, "; ".join(wrong))

# Trilha acima do formulário, recalculada dos irmãos que check_step13.js devolveu (y relativo ao quadro)
TRAILS = {  # id: (trail y, trail h, [(irmão, y)])
    "463:21762": (336, 52, [("title", 408), ("OrganizationNameField", 460), ("SubmitButton", 552)]),
    "463:21835": (234, 52, [("title", 306), ("EmailsField", 358), ("RoleField", 498), ("SubmitButton", 590), ("secondary-actions", 654)]),
    "463:21938": (194, 52, [("title", 266), ("FormAlert", 318), ("EmailsField", 398), ("RoleField", 538), ("SubmitButton", 630), ("secondary-actions", 694)]),
    "463:22048": (304, 52, [("title", 376), ("TaskTitleField", 428), ("SubmitButton", 520), ("secondary-actions", 584)]),
    "464:2891": (88, 52, [("title", 160), ("EmailsField", 212), ("RoleField", 352), ("SubmitButton", 444), ("secondary-actions", 508)]),
}
for fid, (y, h, sibs) in TRAILS.items():
    check(f"{fid}: a trilha (y {y}–{y + h}) fica acima de todo o formulário (primeiro irmão em y {min(s[1] for s in sibs)})", all(s[1] >= y + h for s in sibs))
sys.exit(1 if fails else 0)
