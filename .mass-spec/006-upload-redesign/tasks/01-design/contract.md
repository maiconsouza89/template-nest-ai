# Contrato de 01-design

O que a task expõe são frames do arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), numa seção "Upload" de "Telas no computador" e outra de "Telas no celular", e dois componentes na página Componentes. Os nomes seguem o frame "Conventions" (`154:7`): `página / estado / largura`. Se o "Conventions" pedir outra grafia, vale a dele, e o relatório diz a diferença. O `report.md` da task registra o node id de cada frame; as tasks do web abrem os frames por ele.

## Expõe

### Componentes

```
Avatar (ajustado)       variante com imagem, nos tamanhos existentes; conta redonda, organização quadrada arredondada; sem imagem, as iniciais de hoje
Image Cropper (novo)    "Recorte de imagem": moldura redonda (foto) ou quadrada (logo), controle de zoom, fundo quadriculado da transparência
```

### Aba Perfil, no computador

```
account-profile / no-photo / 1440           CA-30: avatar "AS", "Enviar foto", a nota "JPEG, PNG ou WebP, até 10 MB."
account-profile / with-photo / 1440         CA-32: a foto, "Trocar foto" e "Remover", e o aviso "Foto salva"
account-profile / crop-photo / 1440         CA-30, CA-38: o diálogo com a moldura redonda, o zoom, "Cancelar" e "Salvar"
account-profile / saving / 1440             CA-31: "Salvando…" desabilitado
account-profile / dialog-error / 1440       CA-35: "Use uma imagem JPEG, PNG ou WebP." no diálogo
account-profile / file-refused / 1440       CA-34: "Use uma imagem JPEG, PNG ou WebP de até 10 MB." no bloco
account-profile / removed / 1440            CA-33: avatar "AS" e o aviso "Foto removida"
account-profile / unverified / 1440         CA-37: "Verifique o seu email para enviar uma foto", sem "Enviar foto"
account-profile / no-javascript / 1440      CA-43: "Para enviar uma imagem, ligue o JavaScript do navegador."
```

### Aba Geral, no computador

```
organization-general / no-logo / 1440       CA-40: avatar da Acme com as iniciais, "Enviar logo"
organization-general / with-logo / 1440     CA-40: o logo no cabeçalho, "Trocar logo" e "Remover", o aviso "Logo salvo"
organization-general / crop-logo / 1440     CA-39: o diálogo com a moldura quadrada e um logo largo inteiro sobre o quadriculado
organization-general / saving / 1440        Q19 da 002: "Salvando…"
organization-general / dialog-error / 1440  CA-36 (o texto vale para os dois diálogos): "Não foi possível salvar a imagem agora. Tente de novo em instantes." no diálogo
organization-general / removed / 1440       CA-41: iniciais e o aviso "Logo removido"
organization-general / member / 1440        CA-42: o logo sem os botões e sem a nota
```

### Amostras, no computador

```
organization-members / with-photos / 1440   CA-44, CA-45: uma linha com foto e outra com iniciais
shell / with-images / 1440                  CA-30, CA-40: a foto no menu da conta e o logo no seletor de organização
organizations-list / with-logo / 1440       CA-45: a linha da Acme com o logo
```

### Celular e Dark

```
account-profile / with-photo / 390          padrão
account-profile / crop-photo / 390          o diálogo de recorte, que muda o layout
organization-general / with-logo / 390      padrão
organization-general / crop-logo / 390      o diálogo de recorte do logo
account-profile / with-photo / 1440 / dark          tema escuro
organization-general / with-logo / 1440 / dark      tema escuro
organization-general / crop-logo / 1440 / dark      o quadriculado no tema escuro
```

## Consome

Nada de outra task.
