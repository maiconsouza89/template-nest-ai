"""CA-36, rodada 02: confere o inventário lido do Figma (inventory-round-02.json) contra o spec.md e o contract.md da 004/01-design.

Uso: python3 -I check_ca36_round02.py inventory-round-02.json
Sai com 0 só se toda conferência passar; imprime uma linha por conferência.
"""

import json
import sys

inv = json.load(open(sys.argv[1], encoding="utf-8"))
frames = {f["name"]: f for f in inv["frames"]}
ids = {f["id"]: f for f in inv["frames"]}
failures = []


def check(label, ok, detail=""):
    print(("ok   " if ok else "FAIL ") + label + (f" ({detail})" if detail and not ok else ""))
    if not ok:
        failures.append(label)


def dlg(key):
    return inv["dialogs"].get(key) or {"texts": [], "insts": []}


def t(name):
    return frames[name]["texts"]


# Contrato (contract.md, depois da Q-01-001), na grafia do "Conventions" (154:7): o quadro da rota sem estado
# ("default" sai do nome) e o tema escuro como modo Dark da página, sem quadro duplicado ("/ dark" sai).
expected_desktop = [
    "organizations / 1440", "organizations / loading / 1440", "organizations / empty / 1440",
    "organizations / failed / 1440", "organizations / deleted / 1440",
    "new-organization / 1440", "new-organization / invalid / 1440", "new-organization / submitting / 1440",
    "new-organization / failed / 1440",
    "organization-general / owner / 1440", "organization-general / saved / 1440",
    "organization-general / member / 1440", "organization / not-found / 1440",
    "organization-members / owner / 1440", "organization-members / no-javascript / 1440",
    "organization-members / member / 1440", "organization-members / admin / 1440",
    "organization-members / row-menu / 1440", "organization-members / search-empty / 1440",
    "organization-members / loading-more / 1440",
    "organization-invitations / 1440", "organization-invitations / empty / 1440",
    "organization-danger / owner / 1440", "organization-danger / member / 1440",
    "organization-danger / no-eligible / 1440",
    "dialog-invite / 1440", "dialog-invite / error / 1440", "dialog-change-role / 1440",
    "dialog-change-role / step-down / 1440", "dialog-remove-member / 1440", "dialog-cancel-invitation / 1440",
    "dialog-leave / 1440", "dialog-leave / only-owner / 1440", "dialog-transfer / 1440",
    "dialog-delete / empty / 1440", "dialog-delete / typed / 1440",
]
expected_mobile = [
    "organizations / 390", "new-organization / 390", "organization-general / owner / 390",
    "organization-members / owner / 390", "organization-invitations / 390", "organization-danger / owner / 390",
    "dialog-transfer / 390", "dialog-delete / typed / 390",
]
got_d = [f["name"] for f in inv["frames"] if f["page"] == "desktop"]
got_m = [f["name"] for f in inv["frames"] if f["page"] == "mobile"]
check(f"contrato: os 36 quadros de 1440 (grafia do Conventions), nem mais nem menos (há {len(got_d)})",
      sorted(got_d) == sorted(expected_desktop) and len(got_d) == 36,
      f"sobram {set(got_d) - set(expected_desktop)}, faltam {set(expected_desktop) - set(got_d)}")
check(f"contrato: os 8 quadros de 390, nem mais nem menos (há {len(got_m)})", sorted(got_m) == sorted(expected_mobile),
      f"sobram {set(got_m) - set(expected_mobile)}, faltam {set(expected_mobile) - set(got_m)}")
check("rodada 02: o quadro 385:8499 (organization-general / no-javascript) saiu e nenhum quadro da aba Geral tem o aviso",
      "385:8499" not in ids and "organization-general / no-javascript / 1440" not in frames
      and not any("ligue o JavaScript" in f["texts"] for n, f in frames.items() if n.startswith("organization-general")))
check("Conventions: tema escuro pelo modo Dark da coleção Semantic escolhido nas duas páginas de telas, sem quadro '/ dark'",
      all(inv["pages"][p]["pageExplicitModes"].get("VariableCollectionId:24:2") == "24:1" for p in ("desktop", "mobile"))
      and not any(n.endswith("/ dark") for n in frames))
for f in inv["frames"]:
    w, minh = (1440, 900) if f["page"] == "desktop" else (390, 844)
    check(f"Conventions: {f['name']} ({f['id']}) {w}px, altura >= {minh}px, sem desanexar, sem cor/espaço/texto solto, sem modo fixado",
          f["w"] == w and f["h"] >= minh and f["detached"] == 0 and f["unbound"] == 0
          and f["deepUnboundPaints"] == 0 and f["explicitModes"] == 0, f"{f['w']}x{f['h']}")

# Limites da task: nenhum componente novo e nada criado em Marca, Fundamentos, Arquivo, Componentes, E-mails
# nem nas outras seções das telas (nenhum nó com id a partir de 380 fora das duas seções novas).
op = inv["otherPages"]
check("Limites: Componentes, Marca, Fundamentos, Arquivo e E-mails sem nó criado nesta fatia; Dialog e DropdownMenu já existiam",
      all(v["nodesFrom380"] == 0 for v in op.values()) and inv["pages"]["desktop"]["nodesFrom380OutsideSection"] == 0
      and "Dialog 123:387" in op["Componentes 22:4"]["has"] and "DropdownMenu 128:843" in op["Componentes 22:4"]["has"])

# Estados da Q19 (002): lista, formulário, área e diálogos.
check("Q19 lista /organizations: com dados, carregando, vazia, erro da API",
      "Seu papel" in t("organizations / loading / 1440") and "Acme" in t("organizations / 1440")
      and "Você não participa de nenhuma organização" in t("organizations / empty / 1440")
      and "Não foi possível carregar as organizações. Tente de novo em instantes." in t("organizations / failed / 1440"))
check("Q19 formulário /organizations/new: padrão, inválido, enviando, erro do servidor",
      all(s in t("new-organization / 1440") for s in ("Criar organização", "Nome", "Criar", "Cancelar"))
      and "NameField{orientation=vertical,invalid=true}" in frames["new-organization / invalid / 1440"]["inst"]
      and "Informe o nome da organização" in t("new-organization / invalid / 1440")
      and "CreateOrganizationSubmit{variant=default,size=default,state=loading}" in frames["new-organization / submitting / 1440"]["inst"]
      and "Não foi possível criar a organização" in t("new-organization / failed / 1440"))

# Cenários CA-12 a CA-35 que mostram uma tela.
check("CA-12: owner vê Geral, Membros, Convites, Zona de perigo (385:8255); member sem Convites (385:8467); 'Organização não encontrada' (385:8279)",
      "Geral | Membros | Convites | Zona de perigo" in t("organization-general / owner / 1440")
      and "Geral | Membros | Zona de perigo" in t("organization-general / member / 1440")
      and "Convites" not in t("organization-general / member / 1440")
      and "Organização não encontrada" in t("organization / not-found / 1440"))
nf = t("organization / not-found / 1440")
check("textos (rodada 02): 'Organização não encontrada' é a página de hoje, com 'Ela não existe ou você não é membro dela.' e o link 'Ver suas organizações', sem 'Ver as tarefas' (385:8279)",
      "Ela não existe ou você não é membro dela." in nf and "Ver suas organizações" in nf and "Ver as tarefas" not in nf, nf)
check("CA-13: 'Organização salva' e 'Acme Brasil' no seletor e no cabeçalho (385:8435)",
      "Organização salva" in t("organization-general / saved / 1440") and t("organization-general / saved / 1440").startswith("AC | Acme Brasil"))
check("CA-14: member vê 'Acme' sem campo nem Salvar, e 'Criada em 01/12/2026' (385:8467)",
      "Criada em 01/12/2026" in t("organization-general / member / 1440") and "Salvar" not in t("organization-general / member / 1440")
      and not any(i.startswith("NameField") for i in frames["organization-general / member / 1440"]["inst"]))
r = inv["rows"]
check("CA-15: colunas Membro, Papel, Desde; 'ana@example.com (você)', Proprietário, 01/12/2026 (385:8531)",
      "Membro | Papel | Desde" in t("organization-members / owner / 1440")
      and r["385:8531"][0].startswith("A/ana@example.com/(você)/Proprietário/01/12/2026"))
check("CA-16: menu ⋯ aberto com 'Mudar papel' (385:10565) e diálogo com o Select do papel e Salvar (386:8800)",
      dlg("385:10565 MemberActionsMenu")["texts"] == ["Mudar papel", "Remover da organização"]
      and all(s in dlg("386:8800 ChangeRoleDialog")["texts"] for s in ("Mudar papel de bia@example.com", "Papel", "Administrador", "Salvar")))
check("diálogo 'Deixar de ser proprietário' na própria linha (386:9180)",
      "Deixar de ser proprietário" in dlg("386:9180 ChangeRoleDialog")["texts"] and "Mudar papel de ana@example.com" in dlg("386:9180 ChangeRoleDialog")["texts"])
check("CA-17: diálogo de alerta 'Remover bia@example.com da Acme?' (386:9560)",
      dlg("386:9560 RemoveMemberDialog")["texts"][0] == "Remover bia@example.com da Acme?")
adm = r["385:10185"]
check("CA-18: admin (Caio) vê menu só nas linhas de member: Duda sim; Ana, Bia, Caio, Mariana não (385:10185)",
      adm[3].startswith("D/duda") and adm[3].endswith("[⋯]") and not any(x.endswith("[⋯]") for x in (adm[0], adm[1], adm[2], adm[4])))
check("CA-12 (member na aba Membros): nenhuma linha com menu e sem 'Convidar' (385:9805)",
      not any(x.endswith("[⋯]") for x in r["385:9805"]) and not any(i.startswith("InviteButton") for i in frames["organization-members / member / 1440"]["inst"]))
check("CA-19: diálogo Convidar com Email, Papel e Convidar (386:8040)",
      all(s in dlg("386:8040 InviteDialog")["texts"] for s in ("Email", "Papel", "Convidar", "eva@example.com", "Membro")))
check("CA-20: o erro 'Este email já é de um membro da organização' no campo Email, com o diálogo aberto (386:8420)",
      "Este email já é de um membro da organização" in dlg("386:8420 InviteDialog")["texts"]
      and "EmailField{orientation=vertical,invalid=true}" in dlg("386:8420 InviteDialog")["insts"])
check("CA-21: busca 'zz' com 'Nenhum membro encontrado' e 'Limpar busca' (385:10945)",
      all(s in t("organization-members / search-empty / 1440") for s in ("zz", "Nenhum membro encontrado", "Limpar busca")))
check("CA-22: 'Carregar mais' enviando (385:11325)",
      "Button{variant=outline,size=default,state=loading}" in frames["organization-members / loading-more / 1440"]["inst"])
iv = t("organization-invitations / 1440")
check("CA-23: tabela Email, Papel, Convidado por, Vence em; eva Membro 22/12/2026; menu Reenviar e Cancelar convite (385:8563)",
      "Email | Papel | Convidado por | Vence em | eva@example.com | Membro | 22/12/2026" in iv and "ana@example.com" in iv
      and dlg("385:8563 InvitationActionsMenu")["texts"] == ["Reenviar", "Cancelar convite"])
check("CA-24: diálogo 'Cancelar o convite para eva@example.com?' (386:9940) e 'Nenhum convite pendente' com Convidar (386:7553)",
      "Cancelar o convite para eva@example.com?" in t("dialog-cancel-invitation / 1440")
      and "Nenhum convite pendente" in t("organization-invitations / empty / 1440") and "Convidar" in t("organization-invitations / empty / 1440"))
check("CA-25: member na Zona de perigo só com 'Sair da organização' (386:7477) e diálogo 'Sair da Acme?' com Sair (386:10087)",
      [i for i in frames["organization-danger / member / 1440"]["inst"] if i.split("{")[0] in ("LeaveOrganization", "TransferOwnership", "DeleteOrganization")] == ["LeaveOrganization{size=default}"]
      and dlg("386:10087 LeaveOrganizationDialog")["texts"][0] == "Sair da Acme?" and "Sair" in dlg("386:10087 LeaveOrganizationDialog")["texts"])
lo = dlg("386:10116 LeaveOrganizationDialog")
check("CA-26: único owner: a explicação, o link 'Transferir a propriedade', 'Fechar' e nenhum 'Sair' (386:10116)",
      "Você é o único proprietário. Transfira a propriedade ou exclua a organização antes de sair." in lo["texts"]
      and "TransferOwnershipLink{variant=link,size=default,state=default}" in lo["insts"] and "Fechar" in lo["texts"] and "Sair" not in lo["texts"])
check("CA-27: três cartões do owner (385:8595) e diálogo com 'Novo proprietário', caio@example.com e Transferir (386:10154, 387:14086)",
      all(s in t("organization-danger / owner / 1440") for s in ("Sair da organização", "Transferir a propriedade", "Excluir a organização"))
      and all(s in t("dialog-transfer / 1440") for s in ("Novo proprietário", "caio@example.com", "Transferir"))
      and all(s in t("dialog-transfer / 390") for s in ("Novo proprietário", "caio@example.com", "Transferir")))
check("CA-28: 'Convide alguém ou promova um membro antes de transferir.' (386:7515)",
      "Convide alguém ou promova um membro antes de transferir." in t("organization-danger / no-eligible / 1440"))
check("CA-29: Excluir desabilitado sem o nome (386:10192), habilitado com 'Acme' (386:10230 e 387:14130), 'Acme foi excluída' e seletor em Beta (385:5321)",
      "DeleteSubmit{variant=destructive,size=default,state=disabled}" in dlg("386:10192 DeleteOrganizationDialog")["insts"]
      and "DeleteSubmit{variant=destructive,size=default,state=default}" in dlg("386:10230 DeleteOrganizationDialog")["insts"]
      and "Acme" in dlg("386:10230 DeleteOrganizationDialog")["texts"]
      and "Acme foi excluída" in t("organizations / deleted / 1440") and t("organizations / deleted / 1440").startswith("BE | Beta"))
check("CA-30: colunas Organização, Seu papel, Membros; Acme Ativa Proprietário 3; Beta Membro 2 (384:4072)",
      "Seu papel | Membros | Ativa | Proprietário | 3 | BE | Beta | Membro | 2" in t("organizations / 1440"))
check("CA-31: 'Você não participa de nenhuma organização' e 'Criar organização' (385:4709)",
      all(s in t("organizations / empty / 1440") for s in ("Você não participa de nenhuma organização", "Criar organização")))
nj = inv["noJavascript"]
f32 = frames["organization-members / no-javascript / 1440"]
check("CA-32 (rodada 02): a aba Membros (marcada) do owner com a tabela de membros e 'Para gerenciar a organização, ligue o JavaScript do navegador.' acima da busca (396:11526)",
      f32["id"] == "396:11526"
      and "Membros {variant=default,selected=true,state=default}" in nj["tabs"]
      and "Para gerenciar a organização, ligue o JavaScript do navegador." in f32["texts"]
      and "Membro | Papel | Desde" in f32["texts"] and len(inv["rows"]["396:11526"]) >= 5
      and nj["tabsY"] < nj["noticeY"] < nj["searchY"])
check("Q-01-001: sem JavaScript, Convidar e os menus ⋯ continuam no quadro, igual a organization-members / owner (396:11526)",
      any(i.startswith("InviteButton") for i in f32["inst"]) and inv["rows"]["396:11526"] == inv["rows"]["385:8531"])
print("n/a  CA-33: o convite com a API fora do ar fica sem quadro (O14 do brief; fora do contract.md)")
check("CA-34: celular sem tabela; Bia num item com bia@example.com, Membro, 'Desde 01/12/2026' e o menu ⋯ (387:12365)",
      frames["organization-members / owner / 390"]["tables"] == 0
      and "B | bia@example.com | Membro" in t("organization-members / owner / 390")
      and "MemberActions{variant=ghost,size=icon-sm,state=default}" in frames["organization-members / owner / 390"]["inst"])
low = {m: {k: v for k, v in pairs.items() if v < 4.5} for m, pairs in inv["contrast"].items()}
check("CA-35: contraste dos pares de texto da coleção Semantic >= 4.5 no Claro e no Escuro", not any(low.values()), str(low))

# Celular e o texto mais largo de cada célula (Lições, 003).
check("celular: /organizations sem tabela, itens em duas linhas ('3 membros', 'Ativa')",
      frames["organizations / 390"]["tables"] == 0 and "3 membros" in t("organizations / 390") and "Ativa" in t("organizations / 390"))
check("celular e computador: nenhum texto passa da borda da TableCell nem do quadro",
      all(not f["overflow"] for f in inv["frames"]), str([(f["name"], f["overflow"]) for f in inv["frames"] if f["overflow"]]))
check("célula mais larga: nome longo e emails longos cortados com reticências",
      "Instituto de Pesquisa e Desenvolvimento Tecnológico do Vale do Paraíba" in frames["organizations / 1440"]["trunc"]
      and "mariana.albuquerque.figueiredo@consultoria-exemplo.com.br" in frames["organization-members / owner / 1440"]["trunc"]
      and "mariana.albuquerque.figueiredo@consultoria-exemplo.com.br" in f32["trunc"]
      and "roberta.vasconcelos.nogueira@consultoria-exemplo.com.br" in frames["organization-invitations / 1440"]["trunc"])

# E-mails (Premissas, E-mails; Q-002).
em = {e["name"]: "\n".join(e["texts"]) for e in inv["emails"]}
check("e-mail member-removed (331:254): assunto 'Você foi removido da Acme', 'ana@example.com' e o nome da organização",
      "title: Você foi removido da Acme" in em["member-removed"] and "ana@example.com removeu você da organização Acme." in em["member-removed"])
check("e-mail ownership-transferred (331:214): assunto 'Você agora é proprietário da Acme', 'ana@example.com', o nome e o botão do link",
      "title: Você agora é proprietário da Acme" in em["ownership-transferred"]
      and "ana@example.com passou a você a propriedade da organização Acme." in em["ownership-transferred"]
      and "label: Abrir a organização" in em["ownership-transferred"])

print()
print(f"{len(failures)} falha(s)")
sys.exit(1 if failures else 0)
