"""CA-36: confere o inventário lido do Figma contra o spec.md e o contract.md da 004/01-design.

Uso: python3 -I check_ca36.py inventory.json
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


def blob(name):
    f = frames[name]
    parts = [f.get("texts", ""), f.get("page_content", "")]
    parts += f.get("rows", []) + f.get("dialogs", []) + f.get("cards", []) + f.get("items", []) + f.get("states", [])
    return "\n".join(parts)


def has(name, *needles):
    b = blob(name)
    missing = [n for n in needles if n not in b]
    return not missing, "faltam: " + ", ".join(missing)


def lacks(name, *needles):
    b = blob(name)
    present = [n for n in needles if n in b]
    return not present, "sobram: " + ", ".join(present)


def row(name, prefix):
    return next((r for r in frames[name].get("rows", []) if r.startswith("TableRow: " + prefix)), "")


# Contrato, com a grafia do "Conventions" (154:7): o quadro da rota sem estado ("default" sai do nome)
# e o tema escuro como modo Dark da página, sem quadro duplicado ("/ dark" sai).
expected_desktop = [
    "organizations / 1440", "organizations / loading / 1440", "organizations / empty / 1440",
    "organizations / failed / 1440", "organizations / deleted / 1440",
    "new-organization / 1440", "new-organization / invalid / 1440", "new-organization / submitting / 1440",
    "new-organization / failed / 1440",
    "organization-general / owner / 1440", "organization-general / saved / 1440",
    "organization-general / member / 1440", "organization-general / no-javascript / 1440",
    "organization / not-found / 1440",
    "organization-members / owner / 1440", "organization-members / member / 1440",
    "organization-members / admin / 1440", "organization-members / row-menu / 1440",
    "organization-members / search-empty / 1440", "organization-members / loading-more / 1440",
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
check("contrato: os 36 quadros de 1440 (grafia do Conventions), nem mais nem menos", sorted(got_d) == sorted(expected_desktop),
      f"sobram {set(got_d) - set(expected_desktop)}, faltam {set(expected_desktop) - set(got_d)}")
check("contrato: os 8 quadros de 390, nem mais nem menos", sorted(got_m) == sorted(expected_mobile),
      f"sobram {set(got_m) - set(expected_mobile)}, faltam {set(expected_mobile) - set(got_m)}")
check("Conventions: tema escuro pelo modo Dark da página nas duas páginas de telas, sem quadro '/ dark'",
      all("Dark" in inv["pages"][p]["pageExplicitMode"] for p in ("desktop", "mobile"))
      and not any(n.endswith("/ dark") for n in frames))
check("Componentes: nenhum componente novo (Dialog e DropdownMenu já existiam)",
      inv["componentsPage"]["nodesWithIdsFrom380"] == 0
      and any(h.startswith("Dialog ") for h in inv["componentsPage"]["has"])
      and any(h.startswith("DropdownMenu ") for h in inv["componentsPage"]["has"]))

for f in inv["frames"]:
    w, minh = (1440, 900) if f["page"] == "desktop" else (390, 844)
    check(f"Conventions: {f['name']} ({f['id']}) {w}px, altura >= {minh}px, sem desanexar, sem cor/espaço/texto solto, sem modo fixado",
          f["w"] == w and f["h"] >= minh and f["detached"] == 0 and f["unbound"] == 0
          and f["deepUnboundPaints"] == 0 and f["explicitModes"] == 0, f"{f['w']}x{f['h']}")

# Estados da Q19 (002): lista, formulário e detalhe.
check("Q19 lista /organizations: com dados, carregando, vazia, erro da API",
      all(n in frames for n in ["organizations / 1440", "organizations / loading / 1440", "organizations / empty / 1440", "organizations / failed / 1440"])
      and frames["organizations / loading / 1440"].get("skeletonRows", 0) > 0
      and has("organizations / failed / 1440", "Não foi possível carregar as organizações. Tente de novo em instantes.")[0])
check("Q19 formulário /organizations/new: padrão, inválido, enviando, erro do servidor",
      has("new-organization / invalid / 1440", "Informe o nome da organização", "FormAlert{variant=destructive}")[0]
      and "CreateOrganizationSubmit{state=loading}" in frames["new-organization / submitting / 1440"]["states"]
      and has("new-organization / failed / 1440", "Não foi possível criar a organização")[0]
      and has("new-organization / 1440", "Criar organização", "Nome", "Criar", "Cancelar")[0])

# Cenários CA-12 a CA-35 que mostram uma tela.
ok1, d1 = has("organization-general / owner / 1440", "Geral | Membros | Convites | Zona de perigo")
ok2, d2 = has("organization-general / member / 1440", "Geral | Membros | Zona de perigo")
ok3, d3 = lacks("organization-general / member / 1440", "Convites")
ok4, d4 = has("organization / not-found / 1440", "Organização não encontrada")
check("CA-12: abas do owner (385:8255), do member sem Convites (385:8467) e 'Organização não encontrada' (385:8279)", ok1 and ok2 and ok3 and ok4, " ".join([d1, d2, d3, d4]))
# A página de hoje (spec.md, Área da organização no web; plan.md, Convenções: os textos que o spec não muda são os de
# docs/web/reference/organizacoes.md, linha do 404: "Ela não existe ou você não é membro dela." e o link **Ver suas organizações**).
ok, d = has("organization / not-found / 1440", "Ela não existe ou você não é membro dela.", "Ver suas organizações")
check("textos: 'Organização não encontrada' é a página de hoje, com o link 'Ver suas organizações' (385:8279)",
      ok, d + "; o quadro tem: " + frames["organization / not-found / 1440"]["texts"].split("dela. | ")[-1])
ok, d = has("organization-general / saved / 1440", "Organização salva", "\"Acme Brasil\" <RoleBadge", "<control filled=true> \"Acme Brasil\"")
check("CA-13: 'Organização salva' e 'Acme Brasil' no cabeçalho, no seletor e no campo (385:8435)",
      ok and frames["organization-general / saved / 1440"]["texts"].startswith("AC | Acme Brasil"), d)
ok, d = has("organization-general / member / 1440", "Acme", "Criada em 01/12/2026")
check("CA-14: member vê o nome sem campo nem Salvar, e 'Criada em 01/12/2026' (385:8467)",
      ok and not frames["organization-general / member / 1440"]["hasNameField"] and "Salvar" not in blob("organization-general / member / 1440"), d)
check("CA-15: colunas Membro, Papel, Desde; 'ana@example.com (você)', Proprietário, 01/12/2026, menu (385:8531)",
      frames["organization-members / owner / 1440"]["rows"][0].startswith("TableHeader: Membro || Papel || Desde")
      and "ana@example.com/(você) || Proprietário || 01/12/2026" in row("organization-members / owner / 1440", "A/ana"))
ok, d = has("dialog-change-role / 1440", "Mudar papel de bia@example.com", "\"Administrador\"", "\"Salvar\"")
check("CA-16: menu ⋯ com 'Mudar papel' (385:10565) e diálogo com o Select do papel e Salvar (386:8800)",
      ok and has("organization-members / row-menu / 1440", "\"Mudar papel\"", "\"Remover da organização\"")[0], d)
check("CA-17: diálogo 'Remover bia@example.com da Acme?' (386:9560)", has("dialog-remove-member / 1440", "Remover bia@example.com da Acme?")[0])
admin = "organization-members / admin / 1440"
check("CA-18: admin vê menu só nas linhas de member (Duda sim; Ana, Bia, Caio, Mariana não) (385:10185)",
      "[MemberActions]" in row(admin, "D/duda") and "[MemberActions]" not in row(admin, "A/ana")
      and "[MemberActions]" not in row(admin, "B/bia") and "[MemberActions]" not in row(admin, "C/caio")
      and "[MemberActions]" not in row(admin, "M/mariana"))
ok, d = has("dialog-invite / 1440", "\"Email\"", "\"Papel\"", "\"Convidar\"")
check("CA-19: diálogo Convidar com Email, Papel e Convidar (386:8040)", ok, d)
ok, d = has("dialog-invite / error / 1440", "<EmailField invalid=true>", "\"Este email já é de um membro da organização\"")
check("CA-20: o erro no campo Email, dentro do diálogo aberto (386:8420)", ok, d)
ok, d = has("organization-members / search-empty / 1440", "Nenhum membro encontrado", "Limpar busca", "zz")
check("CA-21: busca 'zz' com 'Nenhum membro encontrado' e 'Limpar busca' (385:10945)", ok, d)
check("CA-22: 'Carregar mais' enviando (385:11325)", "Button{variant=outline,state=loading}" in frames["organization-members / loading-more / 1440"]["states"])
inv_ = "organization-invitations / 1440"
check("CA-23: tabela Email, Papel, Convidado por, Vence em; linha de eva; menu Reenviar e Cancelar convite (385:8563)",
      frames[inv_]["rows"][0].startswith("TableHeader: Email || Papel || Convidado por || Vence em")
      and "eva@example.com || Membro || A/ana@example.com || 22/12/2026" in row(inv_, "eva")
      and has(inv_, "\"Reenviar\"", "\"Cancelar convite\"")[0])
check("CA-24: diálogo 'Cancelar o convite para eva@example.com?' (386:9940) e 'Nenhum convite pendente' com Convidar (386:7553)",
      has("dialog-cancel-invitation / 1440", "Cancelar o convite para eva@example.com?")[0]
      and has("organization-invitations / empty / 1440", "Nenhum convite pendente", "Convidar")[0])
check("CA-25: member na Zona de perigo só com Sair (386:7477) e diálogo 'Sair da Acme?' com Sair (386:10087)",
      len(frames["organization-danger / member / 1440"]["cards"]) == 1
      and has("dialog-leave / 1440", "\"Sair da Acme?\"", "\"Sair\"")[0])
ok, d = has("dialog-leave / only-owner / 1440", "Você é o único proprietário. Transfira a propriedade ou exclua a organização antes de sair.", "<TransferOwnershipLink variant=link> \"Transferir a propriedade\"", "\"Fechar\"")
check("CA-26: único owner: explicação, link 'Transferir a propriedade', Fechar e nenhum 'Sair' (386:10116)",
      ok and "\"Sair\"" not in blob("dialog-leave / only-owner / 1440"), d)
check("CA-27: três cartões do owner (385:8595) e diálogo Transferir com o Select e Transferir (386:10154)",
      len(frames["organization-danger / owner / 1440"]["cards"]) == 3
      and has("dialog-transfer / 1440", "\"Novo proprietário\"", "\"caio@example.com\"", "\"Transferir\"")[0])
check("CA-28: 'Convide alguém ou promova um membro antes de transferir.' sem botão (386:7515)",
      has("organization-danger / no-eligible / 1440", "Convide alguém ou promova um membro antes de transferir.", "(sem botão)")[0])
check("CA-29: Excluir desabilitado sem o nome (386:10192), habilitado com 'Acme' (386:10230), aviso 'Acme foi excluída' e seletor em Beta (385:5321)",
      "DeleteSubmit variant=destructive,state=disabled" in blob("dialog-delete / empty / 1440")
      and "<control filled=true> \"Acme\" <DialogClose variant=outline> \"Cancelar\" <DeleteSubmit variant=destructive>" in blob("dialog-delete / typed / 1440")
      and has("organizations / deleted / 1440", "Acme foi excluída")[0]
      and frames["organizations / deleted / 1440"]["texts"].startswith("BE | Beta"))
org = "organizations / 1440"
check("CA-30: colunas Organização, Seu papel, Membros; Acme Proprietário 3 Ativa; Beta Membro 2 sem Ativa (384:4072)",
      frames[org]["rows"][0] == "TableHeader: Organização || Seu papel || Membros"
      and row(org, "AC/Acme") == "TableRow: AC/Acme/Ativa || Proprietário || 3"
      and row(org, "BE/Beta") == "TableRow: BE/Beta || Membro || 2")
check("CA-31: 'Você não participa de nenhuma organização' e 'Criar organização' (385:4709)",
      has("organizations / empty / 1440", "Você não participa de nenhuma organização", "Criar organização")[0])
nojs = [n for n, f in frames.items() if "Para gerenciar a organização, ligue o JavaScript do navegador." in blob(n)]
nojs_members = [n for n in nojs if n.startswith("organization-members") or frames[n].get("hasMembersTable")]
check("CA-32: um quadro mostra a aba Membros ('/organizations/<id>/members') com a tabela e o aviso sem JavaScript",
      bool(nojs_members), f"o aviso só está em {nojs}, na aba Geral, sem a tabela de membros")
print("n/a  CA-33: o convite com a API fora do ar fica sem quadro (O14 do brief: task independente, sem Figma; fora do contract.md)")
mm = "organization-members / owner / 390"
check("CA-34: celular sem tabela; Bia num item com email, 'Membro', '01/12/2026' e o menu ⋯ (387:12365)",
      frames[mm]["hasTable"] is False
      and any(i.startswith("MemberListItem: B/bia@example.com/Membro/Desde 01/12/2026 [⋯]") for i in frames[mm]["items"]))
low = {m: {k: v for k, v in pairs.items() if v < 4.5} for m, pairs in inv["contrast"].items()}
check("CA-35: contraste dos pares de texto do Semantic >= 4.5 no Claro e no Escuro", not any(low.values()), str(low))

# Celular: o padrão de cada página do contrato e a lista de organizações em duas linhas.
check("celular: /organizations sem tabela, itens em duas linhas ('3 membros')",
      frames["organizations / 390"]["hasTable"] is False and has("organizations / 390", "3 membros", "Ativa")[0])
check("celular: nenhum texto passa da borda do quadro", all(not f.get("overflowFrame") for f in inv["frames"] if f["page"] == "mobile"))

# O texto mais largo de cada célula (Lições, 003).
check("célula mais larga: o nome longo e os emails longos cortados com reticências, nenhum texto fora da TableCell",
      frames[org]["truncation"]["Instituto de Pesquisa e Desenvolvimento Tecnológico do Vale do Paraíba"] == "ENDING"
      and frames["organization-members / owner / 1440"]["truncation"]["mariana.albuquerque.figueiredo@consultoria-exemplo.com.br"] == "ENDING"
      and frames[inv_]["truncation"]["roberta.vasconcelos.nogueira@consultoria-exemplo.com.br"] == "ENDING"
      and all(not f.get("overflow") for f in inv["frames"]))

# E-mails (Premissas, E-mails; Q-002). O 'title' é o assunto, como nos outros e-mails do arquivo e da API.
emails = {e["name"]: "\n".join(e["texts"]) for e in inv["emails"]}
check("e-mail member-removed (331:254): assunto 'Você foi removido da Acme', o nome e 'ana@example.com'",
      "title: Você foi removido da Acme" in emails["member-removed"] and "ana@example.com removeu você da organização Acme." in emails["member-removed"])
check("e-mail ownership-transferred (331:214): assunto 'Você agora é proprietário da Acme', o nome, 'ana@example.com' e o botão do link",
      "title: Você agora é proprietário da Acme" in emails["ownership-transferred"]
      and "ana@example.com passou a você a propriedade da organização Acme." in emails["ownership-transferred"]
      and "label: Abrir a organização" in emails["ownership-transferred"])

print()
print(f"{len(failures)} falha(s)")
sys.exit(1 if failures else 0)
