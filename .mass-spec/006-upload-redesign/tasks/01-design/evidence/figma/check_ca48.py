"""CA-48: confere o inventário lido do Figma (inventory.json) contra o spec.md e o contract.md da 006/01-design.

Uso: python3 -I check_ca48.py inventory.json
Imprime uma linha por conferência ("ok", "FAIL" ou "obs", que não reprova) e sai com 0 só se nenhuma der FAIL.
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


def obs(label):
    print("obs  " + label)


def t(name):
    return frames[name]["texts"]


def inst(name):
    return frames[name]["inst"]


def block(name):
    return inv["uploadBlocks"][name]


def dialog(name):
    return inv["dialogs"][name]


# Contrato (contract.md, Expõe), com a grafia do "Conventions" (154:7): o quadro leva o caminho da rota ("home" para
# "/", "organizations" para "/organizations"), e o tema escuro é o modo Dark da página, sem quadro "/ dark".
expected_desktop = [
    "account-profile / no-photo / 1440", "account-profile / with-photo / 1440", "account-profile / crop-photo / 1440",
    "account-profile / saving / 1440", "account-profile / dialog-error / 1440", "account-profile / file-refused / 1440",
    "account-profile / removed / 1440", "account-profile / unverified / 1440", "account-profile / no-javascript / 1440",
    "organization-general / no-logo / 1440", "organization-general / with-logo / 1440",
    "organization-general / crop-logo / 1440", "organization-general / saving / 1440",
    "organization-general / dialog-error / 1440", "organization-general / removed / 1440",
    "organization-general / member / 1440",
    "organization-members / with-photos / 1440", "home / with-images / 1440", "organizations / with-logo / 1440",
]
expected_mobile = [
    "account-profile / with-photo / 390", "account-profile / crop-photo / 390",
    "organization-general / with-logo / 390", "organization-general / crop-logo / 390",
]
got_d = [f["name"] for f in inv["frames"] if f["page"] == "desktop"]
got_m = [f["name"] for f in inv["frames"] if f["page"] == "mobile"]
check(f"contrato: os 19 quadros de 1440 (sem os 3 '/ dark'), nem mais nem menos (há {len(got_d)})",
      sorted(got_d) == sorted(expected_desktop), f"sobram {set(got_d) - set(expected_desktop)}, faltam {set(expected_desktop) - set(got_d)}")
check(f"contrato: os 4 quadros de 390, nem mais nem menos (há {len(got_m)})",
      sorted(got_m) == sorted(expected_mobile), f"sobram {set(got_m) - set(expected_mobile)}, faltam {set(expected_mobile) - set(got_m)}")
obs("contrato: 'shell / with-images / 1440' é 'home / with-images / 1440' e 'organizations-list / with-logo / 1440' é "
    "'organizations / with-logo / 1440', pela grafia do Conventions (o caminho da rota)")
check("Conventions: tema escuro pelo modo Dark da coleção Semantic nas duas páginas de telas, sem quadro '/ dark' e sem modo fixado no quadro",
      all(inv["pages"][p]["pageExplicitModes"].get("VariableCollectionId:24:2") == "24:1" for p in ("desktop", "mobile"))
      and not any(n.endswith("/ dark") for n in frames) and all(f["explicitModes"] == 0 for f in inv["frames"]))
check("Conventions: a Section nova do celular com o preenchimento ligado a variável", inv["pages"]["mobile"]["sectionFillBound"])

# Conventions, por quadro (context.md, design no Figma: instâncias sem desanexar, variáveis para cores e espaços).
for f in inv["frames"]:
    w, minh = (1440, 900) if f["page"] == "desktop" else (390, 844)
    check(f"Conventions: {f['name']} ({f['id']}) {w}px, altura >= {minh}px, sem desanexar, sem cor, espaço, raio ou texto solto",
          f["w"] == w and f["h"] >= minh and f["detached"] == 0 and f["unbound"] == 0, f"{f['w']}x{f['h']} detached={f['detached']} unbound={f['unbound']}")
check("nenhum texto passa da borda do quadro nem de um ancestral que corta", all(not f["clipped"] for f in inv["frames"]))

# Limites da task: Fundamentos, Marca e E-mails não mudam; nada fora das Sections novas nas páginas de telas.
nn = inv["newNodes"]
check("Limites: Capa, Marca, Fundamentos, E-mails e Arquivo sem nó criado nesta fatia; nas telas, nada fora da Section Upload",
      all(nn[k]["ge409"] == 0 for k in ("Capa 0:1", "Marca 22:2", "Fundamentos 22:3", "E-mails 22:7", "Arquivo 321:2848"))
      and nn["Telas no computador 22:5"]["outsideUploadSection"] == 0 and nn["Telas no celular 22:6"]["outsideUploadSection"] == 0)

# Componentes (contract.md, Componentes; spec.md, Premissas, Design no Figma).
av = inv["components"]["Avatar"]
check("Avatar (104:266): image false/true nos três tamanhos, shape circle (conta) e square (organização): 12 variantes",
      av["props"]["image"] == ["false", "true"] and av["props"]["size"] == ["default", "sm", "lg"]
      and av["props"]["shape"] == ["circle", "square"] and av["variants"] == 12)
ic = inv["components"]["ImageCropper"]
check("Recorte de imagem (ImageCropper 426:1472): moldura redonda e quadrada, quadriculado, Slider de zoom",
      ic["props"]["shape"] == ["circle", "square"]
      and all(any("checkerboard" in x for x in ic[s]) and any("Slider" in x for x in ic[s]) for s in ("circle", "square"))
      and any("ELLIPSE" in x and "frame" in x for x in ic["circle"]) and any("RECTANGLE" in x and "frame" in x for x in ic["square"]))

NOTE = "JPEG, PNG ou WebP, até 10 MB."
# Cenários CA-30 a CA-47 que mostram uma tela.
check("CA-30: 'Enviar foto' e a nota no bloco com 'AS' (426:14567); a foto no menu da conta e no bloco depois de salvar (426:14659, 426:17624)",
      block("account-profile / no-photo / 1440") == ["T:AS", "Button{variant=outline,size=sm}", "T:Enviar foto", "T:" + NOTE]
      and "UserMenu media{image=true,shape=circle} AS" in inv["avatars"]["account-profile / with-photo / 1440"]
      and "UserMenu media{size=default,image=true,shape=circle} AS" in inv["avatars"]["home / with-images / 1440"]
      and "IMG:image 64x64 FILL" in block("account-profile / with-photo / 1440"))
check("CA-30/CA-38: diálogo com moldura redonda, a foto cobrindo a área (300x300 FILL), zoom, Cancelar e Salvar (426:14783, 426:20000)",
      all(x in dialog("account-profile / crop-photo / 1440") for x in ("ImageCropper{shape=circle}", "IMG:image-cropper-image 300x300 FILL", "Slider", "T:Cancelar", "T:Salvar"))
      and all(x in dialog("account-profile / crop-photo / 390") for x in ("ImageCropper{shape=circle}", "Slider", "T:Cancelar", "T:Salvar")))
check("CA-31: 'Salvando…' no botão em loading (426:14964), e o mesmo no logo (426:16231)",
      all("ImageCropSubmit<Button>{variant=default,size=default,state=loading}" in dialog(n) and "T:Salvando…" in dialog(n) and "T:Salvar" not in dialog(n)
          for n in ("account-profile / saving / 1440", "organization-general / saving / 1440")))
obs("CA-31: nos quadros 'saving', também o Cancelar fica desabilitado (DialogClose state=disabled), o que o spec.md não diz")
check("CA-32: 'Foto salva', 'Trocar foto', 'Remover' e a nota, sem 'Enviar foto' (426:14659, 426:19923)",
      all("Foto salva" in t(n) and "Trocar foto" in t(n) and "Remover" in t(n) and NOTE in t(n) and "Enviar foto" not in t(n)
          for n in ("account-profile / with-photo / 1440", "account-profile / with-photo / 390")))
check("CA-33: 'Foto removida', avatar 'AS' sem imagem e sem 'Remover' (426:15425)",
      "Foto removida" in t("account-profile / removed / 1440") and "Remover" not in t("account-profile / removed / 1440")
      and "Avatar{size=lg,image=false,shape=circle}" in inst("account-profile / removed / 1440")
      and frames["account-profile / removed / 1440"]["images"] == 0)
check("CA-34: 'Use uma imagem JPEG, PNG ou WebP de até 10 MB.' no bloco, estado invalid, sem diálogo (426:15332)",
      block("account-profile / file-refused / 1440")[-1] == "T:Use uma imagem JPEG, PNG ou WebP de até 10 MB."
      and "ImageUpload{shape=circle,image=false,state=invalid}" in inst("account-profile / file-refused / 1440")
      and not any("Dialog" in x for x in inst("account-profile / file-refused / 1440")))
check("CA-35: 'Use uma imagem JPEG, PNG ou WebP.' no FormAlert destructive dentro do diálogo aberto (426:15147)",
      "FormAlert<Alert>{variant=destructive}" in dialog("account-profile / dialog-error / 1440")
      and "T:Use uma imagem JPEG, PNG ou WebP." in dialog("account-profile / dialog-error / 1440")
      and "ImageCropDialog<Dialog>" in inst("account-profile / dialog-error / 1440"))
check("CA-36: 'Não foi possível salvar a imagem agora. Tente de novo em instantes.' no FormAlert dentro do diálogo (426:16421)",
      "FormAlert<Alert>{variant=destructive}" in dialog("organization-general / dialog-error / 1440")
      and "T:Não foi possível salvar a imagem agora. Tente de novo em instantes." in dialog("organization-general / dialog-error / 1440"))
if any("Icon/circle-check" in dialog(n) for n in ("account-profile / dialog-error / 1440", "organization-general / dialog-error / 1440")):
    obs("CA-35/CA-36: o FormAlert destructive dos dois diálogos mostra o Icon/circle-check (o ícone de sucesso); os FormAlert aprovados não têm ícone, nem o form-alert.tsx")
check("CA-37: 'Verifique o seu email para enviar uma foto' no lugar dos botões, sem 'Enviar foto' nem a nota (426:15524)",
      block("account-profile / unverified / 1440") == ["T:AS", "T:Verifique o seu email para enviar uma foto"]
      and "Enviar foto" not in t("account-profile / unverified / 1440"))
check("CA-39: moldura quadrada com o logo largo inteiro (260x65 FIT dentro da moldura de 260) sobre o quadriculado (426:16043, 426:20203)",
      all(x in dialog("organization-general / crop-logo / 1440") for x in ("ImageCropper{shape=square}", "IMG:image-cropper-image 260x65 FIT", "Slider", "T:Cancelar", "T:Salvar"))
      and "IMG:image-cropper-image 260x65" in dialog("organization-general / crop-logo / 390"))
check("CA-40: 'Enviar logo' com as iniciais (426:15818); 'Logo salvo', logo no cabeçalho e no seletor, 'Trocar logo' e 'Remover' (426:15922, 426:20131)",
      block("organization-general / no-logo / 1440") == ["T:AC", "Button{variant=outline,size=sm}", "T:Enviar logo", "T:" + NOTE]
      and all(x in inv["avatars"]["organization-general / with-logo / 1440"] for x in (
          "OrganizationSwitcher media{image=true,shape=square} AC", "OrganizationHeader OrganizationAvatar{size=lg,image=true,shape=square} AC"))
      and all("Logo salvo" in t(n) and "Trocar logo" in t(n) and "Remover" in t(n) and "Enviar logo" not in t(n)
              for n in ("organization-general / with-logo / 1440", "organization-general / with-logo / 390")))
check("CA-41: 'Logo removido' e as iniciais da Acme no cabeçalho, sem 'Remover' (426:16617)",
      "Logo removido" in t("organization-general / removed / 1440") and "Remover" not in t("organization-general / removed / 1440")
      and "OrganizationAvatar<Avatar>{size=lg,image=false,shape=square}" in inst("organization-general / removed / 1440"))
check("CA-42: member vê o logo sem 'Trocar logo', 'Remover' nem a nota (426:16727)",
      block("organization-general / member / 1440") == ["T:AC", "IMG:image 64x64 FIT"]
      and all(x not in t("organization-general / member / 1440") for x in ("Trocar logo", "Remover", NOTE))
      and "Membro" in t("organization-general / member / 1440"))
check("CA-43: 'Para enviar uma imagem, ligue o JavaScript do navegador.' sem 'Enviar foto', com o formulário do Nome (426:15613)",
      block("account-profile / no-javascript / 1440") == ["T:AS", "T:Para enviar uma imagem, ligue o JavaScript do navegador."]
      and "Nome | Ana Souza" in t("account-profile / no-javascript / 1440") and "Salvar" in t("account-profile / no-javascript / 1440"))
check("CA-44/CA-45: na aba Membros, Ana com foto e Bia com as iniciais (426:16813); na lista, a Acme com o logo e as outras com iniciais (426:17687)",
      "MemberPerson Avatar{size=sm,image=true,shape=circle} AS" in inv["avatars"]["organization-members / with-photos / 1440"]
      and "MemberPerson Avatar{size=sm,image=false,shape=circle} BI" in inv["avatars"]["organization-members / with-photos / 1440"]
      and "OrganizationLink OrganizationAvatar{size=sm,image=true,shape=square} AC" in inv["avatars"]["organizations / with-logo / 1440"]
      and "OrganizationLink OrganizationAvatar{size=sm,image=false,shape=square} BE" in inv["avatars"]["organizations / with-logo / 1440"])
print("n/a  CA-46 e CA-47: o texto alternativo e o axe são do web; no design, o nome 'Ana Souza' aparece uma vez na linha, e a "
      "Fundamentos não mudou")

# Premissas, Design no Figma: os estados por aba e o celular.
check("Premissas: Perfil com sem foto, com foto, recorte, salvando, erro no diálogo, recusado, sem email verificado e sem JavaScript",
      all(f"account-profile / {s} / 1440" in frames for s in ("no-photo", "with-photo", "crop-photo", "saving", "dialog-error", "file-refused", "unverified", "no-javascript")))
check("Premissas: Geral com sem logo, com logo, recorte com o logo largo, salvando, erro no diálogo e member",
      all(f"organization-general / {s} / 1440" in frames for s in ("no-logo", "with-logo", "crop-logo", "saving", "dialog-error", "member")))
check("Premissas: celular com o padrão de cada aba e os dois diálogos de recorte",
      all(n in frames for n in expected_mobile))

# Textos: os do spec.md em cada bloco; a nota idêntica em todo quadro que a mostra.
check("textos: a nota é sempre 'JPEG, PNG ou WebP, até 10 MB.'",
      all(NOTE in t(n) for n in frames if "até 10 MB" in t(n) and "de até 10 MB" not in t(n)))
obs("textos sem fonte no spec.md: os títulos 'Recortar a foto' e 'Recortar o logo'")

print()
print(f"{len(failures)} falha(s)")
sys.exit(1 if failures else 0)
