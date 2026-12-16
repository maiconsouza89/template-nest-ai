"""CA-41, rodada 02: confere o inventário lido do Figma (inventory.json) contra o spec.md e o contract.md da 005/01-design.

Uso: python3 -I check_ca41_round02.py inventory-round-02.json
Derivado do check_ca41.py da rodada 01, com o mesmo conjunto de conferências e três ajustes: o CA-36 confere também que o
SoleOwnerAlert abraça o conteúdo e que "Acme" é desenhado sublinhado; o 409 dentro do diálogo lê descRendered; e o
nome longo é comparado sem os espaços das pontas.
Sai com 0 só se toda conferência passar; imprime uma linha por conferência.
"""

import json
import sys

inv = json.load(open(sys.argv[1], encoding="utf-8"))
frames = {f["name"]: f for f in inv["frames"]}
failures = []


def check(label, ok, detail=""):
    print(("ok   " if ok else "FAIL ") + label + (f" ({detail})" if detail and not ok else ""))
    if not ok:
        failures.append(label)


def t(name):
    return frames[name]["texts"]


def has_all(name, *needles):
    return all(n in t(name) for n in needles)


def inst(name):
    return frames[name]["inst"]


# Contrato (contract.md), com o tema escuro pela regra do "Conventions" (154:7): o modo Dark da página, sem quadro
# "/ dark" duplicado. Os nomes ficam como no contrato (com "default"); a grafia vira observação.
expected_desktop = [
    "account-profile / default / 1440", "account-profile / no-name / 1440", "account-profile / saved / 1440",
    "account-profile / invalid / 1440", "account-profile / submitting / 1440", "account-profile / unverified / 1440",
    "account-profile / system-admin / 1440",
    "account-security / default / 1440", "account-security / changed / 1440", "account-security / wrong-password / 1440",
    "account-security / mismatch / 1440", "account-security / only-this / 1440", "account-security / end-session / 1440",
    "account-security / end-others / 1440", "account-security / no-javascript / 1440",
    "account-danger / default / 1440", "account-danger / blocked / 1440", "account-danger / confirm / 1440",
    "account-danger / confirm-orgs / 1440", "account-danger / wrong-password / 1440",
    "account-danger / blocked-in-dialog / 1440",
    "register / default / 1440", "register / invalid / 1440", "register-invitation / default / 1440",
    "login / account-deleted / 1440", "home / named / 1440", "user-menu / named / 1440", "user-menu / no-name / 1440",
    "organization-members / names / 1440", "organization-invitations / deleted-inviter / 1440",
]
expected_mobile = [
    "account-profile / default / 390", "account-security / default / 390", "account-danger / default / 390",
    "account-danger / confirm-orgs / 390", "register / default / 390",
]
got_d = [f["name"] for f in inv["frames"] if f["page"] == "desktop"]
got_m = [f["name"] for f in inv["frames"] if f["page"] == "mobile"]
check(f"contrato: os 30 quadros de 1440 (sem os 3 '/ dark'), nem mais nem menos (há {len(got_d)})",
      sorted(got_d) == sorted(expected_desktop), f"sobram {set(got_d) - set(expected_desktop)}, faltam {set(expected_desktop) - set(got_d)}")
check(f"contrato: os 5 quadros de 390, nem mais nem menos (há {len(got_m)})",
      sorted(got_m) == sorted(expected_mobile), f"sobram {set(got_m) - set(expected_mobile)}, faltam {set(expected_mobile) - set(got_m)}")
check("Conventions: tema escuro pelo modo Dark da coleção Semantic nas duas páginas de telas, sem quadro '/ dark'",
      all(inv["pages"][p]["pageExplicitModes"].get("VariableCollectionId:24:2") == "24:1" for p in ("desktop", "mobile"))
      and not any(n.endswith("/ dark") for n in frames))
check("Conventions: as Sections novas com o preenchimento ligado a variável",
      all(inv["pages"][p]["sectionFillBound"] for p in ("desktop", "mobile")))

# Conventions, por quadro (context.md, design no Figma: instâncias sem desanexar, variáveis para cores e espaços).
for f in inv["frames"]:
    w, minh = (1440, 900) if f["page"] == "desktop" else (390, 844)
    check(f"Conventions: {f['name']} ({f['id']}) {w}px, altura >= {minh}px, sem desanexar, sem modo fixado",
          f["w"] == w and f["h"] >= minh and f["detached"] == 0 and f["explicitModes"] == 0, f"{f['w']}x{f['h']}")
    check(f"Conventions: {f['name']} ({f['id']}) sem cor, espaço, respiro, raio ou texto fora das variáveis e estilos",
          f["unbound"] == 0 and f["deepUnboundPaints"] == 0, "; ".join(f["unboundEx"]))

# Limites da task: nada criado em Marca, Fundamentos, Arquivo nem nas outras seções das telas.
op = inv["otherPages"]
check("Limites: Marca, Fundamentos e Arquivo sem nó criado nesta fatia; nada fora das Sections novas nas páginas de telas",
      all(op[k]["nodesFrom400"] == 0 for k in ("Marca 22:2", "Fundamentos 22:3", "Arquivo 321:2848"))
      and inv["pages"]["desktop"]["nodesFrom400OutsideSection"] == 0 and inv["pages"]["mobile"]["nodesFrom400OutsideSection"] == 0)

# Componentes: Person e Avatar (contract.md, Componentes; Premissas, Pessoas no web).
pv = inv["person"]["variants"]
check("Person (403:13465): com nome (AS, Ana Souza, email), 'Sem nome' em cinza com email, 'Conta excluída' sem email nem avatar",
      pv["state=named"]["texts"] == ["AS", "Ana Souza", "ana@example.com"] and pv["state=named"]["nameColor"] == "foreground"
      and pv["state=no-name"]["texts"][1:] == ["Sem nome", "ana@example.com"] and pv["state=no-name"]["nameColor"] == "muted-foreground"
      and pv["state=deleted"]["texts"] == ["Conta excluída"] and not pv["state=deleted"]["hasAvatar"])

# Estados da Q19 (002) por tipo de página: formulário (padrão, inválido, enviando, erro do servidor), área, diálogos.
check("Q19 formulário do Perfil: padrão, salvo, inválido com FormAlert e erro no campo, enviando",
      "Button{variant=default,size=default,state=disabled}" in inst("account-profile / default / 1440")
      and "Perfil salvo" in t("account-profile / saved / 1440")
      and "NameField<Field>{orientation=vertical,invalid=true}" in inst("account-profile / invalid / 1440")
      and "Informe o seu nome" in t("account-profile / invalid / 1440")
      and "Button{variant=default,size=default,state=loading}" in inst("account-profile / submitting / 1440"))
check("Q19 formulário da senha: padrão, alterada, erro do servidor no campo (422) e confirmação diferente",
      "Senha alterada" in t("account-security / changed / 1440")
      and "CurrentPasswordField<Field>{orientation=vertical,invalid=true}" in inst("account-security / wrong-password / 1440")
      and "ConfirmPasswordField<Field>{orientation=vertical,invalid=true}" in inst("account-security / mismatch / 1440"))
check("Q19 cadastro: padrão e inválido com 'Informe o seu nome' no campo",
      "AuthField<Field>{orientation=vertical,invalid=true}" in inst("register / invalid / 1440")
      and "Informe o seu nome" in t("register / invalid / 1440"))

# Cenários CA-22 a CA-40 que mostram uma tela.
check("CA-22: cadastro com Nome, Email e Senha, nessa ordem, e sem 'Nome da organização' (406:14177, 407:2035)",
      all("Nome | Email | Senha" in t(n) and "Nome da organização" not in t(n) for n in ("register / default / 1440", "register / default / 390")))
check("CA-23: cadastro a convite com Nome e Senha e 'eva@example.com' fixo (406:14268)",
      has_all("register-invitation / default / 1440", "Nome", "Senha", "eva@example.com", "O email do convite.")
      and "Nome da organização" not in t("register-invitation / default / 1440"))
check("CA-24: cabeçalho 'AS', 'Ana Souza', 'ana@example.com' e as abas Perfil, Segurança, Zona de perigo (403:13467)",
      "AS | Ana Souza | ana@example.com" in t("account-profile / default / 1440")
      and "Perfil | Segurança | Zona de perigo" in t("account-profile / default / 1440")
      and "AccountTabs<TabsList>{variant=default}" in inst("account-profile / default / 1440"))
check("CA-25: 'Perfil salvo' (404:11071); Início com 'Olá, Ana!' e o email embaixo (406:14346); menu com Ana Souza (406:14409)",
      "Perfil salvo" in t("account-profile / saved / 1440") and "Olá, Ana! | ana@example.com" in t("home / named / 1440")
      and "UserMenu{open=true}" in inst("user-menu / named / 1440") and "AS | Ana Souza | ana@example.com" in t("user-menu / named / 1440"))
check("CA-26: 'Sem nome', 'ana.souza@example.com' e 'AN' no cabeçalho e no menu; 'Olá!'; Salvar desabilitado (404:10976, 406:14502)",
      "AN | Sem nome | ana.souza@example.com" in t("account-profile / no-name / 1440")
      and "Button{variant=default,size=default,state=disabled}" in inst("account-profile / no-name / 1440")
      and "Olá! | ana.souza@example.com" in t("user-menu / no-name / 1440")
      and t("user-menu / no-name / 1440").endswith("AN | Sem nome | ana.souza@example.com"))
check("CA-27: avatares de duas letras: AS (Ana Souza), AN (sem nome, ana.souza@), BI (sem nome, bia@), MN (nome longo)",
      "AS | Ana Souza" in t("organization-members / names / 1440") and "BI | Sem nome | bia@example.com" in t("organization-members / names / 1440")
      and "AN | Sem nome" in t("account-profile / no-name / 1440") and "MN | Mariana" in t("organization-members / names / 1440"))
check("CA-28: o badge 'Administrador do sistema' (404:11490), e o Perfil padrão sem papel (403:13467)",
      "SystemRoleBadge<Badge>{variant=outline}" in inst("account-profile / system-admin / 1440")
      and "Administrador do sistema" in t("account-profile / system-admin / 1440")
      and "Administrador do sistema" not in t("account-profile / default / 1440"))
check("CA-29: linha de Ana com 'Ana Souza' e o email embaixo; linha de Bia com 'Sem nome' e 'bia@example.com' (406:14595)",
      "AS | Ana Souza | ana@example.com | (você)" in t("organization-members / names / 1440")
      and "BI | Sem nome | bia@example.com" in t("organization-members / names / 1440"))
check("CA-30: 'Conta excluída' em 'Convidado por' na linha de eva@example.com, sem email (406:15504)",
      "Convidado por" in t("organization-invitations / deleted-inviter / 1440")
      and "eva@example.com | Membro | Conta excluída | 22/12/2026" in t("organization-invitations / deleted-inviter / 1440"))
check("CA-31: Senha atual, Nova senha, Confirmar nova senha, Alterar senha (405:11323) e 'Senha alterada' (406:12367)",
      has_all("account-security / default / 1440", "Senha atual", "Nova senha", "Confirmar nova senha", "Alterar senha")
      and "Senha alterada" in t("account-security / changed / 1440"))
check("CA-32: 'Senha atual incorreta' no campo, sem aviso de sucesso (406:12480)",
      "Senha atual incorreta" in t("account-security / wrong-password / 1440") and "Senha alterada" not in t("account-security / wrong-password / 1440"))
sec = t("account-security / default / 1440")
check("CA-33: primeira linha com 'Esta sessão' e sem botão; segunda 'Chrome no Windows', 'há 5 minutos' e 'Encerrar'; 'Dispositivo desconhecido' (405:11323, 406:17359)",
      sec.index("Esta sessão") < sec.index("Chrome no Windows") < sec.index("há 5 minutos") < sec.index("Encerrar |")
      and "Dispositivo desconhecido" in sec and "Esta sessão | Chrome no Windows" in sec)
check("CA-34: diálogo 'Encerrar a sessão do Chrome no Windows?' (406:12899) e só 'Esta sessão', sem 'Encerrar as outras', com 'Sessão encerrada' (406:12764)",
      "Encerrar a sessão do Chrome no Windows?" in t("account-security / end-session / 1440")
      and "Sessão encerrada" in t("account-security / only-this / 1440") and "Encerrar as outras" not in t("account-security / only-this / 1440")
      and "Chrome no Windows" not in t("account-security / only-this / 1440"))
check("CA-35: 'Encerrar as outras' acima da lista e o diálogo 'Encerrar as outras sessões?' (406:12992)",
      "Encerrar as outras sessões?" in t("account-security / end-others / 1440")
      and sec.index("Encerrar as outras") < sec.index("Esta sessão"))
cl = {c["frameId"]: c for c in inv["clipped"]}
check("CA-36: o cartão com o alerta do único proprietário, o link 'Acme' visível e 'Excluir conta' desabilitado (406:13514)",
      inv["blockedCard"]["alertTitle"] in t("account-danger / blocked / 1440")
      and inv["blockedCard"]["deleteButton"].endswith("state=disabled}")
      and inv["blockedCard"]["alertDescription"] == "Acme" and "406:13514" not in cl
      and inv["blockedCard"]["descRendered"] and inv["blockedCard"]["descDecoration"] == "UNDERLINE"
      and inv["blockedCard"]["alertSizingV"] == "HUG" and inv["blockedCard"]["alertH"] > inv["blockedCard"]["contentH"]
      and "excluir a sua conta. | Acme | Excluir conta" in t("account-danger / blocked / 1440"),
      json.dumps(inv["blockedCard"], ensure_ascii=False) + " " + json.dumps(cl.get("406:13514", {}), ensure_ascii=False))
check("CA-37: diálogo com 'Solo' entre as organizações excluídas junto (406:13704, 407:1839) e o login com 'Sua conta foi excluída' (406:14302)",
      all("Estas organizações, em que você é o único membro, serão excluídas junto, com as tarefas delas: | Solo" in t(n)
          for n in ("account-danger / confirm-orgs / 1440", "account-danger / confirm-orgs / 390"))
      and "Sua conta foi excluída" in t("login / account-deleted / 1440"))
check("CA-38: diálogo com 'Senha' sem organizações (406:13628) e 'Senha incorreta' dentro dele (406:13784)",
      "Senha" in t("account-danger / confirm / 1440") and "Estas organizações" not in t("account-danger / confirm / 1440")
      and "Excluir a sua conta? | A sua conta e os dados dela serão apagados para sempre. Não dá para desfazer. | Senha | Senha incorreta" in t("account-danger / wrong-password / 1440"))
check("Excluir a conta (web), 409: o alerta do cartão dentro do diálogo, com 'Acme' visível (406:13865)",
      inv["blockedCard"]["alertTitle"] in t("account-danger / blocked-in-dialog / 1440") and inv["dialogAlert"]["descRendered"])
nj = t("account-security / no-javascript / 1440")
check("CA-39: formulário da senha, a lista com as duas sessões e 'Para gerenciar a conta, ligue o JavaScript do navegador.' (406:13073)",
      "Para gerenciar a conta, ligue o JavaScript do navegador." in nj and "Alterar senha" in nj
      and "Firefox no macOS" in nj and "Chrome no Windows" in nj and "Safari no iPhone" not in nj and "Dispositivo desconhecido" not in nj)
print("n/a  CA-40: o axe roda nas páginas do web; no design, Fundamentos não mudou (nenhum nó novo), e os pares de texto são os da coleção Semantic já conferidos na 004")

# Celular (Conventions: o estado padrão e os que mudam o layout).
check("celular: as três abas, o cadastro e o diálogo de exclusão; sessões empilhadas com 'Encerrar' em cada uma, sem tabela (406:17359)",
      frames["account-security / default / 390"]["tables"] == 0 and t("account-security / default / 390").count("Encerrar |") + t("account-security / default / 390").endswith("Encerrar") >= 3
      and "Perfil | Segurança | Zona de perigo" in t("account-profile / default / 390") and "Excluir conta" in t("account-danger / default / 390"))

# Texto mais largo de cada célula (Lições, 003; task.md, Limites).
check("célula mais larga: nome longo e emails longos cortados com reticências; 'Dispositivo desconhecido' e 'há 59 minutos' desenhados",
      "Mariana Albuquerque Figueiredo de Vasconcelos Cavalcanti Bittencourt Monteiro Sampaio Lacerda Netto" in [x.strip() for x in frames["organization-members / names / 1440"]["trunc"]]
      and "mariana.albuquerque.figueiredo@consultoria-exemplo.com.br" in frames["organization-invitations / deleted-inviter / 1440"]["trunc"]
      and "roberta.vasconcelos.nogueira@consultoria-exemplo.com.br" in frames["organization-invitations / deleted-inviter / 1440"]["trunc"]
      and "há 59 minutos" in sec and "há 59 minutos" in t("account-security / default / 390"))
check("nenhum texto passa da borda do quadro nem de um ancestral que corta",
      all(not f["overflow"] for f in inv["frames"]) and not inv["clipped"],
      "; ".join(f"{c['frame']} ({c['frameId']}): '{c['text']}' cortado" for c in inv["clipped"]))

# E-mails (Premissas, Email "Sua conta foi excluída"; Nome nos emails).
em = {e["name"]: e for e in inv["emails"]}
ad, ado = em["account-deleted / default"], em["account-deleted / with-organizations"]
check("e-mail account-deleted (331:179): assunto 'Sua conta foi excluída' e 'a conta e os dados dela foram apagados', sem lista",
      ad["title"] == "Sua conta foi excluída" and any("A conta e os dados dela foram apagados." in x for x in ad["texts"])
      and "Solo" not in ad["texts"])
check("e-mail account-deleted / with-organizations (408:133): o mesmo assunto e texto, com a lista 'Solo'",
      ado["title"] == "Sua conta foi excluída" and any("A conta e os dados dela foram apagados." in x for x in ado["texts"])
      and "Solo" in ado["texts"] and ado["detached"] == 0)
check("e-mail organization-invitation (331:114): 'Ana Souza (ana@example.com) convidou você' para a Acme",
      any(x.startswith("Ana Souza (ana@example.com) convidou você") and "Acme" in x for x in em["organization-invitation"]["texts"]))

print()
print(f"{len(failures)} falha(s)")
sys.exit(1 if failures else 0)
