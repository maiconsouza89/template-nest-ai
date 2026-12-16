# Contrato de 01-design

O que a task expõe são frames do arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), numa seção "Organização" de "Telas no computador" e outra de "Telas no celular", e dois frames ajustados na página E-mails. Os nomes seguem o frame "Conventions" (`154:7`): `página / estado / largura`. Se o "Conventions" pedir outra grafia, vale a dele, e o relatório diz a diferença. O `report.md` da task registra o node id de cada frame; as tasks do web abrem os frames por ele.

## Expõe

### Lista e criação, no computador

```
organizations / default / 1440        CA-30: tabela Organização, Seu papel, Membros; badge "Ativa"; "Criar organização"; "Carregar mais"
organizations / loading / 1440        Q19: Skeleton no lugar das linhas
organizations / empty / 1440          CA-31: "Você não participa de nenhuma organização" e "Criar organização"
organizations / failed / 1440         Q19: o alerta "Não foi possível carregar as organizações. Tente de novo em instantes."
organizations / deleted / 1440        CA-29: a lista com o aviso "Acme foi excluída"
new-organization / default / 1440     "Criar organização", Nome, "Criar" e "Cancelar"
new-organization / invalid / 1440     Q19: o erro de campo do nome
new-organization / submitting / 1440  Q19: "Criar" enviando
new-organization / failed / 1440      Q19: o alerta de erro do servidor
organizations / default / 1440 / dark tema escuro, por amostragem
```

### Área da organização, no computador

```
organization-general / owner / 1440        CA-12, CA-13: cabeçalho (avatar "AC", nome, badge do papel), as quatro abas, Nome com "Salvar", "Criada em"
organization-general / saved / 1440        CA-13: o aviso "Organização salva"
organization-general / member / 1440       CA-12, CA-14: três abas, o nome como texto, "Criada em"
organization / not-found / 1440            "Organização não encontrada"
organization-members / owner / 1440        CA-15: tabela Membro, Papel, Desde; "(você)"; busca "Buscar membros"; "Convidar"; "Carregar mais"
organization-members / no-javascript / 1440 CA-32: a aba Membros do owner, como em organization-members / owner, com "Para gerenciar a organização, ligue o JavaScript do navegador." acima da busca
organization-members / member / 1440       CA-12: a tabela sem menus nem "Convidar"
organization-members / admin / 1440        CA-18: menu só nas linhas de member, só com "Remover da organização"
organization-members / row-menu / 1440     CA-16, CA-17: o menu "⋯" aberto, "Mudar papel" e "Remover da organização"
organization-members / search-empty / 1440 CA-21: "Nenhum membro encontrado" e "Limpar busca"
organization-members / loading-more / 1440 CA-22: "Carregar mais" enviando
organization-invitations / default / 1440  CA-23: tabela Email, Papel, Convidado por, Vence em; menu com "Reenviar" e "Cancelar convite"
organization-invitations / empty / 1440    CA-24: "Nenhum convite pendente" e "Convidar"
organization-danger / owner / 1440         CA-27: cartões "Sair da organização", "Transferir a propriedade", "Excluir a organização"
organization-danger / member / 1440        CA-25: só "Sair da organização"
organization-danger / no-eligible / 1440   CA-28: "Convide alguém ou promova um membro antes de transferir.", sem botão
organization-general / owner / 1440 / dark      tema escuro, por amostragem
organization-members / owner / 1440 / dark      tema escuro, por amostragem
organization-invitations / default / 1440 / dark tema escuro, por amostragem
organization-danger / owner / 1440 / dark       tema escuro, por amostragem
```

### Diálogos, no computador

```
dialog-invite / default / 1440           CA-19: Email, Papel, "Convidar" (o botão de envio de hoje)
dialog-invite / error / 1440             CA-20: "Este email já é de um membro da organização" no campo Email
dialog-change-role / default / 1440      CA-16: Select do papel e "Salvar"
dialog-change-role / step-down / 1440    o aviso "Deixar de ser proprietário" na própria linha
dialog-remove-member / default / 1440    CA-17: "Remover bia@example.com da Acme?"
dialog-cancel-invitation / default / 1440  CA-24: "Cancelar o convite para eva@example.com?"
dialog-leave / default / 1440            CA-25: "Sair da Acme?"
dialog-leave / only-owner / 1440         CA-26: a explicação, o link "Transferir a propriedade" e "Fechar", sem "Sair"
dialog-transfer / default / 1440         CA-27: Select dos membros elegíveis e "Transferir"
dialog-delete / empty / 1440             CA-29: a explicação, o campo do nome e "Excluir" desabilitado
dialog-delete / typed / 1440             CA-29: o nome digitado e "Excluir" habilitado
```

### Celular

```
organizations / default / 390          CA-30 no celular: itens em duas linhas
new-organization / default / 390
organization-general / owner / 390     as abas no celular
organization-members / owner / 390     CA-34: itens em duas linhas com o menu "⋯"
organization-invitations / default / 390
organization-danger / owner / 390
dialog-transfer / default / 390
dialog-delete / typed / 390
```

### E-mails

```
email / member-removed          assunto "Você foi removido da Acme"; o nome da organização e "ana@example.com" no texto
email / ownership-transferred   assunto "Você agora é proprietário da Acme"; o nome, "ana@example.com" e o botão do link para a organização
```

Os nomes dos dois frames de e-mail são os que já existem na página E-mails; o relatório registra o nome e o node id de cada um.

## Consome

Nada de outra task. Os cenários são os do `spec.md`; os estados, os da Q19 do brief da spec `002-redesign-saas`.
