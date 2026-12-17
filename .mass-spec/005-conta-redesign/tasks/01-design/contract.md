# Contrato de 01-design

O que a task expõe são frames do arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), numa seção "Conta" de "Telas no computador" e outra de "Telas no celular", um ajuste no componente da pessoa na página Componentes e dois frames na página E-mails. Os nomes seguem o frame "Conventions" (`154:7`): `página / estado / largura`. Se o "Conventions" pedir outra grafia, vale a dele, e o relatório diz a diferença. O `report.md` da task registra o node id de cada frame; as tasks do web e a `05-api-exclusao` abrem os frames por ele.

## Expõe

### Componentes

```
Person (ajustado)     nome em cima e email embaixo, avatar de duas letras; variantes: com nome, "Sem nome" (cinza), "Conta excluída" (sem email)
Avatar (ajustado)     sempre duas letras: "AN" (Ana), "AS" (Ana Souza, Ana Maria Souza), "BI" (sem nome, bia@example.com)
```

### Área da conta, no computador

```
account-profile / default / 1440           CA-24, CA-25: cabeçalho (avatar "AS", "Ana Souza", email), abas Perfil, Segurança, Zona de perigo; Nome com "Salvar"; Email só leitura com "Ainda não é possível trocar o email."; "Conta criada em"
account-profile / no-name / 1440           CA-26: "Sem nome" no cabeçalho, avatar "AN", campo Nome vazio, "Salvar" desabilitado
account-profile / saved / 1440             CA-25: o aviso "Perfil salvo"
account-profile / invalid / 1440           Q15: "Informe o seu nome" no campo
account-profile / submitting / 1440        Q19: "Salvar" enviando
account-profile / unverified / 1440        Q-002: o selo "Email não verificado" e o alerta "Confirme seu email" com "Reenviar"
account-profile / system-admin / 1440      CA-28: o badge "Administrador do sistema"
account-security / default / 1440          CA-31, CA-33: o formulário (Senha atual, Nova senha, Confirmar nova senha, "Alterar senha"); a lista com "Esta sessão", "Chrome no Windows" com "Encerrar", "Dispositivo desconhecido" com "Encerrar"; "Encerrar as outras"
account-security / changed / 1440          CA-31: o aviso "Senha alterada"
account-security / wrong-password / 1440   CA-32: "Senha atual incorreta" no campo
account-security / mismatch / 1440         Q4: "As senhas não conferem" no campo
account-security / only-this / 1440        CA-34: só "Esta sessão", sem "Encerrar as outras", com o aviso "Sessão encerrada"
account-security / end-session / 1440      CA-34: o diálogo "Encerrar a sessão do Chrome no Windows?"
account-security / end-others / 1440       CA-35: o diálogo "Encerrar as outras sessões?"
account-security / no-javascript / 1440    CA-39: a aba com "Para gerenciar a conta, ligue o JavaScript do navegador."
account-danger / default / 1440            o cartão "Excluir conta" com o botão destrutivo
account-danger / blocked / 1440            CA-36: o alerta do único proprietário com o link "Acme", "Excluir conta" desabilitado
account-danger / confirm / 1440            CA-38: o diálogo com "Senha", sem organizações a excluir
account-danger / confirm-orgs / 1440       CA-37: o diálogo com "Solo" entre as organizações excluídas junto
account-danger / wrong-password / 1440     CA-38: "Senha incorreta" dentro do diálogo
account-danger / blocked-in-dialog / 1440  spec.md, Excluir a conta (web): o 409 dentro do diálogo, com as organizações
account-profile / default / 1440 / dark    tema escuro
account-security / default / 1440 / dark   tema escuro
account-danger / default / 1440 / dark     tema escuro
```

### Fora da área, no computador

```
register / default / 1440                  CA-22: Nome, Email, Senha, sem "Nome da organização"
register / invalid / 1440                  Q19: "Informe o seu nome" no campo
register-invitation / default / 1440       CA-23: Nome e Senha, com "eva@example.com" fixo
login / account-deleted / 1440             CA-37: o aviso "Sua conta foi excluída"
home / named / 1440                        CA-25: "Olá, Ana!" com o email embaixo
user-menu / named / 1440                   CA-24: o menu da conta aberto com "Ana Souza" e o email
user-menu / no-name / 1440                 CA-26: o menu da conta com "Sem nome"
organization-members / names / 1440        CA-29: a linha de "Ana Souza" e a de "Sem nome"
organization-invitations / deleted-inviter / 1440  CA-30: "Conta excluída" em "Convidado por"
```

### No celular

```
account-profile / default / 390
account-security / default / 390           a lista de sessões em itens empilhados
account-danger / default / 390
account-danger / confirm-orgs / 390        o diálogo de exclusão
register / default / 390
```

### E-mails

```
account-deleted / default                  Q10: assunto "Sua conta foi excluída"; a conta e os dados foram apagados
account-deleted / with-organizations       Q10: com a lista "Solo"
organization-invitation (ajustado)         Q14: "Ana Souza (ana@example.com) convidou você para a Acme"
```

## Consome

Nada de outra task. Os textos vêm do `spec.md`, Premissas e Cenários.
